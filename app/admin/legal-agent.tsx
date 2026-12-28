'use client'

import { useRef, useState } from 'react'
import { Bot, FileSearch, Scale, LoaderCircle, Copy, Check, Upload, X, FileText } from 'lucide-react'

declare global {
  interface Window { pdfjsLib?: any }
}

const tasks = [
  'تحليل الوقائع والمستندات',
  'استخراج الدفوع ونقاط القوة والضعف',
  'إعداد مسودة مذكرة قانونية',
  'إعادة صياغة الاتفاقية كاملة باللغة العربية',
  'مراجعة عقد وتحديد المخاطر',
  'صياغة خطاب أو إنذار قانوني',
]

export default function LegalAgent() {
  const [task, setTask] = useState(tasks[0])
  const [content, setContent] = useState('')
  const [result, setResult] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const [fileName, setFileName] = useState('')
  const [readingFile, setReadingFile] = useState(false)
  const [fileError, setFileError] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)

  async function loadPdfLibrary() {
    if (window.pdfjsLib) return window.pdfjsLib
    await new Promise<void>((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>('script[data-sultan-pdfjs]')
      if (existing) {
        existing.addEventListener('load', () => resolve(), { once: true })
        existing.addEventListener('error', () => reject(new Error('تعذر تحميل قارئ PDF')), { once: true })
        return
      }
      const script = document.createElement('script')
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'
      script.async = true
      script.dataset.sultanPdfjs = 'true'
      script.onload = () => resolve()
      script.onerror = () => reject(new Error('تعذر تحميل قارئ PDF. تحقق من اتصال الإنترنت.'))
      document.head.appendChild(script)
    })
    if (!window.pdfjsLib) throw new Error('لم يتم تهيئة قارئ PDF بشكل صحيح.')
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'
    return window.pdfjsLib
  }

  async function readPdf(file?: File) {
    if (!file) return
    setFileError('')
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setFileError('اختر ملف PDF فقط.')
      return
    }
    if (file.size > 15 * 1024 * 1024) {
      setFileError('حجم الملف يتجاوز 15 ميجابايت.')
      return
    }
    setReadingFile(true)
    try {
      const pdfjs = await loadPdfLibrary()
      const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise
      const pages: string[] = []
      let total = 0
      for (let pageNo = 1; pageNo <= pdf.numPages && total < 30000; pageNo++) {
        const page = await pdf.getPage(pageNo)
        const textContent = await page.getTextContent()
        const pageText = textContent.items.map((item: any) => typeof item.str === 'string' ? item.str : '').join(' ')
        if (pageText.trim()) pages.push(`[صفحة ${pageNo}]\n${pageText}`)
        total += pageText.length
      }
      const extracted = pages.join('\n\n').slice(0, 30000)
      if (!extracted.trim()) throw new Error('لم أجد نصاً قابلاً للاستخراج. قد يكون الملف صوراً ممسوحة ضوئياً ويحتاج إلى OCR.')
      setContent(extracted)
      setFileName(file.name)
    } catch (err) {
      setFileError(err instanceof Error ? err.message : 'تعذر قراءة الملف.')
    } finally {
      setReadingFile(false)
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  async function run() {
    if (content.trim().length < 20 || loading) return
    setLoading(true); setError(''); setResult('')
    try {
      const response = await fetch('/api/admin/agents/legal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task, content }),
      })
      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.detail || data.error || 'تعذر تشغيل الوكيل القانوني.')
      }
      if (!response.body) throw new Error('المتصفح لم يدعم عرض النتيجة المتدفقة.')
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let pending = ''
      let received = ''
      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        pending += decoder.decode(value, { stream: true })
        const lines = pending.split('\\n')
        pending = lines.pop() || ''
        for (const line of lines) {
          if (!line.trim()) continue
          const item = JSON.parse(line)
          if (item.error) throw new Error(item.detail || item.error)
          if (typeof item.delta === 'string') {
            received += item.delta
            setResult(received)
          }
        }
      }
      if (pending.trim()) {
        const item = JSON.parse(pending)
        if (item.error) throw new Error(item.detail || item.error)
        if (typeof item.delta === 'string') {
          received += item.delta
          setResult(received)
        }
      }
      if (!received.trim()) throw new Error('انتهى النموذج دون إرجاع نتيجة.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ غير متوقع.')
    } finally { setLoading(false) }
  }

  async function copyResult() {
    await navigator.clipboard.writeText(result)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  return <div className="space-y-5">
    <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4 text-sm leading-7 text-blue-900">
      <div className="flex items-center gap-2 font-bold"><Scale size={18}/> الوكيل القانوني – يعمل محلياً عبر Ollama</div>
      <p className="mt-1">يُعالج النص على جهاز المكتب عبر النموذج المحلي، دون إرسال محتوى القضية إلى واجهة OpenAI أو Gemini السحابية. لا يرسل الوكيل أي شيء ولا يودع مستندات قضائية.</p>
    </div>
    <div className="grid gap-4">
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
        <div className="mb-2 text-sm font-bold">رفع مستند PDF</div>
        <input ref={fileInput} type="file" accept="application/pdf,.pdf" className="hidden" onChange={e => readPdf(e.target.files?.[0])}/>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => fileInput.current?.click()} disabled={readingFile} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-50">{readingFile ? <><LoaderCircle size={16} className="animate-spin"/> جارٍ قراءة الملف...</> : <><Upload size={16}/> اختيار ملف PDF</>}</button>
          {fileName && <span className="inline-flex items-center gap-2 text-xs text-emerald-700"><FileText size={15}/>{fileName}<button type="button" aria-label="إزالة الملف" onClick={() => { setFileName(''); setContent('') }}><X size={15}/></button></span>}
        </div>
        <p className="mt-2 text-xs leading-6 text-slate-500">يُستخرج النص من ملفات PDF محلياً في المتصفح قبل إرساله إلى نموذج Ollama على جهاز المكتب. الحد الأقصى 15 ميجابايت و30 ألف حرف.</p>
        {fileError && <p role="alert" className="mt-2 text-xs text-red-700">{fileError}</p>}
      </div>
      <label className="block text-sm font-bold">نوع المهمة
        <select value={task} onChange={e => setTask(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 font-normal outline-none focus:border-amber-400">
          {tasks.map(item => <option key={item}>{item}</option>)}
        </select>
      </label>
      <label className="block text-sm font-bold">النص أو الوقائع أو مقتطفات المستند
        <textarea value={content} onChange={e => setContent(e.target.value)} rows={11} maxLength={30000} placeholder="ألصق هنا وقائع القضية أو نص العقد أو المستند المراد تحليله..." className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-4 text-sm leading-7 outline-none focus:border-amber-400"/>
        <span className="mt-1 block text-left text-xs text-slate-400">{content.length.toLocaleString('en-US')} / 30,000</span>
      </label>
      <p className="text-xs leading-6 text-slate-500">لترجمة أو إعادة صياغة العقد كاملاً، اختر «إعادة صياغة الاتفاقية كاملة باللغة العربية» من نوع المهمة. سيحافظ الوكيل على ترتيب البنود وأرقامها دون تحويلها إلى ملخص.</p>
      <button onClick={run} disabled={loading || content.trim().length < 20} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#172337] px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">
        {loading ? <><LoaderCircle size={17} className="animate-spin"/> يجري التحليل...</> : <><Bot size={17}/> تشغيل الوكيل القانوني</>}
      </button>
    </div>
    {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-700">{error}</div>}
    {result && <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-bold"><FileSearch size={18}/> نتيجة التحليل</div>
        <button onClick={copyResult} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold">{copied ? <Check size={15}/> : <Copy size={15}/>} {copied ? 'تم النسخ' : 'نسخ النتيجة'}</button>
      </div>
      <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-8 text-slate-700">{result}</pre>
      <p className="mt-5 border-t border-amber-100 pt-4 text-xs leading-6 text-amber-800">تنبيه: هذه مسودة مساعدة وليست رأياً قانونياً نهائياً. يجب التحقق من الأنظمة والمراجع ومراجعتها واعتمادها بشرياً قبل استخدامها.</p>
    </section>}
  </div>
}
