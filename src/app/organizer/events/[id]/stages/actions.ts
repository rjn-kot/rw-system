'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/rating'

export async function updateStages(eventId: string, formData: FormData) {
    let i = 0
    while (formData.has(`stage_id_${i}`)) {
        const stageId = formData.get(`stage_id_${i}`) as string
        const title = (formData.get(`stage_title_${i}`) as string)?.trim()
        const type = formData.get(`stage_type_${i}`) as string
        const order = parseInt(formData.get(`stage_order_${i}`) as string, 10) || i + 1
        const maxRaw = formData.get(`stage_max_${i}`) as string
        const maxPoints = maxRaw ? parseInt(maxRaw, 10) : null

        if (title) {
            await prisma.stage.update({
                where: { id: stageId },
                data: {
                    title,
                    type: type as any,
                    order,
                    maxPoints: Number.isNaN(maxPoints as number) ? null : maxPoints,
                },
            })
        }
        i++
    }

    const newTitle = (formData.get('new_stage_title') as string)?.trim()
    if (newTitle) {
        const newType = formData.get('new_stage_type') as string
        const newOrder = parseInt(formData.get('new_stage_order') as string, 10) || 999
        const newMaxRaw = formData.get('new_stage_max') as string
        const newMax = newMaxRaw ? parseInt(newMaxRaw, 10) : null
        await prisma.stage.create({
            data: {
                eventId,
                title: newTitle,
                type: newType as any,
                order: newOrder,
                maxPoints: Number.isNaN(newMax as number) ? null : newMax,
            },
        })
    }

    revalidatePath(`/organizer/events/${eventId}`)
    redirect(`/organizer/events/${eventId}`)
}