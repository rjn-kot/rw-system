import { PrismaClient } from '@/generated/prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

const PLACE_TO_POINTS: Record<number, number> = { 1: 7, 2: 5, 3: 4, 4: 3, 5: 2 }

function pointsForPlace(place: number): number {
    return PLACE_TO_POINTS[place] ?? 1
}

export function averagePointsForPlaceRange(from: number, to: number): number {
    let sum = 0
    for (let p = from; p <= to; p++) sum += pointsForPlace(p)
    return sum / (to - from + 1)
}

export type PlacedItem<T> = T & {
    place: number
    placeFrom: number
    placeTo: number
}

export function assignPlaces<T extends { totalPoints: number }>(items: T[]): PlacedItem<T>[] {
    const sorted = [...items].sort((a, b) => b.totalPoints - a.totalPoints)
    const result: PlacedItem<T>[] = []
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

// ===== Командный рейтинг =====

export type EventTeamResult = {
    teamId: string
    teamTitle: string
    totalPoints: number
    place: number
    placeFrom: number
    placeTo: number
    ratingPoints: number
}

export async function calculateEventResults(eventId: string): Promise<EventTeamResult[]> {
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

export type ClassRatingRow = {
    classId: string
    className: string
    totalRating: number
}

export async function calculateClassRating(): Promise<ClassRatingRow[]> {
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

// ===== Индивидуальный / семейный =====

export type EventStudentResult = {
    studentId: string
    studentName: string
    className: string
    totalPoints: number
    place: number
    placeFrom: number
    placeTo: number
    ratingPoints: number
}

export async function calculateStudentEventResults(
    eventId: string,
    contestFormat: 'individual' | 'family'
): Promise<EventStudentResult[]> {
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

export type StudentRatingRow = {
    studentId: string
    studentName: string
    className: string
    totalRating: number
}

export async function calculateStudentRating(
    contestFormat: 'individual' | 'family'
): Promise<StudentRatingRow[]> {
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
        .map(([studentId, v]) => ({
            studentId,
            studentName: v.studentName,
            className: v.className,
            totalRating: v.total,
        }))
        .sort((a, b) => b.totalRating - a.totalRating)
}

// ===== Аналитика =====

export type StageStat = {
    stageId: string
    stageTitle: string
    stageType: string
    plannedMax: number | null
    participantsWithPoints: number
    participantsTotal: number
    average: number
    median: number
    min: number
    max: number
    zeroCount: number
}

export type EventAnalytics = {
    format: 'team' | 'individual' | 'family'
    participantsTotal: number
    participantsWithPoints: number
    attendancePercent: number
    stageStats: StageStat[]
}

export async function calculateEventAnalytics(eventId: string): Promise<EventAnalytics | null> {
    const event = await prisma.event.findUnique({
        where: { id: eventId },
        include: { stages: { orderBy: { order: 'asc' } } },
    })
    if (!event) return null

    const isTeam = event.format === 'team'
    const resultsByStage = new Map<string, number[]>()
    const participantsSet = new Set<string>()
    const participantsWithPointsSet = new Set<string>()

    if (isTeam) {
        const teams = await prisma.team.findMany({ where: { eventId }, include: { results: true } })
        for (const t of teams) {
            participantsSet.add(t.id)
            for (const r of t.results) {
                if (r.stagePoints !== null) {
                    const arr = resultsByStage.get(r.stageId) ?? []
                    arr.push(r.stagePoints)
                    resultsByStage.set(r.stageId, arr)
                    if (r.stagePoints > 0) participantsWithPointsSet.add(t.id)
                }
            }
        }
    } else {
        const contestFormat = event.format as 'individual' | 'family'
        const students = await prisma.student.findMany({
            where: { results: { some: { stage: { eventId }, contestFormat } } },
            include: { results: { where: { stage: { eventId }, contestFormat } } },
        })
        for (const s of students) {
            participantsSet.add(s.id)
            for (const r of s.results) {
                if (r.stagePoints !== null) {
                    const arr = resultsByStage.get(r.stageId) ?? []
                    arr.push(r.stagePoints)
                    resultsByStage.set(r.stageId, arr)
                    if (r.stagePoints > 0) participantsWithPointsSet.add(s.id)
                }
            }
        }
    }

    const stageStats: StageStat[] = event.stages.map((stage) => {
        const points = (resultsByStage.get(stage.id) ?? []).sort((a, b) => a - b)
        const n = points.length
        const sum = points.reduce((s, p) => s + p, 0)
        const avg = n > 0 ? sum / n : 0
        const median =
            n === 0
                ? 0
                : n % 2 === 1
                    ? points[Math.floor(n / 2)]
                    : (points[n / 2 - 1] + points[n / 2]) / 2
        const min = n > 0 ? points[0] : 0
        const max = n > 0 ? points[n - 1] : 0
        const zeroCount = points.filter((p) => p === 0).length

        return {
            stageId: stage.id,
            stageTitle: stage.title,
            stageType: stage.type,
            plannedMax: stage.maxPoints,
            participantsWithPoints: n,
            participantsTotal: participantsSet.size,
            average: Math.round(avg * 100) / 100,
            median,
            min,
            max,
            zeroCount,
        }
    })

    const total = participantsSet.size
    const withPoints = participantsWithPointsSet.size
    const attendancePercent = total > 0 ? Math.round((withPoints / total) * 100) : 0

    return {
        format: event.format as 'team' | 'individual' | 'family',
        participantsTotal: total,
        participantsWithPoints: withPoints,
        attendancePercent,
        stageStats,
    }
}

export type EventSummaryRow = {
    eventId: string
    eventTitle: string
    format: string
    startsAt: Date
    participantsTotal: number
    participantsWithPoints: number
    attendancePercent: number
}

export async function calculateAllEventsSummary(): Promise<EventSummaryRow[]> {
    const events = await prisma.event.findMany({ orderBy: { startsAt: 'desc' } })
    const rows: EventSummaryRow[] = []
    for (const event of events) {
        const analytics = await calculateEventAnalytics(event.id)
        if (!analytics) continue
        rows.push({
            eventId: event.id,
            eventTitle: event.title,
            format: event.format,
            startsAt: event.startsAt,
            participantsTotal: analytics.participantsTotal,
            participantsWithPoints: analytics.participantsWithPoints,
            attendancePercent: analytics.attendancePercent,
        })
    }
    return rows
}

export type FormatAttendanceRow = {
    format: 'team' | 'individual' | 'family'
    eventsCount: number
    participantsTotal: number
    participantsWithPoints: number
    attendancePercent: number
}

export async function calculateAttendanceByFormat(): Promise<FormatAttendanceRow[]> {
    const formats: ('team' | 'individual' | 'family')[] = ['team', 'individual', 'family']
    const result: FormatAttendanceRow[] = []

    for (const format of formats) {
        const events = await prisma.event.findMany({
            where: { format },
            select: { id: true },
        })

        let totalParticipants = 0
        let totalWithPoints = 0

        for (const event of events) {
            const analytics = await calculateEventAnalytics(event.id)
            if (!analytics) continue
            totalParticipants += analytics.participantsTotal
            totalWithPoints += analytics.participantsWithPoints
        }

        const percent = totalParticipants > 0
            ? Math.round((totalWithPoints / totalParticipants) * 100)
            : 0

        result.push({
            format,
            eventsCount: events.length,
            participantsTotal: totalParticipants,
            participantsWithPoints: totalWithPoints,
            attendancePercent: percent,
        })
    }

    return result
}

export { prisma }