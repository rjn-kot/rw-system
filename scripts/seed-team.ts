import 'dotenv/config'
import { PrismaClient } from '../src/generated/prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

async function main() {
    // 1. Параллель и классы
    const parallel = await prisma.parallel.upsert({
        where: { name: '1' },
        update: {},
        create: { name: '1' },
    })

    const classNames = ['А', 'Б', 'В', 'Г']
    const classes: Record<string, { id: string; name: string }> = {}
    for (const name of classNames) {
        const cls = await prisma.class.upsert({
            where: { name_parallelId: { name, parallelId: parallel.id } },
            update: {},
            create: { name, parallelId: parallel.id },
        })
        classes[name] = cls
    }

    // 2. Ученики
    const studentsData = [
        { firstName: 'Иван', lastName: 'Петров', className: 'А' },
        { firstName: 'Анна', lastName: 'Сидорова', className: 'А' },
        { firstName: 'Пётр', lastName: 'Иванов', className: 'Б' },
        { firstName: 'Мария', lastName: 'Козлова', className: 'Б' },
        { firstName: 'Олег', lastName: 'Смирнов', className: 'В' },
        { firstName: 'Елена', lastName: 'Волкова', className: 'В' },
        { firstName: 'Дмитрий', lastName: 'Морозов', className: 'Г' },
        { firstName: 'Ольга', lastName: 'Новикова', className: 'Г' },
    ]

    for (const s of studentsData) {
        await prisma.student.create({
            data: {
                firstName: s.firstName,
                lastName: s.lastName,
                classId: classes[s.className].id,
            },
        })
    }

    // 3. Мероприятие командного формата
    const event = await prisma.event.create({
        data: {
            title: 'Читай и Побеждай — декабрь (командный)',
            description: 'Демо-мероприятие для проверки рейтинга классов',
            format: 'team',
            startsAt: new Date('2026-12-10T10:00:00'),
            endsAt: new Date('2026-12-10T15:00:00'),
        },
    })

    // 4. Этапы: 5 станций + флешмоб
    const stageDefs = [
        { title: 'Читательская', type: 'station' as const, order: 1 },
        { title: 'Естественно-научная', type: 'station' as const, order: 2 },
        { title: 'Финансовая', type: 'station' as const, order: 3 },
        { title: 'Математическая', type: 'station' as const, order: 4 },
        { title: 'Креативное мышление', type: 'station' as const, order: 5 },
        { title: 'Флешмоб', type: 'flashmob' as const, order: 6 },
    ]

    const stages: Record<string, { id: string; title: string }> = {}
    for (const def of stageDefs) {
        const stage = await prisma.stage.create({
            data: {
                eventId: event.id,
                title: def.title,
                type: def.type,
                order: def.order,
            },
        })
        stages[def.title] = stage
    }

    // 5. Команды: 1А+1Б (два класса), 1В, 1Г
    const teamDefs = [
        { title: '1А+1Б', classNames: ['А', 'Б'] },
        { title: '1В', classNames: ['В'] },
        { title: '1Г', classNames: ['Г'] },
    ]

    const teams: Record<string, { id: string; title: string }> = {}
    for (const t of teamDefs) {
        const team = await prisma.team.create({
            data: {
                eventId: event.id,
                title: t.title,
                teamClasses: {
                    create: t.classNames.map((cn) => ({ classId: classes[cn].id })),
                },
            },
        })
        teams[t.title] = team
    }

    // 6. Результаты по станциям и флешмобу (только stagePoints)
    const pointsByTeam: Record<string, number[]> = {
        '1А+1Б': [10, 9, 8, 9, 10, 6],  // 52
        '1В': [10, 9, 8, 9, 10, 6],  // 52 — тоже
        '1Г': [6, 8, 6, 7, 6, 3],    // 36
    }

    const stageTitles = stageDefs.map((s) => s.title)

    for (const [teamTitle, pointsArr] of Object.entries(pointsByTeam)) {
        const team = teams[teamTitle]
        for (let i = 0; i < stageTitles.length; i++) {
            const stage = stages[stageTitles[i]]
            await prisma.teamResult.create({
                data: {
                    teamId: team.id,
                    stageId: stage.id,
                    stagePoints: pointsArr[i],
                },
            })
        }
    }

    console.log('Демо-данные созданы. Event ID:', event.id)
}

main()
    .then(() => prisma.$disconnect())
    .catch((e) => { console.error(e); prisma.$disconnect(); process.exit(1) })