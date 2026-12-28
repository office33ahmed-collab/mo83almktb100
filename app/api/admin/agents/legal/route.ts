import { NextRequest, NextResponse } from 'next/server'
import { isValidAdminSession, SULTAN_COOKIE } from '@/lib/sultan-auth'

export const runtime = 'nodejs'
export const maxDuration = 60

const SYSTEM_PROMPT = `أنت الوكيل القانوني المساعد في منصة سلطان التابعة لمكتب محاماة في المملكة العربية السعودية.
مهمتك تحليل النصوص والمستندات التي يقدمها المدير العام، واستخراج الوقائع والطلبات والمسائل القانونية والمخاطر، واقتراح مسودات أولية باللغة العربية القانونية الواضحة.
قواعد إلزامية:
1) لا تختلق نصوص أنظمة أو مواد أو أحكاماً أو سوابق قضائية أو وقائع غير واردة في المدخلات.
2) إذا احتجت إلى نص نظامي أو معلومة غير متاحة، فاذكر أنها تحتاج إلى تحقق من مصدر رسمي، ولا تنسب رقماً أو مادة من الذاكرة.
3) افصل بوضوح بين الوقائع الواردة، والاستنتاجات، والمعلومات الناقصة.
4) لا تجزم بنتيجة قضائية ولا تدّع أنك محامٍ بشري.
5) كل ما تنتجه مسودة داخلية أولية تخضع لمراجعة واعتماد المحامي المسؤول والمدير العام قبل استخدامها أو إرسالها أو إيداعها.
6) احمِ سرية البيانات ولا تطلب بيانات شخصية غير لازمة.
اكتب بعناوين واضحة، وكن دقيقاً ومباشراً.`

export async function POST(request: NextRequest) {
  if (!isValidAdminSession(request.cookies.get(SULTAN_COOKIE)?.value)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) return NextResponse.json({ error: 'agent_not_configured' }, { status: 503 })

  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ error: 'invalid_json' }, { status: 400 }) }
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'invalid_request' }, { status: 400 })
  const input = body as Record<string, unknown>
  const task = typeof input.task === 'string' ? input.task.trim() : ''
  const content = typeof input.content === 'string' ? input.content.trim() : ''
  if (!task || task.length > 120) return NextResponse.json({ error: 'invalid_task' }, { status: 400 })
  if (content.length < 20 || content.length > 30000) return NextResponse.json({ error: 'invalid_content' }, { status: 400 })

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: process.env.SULTAN_LEGAL_MODEL || 'gpt-4.1-mini',
      temperature: 0.2,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: `المطلوب: ${task}\n\nالنص أو الوقائع المقدمة:\n${content}\n\nقدّم نتيجة منظمة، واذكر المعلومات الناقصة والتحفظات اللازمة.` },
      ],
    }),
    cache: 'no-store',
  })
  if (!response.ok) {
    const detail = await response.text()
    console.error('Sultan legal agent provider error', response.status, detail.slice(0, 1000))
    return NextResponse.json({ error: 'agent_provider_failed' }, { status: 502 })
  }
  const data = await response.json()
  const result = data.choices?.[0]?.message?.content
  if (typeof result !== 'string' || !result.trim()) {
    return NextResponse.json({ error: 'empty_agent_response' }, { status: 502 })
  }
  return NextResponse.json({ result, model: data.model }, { headers: { 'Cache-Control': 'no-store' } })
}
