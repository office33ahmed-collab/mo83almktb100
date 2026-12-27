import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { isValidAdminSession, SULTAN_COOKIE } from '@/lib/sultan-auth'

export const runtime = 'nodejs'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies()
  const session = cookieStore.get(SULTAN_COOKIE)?.value

  if (!isValidAdminSession(session)) redirect('/admin/login')

  return children
}
