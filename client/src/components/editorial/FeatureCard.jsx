import React from 'react';
import { Gauge, ShieldCheck, Calculator, Terminal, Layers } from 'lucide-react';

const ICONS = {
  gauge: Gauge,
  shield: ShieldCheck,
  calculator: Calculator,
  terminal: Terminal,
  layers: Layers,
};

export function FeatureCard({ icon = 'gauge', title, body, source, variant = 'light' }) {
  const Icon = ICONS[icon] || Gauge;
  const isDark = variant === 'dark';

  return (
    <div
      className={`rounded-lg border p-6 flex flex-col justify-between gap-4 transition-transform duration-200 hover:-translate-y-0.5 ${
        isDark
          ? 'bg-ink-2 border-line-dark text-white'
          : 'bg-white border-line text-ink'
      }`}
    >
      <div className="space-y-3.5">
        <div
          className={`w-11 h-11 rounded-sm flex items-center justify-center ${
            isDark ? 'bg-lime text-ink' : 'bg-violet-soft text-violet'
          }`}
        >
          <Icon className="w-5 h-5" />
        </div>
        <h3 className="text-lg font-display font-bold">{title}</h3>
        <p className={`text-sm leading-relaxed ${isDark ? 'text-white/75' : 'text-[var(--grey)]'}`}>
          {body}
        </p>
      </div>
      {source && (
        <p
          className={`text-[11px] font-mono pt-3 border-t ${
            isDark
              ? 'border-white/10 text-white/50'
              : 'border-line/70 text-[var(--grey)]'
          }`}
        >
          {source}
        </p>
      )}
    </div>
  );
}
