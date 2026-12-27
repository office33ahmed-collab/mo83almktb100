import { NextResponse } from 'next/server'
import { SULTAN_COOKIE } from '@/lib/sultan-auth'

export async function POST() {
  const response = NextResponse.json({ ok: true })
  response.cookies.set(SULTAN_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: 0,
  })
  return response
}
