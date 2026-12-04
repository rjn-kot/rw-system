import Link from 'next/link'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/rating'
import { addTeam, deleteTeam, addParticipant, removeParticipant } from './actions'

export default async function EventPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params

    const event = await prisma.event.findUnique({
        where: { id },
        include: {
            stages: { orderBy: { order: 'asc' } },
            teams: { include: { teamClasses: { include: { class: { include: { parallel: true } } } } } },
        },
    })
    if (!event) notFound()

    const classes = await prisma.class.findMany({
        include: { parallel: true },
        orderBy: [{ parallel: { name: 'asc' } }, { name: 'asc' }],
    })

    // Для индивидуального/семейного — список учеников, уже добавленных
    const participants =
        event.format === 'team'
            ? []
            : await prisma.student.findMany({
                where: { results: { some: { stage: { eventId: event.id } } } },
                include: { class: { include: { parallel: true } } },
                orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
            })

    const allStudents =
        event.format === 'team'
            ? []
            : await prisma.student.findMany({
                include: { class: { include: { parallel: true } } },
                orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
            })

    return (
        <main style={{ padding: 24, maxWidth: 1000, margin: '0 auto' }}>
            <p>
                <Link href="/organizer/events">← Все мероприятия</Link>
            </p>

            <h1>{event.title}</h1>
            <p style={{ color: '#555' }}>
                Формат: {formatLabel(event.format)} · Начало: {event.startsAt.toLocaleString('ru-RU')}
            </p>
            {event.description && <p>{event.description}</p>}

            <section style={{ marginTop: 32 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h2>Этапы</h2>
                    <Link href={`/organizer/events/${event.id}/stages`} style={{ fontSize: 14 }}>
                        Редактировать этапы
                    </Link>
                </div>
                {event.stages.length === 0 && <p>Нет этапов.</p>}
                {event.stages.length > 0 && (
                    <ol>
                        {event.stages.map((s) => (
                            <li key={s.id}>
                                {s.title} <span style={{ color: '#888', fontSize: 14 }}>({stageTypeLabel(s.type)})</span>
                            </li>
                        ))}
                    </ol>
                )}
            </section>

            {event.format === 'team' && (
                <section style={{ marginTop: 32 }}>
                    <h2>Команды</h2>
                    {event.teams.length === 0 && <p>Пока нет команд.</p>}
                    {event.teams.length > 0 && (
                        <ul>
                            {event.teams.map((t) => {
                                const removeAction = deleteTeam.bind(null, event.id, t.id)
                                return (
                                    <li key={t.id} style={{ marginBottom: 8 }}>
                                        <strong>{t.title}</strong>{' '}
                                        <span style={{ color: '#888', fontSize: 14 }}>
                                            ({t.teamClasses.map((tc) => `${tc.class.parallel.name}${tc.class.name}`).join(', ')})
                                        </span>{' '}
                                        <form action={removeAction} style={{ display: 'inline' }}>
                                            <button type="submit" style={{ color: 'red', background: 'none', border: 'none', cursor: 'pointer', fontSize: 13 }}>
                                                удалить
                                            </button>
                                        </form>
                                    </li>
                                )
                            })}
                        </ul>
                    )}

                    <h3 style={{ marginTop: 16 }}>Добавить команду</h3>
                    <form action={addTeam.bind(null, event.id)} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                        <select name="classIds" multiple required style={{ padding: 8, minHeight: 80 }}>
                            {classes.map((c) => (
                                <option key={c.id} value={c.id}>{c.parallel.name}{c.name}</option>
                            ))}
                        </select>
                        <button type="submit" style={{ padding: '8px 16px' }}>Добавить</button>
                    </form>
                    <p style={{ fontSize: 13, color: '#888' }}>
                        Удерживайте Ctrl, чтобы выбрать несколько классов. Название команды соберётся автоматически (например, 1А+1Б).
                    </p>
                </section>
            )}

            {event.format !== 'team' && (
                <section style={{ marginTop: 32 }}>
                    <h2>Участники</h2>
                    {participants.length === 0 && <p>Пока нет участников.</p>}
                    {participants.length > 0 && (
                        <ul>
                            {participants.map((s) => {
                                const removeAction = removeParticipant.bind(null, event.id, s.id)
                                return (
                                    <li key={s.id} style={{ marginBottom: 8 }}>
                                        {s.lastName} {s.firstName}{' '}
                                        <span style={{ color: '#888', fontSize: 14 }}>({s.class.parallel.name}{s.class.name})</span>{' '}
                                        <form action={removeAction} style={{ display: 'inline' }}>
                                            <button type="submit" style={{ color: 'red', background: 'none', border: 'none', cursor: 'pointer', fontSize: 13 }}>
                                                удалить
                                            </button>
                                        </form>
                                    </li>
                                )
                            })}
                        </ul>
                    )}

                    <h3 style={{ marginTop: 16 }}>Добавить участника</h3>
                    <form action={addParticipant.bind(null, event.id)} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <select name="studentId" required style={{ padding: 8 }}>
                            <option value="">— выберите ученика —</option>
                            {allStudents.map((s) => (
                                <option key={s.id} value={s.id}>{s.lastName} {s.firstName} ({s.class.parallel.name}{s.class.name})</option>
                            ))}
                        </select>
                        <button type="submit" style={{ padding: '8px 16px' }}>Добавить</button>
                    </form>
                </section>
            )}

            <section style={{ marginTop: 32, display: 'flex', gap: 12 }}>
                <Link
                    href={`/organizer/events/${event.id}/results`}
                    style={{ padding: '8px 16px', border: '1px solid #333', borderRadius: 6, textDecoration: 'none', color: 'inherit' }}
                >
                    Ввести результаты →
                </Link>
                <Link
                    href={`/organizer/events/${event.id}/analytics`}
                    style={{ padding: '8px 16px', border: '1px solid #333', borderRadius: 6, textDecoration: 'none', color: 'inherit' }}
                >
                    Аналитика →
                </Link>
            </section>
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

function stageTypeLabel(type: string): string {
    switch (type) {
        case 'qualifying': return 'отборочный'
        case 'blitz': return 'блиц'
        case 'rinel': return 'Rinel-Test'
        case 'station': return 'станция'
        case 'flashmob': return 'флешмоб'
        case 'elios': return 'элиос'
        case 'final_game': return 'финал'
        default: return type
    }
}