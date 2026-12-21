'use client'

import { useEffect, useRef } from 'react'

export default function Page() {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const cleanupRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    return () => cleanupRef.current?.()
  }, [])

  function handleLoad() {
    cleanupRef.current?.()

    const doc = iframeRef.current?.contentDocument
    if (!doc) return

    // توجيه الاتصال المباشر إلى جوال الواتساب
    function fixPhoneLink(link: HTMLAnchorElement) {
      link.setAttribute('href', 'tel:+966560047407')
      link.setAttribute('target', '_top')

      // تحديث الرقم الظاهر مع الحفاظ على التصميم والأيقونات
      const walker = doc!.createTreeWalker(
        link,
        NodeFilter.SHOW_TEXT
      )

      let node = walker.nextNode()

      while (node) {
        if (node.textContent?.includes('+966 12 511 8682')) {
          node.textContent = node.textContent.replace(
            '+966 12 511 8682',
            '+966 56 004 7407'
          )
        }

        node = walker.nextNode()
      }
    }

    // إصلاح جميع روابط الاتصال عند تحميل الصفحة
    doc.querySelectorAll<HTMLAnchorElement>('a[href^="tel:"]')
      .forEach(fixPhoneLink)

    function trackContact(
      method: 'phone' | 'whatsapp',
      source: 'link' | 'consultation_form'
    ) {
      const gtag = (
        window as Window & {
          gtag?: (...args: unknown[]) => void
        }
      ).gtag

      if (!gtag) return

      gtag('event', 'contact_click', {
        send_to: 'G-9HVBF79HEW',
        method,
        source,
        transport_type: 'beacon',
      })

      gtag(
        'event',
        method === 'phone' ? 'phone_click' : 'whatsapp_click',
        {
          send_to: 'G-9HVBF79HEW',
          method,
          source,
          transport_type: 'beacon',
        }
      )

      const adsId = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID
      const label =
        method === 'phone'
          ? process.env.NEXT_PUBLIC_ADS_CALL_LABEL
          : process.env.NEXT_PUBLIC_ADS_WHATSAPP_LABEL

      if (adsId && /^AW-\d+$/.test(adsId) && label) {
        gtag('event', 'conversion', {
          send_to: `${adsId}/${label}`,
        })
      }
    }

    function handleClick(event: Event) {
      const target = event.target as Element | null
      const link = target?.closest<HTMLAnchorElement>('a[href]')
      const href = link?.getAttribute('href')?.trim() || ''

      if (!link || !href) return

      if (href.toLowerCase().startsWith('tel:')) {
        // إصلاح الرابط قبل فتح تطبيق الاتصال
        fixPhoneLink(link)
        trackContact('phone', 'link')

        // السماح للجوال بفتح تطبيق الاتصال مباشرة
        return
      }

      try {
        const url = new URL(href, doc!.baseURI)

        if (
          url.protocol === 'whatsapp:' ||
          (
            url.protocol === 'https:' &&
            ['wa.me', 'api.whatsapp.com', 'web.whatsapp.com']
              .includes(url.hostname.toLowerCase())
          )
        ) {
          trackContact('whatsapp', 'link')
        }
      } catch {
        // تجاهل الروابط غير الصالحة
      }
    }

    function handleSubmit(event: Event) {
      const form = event.target as HTMLFormElement | null

      if (form?.matches?.('#consultationModal form')) {
        trackContact('whatsapp', 'consultation_form')
      }
    }

    doc.addEventListener('click', handleClick, true)
    doc.addEventListener('submit', handleSubmit, true)

    cleanupRef.current = () => {
      doc.removeEventListener('click', handleClick, true)
      doc.removeEventListener('submit', handleSubmit, true)
    }
  }

  return (
    <main className="h-dvh w-full overflow-hidden">
      <iframe
        ref={iframeRef}
        onLoad={handleLoad}
        src="/law-firm.html"
        title="مكتب نواف الحكمي للمحاماة والتوثيق"
        className="h-full w-full border-0"
      />
    </main>
  )
}