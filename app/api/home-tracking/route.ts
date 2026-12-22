export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const adsId = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID?.trim() || ''
  const validAdsId = /^AW-\d+$/.test(adsId) ? adsId : ''
  const settings = {
    analyticsId: 'G-9HVBF79HEW',
    adsId: validAdsId,
    callLabel: process.env.NEXT_PUBLIC_ADS_CALL_LABEL?.trim() || '',
    whatsappLabel: process.env.NEXT_PUBLIC_ADS_WHATSAPP_LABEL?.trim() || '',
    production: process.env.NODE_ENV === 'production',
  }

  const script = '(function (settings) {\n' + String.raw`
(function () {
  if (window.location.pathname !== '/' || window.__lawHomeTracking) return;
  window.__lawHomeTracking = true;

  if (!window.gtag) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', settings.analyticsId, {
      page_location: window.location.origin + window.location.pathname,
      page_referrer: document.referrer ? new URL(document.referrer).origin : ''
    });
    if (settings.adsId) window.gtag('config', settings.adsId);
    var google = document.createElement('script');
    google.async = true;
    google.src = 'https://www.googletagmanager.com/gtag/js?id=' + settings.analyticsId;
    document.head.appendChild(google);
  }

  // Vercel Web Analytics uses the same production endpoint as the layout.
  if (settings.production && !document.querySelector('script[src="/_vercel/insights/script.js"]')) {
    window.vam = 'production';
    window.va = window.va || function () {
      (window.vaq = window.vaq || []).push(Array.from(arguments));
    };
    var vercel = document.createElement('script');
    vercel.src = '/_vercel/insights/script.js';
    vercel.defer = true;
    vercel.dataset.sdkn = '@vercel/analytics/next';
    vercel.dataset.sdkv = '1.6.1';
    document.head.appendChild(vercel);
  }

  function fixPhoneLink(link) {
    link.setAttribute('href', 'tel:+966560047407');
    link.setAttribute('target', '_top');
    var walker = document.createTreeWalker(link, NodeFilter.SHOW_TEXT);
    var node;
    while ((node = walker.nextNode())) {
      if (node.textContent) {
        node.textContent = node.textContent.replace(/\+966 12 511 8682/g, '+966 56 004 7407');
      }
    }
  }

  function trackContact(method, source) {
    var details = {
      send_to: settings.analyticsId,
      method: method,
      source: source,
      transport_type: 'beacon'
    };
    window.gtag('event', 'contact_click', details);
    window.gtag('event', method === 'phone' ? 'phone_click' : 'whatsapp_click', details);
    var label = method === 'phone' ? settings.callLabel : settings.whatsappLabel;
    if (settings.adsId && label) {
      window.gtag('event', 'conversion', { send_to: settings.adsId + '/' + label });
    }
  }

  function initializeLinks() {
    document.querySelectorAll('a[href^="tel:"]').forEach(fixPhoneLink);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeLinks, { once: true });
  } else {
    initializeLinks();
  }

  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!(target instanceof Element)) target = target && target.parentElement;
    var link = target && target.closest('a[href]');
    if (!link) return;
    var href = (link.getAttribute('href') || '').trim();
    if (href.toLowerCase().startsWith('tel:')) {
      fixPhoneLink(link);
      trackContact('phone', 'link');
      return;
    }
    try {
      var url = new URL(href, document.baseURI);
      if (url.protocol === 'whatsapp:' ||
          (url.protocol === 'https:' &&
           ['wa.me', 'api.whatsapp.com', 'web.whatsapp.com'].includes(url.hostname.toLowerCase()))) {
        trackContact('whatsapp', 'link');
      }
    } catch (_) {}
  }, true);

  document.addEventListener('submit', function (event) {
    if (event.target instanceof HTMLFormElement && event.target.matches('#consultationModal form')) {
      trackContact('whatsapp', 'consultation_form');
    }
  }, true);
})();
` + '\n})(' + JSON.stringify(settings) + ');'

  return new Response(script, {
    headers: {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
