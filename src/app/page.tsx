import Link from 'next/link'
import { prisma } from '@/lib/rating'
export const dynamic = 'force-dynamic'

export default async function HomePage() {

  const now = new Date()
  const events = await prisma.event.findMany({
    where: { startsAt: { gte: now } },
    orderBy: { startsAt: 'asc' },
    include: { stages: true },
  })

  return (
    <main className="container">
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 28, marginBottom: 8 }}>Запланированные мероприятия</h1>
        <p style={{ color: 'var(--text-muted)', margin: 0 }}>
          Конкурс «Читай и Побеждай» — расписание ближайших событий
        </p>
      </div>

      {events.length === 0 && (
        <div className="card" style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
          Пока нет запланированных мероприятий.
        </div>
      )}

      <div style={{ display: 'grid', gap: 16 }}>
        {events.map((event) => (
          <div key={event.id} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
              <div>
                <h2 style={{ fontSize: 19, marginBottom: 6 }}>{event.title}</h2>
                <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: 14 }}>
                  {formatLabel(event.format)} · {event.startsAt.toLocaleString('ru-RU', { dateStyle: 'long', timeStyle: 'short' })}
                </p>
              </div>
              <span className={`badge ${formatBadgeClass(event.format)}`}>
                {formatLabel(event.format)}
              </span>
            </div>
            {event.description && (
              <p style={{ color: 'var(--text-muted)', marginTop: 12, marginBottom: 0 }}>{event.description}</p>
            )}
            <div style={{ marginTop: 12, display: 'flex', gap: 16, fontSize: 13, color: 'var(--text-muted)' }}>
              <span>📋 Этапов: {event.stages.length}</span>
            </div>
          </div>
        ))}
      </div>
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

function formatBadgeClass(format: string): string {
  switch (format) {
    case 'individual': return 'badge-primary'
    case 'team': return 'badge-success'
    case 'family': return 'badge-warning'
    default: return 'badge-primary'
  }
}