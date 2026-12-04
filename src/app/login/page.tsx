'use client'

import { signIn } from 'next-auth/react'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export const dynamic = 'force-dynamic'

export default function LoginPage() {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)
    const router = useRouter()

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        setError('')
        setLoading(true)

        const res = await signIn('credentials', {
            email,
            password,
            redirect: false,
        })

        setLoading(false)

        if (res?.error) {
            setError('Неверный email или пароль')
            return
        }

        router.push('/admin')
        router.refresh()
    }

    return (
        <div style={{ maxWidth: 400, margin: '80px auto', padding: 24 }}>
            <h1>Вход в систему</h1>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <input
                    type="email"
                    placeholder="Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    style={{ padding: 8 }}
                />
                <input
                    type="password"
                    placeholder="Пароль"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    style={{ padding: 8 }}
                />
                <button type="submit" disabled={loading} style={{ padding: 10 }}>
                    {loading ? 'Вход...' : 'Войти'}
                </button>
                {error && <p style={{ color: 'red' }}>{error}</p>}
            </form>
        </div>
    )
}