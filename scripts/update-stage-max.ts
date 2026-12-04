import 'dotenv/config'
import { PrismaClient } from '../src/generated/prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

// Правила «по умолчанию» по типу этапа (правдоподобные значения)
function defaultMaxByType(type: string, title: string): number {
    const t = title.toLowerCase()
    // Точечные правила по названию (для частных случаев)
    if (t.includes('флешмоб')) return 6      // 1 фото = 1 балл, обычно до 6
    if (t.includes('элиос')) return 20       // 10 слов × 2 балла
    if (t.includes('финал') || t.includes('своя игра') || t.includes('что, где')) return 20
    if (t.includes('rinel')) return 20
    if (t.includes('блиц')) return 20
    if (t.includes('отборочн')) return 30    // тест на знание произведения

    // По типу
    switch (type) {
        case 'qualifying': return 30
        case 'blitz': return 20
        case 'rinel': return 20
        case 'station': return 10
        case 'flashmob': return 6
        case 'elios': return 20
        case 'final_game': return 20
        default: return 10
    }
}

async function main() {
    const stages = await prisma.stage.findMany()
    let updated = 0
    let skipped = 0

    for (const stage of stages) {
        if (stage.maxPoints !== null && stage.maxPoints !== undefined) {
            skipped++
            continue
        }
        const max = defaultMaxByType(stage.type, stage.title)
        await prisma.stage.update({
            where: { id: stage.id },
            data: { maxPoints: max },
        })
        console.log(`  ${stage.title} (${stage.type}) → maxPoints = ${max}`)
        updated++
    }

    console.log(`\nГотово. Обновлено: ${updated}, уже имели максимум: ${skipped}`)
}

main()
    .then(() => prisma.$disconnect())
    .catch((e) => {
        console.error(e)
        prisma.$disconnect()
        process.exit(1)
    })