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

      // التتبع العام للتواصل
      gtag('event', 'contact_click', {
        send_to: 'G-9HVBF79HEW',
        method,
        source,
        transport_type: 'beacon',
      })

      // تتبع الاتصال والواتساب بشكل منفصل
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

      // تتبع Google Ads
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
      const link = target?.closest?.('a[href]')
      const href = link?.getAttribute('href')?.trim() || ''

      if (!href) return

      if (href.toLowerCase().startsWith('tel:')) {
        trackContact('phone', 'link')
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