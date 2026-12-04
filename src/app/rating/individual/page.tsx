import { calculateStudentRating } from '@/lib/rating'
import RatingTable from '../../_components/RatingTable'

export const dynamic = 'force-dynamic'

export default async function IndividualRatingPage() {
    const rows = await calculateStudentRating('individual')
    return (
        <main style={{ padding: 24, maxWidth: 900, margin: '0 auto' }}>
            <h1>Рейтинг — индивидуальный конкурс</h1>
            <RatingTable
                rows={rows.map((r) => ({
                    key: r.studentId,
                    name: r.studentName,
                    subtitle: r.className,
                    total: r.totalRating,
                }))}
                nameLabel="Ученик"
            />
        </main>
    )
}