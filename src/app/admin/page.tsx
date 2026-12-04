import Link from 'next/link'
import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/rating'
import LogoutButton from '../_components/LogoutButton'

export const dynamic = 'force-dynamic'

export default async function AdminPage() {
    const session = await auth()
    if (!session || (session.user as any).role !== 'admin') {
        redirect('/login')
    }

    const [total, admins, organizers, participants] = await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { role: 'admin' } }),
        prisma.user.count({ where: { role: 'organizer' } }),
        prisma.user.count({ where: { role: 'participant' } }),
    ])

    return (
        <main className="container">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32, flexWrap: 'wrap', gap: 16 }}>
                <div>
                    <h1 style={{ fontSize: 28, marginBottom: 8 }}>Панель администратора</h1>
                    <p style={{ color: 'var(--text-muted)', margin: 0 }}>{session.user?.email}</p>
                </div>
                <LogoutButton />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16, marginBottom: 32 }}>
                <div className="card">
                    <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>Всего пользователей</p>
                    <p style={{ fontSize: 36, fontWeight: 700, margin: '8px 0 0' }}>{total}</p>
                </div>
                <div className="card">
                    <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>Администраторов</p>
                    <p style={{ fontSize: 36, fontWeight: 700, margin: '8px 0 0', color: 'var(--danger)' }}>{admins}</p>
                </div>
                <div className="card">
                    <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>Организаторов</p>
                    <p style={{ fontSize: 36, fontWeight: 700, margin: '8px 0 0', color: 'var(--primary)' }}>{organizers}</p>
                </div>
                <div className="card">
                    <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>Участников</p>
                    <p style={{ fontSize: 36, fontWeight: 700, margin: '8px 0 0', color: 'var(--success)' }}>{participants}</p>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 16 }}>
                <Link href="/admin/users" className="card" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <div style={{ fontSize: 24, marginBottom: 8 }}>👤</div>
                    <h3 style={{ fontSize: 17, marginBottom: 4 }}>Пользователи</h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: 14, margin: 0 }}>Управление доступами и ролями</p>
                </Link>
                <Link href="/organizer" className="card" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <div style={{ fontSize: 24, marginBottom: 8 }}>📅</div>
                    <h3 style={{ fontSize: 17, marginBottom: 4 }}>Панель организатора</h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: 14, margin: 0 }}>Мероприятия, результаты, отчёты</p>
                </Link>
                <Link href="/admin/appearance" className="card" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <div style={{ fontSize: 24, marginBottom: 8 }}>🎨</div>
                    <h3 style={{ fontSize: 17, marginBottom: 4 }}>Оформление</h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: 14, margin: 0 }}>Фон приложения</p>
                </Link>
            </div>
        </main>
    )
}