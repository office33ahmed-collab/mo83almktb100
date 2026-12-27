import { NextRequest, NextResponse } from 'next/server'
import { createAdminSession, isAdminPasswordValid, SULTAN_COOKIE } from '@/lib/sultan-auth'

export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  let body: { password?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'طلب غير صالح' }, { status: 400 })
  }

  if (!process.env.SULTAN_ADMIN_PASSWORD || (process.env.SULTAN_SESSION_SECRET || '').length < 32) {
    return NextResponse.json({ error: 'لم يكتمل إعداد الدخول الآمن في Vercel بعد.' }, { status: 503 })
  }

  if (!isAdminPasswordValid(body.password || '')) {
    return NextResponse.json({ error: 'كلمة المرور غير صحيحة.' }, { status: 401 })
  }

  const session = createAdminSession()
  const response = NextResponse.json({ ok: true })
  response.cookies.set(SULTAN_COOKIE, session.value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: session.maxAge,
  })
  return response
}
