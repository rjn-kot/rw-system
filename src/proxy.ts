import { auth } from '@/auth'
import { NextResponse } from 'next/server'

export default auth((req) => {
    const { pathname } = req.nextUrl
    const role = (req.auth?.user as any)?.role

    if (pathname.startsWith('/admin') && role !== 'admin') {
        return NextResponse.redirect(new URL('/login', req.url))
    }

    if (pathname.startsWith('/organizer') && role !== 'organizer' && role !== 'admin') {
        return NextResponse.redirect(new URL('/login', req.url))
    }

    return NextResponse.next()
})

export const config = {
    matcher: ['/admin/:path*', '/organizer/:path*'],
}