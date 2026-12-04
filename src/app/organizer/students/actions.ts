'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/rating'

export async function createStudent(formData: FormData) {
    const firstName = (formData.get('firstName') as string)?.trim()
    const lastName = (formData.get('lastName') as string)?.trim()
    const classId = formData.get('classId') as string

    if (!firstName || !lastName || !classId) {
        throw new Error('Заполните все поля')
    }

    await prisma.student.create({ data: { firstName, lastName, classId } })
    revalidatePath('/organizer/students')
    redirect('/organizer/students')
}

export async function updateStudent(id: string, formData: FormData) {
    const firstName = (formData.get('firstName') as string)?.trim()
    const lastName = (formData.get('lastName') as string)?.trim()
    const classId = formData.get('classId') as string

    if (!firstName || !lastName || !classId) {
        throw new Error('Заполните все поля')
    }

    await prisma.student.update({ where: { id }, data: { firstName, lastName, classId } })
    revalidatePath('/organizer/students')
    redirect('/organizer/students')
}

export async function deleteStudent(id: string) {
    await prisma.student.delete({ where: { id } })
    revalidatePath('/organizer/students')
}