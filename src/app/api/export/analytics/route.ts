import { NextRequest, NextResponse } from 'next/server'
import * as XLSX from 'xlsx'
import { auth } from '@/auth'
import {
    prisma,
    calculateEventAnalytics,
    calculateAllEventsSummary,
} from '@/lib/rating'

export async function GET(req: NextRequest) {
    const session = await auth()
    const role = (session?.user as any)?.role
    if (!session || (role !== 'organizer' && role !== 'admin')) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const eventId = req.nextUrl.searchParams.get('eventId')
    const all = req.nextUrl.searchParams.get('all')

    const wb = XLSX.utils.book_new()

    if (all === '1') {
        const summary = await calculateAllEventsSummary()

        const wsSummary = XLSX.utils.aoa_to_sheet([
            ['Мероприятие', 'Формат', 'Дата', 'Заявлено', 'С баллами', 'Посещаемость %'],
            ...summary.map((s) => [
                s.eventTitle,
                formatLabel(s.format),
                s.startsAt.toLocaleDateString('ru-RU'),
                s.participantsTotal,
                s.participantsWithPoints,
                s.attendancePercent,
            ]),
        ])
        wsSummary['!cols'] = [{ wch: 40 }, { wch: 16 }, { wch: 12 }, { wch: 10 }, { wch: 12 }, { wch: 14 }]
        XLSX.utils.book_append_sheet(wb, wsSummary, 'Сводка')

        const hardRows: (string | number)[][] = [
            ['Мероприятие', 'Этап', 'Средний', '% от макс.', 'Доля нулей', 'Разброс', 'Оценка'],
        ]
        for (const event of await prisma.event.findMany({ orderBy: { startsAt: 'desc' } })) {
            const analytics = await calculateEventAnalytics(event.id)
            if (!analytics) continue
            const interpreted = analytics.stageStats
                .map((s) => {
                    const baseMax = s.plannedMax ?? s.max
                    const percentOfMax = baseMax > 0 ? Math.round((s.average / baseMax) * 100) : 0
                    const zeroShare =
                        s.participantsTotal > 0
                            ? Math.round((s.zeroCount / s.participantsTotal) * 100)
                            : 0
                    let verdict: string
                    if (percentOfMax < 50) verdict = '🔴 трудный'
                    else if (percentOfMax < 70) verdict = '⚠️ требует внимания'
                    else verdict = '✅ норма'
                    return { ...s, percentOfMax, zeroShare, verdict }
                })
                .sort((a, b) => a.percentOfMax - b.percentOfMax)

            for (const s of interpreted) {
                hardRows.push([
                    event.title,
                    s.stageTitle,
                    s.average,
                    `${s.percentOfMax}%`,
                    `${s.zeroShare}%`,
                    `${s.min}–${s.max}`,
                    s.verdict,
                ])
            }
        }
        const wsHard = XLSX.utils.aoa_to_sheet(hardRows)
        wsHard['!cols'] = [
            { wch: 30 }, { wch: 24 }, { wch: 10 }, { wch: 12 },
            { wch: 12 }, { wch: 12 }, { wch: 20 },
        ]
        XLSX.utils.book_append_sheet(wb, wsHard, 'Проблемные этапы')

        addLegendSheet(wb)

        const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })
        return new NextResponse(buf, {
            headers: {
                'Content-Type':
                    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                'Content-Disposition': 'attachment; filename="analytics-all.xlsx"',
            },
        })
    }

    if (!eventId) {
        return NextResponse.json({ error: 'Укажите eventId или all=1' }, { status: 400 })
    }

    const event = await prisma.event.findUnique({ where: { id: eventId } })
    if (!event) return NextResponse.json({ error: 'Мероприятие не найдено' }, { status: 404 })

    const analytics = await calculateEventAnalytics(eventId)
    if (!analytics) return NextResponse.json({ error: 'Нет данных' }, { status: 404 })

    const wsAttendance = XLSX.utils.aoa_to_sheet([
        ['Показатель', 'Значение'],
        ['Мероприятие', event.title],
        ['Формат', formatLabel(event.format)],
        ['Заявлено участников', analytics.participantsTotal],
        ['С баллами (участвовали)', analytics.participantsWithPoints],
        ['Посещаемость, %', analytics.attendancePercent],
    ])
    wsAttendance['!cols'] = [{ wch: 30 }, { wch: 40 }]
    XLSX.utils.book_append_sheet(wb, wsAttendance, 'Посещаемость')

    const wsStages = XLSX.utils.aoa_to_sheet([
        ['Этап', 'Средний', 'Медиана', 'Мин', 'Макс (факт.)', 'Макс (план)', 'Нулевых', 'С баллами', 'Всего'],
        ...analytics.stageStats.map((s) => [
            s.stageTitle,
            s.average,
            s.median,
            s.min,
            s.max,
            s.plannedMax ?? '—',
            s.zeroCount,
            s.participantsWithPoints,
            s.participantsTotal,
        ]),
    ])
    wsStages['!cols'] = [
        { wch: 28 }, { wch: 10 }, { wch: 10 }, { wch: 8 },
        { wch: 12 }, { wch: 12 }, { wch: 10 }, { wch: 12 }, { wch: 8 },
    ]
    XLSX.utils.book_append_sheet(wb, wsStages, 'Этапы')

    const interpreted = analytics.stageStats
        .map((s) => {
            const baseMax = s.plannedMax ?? s.max
            const percentOfMax = baseMax > 0 ? Math.round((s.average / baseMax) * 100) : 0
            const zeroShare =
                s.participantsTotal > 0
                    ? Math.round((s.zeroCount / s.participantsTotal) * 100)
                    : 0
            let verdict: string
            if (percentOfMax < 50) verdict = '🔴 трудный'
            else if (percentOfMax < 70) verdict = '⚠️ требует внимания'
            else verdict = '✅ норма'
            return { ...s, percentOfMax, zeroShare, verdict }
        })
        .sort((a, b) => a.percentOfMax - b.percentOfMax)

    const wsHard = XLSX.utils.aoa_to_sheet([
        ['Этап', 'Средний', '% от макс.', 'Доля нулей', 'Разброс (мин–макс)', 'Оценка'],
        ...interpreted.map((s) => [
            s.stageTitle,
            s.average,
            `${s.percentOfMax}%`,
            `${s.zeroShare}%`,
            `${s.min}–${s.max}`,
            s.verdict,
        ]),
    ])
    wsHard['!cols'] = [
        { wch: 28 }, { wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 18 }, { wch: 20 },
    ]
    XLSX.utils.book_append_sheet(wb, wsHard, 'Проблемные этапы')

    addLegendSheet(wb)

    const safeTitle = event.title.replace(/[\\/:*?"<>|]/g, '_').slice(0, 60)
    const asciiName = transliterate(safeTitle) || 'event'
    const encodedName = encodeURIComponent(`analytics-${safeTitle}.xlsx`)

    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })
    return new NextResponse(buf, {
        headers: {
            'Content-Type':
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Content-Disposition': `attachment; filename="analytics-${asciiName}.xlsx"; filename*=UTF-8''${encodedName}`,
        },
    })
}

function formatLabel(format: string): string {
    switch (format) {
        case 'individual': return 'Индивидуальный'
        case 'team': return 'Командный'
        case 'family': return 'Семейный'
        default: return format
    }
}

function transliterate(str: string): string {
    const map: Record<string, string> = {
        а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z',
        и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r',
        с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch',
        ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
        А: 'A', Б: 'B', В: 'V', Г: 'G', Д: 'D', Е: 'E', Ё: 'E', Ж: 'Zh', З: 'Z',
        И: 'I', Й: 'Y', К: 'K', Л: 'L', М: 'M', Н: 'N', О: 'O', П: 'P', Р: 'R',
        С: 'S', Т: 'T', У: 'U', Ф: 'F', Х: 'H', Ц: 'Ts', Ч: 'Ch', Ш: 'Sh', Щ: 'Sch',
        Ъ: '', Ы: 'Y', Ь: '', Э: 'E', Ю: 'Yu', Я: 'Ya',
    }
    return str.split('').map((ch) => map[ch] ?? (/[a-zA-Z0-9_\-.]/.test(ch) ? ch : '_')).join('')
}

function addLegendSheet(wb: XLSX.WorkBook) {
    const rows: (string | number)[][] = [
        ['Показатель', 'Что означает'],
        ['Заявлено участников', 'Сколько команд (для командного) или учеников (для индивидуального/семейного) добавлено в мероприятие.'],
        ['С баллами (участвовали)', 'Сколько участников имеют хотя бы один ненулевой балл хотя бы за один этап.'],
        ['Посещаемость, %', 'Доля участников с баллами от заявленных. 100% — все заявленные реально участвовали.'],
        ['', ''],
        ['Этап', 'Название этапа мероприятия (станция, блиц, финал и т.д.).'],
        ['Средний', 'Среднее арифметическое баллов всех участников по этому этапу.'],
        ['Медиана', 'Серединное значение: половина участников набрала меньше, половина — больше.'],
        ['Мин', 'Минимальный балл по этапу (может быть 0).'],
        ['Макс (факт.)', 'Максимальный фактический балл по этапу (лучший результат участника).'],
        ['Макс (план)', 'Максимальный балл за этап, заданный при создании. Используется для «% от макс.».'],
        ['Нулевых', 'Сколько участников получили ровно 0 баллов.'],
        ['С баллами', 'Сколько участников имеют заполненный (не пустой) балл по этапу.'],
        ['Всего', 'Сколько участников заявлено в мероприятии.'],
        ['', ''],
        ['% от макс.', 'Средний балл делить на плановый максимальный балл. 50% — половина от возможного, 90% — почти все на максимуме.'],
        ['Доля нулей', 'Процент участников, получивших ровно 0 баллов.'],
        ['Разброс (мин–макс)', 'Минимальный и максимальный балл.'],
        ['Оценка', 'Порог по «% от макс.»: < 50% — 🔴 трудный, 50–70% — ⚠️ требует внимания, > 70% — ✅ норма.'],
        ['Проблемные этапы', 'Этапы, отсортированные по «% от макс.»: самые низкие сверху.'],
        ['', ''],
        ['Источник данных', 'Баллы этапов, введённые организатором. Отборочный тур сохраняется, но в сумму для места не идёт.'],
        ['Дата формирования', new Date().toLocaleString('ru-RU')],
    ]
    const ws = XLSX.utils.aoa_to_sheet(rows)
    ws['!cols'] = [{ wch: 28 }, { wch: 95 }]
    XLSX.utils.book_append_sheet(wb, ws, 'Пояснения')
}