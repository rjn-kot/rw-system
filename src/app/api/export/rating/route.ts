import { NextRequest, NextResponse } from 'next/server'
import * as XLSX from 'xlsx'
import { auth } from '@/auth'
import { calculateClassRating, calculateStudentRating } from '@/lib/rating'

export async function GET(req: NextRequest) {
    const session = await auth()
    const role = (session?.user as any)?.role
    if (!session || (role !== 'organizer' && role !== 'admin')) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const type = req.nextUrl.searchParams.get('type')

    let rows: { place: number; name: string; subtitle?: string; total: number }[] = []
    let sheetName = 'Рейтинг'
    let fileName = 'rating'

    if (type === 'class') {
        const data = await calculateClassRating()
        rows = data.map((r, i) => ({ place: i + 1, name: r.className, total: r.totalRating }))
        sheetName = 'Рейтинг классов'
        fileName = 'rating-classes'
    } else if (type === 'individual' || type === 'family') {
        const data = await calculateStudentRating(type)
        rows = data.map((r, i) => ({
            place: i + 1,
            name: r.studentName,
            subtitle: r.className,
            total: r.totalRating,
        }))
        sheetName = type === 'individual' ? 'Индивидуальный' : 'Семейный'
        fileName = type === 'individual' ? 'rating-individual' : 'rating-family'
    } else {
        return NextResponse.json({ error: 'Unknown type' }, { status: 400 })
    }

    const wsData = [
        ['Место', 'Участник', 'Класс', 'Баллы'],
        ...rows.map((r) => [r.place, r.name, r.subtitle ?? '', r.total]),
    ]

    const ws = XLSX.utils.aoa_to_sheet(wsData)
    ws['!cols'] = [{ wch: 8 }, { wch: 30 }, { wch: 10 }, { wch: 10 }]

    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, sheetName)

    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })

    return new NextResponse(buf, {
        headers: {
            'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Content-Disposition': `attachment; filename="${fileName}.xlsx"`,
        },
    })
}