import Link from 'next/link'
import { prisma } from '@/lib/rating'
import { deleteStudent } from './actions'

export const dynamic = 'force-dynamic'

export default async function StudentsPage() {
    const students = await prisma.student.findMany({
        include: { class: { include: { parallel: true } } },
        orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
    })

    return (
        <main style={{ padding: 24, maxWidth: 1000, margin: '0 auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h1>Ученики</h1>
                <Link
                    href="/organizer/students/new"
                    style={{ padding: '8px 16px', border: '1px solid #333', borderRadius: 6, textDecoration: 'none', color: 'inherit' }}
                >
                    + Добавить ученика
                </Link>
            </div>

            {students.length === 0 && <p style={{ marginTop: 16 }}>Пока нет учеников.</p>}

            {students.length > 0 && (
                <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 16 }}>
                    <thead>
                        <tr style={{ borderBottom: '2px solid #333', textAlign: 'left' }}>
                            <th style={{ padding: 8 }}>Фамилия</th>
                            <th style={{ padding: 8 }}>Имя</th>
                            <th style={{ padding: 8 }}>Класс</th>
                            <th style={{ padding: 8, width: 220 }}>Действия</th>
                        </tr>
                    </thead>
                    <tbody>
                        {students.map((s) => {
                            const removeAction = deleteStudent.bind(null, s.id)
                            return (
                                <tr key={s.id} style={{ borderBottom: '1px solid #ddd' }}>
                                    <td style={{ padding: 8 }}>{s.lastName}</td>
                                    <td style={{ padding: 8 }}>{s.firstName}</td>
                                    <td style={{ padding: 8 }}>{s.class.parallel.name}{s.class.name}</td>
                                    <td style={{ padding: 8 }}>
                                        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                                            <Link href={`/organizer/students/${s.id}/edit`} style={{ fontSize: 14 }}>
                                                Редактировать
                                            </Link>
                                            <form action={removeAction} style={{ margin: 0 }}>
                                                <button
                                                    type="submit"
                                                    style={{ fontSize: 14, color: 'red', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                                                >
                                                    Удалить
                                                </button>
                                            </form>
                                        </div>
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            )}

            <p style={{ marginTop: 24 }}>
                <Link href="/organizer">← Назад в панель организатора</Link>
            </p>
        </main>
    )
}