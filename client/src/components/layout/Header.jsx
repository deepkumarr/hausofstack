import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, Search, X } from 'lucide-react';
import { Button } from '../ui/Button';
import { MarketPicker } from './MarketPicker';
import { useApp } from '../../context/AppContext';

export function Header() {
  const { settings, navigation } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [q, setQ] = useState('');
  const navigate = useNavigate();

  const siteName = settings?.siteName || 'Haus of Stack';
  const links = navigation?.headerLinks || [
    { label: 'Reviews', href: '/reviews' },
    { label: 'Guides', href: '/guides' },
    { label: 'Compare', href: '/compare' },
    { label: 'Blog', href: '/blog' },
    { label: 'About', href: '/about' },
  ];
  const cta = navigation?.headerCta || { label: 'Hosting Deals', href: '/compare' };

  const submitSearch = (e) => {
    e.preventDefault();
    if (!q.trim()) return;
    setSearchOpen(false);
    setMobileOpen(false);
    navigate(`/search?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <header className="sticky top-0 z-40 bg-ink text-white border-b border-line-dark">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          {settings?.logoDarkUrl ? (
            <img src={settings.logoDarkUrl} alt={siteName} className="h-8 w-auto" />
          ) : (
            <span className="w-8 h-8 rounded-sm bg-lime text-ink font-display font-bold text-sm flex items-center justify-center">
              HS
            </span>
          )}
          <span className="font-display font-bold text-lg tracking-tight text-white">
            {siteName}
          </span>
        </Link>

        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-6">
          {links.map((item) => (
            <NavLink
              key={item.href}
              to={item.href}
              className={({ isActive }) =>
                `text-sm font-medium transition-colors ${
                  isActive ? 'text-lime' : 'text-white/80 hover:text-white'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSearchOpen((s) => !s)}
            aria-label="Toggle search"
            className="p-2 rounded-sm text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            {searchOpen ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
          </button>

          <div className="hidden sm:block">
            <MarketPicker dark />
          </div>

          <Button to={cta.href} size="sm" className="hidden sm:inline-flex">
            {cta.label}
          </Button>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            className="md:hidden p-2 rounded-sm text-white/85 hover:bg-white/10"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="border-t border-line-dark bg-ink-2 px-4 py-3">
          <form onSubmit={submitSearch} className="max-w-3xl mx-auto flex gap-2">
            <input
              type="search"
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search Hostinger, LiteSpeed, Cloudways, renewal pricing..."
              className="flex-1 px-3.5 py-2 rounded-sm bg-ink border border-line-dark text-sm text-white placeholder:text-white/45 focus:border-lime focus:outline-none"
            />
            <Button type="submit" size="sm">
              Search
            </Button>
          </form>
        </div>
      )}

      {mobileOpen && (
        <div className="md:hidden border-t border-line-dark bg-ink-2 px-4 py-4 space-y-3">
          <div className="flex flex-col gap-2">
            {links.map((item) => (
              <NavLink
                key={item.href}
                to={item.href}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `px-3 py-2 rounded-sm text-sm font-medium ${
                    isActive ? 'bg-white/10 text-lime' : 'text-white/85 hover:bg-white/5'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>
          <div className="pt-3 border-t border-line-dark flex items-center justify-between gap-3">
            <MarketPicker dark />
            <Button to={cta.href} size="sm" onClick={() => setMobileOpen(false)}>
              {cta.label}
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
