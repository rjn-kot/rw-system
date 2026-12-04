import Link from 'next/link'

export const dynamic = 'force-dynamic'

export default function ReportsPage() {
    return (
        <main style={{ padding: 24, maxWidth: 800, margin: '0 auto' }}>
            <p><Link href="/organizer">← В панель организатора</Link></p>
            <h1>Отчёты</h1>

            <h2 style={{ marginTop: 24 }}>Рейтинги</h2>
            <p style={{ color: '#555' }}>Экспорт рейтингов в .xlsx. Файлы формируются по актуальным данным.</p>
            <ul style={{ lineHeight: 2.2, fontSize: 16 }}>
                <li><a href="/api/export/rating?type=class">Рейтинг классов (.xlsx)</a></li>
                <li><a href="/api/export/rating?type=individual">Индивидуальный рейтинг (.xlsx)</a></li>
                <li><a href="/api/export/rating?type=family">Семейный рейтинг (.xlsx)</a></li>
            </ul>

            <h2 style={{ marginTop: 32 }}>Аналитика</h2>
            <p style={{ color: '#555' }}>Посещаемость, статистика по этапам, «проблемные этапы».</p>
            <ul style={{ lineHeight: 2.2, fontSize: 16 }}>
                <li>
                    <Link href="/organizer/reports/analytics">Посмотреть аналитику</Link>
                    <span style={{ color: '#888', fontSize: 14, marginLeft: 8 }}>— диаграммы по всем мероприятиям</span>
                </li>
                <li>
                    <a href="/api/export/analytics?all=1">Сводная аналитика по всем мероприятиям (.xlsx)</a>
                    <span style={{ color: '#888', fontSize: 14, marginLeft: 8 }}>— посещаемость + проблемные этапы</span>
                </li>
            </ul>
            <p style={{ color: '#888', fontSize: 14 }}>
                Аналитика по конкретному мероприятию — на странице мероприятия, кнопка «Скачать аналитику» или «Аналитика».
            </p>
        </main>
    )
}