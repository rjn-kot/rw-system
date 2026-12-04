'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/rating'

export async function addTeam(eventId: string, formData: FormData) {
    const classIds = formData.getAll('classIds') as string[]

    if (classIds.length === 0) {
        throw new Error('Выберите хотя бы один класс')
    }

    // Собираем название из классов: 1А+1Б
    const classes = await prisma.class.findMany({
        where: { id: { in: classIds } },
        include: { parallel: true },
    })
    // Сохраняем порядок, в котором классы пришли из формы
    const title = classIds
        .map((cid) => {
            const c = classes.find((x) => x.id === cid)
            return c ? `${c.parallel.name}${c.name}` : ''
        })
        .filter(Boolean)
        .join('+')

    if (!title) {
        throw new Error('Не удалось собрать название команды')
    }

    await prisma.team.create({
        data: {
            eventId,
            title,
            teamClasses: {
                create: classIds.map((classId) => ({ classId })),
            },
        },
    })

    revalidatePath(`/organizer/events/${eventId}`)
}

export async function deleteTeam(eventId: string, teamId: string, _formData?: FormData) {
    await prisma.team.delete({ where: { id: teamId } })
    revalidatePath(`/organizer/events/${eventId}`)
}

export async function addParticipant(eventId: string, formData: FormData) {
    const studentId = formData.get('studentId') as string
    if (!studentId) {
        throw new Error('Выберите ученика')
    }

    // Проверяем, что ученик ещё не добавлен в это мероприятие
    const existing = await prisma.studentResult.findFirst({
        where: { studentId, stage: { eventId } },
    })
    if (existing) {
        throw new Error('Этот ученик уже участвует в мероприятии')
    }

    // Создаём «пустые» результаты по всем этапам мероприятия,
    // чтобы ученик появился в таблице ввода результатов
    const stages = await prisma.stage.findMany({ where: { eventId } })
    const event = await prisma.event.findUnique({ where: { id: eventId } })
    if (!event) throw new Error('Мероприятие не найдено')

    await prisma.studentResult.createMany({
        data: stages.map((stage) => ({
            studentId,
            stageId: stage.id,
            contestFormat: event.format as 'individual' | 'family',
            stagePoints: null,
        })),
    })

    revalidatePath(`/organizer/events/${eventId}`)
}

export async function removeParticipant(eventId: string, studentId: string, _formData?: FormData) {
    await prisma.studentResult.deleteMany({
        where: { studentId, stage: { eventId } },
    })
    revalidatePath(`/organizer/events/${eventId}`)
}