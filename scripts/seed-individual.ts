import 'dotenv/config'
import { PrismaClient } from '../src/generated/prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

async function main() {
    // Классы 3А, 3Б, 4А — ученики 3–4 классов (индивидуальный конкурс)
    const parallel3 = await prisma.parallel.upsert({
        where: { name: '3' },
        update: {},
        create: { name: '3' },
    })
    const parallel4 = await prisma.parallel.upsert({
        where: { name: '4' },
        update: {},
        create: { name: '4' },
    })

    const class3A = await prisma.class.upsert({
        where: { name_parallelId: { name: 'А', parallelId: parallel3.id } },
        update: {},
        create: { name: 'А', parallelId: parallel3.id },
    })
    const class3B = await prisma.class.upsert({
        where: { name_parallelId: { name: 'Б', parallelId: parallel3.id } },
        update: {},
        create: { name: 'Б', parallelId: parallel3.id },
    })
    const class4A = await prisma.class.upsert({
        where: { name_parallelId: { name: 'А', parallelId: parallel4.id } },
        update: {},
        create: { name: 'А', parallelId: parallel4.id },
    })

    // Ученики
    const studentsData = [
        { firstName: 'Алексей', lastName: 'Соколов', classId: class3A.id },
        { firstName: 'Дарья', lastName: 'Лебедева', classId: class3A.id },
        { firstName: 'Максим', lastName: 'Орлов', classId: class3B.id },
        { firstName: 'Софья', lastName: 'Зайцева', classId: class3B.id },
        { firstName: 'Артём', lastName: 'Павлов', classId: class4A.id },
        { firstName: 'Виктория', lastName: 'Семёнова', classId: class4A.id },
    ]

    const students: Record<string, { id: string; firstName: string; lastName: string }> = {}
    for (const s of studentsData) {
        const created = await prisma.student.create({ data: s })
        students[s.lastName] = { id: created.id, firstName: s.firstName, lastName: s.lastName }
    }

    // Мероприятие индивидуального формата
    const event = await prisma.event.create({
        data: {
            title: 'Читай и Побеждай — ноябрь (индивидуальный)',
            description: 'Демо индивидуального конкурса',
            format: 'individual',
            startsAt: new Date('2026-11-15T10:00:00'),
            endsAt: new Date('2026-11-15T14:00:00'),
        },
    })

    // Этапы: отборочный → блиц → Rinel → финал
    const stageDefs = [
        { title: 'Отборочный тур', type: 'qualifying' as const, order: 1 },
        { title: 'Блиц-опрос', type: 'blitz' as const, order: 2 },
        { title: 'Rinel-Test', type: 'rinel' as const, order: 3 },
        { title: 'Финал', type: 'final_game' as const, order: 4 },
    ]

    const stages: Record<string, { id: string }> = {}
    for (const def of stageDefs) {
        const stage = await prisma.stage.create({
            data: { eventId: event.id, title: def.title, type: def.type, order: def.order },
        })
        stages[def.title] = stage
    }

    // Результаты учеников по этапам (stagePoints)
    // Отборочный — сохраняем, но в зачёт места идёт сумма всех туров (по вашему правилу)
    const resultsByStudent: Record<string, Record<string, number>> = {
        'Соколов': { 'Отборочный тур': 20, 'Блиц-опрос': 15, 'Rinel-Test': 18, 'Финал': 10 },
        'Лебедева': { 'Отборочный тур': 22, 'Блиц-опрос': 14, 'Rinel-Test': 16, 'Финал': 8 },
        'Орлов': { 'Отборочный тур': 18, 'Блиц-опрос': 12, 'Rinel-Test': 14, 'Финал': 6 },
        'Зайцева': { 'Отборочный тур': 19, 'Блиц-опрос': 11, 'Rinel-Test': 13, 'Финал': 4 },
        'Павлов': { 'Отборочный тур': 17, 'Блиц-опрос': 10, 'Rinel-Test': 12, 'Финал': 2 },
        'Семёнова': { 'Отборочный тур': 16, 'Блиц-опрос': 9, 'Rinel-Test': 11, 'Финал': 1 },
    }

    for (const [lastName, byStage] of Object.entries(resultsByStudent)) {
        const student = students[lastName]
        for (const [stageTitle, points] of Object.entries(byStage)) {
            await prisma.studentResult.create({
                data: {
                    studentId: student.id,
                    stageId: stages[stageTitle].id,
                    contestFormat: 'individual',
                    stagePoints: points,
                },
            })
        }
    }

    console.log('Индивидуальное мероприятие создано. Event ID:', event.id)
}

main()
    .then(() => prisma.$disconnect())
    .catch((e) => { console.error(e); prisma.$disconnect(); process.exit(1) })