'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/rating'

export async function saveTeamResults(eventId: string, formData: FormData) {
    const stages = await prisma.stage.findMany({ where: { eventId } })
    const maxByStage = new Map(stages.map((s) => [s.id, s.maxPoints]))

    const entries: { teamId: string; stageId: string; value: number | null }[] = []

    for (const [key, raw] of formData.entries()) {
        if (!key.startsWith('points_')) continue
        const [, teamId, stageId] = key.split('_')
        const str = String(raw).trim()
        if (str === '') {
            entries.push({ teamId, stageId, value: null })
            continue
        }
        const value = parseInt(str, 10)
        if (isNaN(value)) {
            throw new Error(`Некорректное значение: "${str}"`)
        }
        if (value < 0) {
            throw new Error('Баллы не могут быть отрицательными')
        }
        const max = maxByStage.get(stageId)
        if (max !== null && max !== undefined && value > max) {
            throw new Error(`Балл ${value} превышает максимум ${max} для этапа`)
        }
        entries.push({ teamId, stageId, value })
    }

    for (const e of entries) {
        await prisma.teamResult.upsert({
            where: { teamId_stageId: { teamId: e.teamId, stageId: e.stageId } },
            update: { stagePoints: e.value },
            create: { teamId: e.teamId, stageId: e.stageId, stagePoints: e.value },
        })
    }

    revalidatePath(`/organizer/events/${eventId}/results`)
}

export async function saveStudentResults(eventId: string, formData: FormData) {
    const stages = await prisma.stage.findMany({ where: { eventId } })
    const maxByStage = new Map(stages.map((s) => [s.id, s.maxPoints]))

    const entries: { studentId: string; stageId: string; value: number | null }[] = []

    for (const [key, raw] of formData.entries()) {
        if (!key.startsWith('points_')) continue
        const [, studentId, stageId] = key.split('_')
        const str = String(raw).trim()
        if (str === '') {
            entries.push({ studentId, stageId, value: null })
            continue
        }
        const value = parseInt(str, 10)
        if (isNaN(value)) {
            throw new Error(`Некорректное значение: "${str}"`)
        }
        if (value < 0) {
            throw new Error('Баллы не могут быть отрицательными')
        }
        const max = maxByStage.get(stageId)
        if (max !== null && max !== undefined && value > max) {
            throw new Error(`Балл ${value} превышает максимум ${max} для этапа`)
        }
        entries.push({ studentId, stageId, value })
    }

    const event = await prisma.event.findUnique({ where: { id: eventId } })
    if (!event) throw new Error('Мероприятие не найдено')

    for (const e of entries) {
        await prisma.studentResult.upsert({
            where: {
                studentId_stageId_contestFormat: {
                    studentId: e.studentId,
                    stageId: e.stageId,
                    contestFormat: event.format as 'individual' | 'family',
                },
            },
            update: { stagePoints: e.value },
            create: {
                studentId: e.studentId,
                stageId: e.stageId,
                contestFormat: event.format as 'individual' | 'family',
                stagePoints: e.value,
            },
        })
    }

    revalidatePath(`/organizer/events/${eventId}/results`)
}