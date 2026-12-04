import Link from 'next/link'
import AuthLink from './AuthLink'

export default function Header() {
    return (
        <header
            style={{
                background: 'var(--card)',
                borderBottom: '1px solid var(--border)',
                position: 'sticky',
                top: 0,
                zIndex: 10,
            }}
        >
            <div
                style={{
                    maxWidth: 1100,
                    margin: '0 auto',
                    padding: '14px 24px',
                    display: 'flex',
                    gap: 24,
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                }}
            >
                <Link
                    href="/"
                    style={{ fontWeight: 700, fontSize: 17, color: 'var(--text)', textDecoration: 'none' }}
                >
                    📚 Читай и Побеждай
                </Link>
                <nav style={{ display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'center' }}>
                    <Link href="/" className="nav-link">Мероприятия</Link>
                    <Link href="/rating" className="nav-link">Рейтинг</Link>
                    <Link href="/rating/individual" className="nav-link">Индивидуальный</Link>
                    <Link href="/rating/family" className="nav-link">Семейный</Link>
                    <AuthLink />
                </nav>
            </div>
        </header>
    )
}