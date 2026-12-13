import React from 'react';
import { SeoHead } from '../../components/seo/SeoHead';
import { Button } from '../../components/ui/Button';

export function NotFoundPage() {
  return (
    <>
      <SeoHead title="404 — Page Not Found | Haus of Stack" noindex />
      <section className="max-w-3xl mx-auto px-4 py-24 text-center space-y-5">
        <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-ink text-lime">
          404 NOT FOUND
        </span>
        <h1 className="text-4xl sm:text-5xl font-display font-bold text-ink">
          This route isn’t in our stack
        </h1>
        <p className="text-base text-[var(--grey)]">
          The page you requested doesn’t exist or may have moved.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <Button to="/">Back to Home</Button>
          <Button to="/compare" variant="outline">
            Compare Hosting Plans
          </Button>
        </div>
      </section>
    </>
  );
}
