'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/rating'
import { auth } from '@/auth'

async function requireAdmin() {
    const session = await auth()
    const role = (session?.user as any)?.role
    if (!session || role !== 'admin') {
        throw new Error('Доступ запрещён: только для администратора')
    }
    return session
}

export async function createUser(formData: FormData) {
    await requireAdmin()

    const email = (formData.get('email') as string)?.trim().toLowerCase()
    const password = formData.get('password') as string
    const name = (formData.get('name') as string)?.trim() || null
    const role = formData.get('role') as 'admin' | 'organizer' | 'participant'

    if (!email || !password || !role) {
        throw new Error('Заполните email, пароль и роль')
    }
    if (password.length < 6) {
        throw new Error('Пароль должен быть не короче 6 символов')
    }

    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) {
        throw new Error('Пользователь с таким email уже существует')
    }

    const hash = await bcrypt.hash(password, 10)
    await prisma.user.create({
        data: { email, password: hash, name, role },
    })

    revalidatePath('/admin/users')
    redirect('/admin/users')
}

export async function updateUser(id: string, formData: FormData) {
    await requireAdmin()

    const email = (formData.get('email') as string)?.trim().toLowerCase()
    const name = (formData.get('name') as string)?.trim() || null
    const role = formData.get('role') as 'admin' | 'organizer' | 'participant'
    const newPassword = (formData.get('password') as string)?.trim()

    if (!email || !role) {
        throw new Error('Заполните email и роль')
    }

    const data: any = { email, name, role }
    if (newPassword) {
        if (newPassword.length < 6) {
            throw new Error('Пароль должен быть не короче 6 символов')
        }
        data.password = await bcrypt.hash(newPassword, 10)
    }

    await prisma.user.update({ where: { id }, data })

    revalidatePath('/admin/users')
    redirect('/admin/users')
}

export async function deleteUser(id: string) {
    const session = await requireAdmin()
    const currentUserId = (session.user as any)?.id

    if (id === currentUserId) {
        throw new Error('Нельзя удалить свою учётную запись')
    }

    const user = await prisma.user.findUnique({ where: { id } })
    if (!user) return

    if (user.role === 'admin') {
        const adminCount = await prisma.user.count({ where: { role: 'admin' } })
        if (adminCount <= 1) {
            throw new Error('Нельзя удалить последнего администратора')
        }
    }

    await prisma.user.delete({ where: { id } })
    revalidatePath('/admin/users')
}