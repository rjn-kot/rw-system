'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/rating'

export async function createEvent(formData: FormData) {
    const title = (formData.get('title') as string)?.trim()
    const description = (formData.get('description') as string)?.trim() || null
    const format = formData.get('format') as 'individual' | 'team' | 'family'
    const startsAtRaw = formData.get('startsAt') as string

    if (!title || !format || !startsAtRaw) {
        throw new Error('Заполните обязательные поля: название, формат, дата начала')
    }

    const stages: { title: string; type: string; order: number; maxPoints: number | null }[] = []
    let i = 0
    while (formData.has(`stage_title_${i}`)) {
        const stageTitle = (formData.get(`stage_title_${i}`) as string)?.trim()
        const stageType = formData.get(`stage_type_${i}`) as string
        const stageOrder = parseInt(formData.get(`stage_order_${i}`) as string, 10) || i + 1
        const stageMaxRaw = formData.get(`stage_max_${i}`) as string
        const stageMax = stageMaxRaw ? parseInt(stageMaxRaw, 10) : null
        if (stageTitle) {
            stages.push({
                title: stageTitle,
                type: stageType,
                order: stageOrder,
                maxPoints: Number.isNaN(stageMax as number) ? null : stageMax,
            })
        }
        i++
    }

    const event = await prisma.event.create({
        data: {
            title,
            description,
            format,
            startsAt: new Date(startsAtRaw),
            stages: {
                create: stages.map((s) => ({
                    title: s.title,
                    type: s.type as any,
                    order: s.order,
                    maxPoints: s.maxPoints,
                })),
            },
        },
    })

    revalidatePath('/organizer/events')
    redirect(`/organizer/events/${event.id}`)
}

export async function deleteEvent(id: string, _formData?: FormData) {
    await prisma.event.delete({ where: { id } })
    revalidatePath('/organizer/events')
}