import { prisma } from '@/lib/rating'

export const BG_PRESETS = {
    default: { label: 'Светлый (по умолчанию)', value: '#f7f8fa' },
    warm: { label: 'Тёплый бежевый', value: '#faf6f0' },
    cool: { label: 'Холодный голубой', value: '#f0f6ff' },
    mint: { label: 'Мятный', value: '#f0faf5' },
    lavender: { label: 'Лавандовый', value: '#f6f3fb' },
    gradient: { label: 'Градиент (сине-фиолетовый)', value: 'linear-gradient(135deg, #eef2ff 0%, #faf5ff 100%)' },
    gradientWarm: { label: 'Градиент (тёплый)', value: 'linear-gradient(135deg, #fff7ed 0%, #fef2f2 100%)' },
    dark: { label: 'Тёмный', value: '#1f2937' },
} as const

export type BgKey = keyof typeof BG_PRESETS

export const DEFAULT_BG: BgKey = 'default'

export async function getBackgroundStyle(): Promise<React.CSSProperties> {
    const setting = await prisma.setting.findUnique({ where: { key: 'background' } })

    if (setting && setting.value.startsWith('url(')) {
        // Это картинка (base64)
        return {
            backgroundImage: setting.value,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundAttachment: 'fixed',
        }
    }

    const key = (setting?.value ?? DEFAULT_BG) as BgKey
    const value = BG_PRESETS[key]?.value ?? BG_PRESETS[DEFAULT_BG].value
    return { background: value }
}

export async function getBackgroundKey(): Promise<BgKey | 'custom'> {
    const setting = await prisma.setting.findUnique({ where: { key: 'background' } })
    if (!setting) return DEFAULT_BG
    if (setting.value.startsWith('url(')) return 'custom'
    return (setting.value as BgKey)
}

export async function setBackground(key: string) {
    await prisma.setting.upsert({
        where: { key: 'background' },
        update: { value: key },
        create: { key: 'background', value: key },
    })
}