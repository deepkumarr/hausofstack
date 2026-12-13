import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Button } from '../ui/Button';
import { buildAffiliateUrl } from '../../utils/helpers';
import { useApp } from '../../context/AppContext';

export function AffiliateBanner({
  eyebrow = 'EDITOR PICK',
  title,
  body,
  ctaLabel = 'Claim Hosting Deal',
  ctaHref = '/go/hostinger',
  affiliateSlug = 'hostinger',
}) {
  const { market } = useApp();
  const resolvedHref = affiliateSlug
    ? buildAffiliateUrl(affiliateSlug, {
        market,
        placement: 'home-banner',
        offer: title,
        path: '/',
      })
    : ctaHref;
  const isAffiliate = resolvedHref.startsWith('/go/');

  return (
    <div className="rounded-lg bg-ink text-white border border-line-dark p-8 sm:p-12 relative overflow-hidden">
      <div className="absolute right-0 top-0 w-72 h-72 bg-lime/15 blur-3xl rounded-full pointer-events-none" />
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="max-w-2xl space-y-3">
          <span className="inline-block px-3 py-1 rounded-full text-[11px] font-mono font-semibold bg-white/10 text-lime tracking-wider uppercase">
            {eyebrow}
          </span>
          <h2 className="text-2xl sm:text-4xl font-display font-bold leading-tight">{title}</h2>
          <p className="text-sm sm:text-base text-white/75 leading-relaxed">{body}</p>
        </div>

        <div className="shrink-0">
          {isAffiliate ? (
            <Button
              href={resolvedHref}
              target="_blank"
              rel="sponsored noopener noreferrer"
              data-affiliate={affiliateSlug}
              data-placement="home-banner"
              size="lg"
            >
              {ctaLabel}
              <ArrowRight className="w-4 h-4" />
            </Button>
          ) : (
            <Button to={resolvedHref} size="lg">
              {ctaLabel}
              <ArrowRight className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
