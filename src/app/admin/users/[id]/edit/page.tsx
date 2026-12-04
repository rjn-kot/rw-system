import Link from 'next/link'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/rating'
import { updateUser } from '../../actions'

export const dynamic = 'force-dynamic'

export default async function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    const user = await prisma.user.findUnique({ where: { id } })
    if (!user) notFound()

    const action = updateUser.bind(null, id)

    return (
        <main className="container">
            <p><Link href="/admin/users">← К списку пользователей</Link></p>
            <h1 style={{ fontSize: 28, marginBottom: 24, marginTop: 16 }}>Редактировать пользователя</h1>

            <form action={action} className="card" style={{ maxWidth: 600, display: 'flex', flexDirection: 'column', gap: 16 }}>
                <label style={{ display: 'block' }}>
                    <span style={{ display: 'block', fontSize: 14, marginBottom: 4 }}>Email *</span>
                    <input name="email" type="email" required defaultValue={user.email} className="input" />
                </label>
                <label style={{ display: 'block' }}>
                    <span style={{ display: 'block', fontSize: 14, marginBottom: 4 }}>Имя</span>
                    <input name="name" type="text" defaultValue={user.name ?? ''} className="input" />
                </label>
                <label style={{ display: 'block' }}>
                    <span style={{ display: 'block', fontSize: 14, marginBottom: 4 }}>Новый пароль (оставьте пустым, чтобы не менять)</span>
                    <input name="password" type="password" minLength={6} className="input" />
                </label>
                <label style={{ display: 'block' }}>
                    <span style={{ display: 'block', fontSize: 14, marginBottom: 4 }}>Роль *</span>
                    <select name="role" required defaultValue={user.role} className="select">
                        <option value="organizer">Организатор</option>
                        <option value="admin">Администратор</option>
                        <option value="participant">Участник</option>
                    </select>
                </label>
                <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                    <button type="submit" className="btn btn-primary">Сохранить</button>
                    <Link href="/admin/users" className="btn">Отмена</Link>
                </div>
            </form>
        </main>
    )
}