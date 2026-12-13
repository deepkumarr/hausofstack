import React from 'react';
import { Globe } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function MarketPicker({ dark = false, className = '' }) {
  const { market, setMarket, settings } = useApp();
  const enabled = settings?.enabledMarkets?.length ? settings.enabledMarkets : ['us', 'in'];

  return (
    <label
      className={`inline-flex items-center gap-1.5 text-xs font-medium rounded-sm border px-2.5 py-1.5 cursor-pointer ${
        dark
          ? 'bg-white/5 border-white/15 text-white'
          : 'bg-white border-line text-ink'
      } ${className}`}
    >
      <Globe className="w-3.5 h-3.5 opacity-70" />
      <span className="sr-only">Select region market</span>
      <select
        value={market}
        onChange={(e) => setMarket(e.target.value)}
        aria-label="Market selector"
        className="bg-transparent focus:outline-none cursor-pointer pr-1"
      >
        {enabled.includes('us') && (
          <option value="us" className="text-ink bg-white">
            US ($)
          </option>
        )}
        {enabled.includes('in') && (
          <option value="in" className="text-ink bg-white">
            IN (₹)
          </option>
        )}
      </select>
    </label>
  );
}
