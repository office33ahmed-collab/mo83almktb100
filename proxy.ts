import { NextRequest, NextResponse } from 'next/server'
import { isValidAdminSession, SULTAN_COOKIE } from '@/lib/sultan-auth'

export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === '/admin/login') return NextResponse.next()

  const session = request.cookies.get(SULTAN_COOKIE)?.value
  if (!isValidAdminSession(session)) {
    const loginUrl = new URL('/admin/login', request.url)
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/', '/admin/:path*'],
}
