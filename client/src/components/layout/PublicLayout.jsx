import React from 'react';
import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';
import { CookieConsentBanner } from './CookieConsentBanner';
import { useApp } from '../../context/AppContext';

export function PublicLayout() {
  const { settings } = useApp();

  if (settings?.maintenanceMode) {
    return (
      <div className="min-h-screen bg-ink text-white flex items-center justify-center p-6">
        <div className="max-w-lg text-center space-y-4">
          <span className="px-3 py-1 rounded-full text-xs font-mono bg-lime text-ink font-semibold">
            MAINTENANCE MODE
          </span>
          <h1 className="text-3xl font-display font-bold">
            {settings.siteName || 'Haus of Stack'} is upgrading benchmarks
          </h1>
          <p className="text-sm text-white/70">
            We are performing scheduled maintenance and will be back shortly.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-ivory text-ink">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <CookieConsentBanner />
    </div>
  );
}
