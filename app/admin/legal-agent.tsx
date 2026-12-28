'use client'

import { useState } from 'react'
import { Bot, FileSearch, Scale, LoaderCircle, Copy, Check } from 'lucide-react'

const tasks = [
  'تحليل الوقائع والمستندات',
  'استخراج الدفوع ونقاط القوة والضعف',
  'إعداد مسودة مذكرة قانونية',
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

  async function run() {
    if (content.trim().length < 20 || loading) return
    setLoading(true); setError(''); setResult('')
    try {
      const response = await fetch('/api/admin/agents/legal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task, content }),
      })
      const data = await response.json()
      if (!response.ok) {
        const messages: Record<string, string> = {
          ollama_unavailable: `تعذر الاتصال بـ Ollama على العنوان ${data.endpoint || 'غير معروف'}. التفاصيل: ${data.detail || 'لا توجد تفاصيل إضافية'}`,
          ollama_timeout: 'النموذج استغرق وقتاً أطول من المتوقع في توليد الإجابة. زدنا مهلة الانتظار وخفّضنا طول الإجابة لتناسب سرعة الجهاز؛ أعد المحاولة بعد تحديث المشروع.',
          ollama_provider_failed: 'وصلنا إلى Ollama لكن النموذج رفض الطلب أو تعذر تشغيله. راجع رسالة الخطأ أدناه.',
          ollama_model_missing: `النموذج المطلوب غير مثبت: ${data.model}. النماذج المثبتة حالياً: ${Array.isArray(data.installedModels) && data.installedModels.length ? data.installedModels.join('، ') : 'لا يوجد أي نموذج مثبت'}.`,
          unauthorized: 'انتهت جلسة الدخول. سجّل الدخول مجدداً.',
          invalid_content: 'أدخل نصاً لا يقل عن 20 حرفاً.',
          empty_agent_response: 'انتهى النموذج دون إرجاع نتيجة. حاول مرة أخرى.'
        }
        throw new Error(messages[data.error] || 'تعذر تشغيل الوكيل القانوني.')
      }
      setResult(data.result)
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
      <label className="block text-sm font-bold">نوع المهمة
        <select value={task} onChange={e => setTask(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 font-normal outline-none focus:border-amber-400">
          {tasks.map(item => <option key={item}>{item}</option>)}
        </select>
      </label>
      <label className="block text-sm font-bold">النص أو الوقائع أو مقتطفات المستند
        <textarea value={content} onChange={e => setContent(e.target.value)} rows={11} maxLength={30000} placeholder="ألصق هنا وقائع القضية أو نص العقد أو المستند المراد تحليله..." className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-4 text-sm leading-7 outline-none focus:border-amber-400"/>
        <span className="mt-1 block text-left text-xs text-slate-400">{content.length.toLocaleString('en-US')} / 30,000</span>
      </label>
      <p className="text-xs leading-6 text-slate-500">حالياً ألصق نص المستند هنا. دعم رفع PDF واستخراج نصه سنضيفه بعد اختبار الاتصال المحلي.</p>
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
