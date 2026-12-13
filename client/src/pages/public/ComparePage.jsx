import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, ExternalLink } from 'lucide-react';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { SeoHead } from '../../components/seo/SeoHead';
import { Breadcrumbs } from '../../components/ui/Breadcrumbs';
import { OfferCard } from '../../components/editorial/OfferCard';
import { DisclosureNote } from '../../components/editorial/DisclosureNote';
import { ProductMark } from '../../components/editorial/ProductMark';
import { Button } from '../../components/ui/Button';
import { CardGridSkeleton } from '../../components/ui/Skeleton';
import { buildAffiliateUrl, formatMoney } from '../../utils/helpers';

const TERMS = ['1', '12', '24', '48'];

export function ComparePage() {
  const { market } = useApp();
  const [term, setTerm] = useState('48');

  const { data, isLoading } = useQuery({
    queryKey: ['providers', market],
    queryFn: async () => (await api.get(`/providers?market=${market}`)).data.data,
  });

  const plans = data?.plans || [];
  const providers = data?.providers || [];

  return (
    <>
      <SeoHead
        title="Compare Web Hosting Plans & Deals — Haus of Stack"
        description="Side-by-side comparison of Hostinger and Cloudways hosting plans across 1, 12, 24, and 48-month billing terms."
        canonicalPath="/compare"
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Compare Plans' }]}
      />

      <section className="bg-ink text-white border-b border-line-dark py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <Breadcrumbs dark items={[{ label: 'Home', to: '/' }, { label: 'Compare Plans' }]} />
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <h1 className="text-3xl sm:text-5xl font-display font-bold">
                Compare Hosting Plans &amp; Deals
              </h1>
              <p className="text-white/75 text-sm sm:text-base">
                Inspect effective monthly pricing across billing commitments in{' '}
                <strong>{market.toUpperCase()}</strong> currency.
              </p>
            </div>

            <div className="inline-flex bg-ink-2 p-1 rounded-md border border-line-dark self-start">
              {TERMS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTerm(t)}
                  className={`px-3.5 py-2 rounded-sm text-xs font-semibold transition-colors ${
                    term === t ? 'bg-lime text-ink' : 'text-white/75 hover:text-white'
                  }`}
                >
                  {t}m
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        <DisclosureNote boxed />

        {isLoading ? (
          <CardGridSkeleton count={3} />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {plans.map((plan) => (
                <OfferCard
                  key={plan._id}
                  plan={plan}
                  term={term}
                  placement="compare-grid"
                  path="/compare"
                />
              ))}
            </div>

            <div className="space-y-4">
              <h2 className="text-2xl font-display font-bold text-ink">
                Provider breakdown ({providers.length})
              </h2>
              <div className="overflow-x-auto bg-white rounded-lg border border-line">
                <table className="w-full text-left border-collapse min-w-[680px]">
                  <thead className="bg-ink text-white text-xs font-mono uppercase">
                    <tr>
                      <th className="p-4">Provider &amp; Plan</th>
                      <th className="p-4">Best For</th>
                      <th className="p-4">{term}-Month Rate</th>
                      <th className="p-4">Included Features</th>
                      <th className="p-4 text-right">Offer Link</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line text-sm">
                    {plans.map((plan) => {
                      const mp = plan.pricing?.[market] || plan.pricing?.us;
                      const termObj = mp?.terms?.[term] || mp?.terms?.['48'] || {};
                      const goHref = buildAffiliateUrl(
                        plan.affiliateSlug || plan.provider?.affiliateSlug,
                        { market, placement: 'compare-table', offer: plan.name, plan: `${term}m`, path: '/compare' }
                      );

                      return (
                        <tr key={plan._id}>
                          <td className="p-4">
                            <ProductMark
                              name={plan.name}
                              logoUrl={plan.provider?.logoUrl}
                              color={plan.provider?.brandColor}
                              size="sm"
                            />
                            <p className="text-xs text-[var(--grey)] mt-1">{plan.kindLabel}</p>
                          </td>
                          <td className="p-4">{plan.bestFor}</td>
                          <td className="p-4 font-display font-bold text-lg">
                            {formatMoney(termObj.price, mp?.symbol)}/mo
                          </td>
                          <td className="p-4">
                            <ul className="space-y-1 text-xs text-[var(--grey)]">
                              {plan.features?.slice(0, 3).map((f, idx) => (
                                <li key={idx} className="flex items-center gap-1.5">
                                  <Check className="w-3.5 h-3.5 text-violet shrink-0" />
                                  <span>{f}</span>
                                </li>
                              ))}
                            </ul>
                          </td>
                          <td className="p-4 text-right">
                            <Button
                              href={goHref}
                              target="_blank"
                              rel="sponsored noopener noreferrer"
                              data-affiliate={plan.affiliateSlug}
                              data-placement="compare-table"
                              size="sm"
                            >
                              Claim Deal <ExternalLink className="w-3.5 h-3.5" />
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </section>
    </>
  );
}
