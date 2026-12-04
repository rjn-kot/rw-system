import Link from 'next/link'
import { prisma } from '@/lib/rating'
import { createStudent } from '../actions'

export const dynamic = 'force-dynamic'

export default async function NewStudentPage() {
    const classes = await prisma.class.findMany({
        include: { parallel: true },
        orderBy: [{ parallel: { name: 'asc' } }, { name: 'asc' }],
    })

    return (
        <main style={{ padding: 24, maxWidth: 600, margin: '0 auto' }}>
            <h1>Добавить ученика</h1>
            <form action={createStudent} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <label>
                    Фамилия
                    <input name="lastName" required style={{ display: 'block', width: '100%', padding: 8, marginTop: 4 }} />
                </label>
                <label>
                    Имя
                    <input name="firstName" required style={{ display: 'block', width: '100%', padding: 8, marginTop: 4 }} />
                </label>
                <label>
                    Класс
                    <select name="classId" required style={{ display: 'block', width: '100%', padding: 8, marginTop: 4 }}>
                        <option value="">— выберите —</option>
                        {classes.map((c) => (
                            <option key={c.id} value={c.id}>{c.parallel.name}{c.name}</option>
                        ))}
                    </select>
                </label>
                <div style={{ display: 'flex', gap: 12 }}>
                    <button type="submit" style={{ padding: '8px 16px' }}>Сохранить</button>
                    <Link href="/organizer/students" style={{ padding: '8px 16px', border: '1px solid #333', borderRadius: 6, textDecoration: 'none', color: 'inherit' }}>
                        Отмена
                    </Link>
                </div>
            </form>
        </main>
    )
}