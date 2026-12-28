import { NextRequest, NextResponse } from 'next/server'
import { isValidAdminSession, SULTAN_COOKIE } from '@/lib/sultan-auth'

export const runtime = 'nodejs'
export const maxDuration = 600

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

  let body: { task?: unknown; content?: unknown }
  try { body = await request.json() } catch {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 })
  }
  const task = typeof body.task === 'string' ? body.task.trim() : ''
  const content = typeof body.content === 'string' ? body.content.trim() : ''

  if (!task || task.length > 120) return NextResponse.json({ error: 'invalid_task' }, { status: 400 })
  if (content.length < 20 || content.length > 30000) {
    return NextResponse.json({ error: 'invalid_content' }, { status: 400 })
  }

  // Ollama must run on the same computer as this Next.js server.
  // For local use, the default endpoint is http://127.0.0.1:11434.
  const baseUrl = (process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434').replace(/\/$/, '')
  const model = process.env.OLLAMA_MODEL || 'qwen2.5:7b'

  // Check the local Ollama service and installed model before starting generation.
  let installedModels: string[] = []
  try {
    const tagsResponse = await fetch(`${baseUrl}/api/tags`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    })
    if (!tagsResponse.ok) throw new Error(`Ollama tags returned ${tagsResponse.status}`)
    const tags = await tagsResponse.json()
    installedModels = Array.isArray(tags.models)
      ? tags.models.map((item: { name?: string }) => item.name).filter((name: unknown): name is string => typeof name === 'string')
      : []
  } catch (error) {
    console.error('Sultan Ollama health check failed', error)
    return NextResponse.json({ error: 'ollama_unavailable', detail: error instanceof Error ? error.message : String(error), endpoint: baseUrl }, { status: 503 })
  }

  if (!installedModels.includes(model)) {
    return NextResponse.json({
      error: 'ollama_model_missing',
      model,
      installedModels,
    }, { status: 503 })
  }

  // Process long documents in ordered sections so the model does not silently truncate
  // the input or spend its entire output budget on the first pages.
  const chunkSize = 9000
  const chunks: string[] = []
  for (let offset = 0; offset < content.length; offset += chunkSize) {
    chunks.push(content.slice(offset, offset + chunkSize))
  }

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const encoder = new TextEncoder()
      const send = (value: unknown) => controller.enqueue(encoder.encode(JSON.stringify(value) + '\n'))
      try {
        for (let index = 0; index < chunks.length; index++) {
          const response = await fetch(`${baseUrl}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              model,
              stream: true,
              keep_alive: '10m',
              messages: [
                { role: 'system', content: SYSTEM_PROMPT },
                { role: 'user', content: `المهمة المطلوبة: ${task}

هذه القطعة ${index + 1} من ${chunks.length} من المستند الأصلي.
تعليمات مهمة: ${task.includes('إعادة صياغة') || task.includes('ترجمة') ? 'أعد صياغة جميع الجمل والبنود دون حذف أو اختصار، وحافظ على ترتيبها وأرقامها وأسماء الأطراف والمبالغ والتواريخ. لا تضف بنوداً غير موجودة.' : 'حلل هذه القطعة بعناية ولا تخترع وقائع أو معلومات.'}

النص:
${chunks[index]}` },
              ],
              options: { temperature: 0.2, num_ctx: 8192, num_predict: 4096 },
            }),
            cache: 'no-store',
            signal: AbortSignal.timeout(480000),
          })
          if (!response.ok || !response.body) {
            const detail = await response.text()
            send({ error: 'ollama_provider_failed', detail: detail.slice(0, 500), failedPart: index + 1, totalParts: chunks.length })
            controller.close()
            return
          }
          const reader = response.body.getReader()
          const decoder = new TextDecoder()
          let pending = ''
          while (true) {
            const { value, done } = await reader.read()
            if (done) break
            pending += decoder.decode(value, { stream: true })
            const lines = pending.split('\n')
            pending = lines.pop() || ''
            for (const line of lines) {
              if (!line.trim()) continue
              const item = JSON.parse(line)
              const delta = item.message?.content
              if (typeof delta === 'string' && delta) send({ delta })
              if (item.error) throw new Error(item.error)
            }
          }
          if (pending.trim()) {
            const item = JSON.parse(pending)
            const delta = item.message?.content
            if (typeof delta === 'string' && delta) send({ delta })
            if (item.error) throw new Error(item.error)
          }
        }
        send({ done: true })
      } catch (error) {
        console.error('Sultan Ollama streaming failed', error)
        send({ error: 'ollama_stream_failed', detail: error instanceof Error ? error.message : String(error) })
      } finally {
        controller.close()
      }
    },
  })
  return new Response(stream, {
    headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store, no-transform', 'X-Accel-Buffering': 'no' },
  })
}
