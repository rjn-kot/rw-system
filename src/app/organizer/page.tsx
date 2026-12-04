import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import LogoutButton from '../_components/LogoutButton'

export const dynamic = 'force-dynamic'

export default async function OrganizerPage() {
    const session = await auth()
    const role = (session?.user as any)?.role
    if (!session || (role !== 'organizer' && role !== 'admin')) {
        redirect('/login')
    }

    return (
        <main className="container">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32, flexWrap: 'wrap', gap: 16 }}>
                <div>
                    <h1 style={{ fontSize: 28, marginBottom: 8 }}>Панель организатора</h1>
                    <p style={{ color: 'var(--text-muted)', margin: 0 }}>
                        {session.user?.email} · <span className="badge badge-primary">{role}</span>
                    </p>
                </div>
                <LogoutButton />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 16 }}>
                <Link href="/organizer/events" className="card" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <div style={{ fontSize: 24, marginBottom: 8 }}>📅</div>
                    <h3 style={{ fontSize: 17, marginBottom: 4 }}>Мероприятия</h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: 14, margin: 0 }}>Создание, этапы, результаты</p>
                </Link>
                <Link href="/organizer/students" className="card" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <div style={{ fontSize: 24, marginBottom: 8 }}>👥</div>
                    <h3 style={{ fontSize: 17, marginBottom: 4 }}>Ученики</h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: 14, margin: 0 }}>Справочник участников</p>
                </Link>
                <Link href="/organizer/reports" className="card" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <div style={{ fontSize: 24, marginBottom: 8 }}>📊</div>
                    <h3 style={{ fontSize: 17, marginBottom: 4 }}>Отчёты и аналитика</h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: 14, margin: 0 }}>Экспорт .xlsx, диаграммы</p>
                </Link>
            </div>
        </main>
    )
}