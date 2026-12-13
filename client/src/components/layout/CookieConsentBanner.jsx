import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cookie } from 'lucide-react';
import { Button } from '../ui/Button';
import { useApp } from '../../context/AppContext';

const STORAGE_KEY = 'hos_cookie_consent_v1';

function loadConsent() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function CookieConsentBanner() {
  const { settings } = useApp();
  const [consent, setConsent] = useState(() => loadConsent());
  const [customize, setCustomize] = useState(false);
  const [analytics, setAnalytics] = useState(true);
  const [marketing, setMarketing] = useState(false);

  // Inject GA4 / GTM strictly after analytics consent is granted
  useEffect(() => {
    if (!consent?.analytics) return;

    if (settings?.ga4Id && !document.getElementById('hos-ga4-script')) {
      const s = document.createElement('script');
      s.id = 'hos-ga4-script';
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(settings.ga4Id)}`;
      document.head.appendChild(s);

      const inline = document.createElement('script');
      inline.id = 'hos-ga4-inline';
      inline.text = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${settings.ga4Id}');`;
      document.head.appendChild(inline);
    }

    if (settings?.gtmId && !document.getElementById('hos-gtm-script')) {
      const gtm = document.createElement('script');
      gtm.id = 'hos-gtm-script';
      gtm.text = `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${settings.gtmId}');`;
      document.head.appendChild(gtm);
    }
  }, [consent, settings]);

  if (consent) return null;

  const save = (next) => {
    const payload = { ...next, timestamp: new Date().toISOString() };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore
    }
    setConsent(payload);
  };

  return (
    <div
      role="dialog"
      aria-label="Cookie preferences"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-50 bg-ink text-white border border-line-dark rounded-lg p-5 shadow-2xl space-y-4"
    >
      <div className="flex items-start gap-3">
        <Cookie className="w-5 h-5 text-lime shrink-0 mt-0.5" />
        <div className="space-y-1 text-xs leading-relaxed text-white/80">
          <p className="font-display font-semibold text-sm text-white">Cookie &amp; Privacy Settings</p>
          <p>
            We use essential storage for your region market. Optional analytics cookies only load
            with your permission.{' '}
            <Link to="/privacy-policy" className="underline text-lime">
              Privacy Policy
            </Link>
          </p>
        </div>
      </div>

      {customize && (
        <div className="space-y-2 pt-2 border-t border-white/10 text-xs">
          <label className="flex items-center justify-between gap-2">
            <span>Essential (Market &amp; Security)</span>
            <span className="text-white/50">Always on</span>
          </label>
          <label className="flex items-center justify-between gap-2 cursor-pointer">
            <span>Analytics (GA4 / Benchmarks)</span>
            <input
              type="checkbox"
              checked={analytics}
              onChange={(e) => setAnalytics(e.target.checked)}
              className="accent-lime"
            />
          </label>
          <label className="flex items-center justify-between gap-2 cursor-pointer">
            <span>Marketing Attribution</span>
            <input
              type="checkbox"
              checked={marketing}
              onChange={(e) => setMarketing(e.target.checked)}
              className="accent-lime"
            />
          </label>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2">
        {!customize ? (
          <Button
            variant="secondary-dark"
            size="sm"
            onClick={() => setCustomize(true)}
          >
            Customize
          </Button>
        ) : (
          <Button
            variant="secondary-dark"
            size="sm"
            onClick={() => save({ essential: true, analytics, marketing })}
          >
            Save choices
          </Button>
        )}
        <Button
          variant="secondary-dark"
          size="sm"
          onClick={() => save({ essential: true, analytics: false, marketing: false })}
        >
          Reject optional
        </Button>
        <Button
          variant="primary"
          size="sm"
          onClick={() => save({ essential: true, analytics: true, marketing: true })}
        >
          Accept all
        </Button>
      </div>
    </div>
  );
}
