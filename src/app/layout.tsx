import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import './globals.css'
import Header from './_components/Header'
import Providers from './_components/Providers'
import { getBackgroundStyle } from '@/lib/settings'

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] })
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Читай и Побеждай',
  description: 'Система рейтинга мероприятий',
}

export const dynamic = 'force-dynamic'

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const bgStyle = await getBackgroundStyle()

  return (
    <html lang="ru">
      <body
        className={`${geistSans.variable} ${geistMono.variable}`}
        style={{
          ...bgStyle,
          minHeight: '100vh',
          margin: 0,
        }}
      >
        <Providers>
          <Header />
          {children}
        </Providers>
      </body>
    </html>
  )
}