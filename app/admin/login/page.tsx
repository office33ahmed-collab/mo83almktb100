'use client'

import { FormEvent, useState } from 'react'
import { useRouter } from 'next/navigation'
import { LockKeyhole, Scale } from 'lucide-react'

export default function SultanLoginPage() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      const result = await response.json()
      if (!response.ok) {
        setError(result.error || 'تعذر تسجيل الدخول.')
        return
      }
      router.replace('/admin')
      router.refresh()
    } catch {
      setError('تعذر الاتصال بالخادم. حاول مرة أخرى.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main dir="rtl" className="flex min-h-screen items-center justify-center bg-[#f4f6f9] px-4 py-10 text-slate-800">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-900/5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400 text-[#172337]"><Scale size={27}/></div>
        <h1 className="mt-5 text-center text-2xl font-bold text-[#172337]">سلطان</h1>
        <p className="mt-2 text-center text-sm text-slate-500">الدخول الخاص بالمدير العام</p>
        <form onSubmit={submit} className="mt-8 space-y-4">
          <label className="block text-sm font-semibold" htmlFor="password">كلمة المرور</label>
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 focus-within:border-amber-400">
            <LockKeyhole size={18} className="text-slate-400"/>
            <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} className="h-12 w-full bg-transparent text-sm outline-none" placeholder="أدخل كلمة المرور"/>
          </div>
          {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          <button type="submit" disabled={loading || !password} className="w-full rounded-xl bg-[#172337] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#243650] disabled:cursor-not-allowed disabled:opacity-60">
            {loading ? 'جارٍ التحقق...' : 'دخول إلى منصة سلطان'}
          </button>
        </form>
        <p className="mt-6 text-center text-xs leading-6 text-slate-400">منصة إدارية خاصة. لا توجد حسابات دخول للموظفين أو الوكلاء.</p>
      </section>
    </main>
  )
}
