import Link from 'next/link'
import {
    prisma,
    calculateEventAnalytics,
    calculateAllEventsSummary,
    calculateAttendanceByFormat,
} from '@/lib/rating'

export const dynamic = 'force-dynamic'

const FORMAT_LABELS: Record<string, string> = {
    team: 'Командный',
    individual: 'Индивидуальный',
    family: 'Семейный',
}

const FORMAT_COLORS: Record<string, string> = {
    team: '#3498db',
    individual: '#9b59b6',
    family: '#e67e22',
}

function attendanceColor(percent: number): string {
    if (percent >= 80) return '#27ae60'
    if (percent >= 50) return '#f39c12'
    return '#e74c3c'
}

const cardStyle: React.CSSProperties = {
    background: '#fff',
    border: '1px solid #eee',
    borderRadius: 12,
    padding: 20,
    boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
}

const bigNumberStyle: React.CSSProperties = {
    fontSize: 36,
    fontWeight: 'bold',
    lineHeight: 1.1,
    margin: 0,
}

const labelStyle: React.CSSProperties = {
    fontSize: 13,
    color: '#888',
    margin: 0,
    marginTop: 4,
}

export default async function ReportsAnalyticsPage() {
    const summary = await calculateAllEventsSummary()
    const byFormat = await calculateAttendanceByFormat()

    const events = await prisma.event.findMany({ orderBy: { startsAt: 'desc' } })
    const perEvent = await Promise.all(
        events.map(async (event) => {
            const analytics = await calculateEventAnalytics(event.id)
            if (!analytics) return null
            const interpreted = analytics.stageStats
                .map((s) => {
                    const baseMax = s.plannedMax ?? s.max
                    const percentOfMax = baseMax > 0 ? Math.round((s.average / baseMax) * 100) : 0
                    const zeroShare =
                        s.participantsTotal > 0
                            ? Math.round((s.zeroCount / s.participantsTotal) * 100)
                            : 0
                    let verdict: string
                    let color: string
                    if (percentOfMax < 50) {
                        verdict = '🔴 трудный'
                        color = '#e74c3c'
                    } else if (percentOfMax < 70) {
                        verdict = '⚠️ требует внимания'
                        color = '#f39c12'
                    } else {
                        verdict = '✅ норма'
                        color = '#27ae60'
                    }
                    return { ...s, percentOfMax, zeroShare, verdict, color }
                })
                .sort((a, b) => a.percentOfMax - b.percentOfMax)
            return { event, analytics, interpreted }
        })
    )

    const validPerEvent = perEvent.filter((x): x is NonNullable<typeof x> => x !== null)

    const allStages = validPerEvent.flatMap((p) =>
        p.analytics.stageStats.map((s) => ({
            eventTitle: p.event.title,
            ...s,
        }))
    )
    const maxAvg = Math.max(...allStages.map((s) => s.average), 1)

    const totalEvents = byFormat.reduce((s, f) => s + f.eventsCount, 0)
    const totalParticipants = byFormat.reduce((s, f) => s + f.participantsTotal, 0)
    const totalWithPoints = byFormat.reduce((s, f) => s + f.participantsWithPoints, 0)
    const overallPercent = totalParticipants > 0
        ? Math.round((totalWithPoints / totalParticipants) * 100)
        : 0

    return (
        <main style={{ padding: 24, maxWidth: 1100, margin: '0 auto', background: '#fafafa' }}>
            <p><Link href="/organizer/reports">← К отчётам</Link></p>
            <h1 style={{ marginBottom: 4 }}>Сводная аналитика</h1>
            <p style={{ color: '#888', marginTop: 0 }}>Общая картина по всем мероприятиям</p>

            <div style={{ marginTop: 12, marginBottom: 24 }}>
                <a
                    href="/api/export/analytics?all=1"
                    style={{ padding: '8px 16px', border: '1px solid #333', borderRadius: 6, textDecoration: 'none', color: 'inherit', fontSize: 14, background: '#fff' }}
                >
                    Скачать сводную аналитику (.xlsx)
                </a>
            </div>

            {/* Верхний ряд: 4 карточки */}
            <section style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
                <div style={cardStyle}>
                    <p style={bigNumberStyle}>{totalEvents}</p>
                    <p style={labelStyle}>мероприятий</p>
                </div>
                <div style={cardStyle}>
                    <p style={bigNumberStyle}>{totalParticipants}</p>
                    <p style={labelStyle}>участников заявлено</p>
                </div>
                <div style={cardStyle}>
                    <p style={{ ...bigNumberStyle, color: '#3498db' }}>{totalWithPoints}</p>
                    <p style={labelStyle}>участвовали (с баллами)</p>
                </div>
                <div style={cardStyle}>
                    <p style={{ ...bigNumberStyle, color: attendanceColor(overallPercent) }}>
                        {overallPercent}%
                    </p>
                    <p style={labelStyle}>средняя посещаемость</p>
                </div>
            </section>

            {/* Карточки по типам */}
            <section style={{ marginTop: 32 }}>
                <h2 style={{ marginBottom: 12 }}>По типам мероприятий</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
                    {byFormat.map((f) => (
                        <div key={f.format} style={{ ...cardStyle, borderTop: `4px solid ${FORMAT_COLORS[f.format]}` }}>
                            <p style={{ fontSize: 15, fontWeight: 'bold', margin: 0, color: FORMAT_COLORS[f.format] }}>
                                {FORMAT_LABELS[f.format]}
                            </p>
                            <p style={{ ...bigNumberStyle, marginTop: 12 }}>{f.participantsTotal}</p>
                            <p style={labelStyle}>участников · {f.eventsCount} мероприятий</p>
                            <div style={{ marginTop: 12 }}>
                                <div style={{ height: 8, background: '#eee', borderRadius: 4, overflow: 'hidden' }}>
                                    <div
                                        style={{
                                            height: '100%',
                                            width: `${f.attendancePercent}%`,
                                            background: FORMAT_COLORS[f.format],
                                        }}
                                    />
                                </div>
                                <p style={{ fontSize: 12, color: '#888', margin: '4px 0 0' }}>
                                    Посещаемость: {f.participantsWithPoints}/{f.participantsTotal} · {f.attendancePercent}%
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* Посещаемость по мероприятиям */}
            {summary.length > 0 && (
                <section style={{ marginTop: 32 }}>
                    <h2 style={{ marginBottom: 12 }}>Посещаемость по мероприятиям</h2>
                    <div style={{ ...cardStyle, padding: 20 }}>
                        {summary.map((s) => {
                            const color = attendanceColor(s.attendancePercent)
                            return (
                                <div key={s.eventId} style={{ marginBottom: 16 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                                        <span style={{ fontSize: 14 }}>
                                            {s.eventTitle}{' '}
                                            <span style={{ color: '#888', fontSize: 12 }}>
                                                ({FORMAT_LABELS[s.format] ?? s.format})
                                            </span>
                                        </span>
                                        <span style={{ fontSize: 14, color: '#555', fontWeight: 'bold' }}>
                                            {s.attendancePercent}%
                                        </span>
                                    </div>
                                    <div style={{ height: 14, background: '#eee', borderRadius: 4, overflow: 'hidden' }}>
                                        <div style={{ height: '100%', width: `${s.attendancePercent}%`, background: color }} />
                                    </div>
                                    <p style={{ fontSize: 12, color: '#888', margin: '2px 0 0' }}>
                                        {s.participantsWithPoints} из {s.participantsTotal} участников
                                    </p>
                                </div>
                            )
                        })}
                    </div>
                </section>
            )}

            {/* Проблемные этапы по мероприятиям */}
            {validPerEvent.map(({ event, interpreted }) => (
                <section key={event.id} style={{ marginTop: 32 }}>
                    <h2 style={{ marginBottom: 12 }}>
                        {event.title}{' '}
                        <Link href={`/organizer/events/${event.id}/analytics`} style={{ fontSize: 14, fontWeight: 'normal', marginLeft: 8 }}>
                            подробнее →
                        </Link>
                    </h2>
                    {interpreted.length === 0 ? (
                        <p>Нет этапов.</p>
                    ) : (
                        <div style={{ ...cardStyle, padding: 20 }}>
                            {interpreted.map((s) => (
                                <div key={s.stageId} style={{ marginBottom: 14 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                                        <span style={{ fontSize: 14 }}>{s.stageTitle}</span>
                                        <span style={{ color: s.color, fontWeight: 'bold', fontSize: 13 }}>{s.verdict}</span>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                        <div style={{ flex: 1, height: 16, background: '#eee', borderRadius: 4, overflow: 'hidden' }}>
                                            <div style={{ height: '100%', width: `${s.percentOfMax}%`, background: s.color }} />
                                        </div>
                                        <span style={{ width: 46, textAlign: 'right', fontSize: 13, fontWeight: 'bold' }}>{s.percentOfMax}%</span>
                                    </div>
                                    <p style={{ fontSize: 12, color: '#888', margin: '2px 0 0' }}>
                                        Средний: {s.average} · План. макс: {s.plannedMax ?? '—'} · Нулевых: {s.zeroCount}
                                    </p>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            ))}

            {/* Средний балл по всем этапам */}
            {allStages.length > 0 && (
                <section style={{ marginTop: 32, marginBottom: 32 }}>
                    <h2 style={{ marginBottom: 12 }}>Средний балл по этапам (сравнение)</h2>
                    <p style={{ color: '#888', fontSize: 13, marginTop: 0 }}>
                        Ширина полоски — доля от самого высокого среднего балла среди всех этапов.
                    </p>
                    <div style={{ ...cardStyle, padding: 20 }}>
                        {[...allStages]
                            .sort((a, b) => b.average - a.average)
                            .map((s, idx) => {
                                const width = Math.round((s.average / maxAvg) * 100)
                                return (
                                    <div key={`${s.eventTitle}-${s.stageId}-${idx}`} style={{ marginBottom: 10 }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                                            <span style={{ fontSize: 13 }}>
                                                {s.stageTitle}{' '}
                                                <span style={{ color: '#888', fontSize: 12 }}>({s.eventTitle})</span>
                                            </span>
                                            <span style={{ fontSize: 13, color: '#555', fontWeight: 'bold' }}>{s.average}</span>
                                        </div>
                                        <div style={{ height: 14, background: '#eee', borderRadius: 4, overflow: 'hidden' }}>
                                            <div style={{ height: '100%', width: `${width}%`, background: '#3498db' }} />
                                        </div>
                                    </div>
                                )
                            })}
                    </div>
                </section>
            )}
        </main>
    )
}