'use client'

import Link from 'next/link'
import { useSession } from 'next-auth/react'

export default function AuthLink() {
    const { data: session, status } = useSession()

    if (status === 'loading') {
        return <span style={{ fontSize: 14, color: 'var(--text-muted)' }}>…</span>
    }

    if (session) {
        const role = (session.user as any)?.role
        if (role === 'admin') {
            return <Link href="/admin" className="nav-link">Панель</Link>
        }
        if (role === 'organizer') {
            return <Link href="/organizer" className="nav-link">Панель</Link>
        }
        return null
    }

    return <Link href="/login" className="nav-link">Вход</Link>
}