import Link from 'next/link'
import { prisma } from '@/lib/rating'
import DeleteUserButton from './DeleteUserButton'

export const dynamic = 'force-dynamic'

export default async function UsersPage() {
    const users = await prisma.user.findMany({
        orderBy: [{ role: 'asc' }, { email: 'asc' }],
    })

    return (
        <main className="container">
            <p><Link href="/admin">← В панель администратора</Link></p>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, marginTop: 16 }}>
                <div>
                    <h1 style={{ fontSize: 28, marginBottom: 4 }}>Пользователи</h1>
                    <p style={{ color: 'var(--text-muted)', margin: 0 }}>Всего: {users.length}</p>
                </div>
                <Link href="/admin/users/new" className="btn btn-primary">
                    + Добавить пользователя
                </Link>
            </div>

            {users.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
                    Пока нет пользователей.
                </div>
            ) : (
                <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Email</th>
                                <th>Имя</th>
                                <th>Роль</th>
                                <th style={{ width: 200 }}>Действия</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map((u) => (
                                <tr key={u.id}>
                                    <td>{u.email}</td>
                                    <td>{u.name || '—'}</td>
                                    <td>
                                        <span className={`badge ${roleBadgeClass(u.role)}`}>{roleLabel(u.role)}</span>
                                    </td>
                                    <td>
                                        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                                            <Link href={`/admin/users/${u.id}/edit`} style={{ fontSize: 14 }}>
                                                Редактировать
                                            </Link>
                                            <DeleteUserButton id={u.id} email={u.email} />
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </main>
    )
}

function roleLabel(role: string): string {
    switch (role) {
        case 'admin': return 'Администратор'
        case 'organizer': return 'Организатор'
        case 'participant': return 'Участник'
        default: return role
    }
}

function roleBadgeClass(role: string): string {
    switch (role) {
        case 'admin': return 'badge-danger'
        case 'organizer': return 'badge-primary'
        case 'participant': return 'badge-success'
        default: return 'badge-primary'
    }
}