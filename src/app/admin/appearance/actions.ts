'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { setBackground } from '@/lib/settings'

export async function updateBackground(formData: FormData) {
    const session = await auth()
    if (!session || (session.user as any).role !== 'admin') {
        throw new Error('Доступ запрещён')
    }

    const type = formData.get('type') as string // 'preset' | 'custom'

    if (type === 'preset') {
        const key = formData.get('background') as string
        if (!key) throw new Error('Выберите фон')
        await setBackground(key)
    }

    if (type === 'custom') {
        const file = formData.get('image') as File | null
        if (!file || file.size === 0) {
            throw new Error('Файл не выбран')
        }

        // Проверка размера (например, до 3 МБ)
        if (file.size > 3 * 1024 * 1024) {
            throw new Error('Файл слишком большой (максимум 3 МБ)')
        }

        const buffer = await file.arrayBuffer()
        const base64 = Buffer.from(buffer).toString('base64')
        const mimeType = file.type
        const dataUrl = `url("data:${mimeType};base64,${base64}")`

        await setBackground(dataUrl)
    }

    revalidatePath('/', 'layout')
    redirect('/admin/appearance')
}