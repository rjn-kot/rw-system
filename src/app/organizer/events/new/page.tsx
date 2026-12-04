'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createEvent } from '../actions'

type StageRow = { title: string; type: string; order: number; maxPoints: number }

const STAGE_TYPES = [
    { value: 'qualifying', label: 'Отборочный тур' },
    { value: 'blitz', label: 'Блиц-опрос' },
    { value: 'rinel', label: 'Rinel-Test' },
    { value: 'station', label: 'Станция' },
    { value: 'flashmob', label: 'Флешмоб' },
    { value: 'elios', label: 'Элиос' },
    { value: 'final_game', label: 'Финал («Своя игра» / «Что, где, когда?»)' },
]

const DEFAULT_STAGES: Record<'team' | 'individual' | 'family', StageRow[]> = {
    team: [
        { title: 'Читательская', type: 'station', order: 1, maxPoints: 10 },
        { title: 'Естественно-научная', type: 'station', order: 2, maxPoints: 10 },
        { title: 'Финансовая', type: 'station', order: 3, maxPoints: 10 },
        { title: 'Математическая', type: 'station', order: 4, maxPoints: 10 },
        { title: 'Креативное мышление', type: 'station', order: 5, maxPoints: 10 },
        { title: 'Флешмоб', type: 'flashmob', order: 6, maxPoints: 6 },
    ],
    individual: [
        { title: 'Отборочный тур', type: 'qualifying', order: 1, maxPoints: 30 },
        { title: 'Блиц-опрос', type: 'blitz', order: 2, maxPoints: 20 },
        { title: 'Rinel-Test', type: 'rinel', order: 3, maxPoints: 20 },
        { title: 'Финал', type: 'final_game', order: 4, maxPoints: 20 },
    ],
    family: [
        { title: 'Блиц-опрос', type: 'blitz', order: 1, maxPoints: 20 },
        { title: 'Элиос', type: 'elios', order: 2, maxPoints: 20 },
        { title: 'Финал («Своя игра»)', type: 'final_game', order: 3, maxPoints: 20 },
    ],
}

export default function NewEventPage() {
    const [format, setFormat] = useState<'team' | 'individual' | 'family'>('team')
    const [stages, setStages] = useState<StageRow[]>(DEFAULT_STAGES.team)

    function changeFormat(next: 'team' | 'individual' | 'family') {
        setFormat(next)
        setStages(DEFAULT_STAGES[next])
    }

    function addStage() {
        setStages([...stages, { title: '', type: 'station', order: stages.length + 1, maxPoints: 10 }])
    }

    function removeStage(index: number) {
        setStages(stages.filter((_, i) => i !== index))
    }

    function updateStage(index: number, field: keyof StageRow, value: string | number) {
        const next = [...stages]
        next[index] = { ...next[index], [field]: value }
        setStages(next)
    }

    return (
        <main style={{ padding: 24, maxWidth: 800, margin: '0 auto' }}>
            <h1>Создать мероприятие</h1>
            <form action={createEvent} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <label>
                    Название *
                    <input name="title" required style={{ display: 'block', width: '100%', padding: 8, marginTop: 4 }} />
                </label>

                <label>
                    Описание
                    <textarea name="description" rows={3} style={{ display: 'block', width: '100%', padding: 8, marginTop: 4 }} />
                </label>

                <label>
                    Формат *
                    <select
                        name="format"
                        value={format}
                        onChange={(e) => changeFormat(e.target.value as 'team' | 'individual' | 'family')}
                        required
                        style={{ display: 'block', width: '100%', padding: 8, marginTop: 4 }}
                    >
                        <option value="team">Командный</option>
                        <option value="individual">Индивидуальный</option>
                        <option value="family">Семейный</option>
                    </select>
                </label>

                <label>
                    Дата начала *
                    <input type="datetime-local" name="startsAt" required style={{ display: 'block', width: '100%', padding: 8, marginTop: 4 }} />
                </label>

                <div>
                    <h2 style={{ fontSize: 18 }}>Этапы</h2>
                    <p style={{ fontSize: 13, color: '#888', marginTop: 0 }}>
                        Подставлены стандартные этапы для выбранного формата. Можно изменить, удалить или добавить свои.
                    </p>

                    <div style={{ display: 'flex', gap: 8, marginBottom: 4, fontSize: 12, color: '#888' }}>
                        <div style={{ flex: 1 }}>Название</div>
                        <div style={{ width: 200 }}>Тип</div>
                        <div style={{ width: 70 }}>Порядок</div>
                        <div style={{ width: 80 }}>Макс. балл</div>
                        <div style={{ width: 30 }} />
                    </div>

                    {stages.map((stage, i) => (
                        <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8, alignItems: 'center' }}>
                            <input
                                name={`stage_title_${i}`}
                                placeholder="Название этапа"
                                value={stage.title}
                                onChange={(e) => updateStage(i, 'title', e.target.value)}
                                style={{ flex: 1, padding: 8 }}
                            />
                            <select
                                name={`stage_type_${i}`}
                                value={stage.type}
                                onChange={(e) => updateStage(i, 'type', e.target.value)}
                                style={{ width: 200, padding: 8 }}
                            >
                                {STAGE_TYPES.map((t) => (
                                    <option key={t.value} value={t.value}>{t.label}</option>
                                ))}
                            </select>
                            <input
                                name={`stage_order_${i}`}
                                type="number"
                                value={stage.order}
                                onChange={(e) => updateStage(i, 'order', parseInt(e.target.value, 10) || 0)}
                                style={{ width: 70, padding: 8 }}
                            />
                            <input
                                name={`stage_max_${i}`}
                                type="number"
                                placeholder="Макс."
                                value={stage.maxPoints}
                                onChange={(e) => updateStage(i, 'maxPoints', parseInt(e.target.value, 10) || 0)}
                                style={{ width: 80, padding: 8 }}
                            />
                            <button type="button" onClick={() => removeStage(i)} style={{ padding: 8, width: 30 }}>✕</button>
                        </div>
                    ))}
                    <button type="button" onClick={addStage} style={{ padding: '8px 16px' }}>+ Добавить этап</button>
                </div>

                <div style={{ display: 'flex', gap: 12 }}>
                    <button type="submit" style={{ padding: '8px 16px' }}>Создать</button>
                    <Link href="/organizer/events" style={{ padding: '8px 16px', border: '1px solid #333', borderRadius: 6, textDecoration: 'none', color: 'inherit' }}>
                        Отмена
                    </Link>
                </div>
            </form>
        </main>
    )
}