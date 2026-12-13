import React from 'react';
import { Link } from 'react-router-dom';
import { Info } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function DisclosureNote({ boxed = false, dark = false, className = '' }) {
  const { settings } = useApp();
  const text =
    settings?.affiliateDisclosure ||
    'Reader-supported: We may earn an affiliate commission when you buy through our links, at no extra cost to you.';

  if (boxed) {
    return (
      <aside
        aria-label="Affiliate disclosure"
        className={`rounded-md border p-4 text-xs leading-relaxed flex items-start gap-2.5 ${
          dark
            ? 'bg-white/5 border-white/15 text-white/75'
            : 'bg-white/80 border-line text-[var(--grey)]'
        } ${className}`}
      >
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-violet" />
        <p>
          {text}{' '}
          <Link to="/affiliate-disclosure" className="underline font-medium hover:text-ink">
            Read our editorial policy
          </Link>
          .
        </p>
      </aside>
    );
  }

  return (
    <p
      className={`text-xs leading-relaxed ${
        dark ? 'text-white/60' : 'text-[var(--grey)]'
      } ${className}`}
    >
      {text}{' '}
      <Link to="/affiliate-disclosure" className="underline hover:opacity-80">
        Affiliate disclosure
      </Link>
      .
    </p>
  );
}
