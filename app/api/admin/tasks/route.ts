import { NextRequest, NextResponse } from 'next/server'
import { isValidAdminSession, SULTAN_COOKIE } from '@/lib/sultan-auth'

export const runtime = 'nodejs'

function authorized(request: NextRequest) {
  return isValidAdminSession(request.cookies.get(SULTAN_COOKIE)?.value)
}

function config() {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  return { url: url.replace(/\/$/, ''), key }
}

export async function GET(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const settings = config()
  if (!settings) return NextResponse.json({ error: 'database_not_configured' }, { status: 503 })
  const response = await fetch(`${settings.url}/rest/v1/sultan_tasks?select=id,title,owner,priority,status,due_date,created_at&order=created_at.desc`, {
    headers: { apikey: settings.key, Authorization: `Bearer ${settings.key}` },
    cache: 'no-store',
  })
  if (!response.ok) return NextResponse.json({ error: 'database_read_failed' }, { status: 502 })
  return NextResponse.json({ tasks: await response.json() }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const settings = config()
  if (!settings) return NextResponse.json({ error: 'database_not_configured' }, { status: 503 })

  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ error: 'invalid_json' }, { status: 400 }) }
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'invalid_task' }, { status: 400 })

  const input = body as Record<string, unknown>
  const title = typeof input.title === 'string' ? input.title.trim() : ''
  const owner = typeof input.owner === 'string' && input.owner.trim() ? input.owner.trim() : 'سلطان'
  const priority = ['منخفضة', 'عادية', 'مرتفعة', 'عاجلة'].includes(String(input.priority)) ? String(input.priority) : 'عادية'
  if (title.length < 2 || title.length > 240) return NextResponse.json({ error: 'invalid_title' }, { status: 400 })

  const response = await fetch(`${settings.url}/rest/v1/sultan_tasks`, {
    method: 'POST',
    headers: {
      apikey: settings.key,
      Authorization: `Bearer ${settings.key}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify({ title, owner, priority }),
    cache: 'no-store',
  })
  if (!response.ok) return NextResponse.json({ error: 'database_write_failed' }, { status: 502 })
  const rows = await response.json()
  return NextResponse.json({ task: rows[0] }, { status: 201, headers: { 'Cache-Control': 'no-store' } })
}
