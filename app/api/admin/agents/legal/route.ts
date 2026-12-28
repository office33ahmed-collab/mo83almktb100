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
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) return NextResponse.json({ error: 'agent_not_configured' }, { status: 503 })

  let form: FormData
  try { form = await request.formData() } catch {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 })
  }
  const taskValue = form.get('task')
  const contentValue = form.get('content')
  const fileValue = form.get('file')
  const task = typeof taskValue === 'string' ? taskValue.trim() : ''
  const content = typeof contentValue === 'string' ? contentValue.trim() : ''
  const file = fileValue instanceof File && fileValue.size > 0 ? fileValue : null

  if (!task || task.length > 120) return NextResponse.json({ error: 'invalid_task' }, { status: 400 })
  if (content.length > 30000) return NextResponse.json({ error: 'invalid_content' }, { status: 400 })
  if (content.length < 20 && !file) return NextResponse.json({ error: 'invalid_content' }, { status: 400 })

  const parts: Array<Record<string, unknown>> = [{
    text: `المهمة المطلوبة: ${task}\n\nالنص أو الوقائع المقدمة:\n${content || 'يرجى تحليل ملف PDF المرفق واستخراج محتواه ووقائعه.'}\n\nقدّم نتيجة منظمة، واذكر المعلومات الناقصة والتحفظات اللازمة.`
  }]
  if (file) {
    const validName = file.name.toLowerCase().endsWith('.pdf')
    const validType = file.type === 'application/pdf'
    if ((!validName && !validType) || file.size > 4 * 1024 * 1024) {
      return NextResponse.json({ error: 'invalid_file' }, { status: 400 })
    }
    const bytes = Buffer.from(await file.arrayBuffer())
    if (bytes.subarray(0, 5).toString() !== '%PDF-') {
      return NextResponse.json({ error: 'invalid_file' }, { status: 400 })
    }
    parts.push({ inline_data: { mime_type: 'application/pdf', data: bytes.toString('base64') } })
  }

  let response: Response
  try {
    response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${process.env.SULTAN_LEGAL_MODEL || 'gemini-3.8-flash'}:generateContent`, {
      method: 'POST',
      headers: { 'x-goog-api-key': apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: 'user', parts }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 8192 },
      }),
      cache: 'no-store',
    })
  } catch (error) {
    console.error('Sultan Gemini connection error', error)
    return NextResponse.json({ error: 'agent_provider_failed' }, { status: 502 })
  }
  if (!response.ok) {
    const detail = await response.text()
    console.error('Sultan Gemini provider error', response.status, detail.slice(0, 1000))
    const code = response.status === 429 ? 'agent_rate_limited' : response.status === 403 ? 'agent_access_denied' : 'agent_provider_failed'
    return NextResponse.json({ error: code }, { status: 502 })
  }
  const data = await response.json()
  const result = (data.candidates?.[0]?.content?.parts || [])
    .map((part: { text?: string }) => part.text || '')
    .join('\n')
  if (!result.trim()) {
    return NextResponse.json({ error: 'empty_agent_response' }, { status: 502 })
  }
  return NextResponse.json({ result, model: data.modelVersion || process.env.SULTAN_LEGAL_MODEL || 'gemini-3.8-flash' }, { headers: { 'Cache-Control': 'no-store' } })
}
