import Link from 'next/link'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/rating'
import { updateStages } from './actions'

const STAGE_TYPES = [
    { value: 'qualifying', label: 'Отборочный тур' },
    { value: 'blitz', label: 'Блиц-опрос' },
    { value: 'rinel', label: 'Rinel-Test' },
    { value: 'station', label: 'Станция' },
    { value: 'flashmob', label: 'Флешмоб' },
    { value: 'elios', label: 'Элиос' },
    { value: 'final_game', label: 'Финал («Своя игра» / «Что, где, когда?»)' },
]

export default async function StagesPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    const event = await prisma.event.findUnique({
        where: { id },
        include: { stages: { orderBy: { order: 'asc' } } },
    })
    if (!event) notFound()

    const action = updateStages.bind(null, event.id)

    return (
        <main style={{ padding: 24, maxWidth: 900, margin: '0 auto' }}>
            <p><Link href={`/organizer/events/${event.id}`}>← К мероприятию</Link></p>
            <h1>Этапы: {event.title}</h1>

            <form action={action} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'flex', gap: 8, marginBottom: 4, fontSize: 12, color: '#888' }}>
                    <div style={{ flex: 1 }}>Название</div>
                    <div style={{ width: 200 }}>Тип</div>
                    <div style={{ width: 70 }}>Порядок</div>
                    <div style={{ width: 80 }}>Макс. балл</div>
                </div>

                {event.stages.map((stage, i) => (
                    <div key={stage.id} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <input type="hidden" name={`stage_id_${i}`} value={stage.id} />
                        <input
                            name={`stage_title_${i}`}
                            defaultValue={stage.title}
                            required
                            style={{ flex: 1, padding: 8 }}
                        />
                        <select name={`stage_type_${i}`} defaultValue={stage.type} style={{ width: 200, padding: 8 }}>
                            {STAGE_TYPES.map((t) => (
                                <option key={t.value} value={t.value}>{t.label}</option>
                            ))}
                        </select>
                        <input
                            name={`stage_order_${i}`}
                            type="number"
                            defaultValue={stage.order}
                            style={{ width: 70, padding: 8 }}
                        />
                        <input
                            name={`stage_max_${i}`}
                            type="number"
                            defaultValue={stage.maxPoints ?? ''}
                            placeholder="Макс."
                            style={{ width: 80, padding: 8 }}
                        />
                    </div>
                ))}

                <div>
                    <h3>Добавить новый этап</h3>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <input name="new_stage_title" placeholder="Название" style={{ flex: 1, padding: 8 }} />
                        <select name="new_stage_type" style={{ width: 200, padding: 8 }}>
                            {STAGE_TYPES.map((t) => (
                                <option key={t.value} value={t.value}>{t.label}</option>
                            ))}
                        </select>
                        <input name="new_stage_order" type="number" defaultValue={event.stages.length + 1} style={{ width: 70, padding: 8 }} />
                        <input name="new_stage_max" type="number" placeholder="Макс." style={{ width: 80, padding: 8 }} />
                    </div>
                </div>

                <div style={{ display: 'flex', gap: 12 }}>
                    <button type="submit" style={{ padding: '8px 16px' }}>Сохранить</button>
                    <Link href={`/organizer/events/${event.id}`} style={{ padding: '8px 16px', border: '1px solid #333', borderRadius: 6, textDecoration: 'none', color: 'inherit' }}>
                        Отмена
                    </Link>
                </div>
            </form>
        </main>
    )
}