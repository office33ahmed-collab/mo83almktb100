import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import Script from 'next/script'
import './globals.css'

export const metadata: Metadata = {
  title: 'مكتب نواف الحكمي للمحاماة والتوثيق | جدة',
  description: 'نقدم خدمات قانونية واستشارية وتوثيقية متكاملة وفق الأنظمة المعمول بها في المملكة العربية السعودية.',
  generator: 'v0.app',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#182338',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const analyticsId = 'G-9HVBF79HEW'
  const adsId = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID
  const adsEnabled = adsId && /^AW-\d+$/.test(adsId)

  return (
    <html lang="ar" dir="rtl">
      <body className="antialiased">
        {children}

        {process.env.NODE_ENV === 'production' && <Analytics />}

        <Script
          id="google-tags-init"
          strategy="afterInteractive"
        >
          {`
            window.dataLayer = window.dataLayer || [];
            window.gtag = function() {
              window.dataLayer.push(arguments);
            };

            window.gtag('js', new Date());

            window.gtag('config', '${analyticsId}', {
              page_location: window.location.origin + window.location.pathname,
              page_referrer: document.referrer
                ? new URL(document.referrer).origin
                : ''
            });

            ${adsEnabled ? `window.gtag('config', '${adsId}');` : ''}
          `}
        </Script>

        <Script
          id="google-tag-library"
          src="https://www.googletagmanager.com/gtag/js?id=G-9HVBF79HEW"
          strategy="afterInteractive"
        />
      </body>
    </html>
  )
}