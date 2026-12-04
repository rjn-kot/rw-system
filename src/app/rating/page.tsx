import { calculateClassRating } from '@/lib/rating'
import RatingTable from '../_components/RatingTable'

export const dynamic = 'force-dynamic'

export default async function RatingPage() {
    const rows = await calculateClassRating()
    return (
        <main className="container">
            <div style={{ marginBottom: 24 }}>
                <h1 style={{ fontSize: 28, marginBottom: 8 }}>Рейтинг классов</h1>
                <p style={{ color: 'var(--text-muted)', margin: 0 }}>Сумма баллов по всем командным мероприятиям</p>
            </div>
            <RatingTable
                rows={rows.map((r) => ({ key: r.classId, name: r.className, total: r.totalRating }))}
                nameLabel="Класс"
            />
        </main>
    )
}