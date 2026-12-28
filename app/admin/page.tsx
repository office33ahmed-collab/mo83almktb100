'use client'

import { useEffect, useMemo, useState } from 'react'
import LegalAgent from './legal-agent'
import {
  Activity, ArrowDownLeft, ArrowUpLeft, Bell, BriefcaseBusiness, CalendarDays,
  CheckCircle2, ChevronLeft, CircleAlert, Clock3, FileText, LayoutDashboard,
  Mail, MessageCircle, Search, Settings, ShieldCheck, Sparkles, Users, Wallet,
  Workflow, Menu, X, Bot, Send, TrendingUp, ClipboardList,
} from 'lucide-react'

type Section = 'overview' | 'agents' | 'team' | 'tasks' | 'communications' | 'approvals'

const nav: { id: Section; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'الرئيسية', icon: LayoutDashboard },
  { id: 'agents', label: 'الوكلاء الذكيون', icon: Bot },
  { id: 'team', label: 'الموظفون', icon: Users },
  { id: 'tasks', label: 'المهام', icon: ClipboardList },
  { id: 'communications', label: 'مركز التواصل', icon: MessageCircle },
  { id: 'approvals', label: 'الموافقات', icon: ShieldCheck },
]

const agents = [
  { name: 'وكيل الشؤون القانونية', desc: 'الأبحاث والمذكرات والعقود', status: 'قيد التجهيز', color: 'blue' },
  { name: 'وكيل خدمة العملاء', desc: 'استقبال الطلبات وتصنيفها ومتابعتها', status: 'قيد التجهيز', color: 'emerald' },
  { name: 'وكيل السكرتارية', desc: 'البريد والمواعيد والمراسلات', status: 'قيد التجهيز', color: 'violet' },
  { name: 'وكيل التسويق', desc: 'الحملات والمحتوى والعملاء المحتملون', status: 'قيد التجهيز', color: 'amber' },
  { name: 'الوكيل المالي', desc: 'الفواتير والمصروفات والتقارير', status: 'قيد التجهيز', color: 'rose' },
  { name: 'وكيل الموارد البشرية', desc: 'الموظفون والمهام والتقارير', status: 'قيد التجهيز', color: 'cyan' },
]

type Task = { id: string; title: string; owner: string; priority: string; status: string; state?: string }

const staff = [
  { name: 'أحمد الأحمد', role: 'الإدارة والتسويق واستقبال العملاء', initials: 'أح' },
  { name: 'مازن عبد الباري', role: 'مستشار قانوني', initials: 'مب' },
  { name: 'مؤيد الحملي', role: 'محامٍ متدرب', initials: 'مح' },
]

export default function SultanDashboard() {
  const [section, setSection] = useState<Section>('overview')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [notice, setNotice] = useState('يجري التحقق من اتصال قاعدة البيانات.')
  const [tasks, setTasks] = useState<Task[]>([])
  const [taskTitle, setTaskTitle] = useState('')
  const [taskOwner, setTaskOwner] = useState('سلطان')
  const [taskPriority, setTaskPriority] = useState('عادية')
  const [savingTask, setSavingTask] = useState(false)
  const [databaseReady, setDatabaseReady] = useState(false)

  useEffect(() => {
    fetch('/api/admin/tasks', { cache: 'no-store' })
      .then(async (response) => {
        const data = await response.json()
        if (!response.ok) throw new Error(data.error || 'تعذر الاتصال بقاعدة البيانات')
        setTasks(data.tasks || [])
        setDatabaseReady(true)
        setNotice('قاعدة البيانات متصلة. المهام تُحفظ وتُسترجع مباشرة.')
      })
      .catch(() => {
        setDatabaseReady(false)
        setNotice('قاعدة البيانات لم تُربط بعد. أضف متغيرات Supabase في Vercel وشغّل ترحيل قاعدة البيانات.')
      })
  }, [])

  async function addTask() {
    if (taskTitle.trim().length < 2 || savingTask) return
    setSavingTask(true)
    try {
      const response = await fetch('/api/admin/tasks', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: taskTitle, owner: taskOwner, priority: taskPriority }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'تعذر حفظ المهمة')
      setTasks((current) => [data.task, ...current])
      setTaskTitle('')
      setNotice('تم حفظ المهمة في قاعدة البيانات بنجاح.')
    } catch {
      setNotice('تعذر حفظ المهمة. تحقق من إعدادات قاعدة البيانات ثم أعد المحاولة.')
    } finally { setSavingTask(false) }
  }

  const activeTitle = nav.find((item) => item.id === section)?.label ?? 'الرئيسية'
  const filteredTasks = useMemo(
    () => tasks.filter((task) => `${task.title} ${task.owner}`.includes(query.trim())),
    [query],
  )

  function selectSection(id: Section) {
    setSection(id)
    setMobileOpen(false)
  }

  return (
    <main className="min-h-screen bg-[#f4f6f9] text-slate-800" dir="rtl">
      <div className="flex min-h-screen">
        {mobileOpen && <button aria-label="إغلاق القائمة" onClick={() => setMobileOpen(false)} className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden" />}
        <aside className={`fixed inset-y-0 right-0 z-40 flex w-[278px] flex-col border-l border-slate-200 bg-[#172337] text-white transition-transform lg:static lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'}`}>
          <div className="flex h-[82px] items-center justify-between border-b border-white/10 px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-400 text-[#172337]"><ScaleMark /></div>
              <div><div className="text-lg font-bold">سلطان</div><div className="text-xs text-slate-300">الإدارة التنفيذية الرقمية</div></div>
            </div>
            <button onClick={() => setMobileOpen(false)} className="rounded-lg p-2 text-slate-300 hover:bg-white/10 lg:hidden" aria-label="إغلاق"><X size={19}/></button>
          </div>
          <div className="mx-4 mt-5 rounded-2xl border border-white/10 bg-white/[0.06] p-4">
            <div className="flex items-center gap-2 text-sm font-semibold"><span className="h-2 w-2 rounded-full bg-amber-400"/><span>المدير التنفيذي</span></div>
            <p className="mt-2 text-xs leading-6 text-slate-300">يقود الوكلاء ويتابع أعمال المكتب تحت إشراف المدير العام.</p>
          </div>
          <div className="px-5 pb-2 pt-7 text-[10px] font-bold tracking-[.18em] text-slate-400">مساحة العمل</div>
          <nav className="space-y-1 px-3">
            {nav.map((item) => {
              const Icon = item.icon
              const active = section === item.id
              return <button key={item.id} onClick={() => selectSection(item.id)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-right text-sm transition ${active ? 'bg-amber-400 font-bold text-[#172337] shadow-lg shadow-black/10' : 'text-slate-300 hover:bg-white/[0.08] hover:text-white'}`}>
                <Icon size={18}/><span className="flex-1">{item.label}</span>{active && <ChevronLeft size={16}/>}
              </button>
            })}
          </nav>
          <div className="mt-auto p-4">
            <div className="rounded-2xl bg-white/[0.06] p-4">
              <div className="flex items-center gap-2 text-sm font-semibold"><ShieldCheck size={17} className="text-amber-300"/> صلاحيات محكومة</div>
              <p className="mt-2 text-xs leading-5 text-slate-300">الإجراءات القانونية والمالية الحساسة تتطلب اعتماداً بشرياً.</p>
            </div>
            <button onClick={() => setNotice('إعدادات النظام ستتاح بعد إضافة تسجيل الدخول وإدارة الصلاحيات.')} className="mt-3 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-300 hover:bg-white/[0.08]"><Settings size={18}/> إعدادات النظام</button>
          </div>
        </aside>

        <section className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 flex h-[82px] items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur md:px-8">
            <div className="flex items-center gap-3">
              <button onClick={() => setMobileOpen(true)} className="rounded-xl border border-slate-200 p-2 lg:hidden" aria-label="فتح القائمة"><Menu size={19}/></button>
              <div><div className="text-xs text-slate-500">مكتب نواف الحكمي للمحاماة</div><h1 className="mt-1 text-lg font-bold text-slate-900">{activeTitle}</h1></div>
            </div>
            <div className="flex items-center gap-2 md:gap-4">
              <div className="hidden items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-xs text-slate-500 sm:flex"><span className="h-2 w-2 rounded-full bg-amber-500"/> بيئة تجريبية</div>
              <button onClick={() => setNotice('لا توجد إشعارات حقيقية بعد. ستظهر هنا تنبيهات المهام والموافقات بعد ربط النظام.')} className="relative rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50" aria-label="الإشعارات"><Bell size={18}/><span className="absolute -left-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-amber-500"/></button>
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#172337] text-sm font-bold text-white">ن</div>
            </div>
          </header>

          <div className="mx-auto max-w-[1440px] space-y-6 p-4 md:p-8">
            <div className="flex flex-col justify-between gap-4 rounded-3xl bg-[#172337] p-6 text-white md:flex-row md:items-center md:p-8">
              <div className="max-w-2xl">
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs text-amber-200"><Sparkles size={14}/> مركز القيادة</div>
                <h2 className="text-2xl font-bold md:text-3xl">مرحباً، أنا سلطان</h2>
                <p className="mt-3 text-sm leading-7 text-slate-300">المدير التنفيذي الرقمي للمكتب. من هنا ستتم إدارة الوكلاء والموظفين والمهام وقنوات التواصل من مكان واحد.</p>
              </div>
              <div className="flex min-w-[190px] items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.07] p-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400 text-[#172337]"><Bot size={25}/></div>
                <div><div className="text-sm font-bold">سلطان</div><div className="mt-1 text-xs text-amber-200">بانتظار التهيئة التقنية</div></div>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900"><CircleAlert size={19} className="mt-0.5 shrink-0"/><span>{notice}</span></div>

            {section === 'overview' && <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Metric icon={Bot} label="الوكلاء المخطط لهم" value="6" foot="بانتظار البناء والربط" tone="amber"/>
                <Metric icon={Users} label="الموظفون" value="3" foot="ضمن الهيكل الحالي" tone="blue"/>
                <Metric icon={ClipboardList} label="المهام التجريبية" value={String(tasks.length)} foot="مهام محفوظة في قاعدة البيانات" tone="violet"/>
                <Metric icon={ShieldCheck} label="الموافقات" value="0" foot="لا توجد طلبات فعلية" tone="emerald"/>
              </div>
              <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
                <Panel title="الوكلاء تحت إدارة سلطان" subtitle="الهيكل التشغيلي المستهدف" action="عرض الوكلاء" onAction={() => selectSection('agents')}>
                  <div className="grid gap-3 sm:grid-cols-2">{agents.slice(0,4).map((agent) => <AgentTile key={agent.name} {...agent}/>)}</div>
                </Panel>
                <Panel title="قنوات التواصل" subtitle="التكاملات التي سنربطها لاحقاً">
                  <Channel icon={Mail} title="البريد الإلكتروني" detail="قراءة وتصنيف وصياغة ومتابعة" state="غير مربوط"/>
                  <Channel icon={MessageCircle} title="واتساب المكتب" detail="استقبال العملاء والردود" state="غير مربوط"/>
                  <Channel icon={BriefcaseBusiness} title="موقع المكتب" detail="طلبات الاستشارات والعملاء" state="موجود – يحتاج تكامل"/>
                </Panel>
              </div>
              <Panel title="متابعة المهام" subtitle="المهام المسجلة فعلياً" action="كل المهام" onAction={() => selectSection('tasks')}>
                <TaskTable items={tasks.slice(0,3)}/>
              </Panel>
            </>}

            {section === 'agents' && <div className="space-y-6"><Panel title="الوكيل القانوني" subtitle="تشغيل التحليل والصياغة القانونية بمراجعتك"><LegalAgent /></Panel><Panel title="بقية الوكلاء" subtitle="ستتم برمجتهم بعد اعتماد وتشغيل الوكيل الأول"><div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{agents.filter((agent) => !agent.name.includes('القانونية')).map((agent) => <AgentTile key={agent.name} {...agent}/>)}</div></Panel></div>}
            {section === 'team' && <Panel title="فريق المكتب" subtitle="الأسماء والمسؤوليات المسجلة في تصور المشروع"><div className="grid gap-3 md:grid-cols-3">{staff.map((person) => <div key={person.name} className="rounded-2xl border border-slate-200 p-5"><div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 font-bold text-slate-700">{person.initials}</div><div className="mt-4 font-bold">{person.name}</div><div className="mt-1 text-sm leading-6 text-slate-500">{person.role}</div><div className="mt-4 text-xs text-amber-700">بانتظار ربط حساب الموظف</div></div>)}</div></Panel>}
            {section === 'tasks' && <Panel title="إدارة المهام" subtitle="إنشاء المهام وحفظها في قاعدة البيانات"><div className="mb-5 grid gap-3 rounded-2xl bg-slate-50 p-4 md:grid-cols-[2fr_1fr_1fr_auto]"><input value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="اكتب عنوان المهمة..." className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none"/><input value={taskOwner} onChange={(e) => setTaskOwner(e.target.value)} placeholder="المسؤول" className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none"/><select value={taskPriority} onChange={(e) => setTaskPriority(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm"><option>منخفضة</option><option>عادية</option><option>مرتفعة</option><option>عاجلة</option></select><button onClick={addTask} disabled={!databaseReady || savingTask || taskTitle.trim().length < 2} className="rounded-xl bg-[#172337] px-5 py-3 text-sm font-bold text-white disabled:opacity-40">{savingTask ? 'جارٍ الحفظ...' : 'إضافة المهمة'}</button></div><div className="mb-4 flex max-w-sm items-center gap-2 rounded-xl border border-slate-200 px-3"><Search size={17} className="text-slate-400"/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث عن مهمة أو مسؤول..." className="w-full bg-transparent py-3 text-sm outline-none"/></div><TaskTable items={filteredTasks}/></Panel>}
            {section === 'communications' && <Panel title="مركز التواصل" subtitle="قنوات المكتب التي ستدار من خلال سلطان"><div className="grid gap-4 md:grid-cols-3"><ChannelCard icon={Mail} title="البريد الإلكتروني" detail="ربط صندوق بريد المكتب، قراءة الرسائل، تصنيفها، إعداد المسودات والإرسال وفق الصلاحيات."/><ChannelCard icon={MessageCircle} title="WhatsApp Business" detail="ربط منصة واتساب الرسمية لاستقبال رسائل العملاء وإدارة المحادثات والتحويل للموظف المختص."/><ChannelCard icon={BriefcaseBusiness} title="الموقع الإلكتروني" detail="استقبال نماذج طلب الاستشارة وإضافتها إلى سجل العملاء والمهام."/></div></Panel>}
            {section === 'approvals' && <Panel title="مركز الموافقات" subtitle="القرارات التي يجب أن تبقى تحت اعتمادك"><div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center"><ShieldCheck className="mx-auto text-slate-300" size={36}/><div className="mt-3 font-bold">لا توجد موافقات معلقة</div><p className="mt-2 text-sm text-slate-500">ستظهر هنا مسودات المذكرات والالتزامات والتسويات والقرارات الحساسة قبل اعتمادها.</p></div></Panel>}

            <footer className="flex flex-col justify-between gap-2 border-t border-slate-200 py-5 text-xs text-slate-400 md:flex-row"><span>سلطان · الإدارة التنفيذية الرقمية</span><span>نسخة واجهة أولية – لا تتصل حالياً بأي بيانات حقيقية</span></footer>
          </div>
        </section>
      </div>
    </main>
  )
}

function ScaleMark() {
  return <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v17M7 20h10M5 6h14M12 3l-2 3m2-3 2 3M5 6l-3 7h6L5 6Zm14 0-3 7h6l-3-7Z"/><path d="M3 13c.5 2 4.5 2 5 0m8 0c.5 2 4.5 2 5 0"/></svg>
}

function Metric({ icon: Icon, label, value, foot, tone }: { icon: typeof Bot; label: string; value: string; foot: string; tone: string }) {
  const tones: Record<string,string> = { amber:'bg-amber-50 text-amber-700', blue:'bg-blue-50 text-blue-700', violet:'bg-violet-50 text-violet-700', emerald:'bg-emerald-50 text-emerald-700' }
  return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/40"><div className="flex items-center justify-between"><span className="text-sm text-slate-500">{label}</span><span className={`rounded-xl p-2.5 ${tones[tone]}`}><Icon size={19}/></span></div><div className="mt-4 text-3xl font-bold tracking-tight text-slate-900">{value}</div><div className="mt-1 text-xs text-slate-400">{foot}</div></div>
}

function Panel({ title, subtitle, action, onAction, children }: { title: string; subtitle: string; action?: string; onAction?: () => void; children: React.ReactNode }) {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/30 md:p-6"><div className="mb-5 flex items-center justify-between gap-3"><div><h3 className="font-bold text-slate-900">{title}</h3><p className="mt-1 text-xs text-slate-400">{subtitle}</p></div>{action && <button onClick={onAction} className="shrink-0 text-xs font-bold text-[#8b681a] hover:underline">{action}</button>}</div>{children}</section>
}

function AgentTile({ name, desc, status, color }: { name: string; desc: string; status: string; color: string }) {
  const colors: Record<string,string> = { blue:'bg-blue-50 text-blue-700', emerald:'bg-emerald-50 text-emerald-700', violet:'bg-violet-50 text-violet-700', amber:'bg-amber-50 text-amber-700', rose:'bg-rose-50 text-rose-700', cyan:'bg-cyan-50 text-cyan-700' }
  return <div className="flex gap-3 rounded-2xl border border-slate-200 p-4"><div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${colors[color]}`}><Bot size={20}/></div><div className="min-w-0 flex-1"><div className="text-sm font-bold">{name}</div><div className="mt-1 text-xs leading-5 text-slate-500">{desc}</div><div className="mt-3 text-[11px] font-semibold text-amber-700">{status}</div></div></div>
}

function Channel({ icon: Icon, title, detail, state }: { icon: typeof Mail; title: string; detail: string; state: string }) {
  return <div className="flex items-center gap-3 border-b border-slate-100 py-3 last:border-0"><div className="rounded-xl bg-slate-100 p-2.5 text-slate-600"><Icon size={18}/></div><div className="min-w-0 flex-1"><div className="text-sm font-semibold">{title}</div><div className="mt-1 text-xs text-slate-400">{detail}</div></div><span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] text-slate-500">{state}</span></div>
}

function ChannelCard({ icon: Icon, title, detail }: { icon: typeof Mail; title: string; detail: string }) {
  return <div className="rounded-2xl border border-slate-200 p-5"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-700"><Icon size={21}/></div><h4 className="mt-4 font-bold">{title}</h4><p className="mt-2 text-sm leading-7 text-slate-500">{detail}</p><div className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-amber-700"><Clock3 size={14}/> يتطلب إعداد التكامل</div></div>
}

function TaskTable({ items }: { items: { id?: string; title: string; owner: string; priority: string; status?: string; state?: string }[] }) {
  if (!items.length) return <div className="py-8 text-center text-sm text-slate-400">لا توجد نتائج مطابقة.</div>
  return <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-right text-sm"><thead><tr className="border-b border-slate-100 text-xs text-slate-400"><th className="pb-3 font-medium">المهمة</th><th className="pb-3 font-medium">المسؤول</th><th className="pb-3 font-medium">الأولوية</th><th className="pb-3 font-medium">الحالة</th></tr></thead><tbody>{items.map((item) => <tr key={item.id ?? item.title} className="border-b border-slate-50 last:border-0"><td className="py-4 font-semibold text-slate-700">{item.title}</td><td className="py-4 text-slate-500">{item.owner}</td><td className="py-4"><span className={`rounded-full px-2.5 py-1 text-xs ${item.priority === 'مرتفعة' ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-500'}`}>{item.priority}</span></td><td className="py-4 text-xs text-amber-700">{item.status ?? item.state ?? 'جديدة'}</td></tr>)}</tbody></table></div>
}
