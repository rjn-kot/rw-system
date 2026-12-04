import Link from 'next/link'
import { notFound } from 'next/navigation'
import { prisma, calculateEventAnalytics } from '@/lib/rating'

export default async function AnalyticsPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    const event = await prisma.event.findUnique({ where: { id } })
    if (!event) notFound()

    const analytics = await calculateEventAnalytics(id)
    if (!analytics) notFound()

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

    return (
        <main style={{ padding: 24, maxWidth: 1000, margin: '0 auto' }}>
            <p><Link href={`/organizer/events/${event.id}`}>← К мероприятию</Link></p>
            <h1>Аналитика: {event.title}</h1>

            <div style={{ marginTop: 12 }}>
                <a
                    href={`/api/export/analytics?eventId=${event.id}`}
                    style={{ padding: '8px 16px', border: '1px solid #333', borderRadius: 6, textDecoration: 'none', color: 'inherit', fontSize: 14 }}
                >
                    Скачать аналитику (.xlsx)
                </a>
            </div>

            <section style={{ marginTop: 32 }}>
                <h2>Посещаемость</h2>
                <p>
                    Заявлено участников: <strong>{analytics.participantsTotal}</strong><br />
                    С баллами (участвовали): <strong>{analytics.participantsWithPoints}</strong><br />
                    Посещаемость: <strong>{analytics.attendancePercent}%</strong>
                </p>
                <div style={{ height: 12, background: '#eee', borderRadius: 6, marginTop: 8 }}>
                    <div
                        style={{
                            height: '100%',
                            width: `${analytics.attendancePercent}%`,
                            background: '#3498db',
                            borderRadius: 6,
                        }}
                    />
                </div>
            </section>

            <section style={{ marginTop: 32 }}>
                <h2>Проблемные этапы</h2>
                <p style={{ color: '#555', fontSize: 14 }}>
                    Полоска — «% от планового максимума». Чем короче, тем труднее этап. Сортировка: самые трудные сверху.
                </p>

                <div style={{ marginTop: 16 }}>
                    {interpreted.map((s) => (
                        <div key={s.stageId} style={{ marginBottom: 16 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                                <strong>{s.stageTitle}</strong>
                                <span style={{ color: s.color, fontWeight: 'bold' }}>{s.verdict}</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <div style={{ flex: 1, height: 20, background: '#eee', borderRadius: 4, overflow: 'hidden' }}>
                                    <div style={{ height: '100%', width: `${s.percentOfMax}%`, background: s.color }} />
                                </div>
                                <span style={{ width: 50, textAlign: 'right', fontSize: 14 }}>{s.percentOfMax}%</span>
                            </div>
                            <div style={{ fontSize: 13, color: '#888', marginTop: 2 }}>
                                Средний: {s.average} · Медиана: {s.median} · Нулевых: {s.zeroCount} · Разброс: {s.min}–{s.max} · План. макс: {s.plannedMax ?? '—'}
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            <section style={{ marginTop: 32 }}>
                <h2>Средний балл по этапам (сравнение между этапами)</h2>
                <p style={{ color: '#555', fontSize: 14 }}>
                    Ширина полоски — доля от самого высокого среднего балла среди этапов. Это не «% от максимума», а сравнение этапов друг с другом.
                </p>
                <div style={{ marginTop: 16 }}>
                    {[...analytics.stageStats]
                        .sort((a, b) => b.average - a.average)
                        .map((s) => {
                            const maxAvg = Math.max(...analytics.stageStats.map((x) => x.average), 1)
                            const width = Math.round((s.average / maxAvg) * 100)
                            return (
                                <div key={s.stageId} style={{ marginBottom: 12 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                                        <span>{s.stageTitle}</span>
                                        <span style={{ fontSize: 14, color: '#555' }}>{s.average}</span>
                                    </div>
                                    <div style={{ height: 16, background: '#eee', borderRadius: 4, overflow: 'hidden' }}>
                                        <div style={{ height: '100%', width: `${width}%`, background: '#3498db' }} />
                                    </div>
                                </div>
                            )
                        })}
                </div>
            </section>

            <section style={{ marginTop: 32 }}>
                <h2>Таблица</h2>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                        <tr style={{ borderBottom: '2px solid #333', textAlign: 'left' }}>
                            <th style={{ padding: 8 }}>Этап</th>
                            <th style={{ padding: 8, textAlign: 'right' }}>Средний</th>
                            <th style={{ padding: 8, textAlign: 'right' }}>Медиана</th>
                            <th style={{ padding: 8, textAlign: 'right' }}>Мин</th>
                            <th style={{ padding: 8, textAlign: 'right' }}>Макс (факт.)</th>
                            <th style={{ padding: 8, textAlign: 'right' }}>Макс (план)</th>
                            <th style={{ padding: 8, textAlign: 'right' }}>% от макс.</th>
                            <th style={{ padding: 8, textAlign: 'right' }}>Нулевых</th>
                            <th style={{ padding: 8, textAlign: 'right' }}>С баллами</th>
                        </tr>
                    </thead>
                    <tbody>
                        {analytics.stageStats.map((s) => {
                            const base = s.plannedMax ?? s.max
                            const percent = base > 0 ? Math.round((s.average / base) * 100) : 0
                            return (
                                <tr key={s.stageId} style={{ borderBottom: '1px solid #ddd' }}>
                                    <td style={{ padding: 8 }}>{s.stageTitle}</td>
                                    <td style={{ padding: 8, textAlign: 'right' }}>{s.average}</td>
                                    <td style={{ padding: 8, textAlign: 'right' }}>{s.median}</td>
                                    <td style={{ padding: 8, textAlign: 'right' }}>{s.min}</td>
                                    <td style={{ padding: 8, textAlign: 'right' }}>{s.max}</td>
                                    <td style={{ padding: 8, textAlign: 'right' }}>{s.plannedMax ?? '—'}</td>
                                    <td style={{ padding: 8, textAlign: 'right' }}>{percent}%</td>
                                    <td style={{ padding: 8, textAlign: 'right' }}>{s.zeroCount}</td>
                                    <td style={{ padding: 8, textAlign: 'right' }}>{s.participantsWithPoints}/{s.participantsTotal}</td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </section>
        </main>
    )
}