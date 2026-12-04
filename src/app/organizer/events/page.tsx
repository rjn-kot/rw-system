import Link from 'next/link'
import { prisma } from '@/lib/rating'
import { deleteEvent } from './actions'

export const dynamic = 'force-dynamic'

export default async function EventsPage() {
    const events = await prisma.event.findMany({
        include: { stages: true, _count: { select: { teams: true } } },
        orderBy: { startsAt: 'desc' },
    })

    return (
        <main style={{ padding: 24, maxWidth: 1000, margin: '0 auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h1>Мероприятия</h1>
                <Link
                    href="/organizer/events/new"
                    style={{ padding: '8px 16px', border: '1px solid #333', borderRadius: 6, textDecoration: 'none', color: 'inherit' }}
                >
                    + Создать мероприятие
                </Link>
            </div>

            {events.length === 0 && <p style={{ marginTop: 16 }}>Пока нет мероприятий.</p>}

            {events.length > 0 && (
                <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 16 }}>
                    <thead>
                        <tr style={{ borderBottom: '2px solid #333', textAlign: 'left' }}>
                            <th style={{ padding: 8 }}>Название</th>
                            <th style={{ padding: 8 }}>Формат</th>
                            <th style={{ padding: 8 }}>Дата начала</th>
                            <th style={{ padding: 8 }}>Этапов</th>
                            <th style={{ padding: 8 }}>Команд</th>
                            <th style={{ padding: 8, width: 160 }}>Действия</th>
                        </tr>
                    </thead>
                    <tbody>
                        {events.map((e) => {
                            const removeAction = deleteEvent.bind(null, e.id)
                            return (
                                <tr key={e.id} style={{ borderBottom: '1px solid #ddd' }}>
                                    <td style={{ padding: 8 }}>{e.title}</td>
                                    <td style={{ padding: 8 }}>{formatLabel(e.format)}</td>
                                    <td style={{ padding: 8 }}>{e.startsAt.toLocaleDateString('ru-RU')}</td>
                                    <td style={{ padding: 8 }}>{e.stages.length}</td>
                                    <td style={{ padding: 8 }}>{e.format === 'team' ? e._count.teams : '—'}</td>
                                    <td style={{ padding: 8 }}>
                                        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                                            <Link href={`/organizer/events/${e.id}`} style={{ fontSize: 14 }}>
                                                Открыть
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

function formatLabel(format: string): string {
    switch (format) {
        case 'individual': return 'Индивидуальный'
        case 'team': return 'Командный'
        case 'family': return 'Семейный'
        default: return format
    }
}