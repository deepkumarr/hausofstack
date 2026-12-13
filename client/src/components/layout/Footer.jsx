import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { MarketPicker } from './MarketPicker';
import { Button } from '../ui/Button';

export function Footer() {
  const { settings, navigation, market, notify } = useApp();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const siteName = settings?.siteName || 'Haus of Stack';
  const columns = navigation?.footerColumns || [];
  const socialLinks = navigation?.socialLinks || [];
  const disclosureText =
    navigation?.disclosureText ||
    'Haus of Stack is reader-supported. We may earn an affiliate commission on qualifying signups.';
  const copyrightText = (
    navigation?.copyrightText || '© {year} Haus of Stack. All rights reserved.'
  ).replace('{year}', String(new Date().getFullYear()));

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await api.post('/subscribe', { email: email.trim(), market, source: 'footer' });
      notify(res.data.message || 'Subscribed!');
      setEmail('');
    } catch (err) {
      notify(err?.response?.data?.message || 'Subscription failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-ink text-white border-t border-line-dark">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-5">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-sm bg-lime text-ink font-display font-bold text-sm flex items-center justify-center">
                HS
              </span>
              <span className="font-display font-bold text-lg">{siteName}</span>
            </Link>
            <p className="text-sm text-white/70 max-w-md leading-relaxed">
              Independent web hosting reviews, renewal pricing audits, and practical setup guides
              built for founders, creators, and developers.
            </p>

            <form onSubmit={handleSubscribe} className="space-y-2 max-w-md">
              <label htmlFor="footer-email" className="block text-xs font-semibold text-lime">
                Get weekly hosting benchmarks &amp; verified deal alerts
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="footer-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="flex-1 px-3.5 py-2.5 rounded-sm bg-ink-2 border border-line-dark text-sm text-white placeholder:text-white/40 focus:border-lime focus:outline-none"
                />
                <Button type="submit" size="md" disabled={submitting}>
                  {submitting ? 'Joining...' : 'Subscribe'}
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </form>
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8">
            {columns.map((col) => (
              <div key={col.title} className="space-y-3">
                <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-white/50">
                  {col.title}
                </h4>
                <ul className="space-y-2.5">
                  {col.links?.map((link) => (
                    <li key={`${col.title}-${link.href}`}>
                      <Link
                        to={link.href}
                        className="text-sm text-white/80 hover:text-lime transition-colors"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-8 border-t border-line-dark space-y-5">
          <p className="text-xs text-white/55 leading-relaxed max-w-4xl">{disclosureText}</p>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-white/60">
            <div className="flex flex-wrap items-center gap-4">
              <span>{copyrightText}</span>
              <Link to="/admin" className="hover:text-white underline-offset-2 hover:underline">
                Admin
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              {socialLinks.map((soc) => (
                <a
                  key={soc.platform}
                  href={soc.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-lime transition-colors"
                >
                  {soc.label}
                </a>
              ))}
              <MarketPicker dark />
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
