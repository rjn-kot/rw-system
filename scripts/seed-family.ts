import 'dotenv/config'
import { PrismaClient } from '../src/generated/prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

async function main() {
    // Семейный конкурс — для 3–4 классов. Возьмём существующих учеников 3–4 классов.
    const parallel3 = await prisma.parallel.findUnique({ where: { name: '3' } })
    const parallel4 = await prisma.parallel.findUnique({ where: { name: '4' } })
    if (!parallel3 || !parallel4) {
        console.log('Сначала запустите seed-individual.ts (нужны классы 3 и 4)')
        return
    }

    const class3A = await prisma.class.findUnique({
        where: { name_parallelId: { name: 'А', parallelId: parallel3.id } },
        include: { students: true },
    })
    const class4A = await prisma.class.findUnique({
        where: { name_parallelId: { name: 'А', parallelId: parallel4.id } },
        include: { students: true },
    })
    if (!class3A || !class4A) {
        console.log('Нет классов 3А / 4А. Запустите seed-individual.ts')
        return
    }

    // Берём по одному ученику из 3А и 4А как «ребёнка» в семейной паре
    const child1 = class3A.students[0]
    const child2 = class4A.students[0]
    if (!child1 || !child2) {
        console.log('Нет учеников в классах. Запустите seed-individual.ts')
        return
    }

    const event = await prisma.event.create({
        data: {
            title: 'Читай и Побеждай — октябрь (семейный)',
            description: 'Демо семейного конкурса',
            format: 'family',
            startsAt: new Date('2026-10-20T10:00:00'),
            endsAt: new Date('2026-10-20T13:00:00'),
        },
    })

    const stageDefs = [
        { title: 'Блиц-опрос', type: 'blitz' as const, order: 1 },
        { title: 'Элиос', type: 'elios' as const, order: 2 },
        { title: 'Финал («Своя игра»)', type: 'final_game' as const, order: 3 },
    ]

    const stages: Record<string, { id: string }> = {}
    for (const def of stageDefs) {
        const stage = await prisma.stage.create({
            data: { eventId: event.id, title: def.title, type: def.type, order: def.order },
        })
        stages[def.title] = stage
    }

    // Результаты двух семейных пар (ребёнок — из 3А и 4А)
    const resultsByStudent: Record<string, Record<string, number>> = {
        [child1.id]: { 'Блиц-опрос': 12, 'Элиос': 10, 'Финал («Своя игра»)': 8 },
        [child2.id]: { 'Блиц-опрос': 10, 'Элиос': 12, 'Финал («Своя игра»)': 6 },
    }

    for (const [studentId, byStage] of Object.entries(resultsByStudent)) {
        for (const [stageTitle, points] of Object.entries(byStage)) {
            await prisma.studentResult.create({
                data: {
                    studentId,
                    stageId: stages[stageTitle].id,
                    contestFormat: 'family',
                    stagePoints: points,
                },
            })
        }
    }

    console.log('Семейное мероприятие создано. Event ID:', event.id)
}

main()
    .then(() => prisma.$disconnect())
    .catch((e) => { console.error(e); prisma.$disconnect(); process.exit(1) })