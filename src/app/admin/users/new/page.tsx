import Link from 'next/link'
import { createUser } from '../actions'

export const dynamic = 'force-dynamic'

export default function NewUserPage() {
    return (
        <main className="container">
            <p><Link href="/admin/users">← К списку пользователей</Link></p>
            <h1 style={{ fontSize: 28, marginBottom: 24, marginTop: 16 }}>Новый пользователь</h1>

            <form action={createUser} className="card" style={{ maxWidth: 600, display: 'flex', flexDirection: 'column', gap: 16 }}>
                <label style={{ display: 'block' }}>
                    <span style={{ display: 'block', fontSize: 14, marginBottom: 4 }}>Email *</span>
                    <input name="email" type="email" required className="input" />
                </label>
                <label style={{ display: 'block' }}>
                    <span style={{ display: 'block', fontSize: 14, marginBottom: 4 }}>Имя</span>
                    <input name="name" type="text" className="input" />
                </label>
                <label style={{ display: 'block' }}>
                    <span style={{ display: 'block', fontSize: 14, marginBottom: 4 }}>Пароль * (минимум 6 символов)</span>
                    <input name="password" type="password" required minLength={6} className="input" />
                </label>
                <label style={{ display: 'block' }}>
                    <span style={{ display: 'block', fontSize: 14, marginBottom: 4 }}>Роль *</span>
                    <select name="role" required defaultValue="organizer" className="select">
                        <option value="organizer">Организатор</option>
                        <option value="admin">Администратор</option>
                        <option value="participant">Участник</option>
                    </select>
                </label>
                <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                    <button type="submit" className="btn btn-primary">Создать</button>
                    <Link href="/admin/users" className="btn">Отмена</Link>
                </div>
            </form>
        </main>
    )
}