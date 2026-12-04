import Link from 'next/link'
import { notFound } from 'next/navigation'
import { prisma, calculateEventResults, calculateStudentEventResults } from '@/lib/rating'
import { saveTeamResults, saveStudentResults } from './actions'

export default async function ResultsPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params

    const event = await prisma.event.findUnique({
        where: { id },
        include: {
            stages: { orderBy: { order: 'asc' } },
            teams: {
                include: {
                    teamClasses: { include: { class: { include: { parallel: true } } } },
                    results: true,
                },
                orderBy: { title: 'asc' },
            },
        },
    })
    if (!event) notFound()

    if (event.format === 'team') {
        return <TeamResults event={event} />
    }
    return <StudentResults eventId={event.id} />
}

// ===== Командный формат =====

async function TeamResults({
    event,
}: {
    event: NonNullable<Awaited<ReturnType<typeof prisma.event.findUnique>>> & {
        stages: { id: string; title: string; order: number; type: string; maxPoints: number | null }[]
        teams: {
            id: string
            title: string
            teamClasses: { class: { name: string; parallel: { name: string } } }[]
            results: { stageId: string; stagePoints: number | null }[]
        }[]
    }
}) {
    const saveAction = saveTeamResults.bind(null, event.id)
    const totals = await calculateEventResults(event.id)

    const pointsMap = new Map<string, number | null>()
    for (const t of event.teams) {
        for (const r of t.results) {
            pointsMap.set(`${t.id}_${r.stageId}`, r.stagePoints)
        }
    }

    return (
        <main style={{ padding: 24, maxWidth: 1200, margin: '0 auto' }}>
            <p><Link href={`/organizer/events/${event.id}`}>← К мероприятию</Link></p>
            <h1>Результаты: {event.title}</h1>

            <form action={saveAction}>
                <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 16 }}>
                    <thead>
                        <tr style={{ borderBottom: '2px solid #333', textAlign: 'left' }}>
                            <th style={{ padding: 8 }}>Команда</th>
                            {event.stages.map((s) => (
                                <th key={s.id} style={{ padding: 8 }}>
                                    {s.title}
                                    {s.maxPoints !== null && (
                                        <div style={{ fontSize: 11, color: '#888', fontWeight: 'normal' }}>
                                            макс. {s.maxPoints}
                                        </div>
                                    )}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {event.teams.map((t) => (
                            <tr key={t.id} style={{ borderBottom: '1px solid #ddd' }}>
                                <td style={{ padding: 8, fontWeight: 'bold' }}>{t.title}</td>
                                {event.stages.map((s) => (
                                    <td key={s.id} style={{ padding: 4 }}>
                                        <input
                                            type="number"
                                            name={`points_${t.id}_${s.id}`}
                                            defaultValue={pointsMap.get(`${t.id}_${s.id}`) ?? ''}
                                            min={0}
                                            max={s.maxPoints ?? undefined}
                                            placeholder={s.maxPoints !== null ? `0–${s.maxPoints}` : '0'}
                                            style={{ width: 80, padding: 6 }}
                                        />
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
                <div style={{ marginTop: 16 }}>
                    <button type="submit" style={{ padding: '8px 16px' }}>Сохранить всё</button>
                </div>
            </form>

            <section style={{ marginTop: 32 }}>
                <h2>Итоги</h2>
                {totals.length === 0 && <p>Пока нет данных.</p>}
                {totals.length > 0 && (
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ borderBottom: '2px solid #333', textAlign: 'left' }}>
                                <th style={{ padding: 8 }}>Место</th>
                                <th style={{ padding: 8 }}>Команда</th>
                                <th style={{ padding: 8, textAlign: 'right' }}>Сумма баллов</th>
                                <th style={{ padding: 8, textAlign: 'right' }}>Баллы в рейтинг</th>
                            </tr>
                        </thead>
                        <tbody>
                            {totals.map((t) => (
                                <tr key={t.teamId} style={{ borderBottom: '1px solid #ddd' }}>
                                    <td style={{ padding: 8 }}>{t.place}</td>
                                    <td style={{ padding: 8 }}>{t.teamTitle}</td>
                                    <td style={{ padding: 8, textAlign: 'right' }}>{t.totalPoints}</td>
                                    <td style={{ padding: 8, textAlign: 'right' }}>{t.ratingPoints}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </section>
        </main>
    )
}

// ===== Индивидуальный / семейный =====

async function StudentResults({ eventId }: { eventId: string }) {
    const event = await prisma.event.findUnique({
        where: { id: eventId },
        include: {
            stages: { orderBy: { order: 'asc' } },
        },
    })
    if (!event) return null

    const contestFormat = event.format as 'individual' | 'family'

    const students = await prisma.student.findMany({
        where: { results: { some: { stage: { eventId }, contestFormat } } },
        include: {
            class: { include: { parallel: true } },
            results: { where: { stage: { eventId }, contestFormat } },
        },
        orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
    })

    const totals = await calculateStudentEventResults(eventId, contestFormat)
    const saveAction = saveStudentResults.bind(null, eventId)

    const pointsMap = new Map<string, number | null>()
    for (const s of students) {
        for (const r of s.results) {
            pointsMap.set(`${s.id}_${r.stageId}`, r.stagePoints)
        }
    }

    return (
        <main style={{ padding: 24, maxWidth: 1200, margin: '0 auto' }}>
            <p><Link href={`/organizer/events/${event.id}`}>← К мероприятию</Link></p>
            <h1>Результаты: {event.title}</h1>

            {students.length === 0 && (
                <p>
                    Пока нет участников. Добавьте их на{' '}
                    <Link href={`/organizer/events/${event.id}`}>странице мероприятия</Link>.
                </p>
            )}

            {students.length > 0 && (
                <form action={saveAction}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 16 }}>
                        <thead>
                            <tr style={{ borderBottom: '2px solid #333', textAlign: 'left' }}>
                                <th style={{ padding: 8 }}>Ученик</th>
                                {event.stages.map((s) => (
                                    <th key={s.id} style={{ padding: 8 }}>
                                        {s.title}
                                        {s.maxPoints !== null && (
                                            <div style={{ fontSize: 11, color: '#888', fontWeight: 'normal' }}>
                                                макс. {s.maxPoints}
                                            </div>
                                        )}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {students.map((s) => (
                                <tr key={s.id} style={{ borderBottom: '1px solid #ddd' }}>
                                    <td style={{ padding: 8, fontWeight: 'bold' }}>
                                        {s.lastName} {s.firstName}{' '}
                                        <span style={{ color: '#888', fontSize: 12 }}>
                                            ({s.class.parallel.name}{s.class.name})
                                        </span>
                                    </td>
                                    {event.stages.map((st) => (
                                        <td key={st.id} style={{ padding: 4 }}>
                                            <input
                                                type="number"
                                                name={`points_${s.id}_${st.id}`}
                                                defaultValue={pointsMap.get(`${s.id}_${st.id}`) ?? ''}
                                                min={0}
                                                max={st.maxPoints ?? undefined}
                                                placeholder={st.maxPoints !== null ? `0–${st.maxPoints}` : '0'}
                                                style={{ width: 80, padding: 6 }}
                                            />
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    <div style={{ marginTop: 16 }}>
                        <button type="submit" style={{ padding: '8px 16px' }}>Сохранить всё</button>
                    </div>
                </form>
            )}

            {totals.length > 0 && (
                <section style={{ marginTop: 32 }}>
                    <h2>Итоги</h2>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ borderBottom: '2px solid #333', textAlign: 'left' }}>
                                <th style={{ padding: 8 }}>Место</th>
                                <th style={{ padding: 8 }}>Ученик</th>
                                <th style={{ padding: 8 }}>Класс</th>
                                <th style={{ padding: 8, textAlign: 'right' }}>Сумма баллов</th>
                                <th style={{ padding: 8, textAlign: 'right' }}>Баллы в рейтинг</th>
                            </tr>
                        </thead>
                        <tbody>
                            {totals.map((t) => (
                                <tr key={t.studentId} style={{ borderBottom: '1px solid #ddd' }}>
                                    <td style={{ padding: 8 }}>{t.place}</td>
                                    <td style={{ padding: 8 }}>{t.studentName}</td>
                                    <td style={{ padding: 8 }}>{t.className}</td>
                                    <td style={{ padding: 8, textAlign: 'right' }}>{t.totalPoints}</td>
                                    <td style={{ padding: 8, textAlign: 'right' }}>{t.ratingPoints}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </section>
            )}
        </main>
    )
}