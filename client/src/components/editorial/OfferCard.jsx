import React from 'react';
import { ExternalLink, Check } from 'lucide-react';
import { Button } from '../ui/Button';
import { ProductMark } from './ProductMark';
import { buildAffiliateUrl, formatMoney } from '../../utils/helpers';
import { useApp } from '../../context/AppContext';

export function OfferCard({ plan, term = '48', placement = 'offers-grid', path = '/' }) {
  const { market } = useApp();
  if (!plan) return null;

  const marketPricing = plan.pricing?.[market] || plan.pricing?.us;
  const symbol = marketPricing?.symbol || '$';
  const termData = marketPricing?.terms?.[term] || marketPricing?.terms?.['48'] || {};
  const discountPct = Number(termData.discountPct || 0);
  const goUrl = buildAffiliateUrl(plan.affiliateSlug || plan.provider?.affiliateSlug, {
    market,
    placement,
    offer: plan.name,
    plan: `${term}m`,
    path,
  });

  return (
    <div
      className={`rounded-lg border p-6 flex flex-col justify-between gap-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${
        plan.isFeatured ? 'bg-white border-ink shadow-md' : 'bg-white border-line'
      }`}
    >
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <ProductMark
            name={plan.provider?.name || plan.name}
            logoUrl={plan.imageUrl || plan.provider?.logoUrl}
            color={plan.provider?.brandColor}
            size="md"
          />
          <div className="flex flex-wrap items-center gap-1.5 justify-end">
            {discountPct > 0 && (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-lime text-ink">
                {discountPct}% OFF
              </span>
            )}
            {plan.badge && (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-violet-soft text-violet">
                {plan.badge}
              </span>
            )}
          </div>
        </div>

        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--grey)]">
            {plan.kindLabel}
          </p>
          <h3 className="text-xl font-display font-bold text-ink mt-0.5">{plan.name}</h3>
          <p className="text-sm text-[var(--grey)] mt-1.5 leading-relaxed">{plan.tagline}</p>
        </div>

        <div className="pt-3 border-t border-line/70 flex items-baseline gap-2">
          <span className="text-3xl font-display font-bold text-ink">
            {formatMoney(termData.price, symbol)}
          </span>
          <span className="text-xs text-[var(--grey)]">/mo ({term}m term)</span>
          {termData.originalPrice > termData.price && (
            <span className="text-xs text-[var(--grey)] line-through ml-auto">
              {formatMoney(termData.originalPrice, symbol)}
            </span>
          )}
        </div>

        {plan.features?.length > 0 && (
          <ul className="space-y-2 pt-1">
            {plan.features.slice(0, 4).map((feat, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-[#30302d]">
                <Check className="w-4 h-4 text-violet shrink-0 mt-0.5" />
                <span>{feat}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Button
        href={goUrl}
        target="_blank"
        rel="sponsored noopener noreferrer"
        data-affiliate={plan.affiliateSlug || plan.provider?.affiliateSlug}
        data-placement={placement}
        variant={plan.isFeatured ? 'primary' : 'secondary'}
        block
      >
        Get {plan.provider?.name || 'Deal'}
        <ExternalLink className="w-4 h-4" />
      </Button>
    </div>
  );
}
