import Link from 'next/link'
import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import { BG_PRESETS, getBackgroundKey } from '@/lib/settings'
import { updateBackground } from './actions'

export const dynamic = 'force-dynamic'

export default async function AppearancePage() {
    const session = await auth()
    if (!session || (session.user as any).role !== 'admin') {
        redirect('/login')
    }

    const current = await getBackgroundKey()

    return (
        <main className="container">
            <p><Link href="/admin">← В панель администратора</Link></p>
            <h1 style={{ fontSize: 28, marginBottom: 8, marginTop: 16 }}>Оформление</h1>
            <p style={{ color: 'var(--text-muted)', marginBottom: 24 }}>
                Выберите готовый фон или загрузите свою картинку.
            </p>

            <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>

                {/* Форма 1: Пресеты */}
                <form action={updateBackground} className="card" style={{ flex: '1 1 400px' }}>
                    <input type="hidden" name="type" value="preset" />
                    <h2 style={{ fontSize: 18, marginTop: 0 }}>Готовые фоны</h2>
                    <div style={{ display: 'grid', gap: 12 }}>
                        {Object.entries(BG_PRESETS).map(([key, preset]) => (
                            <label
                                key={key}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 12,
                                    padding: 12,
                                    border: current === key ? '2px solid var(--primary)' : '1px solid var(--border)',
                                    borderRadius: 8,
                                    cursor: 'pointer',
                                }}
                            >
                                <input
                                    type="radio"
                                    name="background"
                                    value={key}
                                    defaultChecked={current === key}
                                    style={{ accentColor: 'var(--primary)' }}
                                />
                                <div
                                    style={{
                                        width: 48,
                                        height: 32,
                                        borderRadius: 6,
                                        background: preset.value,
                                        border: '1px solid var(--border)',
                                        flexShrink: 0,
                                    }}
                                />
                                <span style={{ fontSize: 14 }}>{preset.label}</span>
                            </label>
                        ))}
                    </div>
                    <div style={{ marginTop: 20 }}>
                        <button type="submit" className="btn btn-primary">Сохранить фон</button>
                    </div>
                </form>

                {/* Форма 2: Своя картинка */}
                <form action={updateBackground} className="card" style={{ flex: '1 1 300px' }}>
                    <input type="hidden" name="type" value="custom" />
                    <h2 style={{ fontSize: 18, marginTop: 0 }}>Своя картинка</h2>
                    <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                        Загрузите изображение (JPG, PNG). Максимум 3 МБ.
                    </p>
                    <input
                        type="file"
                        name="image"
                        accept="image/jpeg, image/png, image/webp"
                        required
                        style={{ marginBottom: 16, display: 'block' }}
                    />
                    <button type="submit" className="btn btn-primary">Загрузить и установить</button>
                </form>

            </div>
        </main>
    )
}