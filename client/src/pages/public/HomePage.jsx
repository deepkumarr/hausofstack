import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, ChevronDown, ExternalLink, Check } from 'lucide-react';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { SeoHead } from '../../components/seo/SeoHead';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { HeroStackArtwork } from '../../components/editorial/HeroStackArtwork';
import { ArticleCard } from '../../components/editorial/ArticleCard';
import { OfferCard } from '../../components/editorial/OfferCard';
import { FeatureCard } from '../../components/editorial/FeatureCard';
import { AffiliateBanner } from '../../components/editorial/AffiliateBanner';
import { DisclosureNote } from '../../components/editorial/DisclosureNote';
import { ProductMark } from '../../components/editorial/ProductMark';
import { buildAffiliateUrl, formatMoney } from '../../utils/helpers';

const TERMS = ['1', '12', '24', '48'];

export function HomePage() {
  const { market, settings } = useApp();
  const [term, setTerm] = useState('48');
  const [openFaq, setOpenFaq] = useState(0);

  const { data, isLoading } = useQuery({
    queryKey: ['home', market],
    queryFn: async () => {
      const res = await api.get(`/home?market=${market}`);
      return res.data.data;
    },
  });

  const config = data?.config || {};
  const featuredPost = data?.featuredPost || null;
  const offers = data?.offers || [];
  const plans = data?.plans || [];
  const latestPosts = data?.latestPosts || [];

  const sectionsOrder = config.sectionsOrder?.length
    ? config.sectionsOrder
    : [
        { id: 'hero', visible: true },
        { id: 'featured', visible: true },
        { id: 'offers', visible: true },
        { id: 'trust', visible: true },
        { id: 'latest', visible: true },
        { id: 'pricing', visible: true },
        { id: 'faqs', visible: true },
        { id: 'banner', visible: true },
      ];

  const renderSection = (sectionId) => {
    switch (sectionId) {
      case 'hero': {
        const hero = config.hero || {};
        return (
          <section key="hero" className="bg-ink text-white border-b border-line-dark">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-7 space-y-6">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-mono font-semibold bg-white/10 text-lime tracking-wider uppercase">
                  <span className="w-1.5 h-1.5 rounded-full bg-lime led-blink" />
                  {hero.eyebrow || 'INDEPENDENT HOSTING BENCHMARKS'}
                </span>
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-bold leading-[1.06] tracking-tight">
                  {hero.headline || 'Find the right web hosting for your stack.'}
                </h1>
                <p className="text-base sm:text-lg text-white/75 max-w-2xl leading-relaxed">
                  {hero.subtext ||
                    'Independent hosting reviews, plan breakdowns and practical setup guides to help you choose the right web hosting, starting with Hostinger.'}
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Button to={hero.primaryCtaHref || '/compare'} size="lg">
                    {hero.primaryCtaLabel || 'Explore Hosting Deals'}
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                  <Button
                    to={hero.secondaryCtaHref || '/reviews'}
                    variant="secondary-dark"
                    size="lg"
                  >
                    {hero.secondaryCtaLabel || 'Read Reviews'}
                  </Button>
                </div>
                <DisclosureNote dark className="pt-2" />
              </div>

              {hero.showArtwork !== false && (
                <div className="lg:col-span-5">
                  <HeroStackArtwork />
                </div>
              )}
            </div>
          </section>
        );
      }

      case 'featured':
        if (!featuredPost) return null;
        return (
          <section key="featured" className="bg-ivory py-12 sm:py-16 border-b border-line">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-semibold uppercase tracking-wider text-violet">
                  Editor’s Featured Deep Dive
                </span>
                <Link
                  to="/reviews"
                  className="text-xs font-semibold text-ink hover:text-violet inline-flex items-center gap-1"
                >
                  All hosting reviews <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <ArticleCard post={featuredPost} variant="feature" />
            </div>
          </section>
        );

      case 'offers':
        if (!offers.length) return null;
        return (
          <section key="offers" className="bg-ivory py-14 sm:py-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-2 max-w-2xl">
                  <span className="text-xs font-mono font-semibold uppercase tracking-wider text-violet">
                    Hosting Offers ({market.toUpperCase()})
                  </span>
                  <h2 className="text-3xl sm:text-4xl font-display font-bold text-ink">
                    {config.offersTitle || 'Verified hosting deals & plan breakdowns'}
                  </h2>
                  <p className="text-sm sm:text-base text-[var(--grey)]">
                    {config.offersSubtitle ||
                      'Transparent intro pricing and real renewal expectations across billing terms.'}
                  </p>
                </div>
                <Button to="/compare" variant="outline" size="sm">
                  Full comparison table
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {offers.map((plan) => (
                  <OfferCard
                    key={plan._id}
                    plan={plan}
                    term={term}
                    placement="home-offers"
                    path="/"
                  />
                ))}
              </div>
            </div>
          </section>
        );

      case 'trust': {
        const cards = config.featureCards || [];
        if (!cards.length) return null;
        return (
          <section key="trust" className="bg-ink text-white py-14 sm:py-20 border-y border-line-dark">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
              <div className="max-w-2xl space-y-2">
                <span className="text-xs font-mono font-semibold uppercase tracking-wider text-lime">
                  Methodology
                </span>
                <h2 className="text-3xl sm:text-4xl font-display font-bold">
                  {config.trustTitle || 'Why trust Haus of Stack'}
                </h2>
                <p className="text-sm sm:text-base text-white/70">
                  {config.trustSubtitle ||
                    'Every benchmark runs on live production nodes we pay for ourselves.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {cards.map((card, i) => (
                  <FeatureCard key={i} {...card} />
                ))}
              </div>
            </div>
          </section>
        );
      }

      case 'latest':
        return (
          <section key="latest" className="bg-ivory py-14 sm:py-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-1.5">
                  <span className="text-xs font-mono font-semibold uppercase tracking-wider text-violet">
                    Editorial Library
                  </span>
                  <h2 className="text-3xl sm:text-4xl font-display font-bold text-ink">
                    {config.latestTitle || 'Latest reviews, benchmarks & guides'}
                  </h2>
                </div>
                <Link
                  to="/blog"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:text-violet"
                >
                  View all articles <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              {isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-80 w-full" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {latestPosts.map((post) => (
                    <ArticleCard key={post._id} post={post} />
                  ))}
                </div>
              )}
            </div>
          </section>
        );

      case 'pricing':
        if (!plans.length) return null;
        return (
          <section key="pricing" className="bg-ink text-white py-14 sm:py-20 border-y border-line-dark">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="space-y-2 max-w-xl">
                  <span className="text-xs font-mono font-semibold uppercase tracking-wider text-lime">
                    Interactive Billing Toggle
                  </span>
                  <h2 className="text-3xl sm:text-4xl font-display font-bold">
                    {config.comparisonTitle || 'Compare plans by billing term'}
                  </h2>
                  <p className="text-sm text-white/70">
                    {config.comparisonSubtitle ||
                      'Switch commitment term to see true effective monthly pricing.'}
                  </p>
                </div>

                <div
                  role="group"
                  aria-label="Billing term selector"
                  className="inline-flex bg-ink-2 p-1 rounded-md border border-line-dark self-start"
                >
                  {TERMS.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTerm(t)}
                      className={`px-3.5 py-2 rounded-sm text-xs font-semibold transition-colors ${
                        term === t
                          ? 'bg-lime text-ink'
                          : 'text-white/75 hover:text-white'
                      }`}
                    >
                      {t} {t === '1' ? 'month' : 'months'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto rounded-lg border border-line-dark bg-ink-2">
                <table className="w-full text-left border-collapse min-w-[680px]">
                  <thead>
                    <tr className="border-b border-line-dark text-xs font-mono uppercase tracking-wider text-white/55">
                      <th className="p-4">Plan</th>
                      <th className="p-4">Best For</th>
                      <th className="p-4">Effective Rate ({term}m)</th>
                      <th className="p-4">Key Highlights</th>
                      <th className="p-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line-dark text-sm">
                    {plans.map((plan) => {
                      const mp = plan.pricing?.[market] || plan.pricing?.us;
                      const termObj = mp?.terms?.[term] || mp?.terms?.['48'] || {};
                      const goHref = buildAffiliateUrl(
                        plan.affiliateSlug || plan.provider?.affiliateSlug,
                        { market, placement: 'home-comparison-strip', offer: plan.name, plan: `${term}m`, path: '/' }
                      );

                      return (
                        <tr key={plan._id} className="hover:bg-white/[0.03] transition-colors">
                          <td className="p-4">
                            <div className="bg-white rounded-sm px-2.5 py-1.5 inline-block mb-1.5">
                              <ProductMark
                                name={plan.name}
                                logoUrl={plan.provider?.logoUrl}
                                color={plan.provider?.brandColor}
                                size="sm"
                              />
                            </div>
                            <p className="text-xs text-white/60">{plan.kindLabel}</p>
                          </td>
                          <td className="p-4 text-white/85">{plan.bestFor || 'General sites'}</td>
                          <td className="p-4">
                            <div className="flex items-baseline gap-2">
                              <span className="text-xl font-display font-bold text-lime">
                                {formatMoney(termObj.price, mp?.symbol)}
                              </span>
                              <span className="text-xs text-white/55">/mo</span>
                              {termObj.discountPct > 0 && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-lime/20 text-lime">
                                  -{termObj.discountPct}%
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="p-4">
                            <ul className="space-y-1 text-xs text-white/75">
                              {plan.features?.slice(0, 2).map((f, idx) => (
                                <li key={idx} className="flex items-center gap-1.5">
                                  <Check className="w-3.5 h-3.5 text-lime shrink-0" />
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
                              data-placement="home-comparison-strip"
                              size="sm"
                            >
                              Visit site <ExternalLink className="w-3.5 h-3.5" />
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        );

      case 'faqs': {
        const faqs = config.faqs || [];
        if (!faqs.length) return null;
        return (
          <section key="faqs" className="bg-ivory py-14 sm:py-20">
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
              <div className="text-center space-y-2">
                <span className="text-xs font-mono font-semibold uppercase tracking-wider text-violet">
                  FAQ
                </span>
                <h2 className="text-3xl sm:text-4xl font-display font-bold text-ink">
                  {config.faqsTitle || 'Web hosting questions, answered'}
                </h2>
              </div>

              <div className="space-y-3">
                {faqs.map((faq, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div
                      key={idx}
                      className="rounded-md bg-white border border-line overflow-hidden"
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                        className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-display font-semibold text-base text-ink hover:bg-black/[0.02]"
                      >
                        <span>{faq.question}</span>
                        <ChevronDown
                          className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-5 pb-4 text-sm text-[var(--grey)] leading-relaxed border-t border-line/50 pt-3">
                          {faq.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        );
      }

      case 'banner':
        if (!config.banner?.title) return null;
        return (
          <section key="banner" className="bg-ivory pb-16 sm:pb-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <AffiliateBanner {...config.banner} />
            </div>
          </section>
        );

      default:
        return null;
    }
  };

  return (
    <>
      <SeoHead
        title={settings?.defaultSeoTitle}
        description={settings?.defaultSeoDescription}
        canonicalPath="/"
        includeSearchAction
        faqs={config.faqs || []}
      />
      {sectionsOrder
        .filter((s) => s.visible !== false)
        .map((s) => renderSection(s.id))}
    </>
  );
}
