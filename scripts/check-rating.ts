import 'dotenv/config'
import { PrismaClient } from '../src/generated/prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

// ===== Логика расчёта (дублирует lib/rating.ts, чтобы скрипт был автономным) =====

const PLACE_TO_POINTS: Record<number, number> = { 1: 7, 2: 5, 3: 4, 4: 3, 5: 2 }

function pointsForPlace(place: number): number {
    return PLACE_TO_POINTS[place] ?? 1
}

function averagePointsForPlaceRange(from: number, to: number): number {
    let sum = 0
    for (let p = from; p <= to; p++) sum += pointsForPlace(p)
    return sum / (to - from + 1)
}

function assignPlaces<T extends { totalPoints: number }>(items: T[]) {
    const sorted = [...items].sort((a, b) => b.totalPoints - a.totalPoints)
    const result: (T & { place: number; placeFrom: number; placeTo: number })[] = []
    let i = 0
    while (i < sorted.length) {
        let j = i
        while (j + 1 < sorted.length && sorted[j + 1].totalPoints === sorted[i].totalPoints) j++
        const placeFrom = i + 1
        const placeTo = j + 1
        const avgPlace = (placeFrom + placeTo) / 2
        for (let k = i; k <= j; k++) {
            result.push({ ...sorted[k], place: avgPlace, placeFrom, placeTo })
        }
        i = j + 1
    }
    return result
}

async function calculateEventResults(eventId: string) {
    const teams = await prisma.team.findMany({
        where: { eventId },
        include: { results: { include: { stage: true } } },
    })
    const withTotals = teams.map((t) => {
        const scored = t.results.filter((r) => r.stage.type !== 'qualifying')
        return {
            teamId: t.id,
            teamTitle: t.title,
            totalPoints: scored.reduce((sum, r) => sum + (r.stagePoints ?? 0), 0),
        }
    })
    return assignPlaces(withTotals).map((t) => ({
        ...t,
        ratingPoints: averagePointsForPlaceRange(t.placeFrom, t.placeTo),
    }))
}

async function calculateClassRating() {
    const events = await prisma.event.findMany({ where: { format: 'team' }, select: { id: true } })
    const totals: Record<string, { className: string; total: number }> = {}
    for (const event of events) {
        const eventResults = await calculateEventResults(event.id)
        for (const er of eventResults) {
            const teamClasses = await prisma.teamClass.findMany({
                where: { teamId: er.teamId },
                include: { class: { include: { parallel: true } } },
            })
            for (const tc of teamClasses) {
                const key = tc.classId
                const label = `${tc.class.parallel.name}${tc.class.name}`
                if (!totals[key]) totals[key] = { className: label, total: 0 }
                totals[key].total += er.ratingPoints
            }
        }
    }
    return Object.entries(totals)
        .map(([classId, v]) => ({ classId, className: v.className, totalRating: v.total }))
        .sort((a, b) => b.totalRating - a.totalRating)
}

async function calculateStudentEventResults(eventId: string, contestFormat: 'individual' | 'family') {
    const students = await prisma.student.findMany({
        where: { results: { some: { stage: { eventId }, contestFormat } } },
        include: {
            class: { include: { parallel: true } },
            results: { where: { stage: { eventId }, contestFormat }, include: { stage: true } },
        },
    })
    const withTotals = students.map((s) => {
        const scored = s.results.filter((r) => r.stage.type !== 'qualifying')
        return {
            studentId: s.id,
            studentName: `${s.lastName} ${s.firstName[0]}.`,
            className: `${s.class.parallel.name}${s.class.name}`,
            totalPoints: scored.reduce((sum, r) => sum + (r.stagePoints ?? 0), 0),
        }
    })
    return assignPlaces(withTotals).map((s) => ({
        ...s,
        ratingPoints: averagePointsForPlaceRange(s.placeFrom, s.placeTo),
    }))
}

async function calculateStudentRating(contestFormat: 'individual' | 'family') {
    const events = await prisma.event.findMany({ where: { format: contestFormat }, select: { id: true } })
    const totals: Record<string, { studentName: string; className: string; total: number }> = {}
    for (const event of events) {
        const results = await calculateStudentEventResults(event.id, contestFormat)
        for (const r of results) {
            if (!totals[r.studentId]) {
                totals[r.studentId] = { studentName: r.studentName, className: r.className, total: 0 }
            }
            totals[r.studentId].total += r.ratingPoints
        }
    }
    return Object.entries(totals)
        .map(([studentId, v]) => ({ studentId, studentName: v.studentName, className: v.className, totalRating: v.total }))
        .sort((a, b) => b.totalRating - a.totalRating)
}

// ===== Вывод =====

async function main() {
    const teamEvents = await prisma.event.findMany({ where: { format: 'team' } })
    for (const event of teamEvents) {
        console.log(`\n=== Командное: ${event.title} ===`)
        const results = await calculateEventResults(event.id)
        for (const r of results) {
            console.log(`  ${r.teamTitle}: сумма ${r.totalPoints}, место ${r.place}, ratingPoints ${r.ratingPoints}`)
        }
    }
    console.log('\n=== Рейтинг классов ===')
    for (const row of await calculateClassRating()) {
        console.log(`  ${row.className}: ${row.totalRating}`)
    }

    const individualEvents = await prisma.event.findMany({ where: { format: 'individual' } })
    for (const event of individualEvents) {
        console.log(`\n=== Индивидуальное: ${event.title} ===`)
        const results = await calculateStudentEventResults(event.id, 'individual')
        for (const r of results) {
            console.log(`  ${r.studentName} (${r.className}): сумма ${r.totalPoints}, место ${r.place}, ratingPoints ${r.ratingPoints}`)
        }
    }
    console.log('\n=== Рейтинг индивидуальный ===')
    for (const row of await calculateStudentRating('individual')) {
        console.log(`  ${row.studentName} (${row.className}): ${row.totalRating}`)
    }

    const familyEvents = await prisma.event.findMany({ where: { format: 'family' } })
    for (const event of familyEvents) {
        console.log(`\n=== Семейное: ${event.title} ===`)
        const results = await calculateStudentEventResults(event.id, 'family')
        for (const r of results) {
            console.log(`  ${r.studentName} (${r.className}): сумма ${r.totalPoints}, место ${r.place}, ratingPoints ${r.ratingPoints}`)
        }
    }
    console.log('\n=== Рейтинг семейный ===')
    for (const row of await calculateStudentRating('family')) {
        console.log(`  ${row.studentName} (${row.className}): ${row.totalRating}`)
    }
}

main()
    .then(() => prisma.$disconnect())
    .catch((e) => { console.error(e); prisma.$disconnect(); process.exit(1) })