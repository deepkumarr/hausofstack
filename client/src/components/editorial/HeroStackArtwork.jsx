import React from 'react';

export function HeroStackArtwork() {
  const slabs = [
    {
      label: 'EDGE CDN & DNS',
      metric: '14 ms lookup',
      status: 'TLS 1.3',
      bg: '#232321',
      accent: '#C8F03C',
      delay: 'slab-delay-1',
    },
    {
      label: 'LITESPEED + REDIS',
      metric: '165 ms TTFB',
      status: 'HIT 99.4%',
      bg: '#1c1c1a',
      accent: '#6B46E5',
      delay: 'slab-delay-2',
    },
    {
      label: 'NVME COMPUTE NODE',
      metric: '99.98% uptime',
      status: 'ACTIVE',
      bg: '#151515',
      accent: '#C8F03C',
      delay: 'slab-delay-3',
      hasLed: true,
    },
    {
      label: 'RENEWAL & TCO AUDIT',
      metric: '48m · 24m · 12m',
      status: 'VERIFIED',
      bg: '#262420',
      accent: '#A6A49D',
      delay: 'slab-delay-4',
    },
  ];

  return (
    <div
      className="relative w-full max-w-md mx-auto select-none"
      aria-label="Animated hosting infrastructure stack diagram"
    >
      <div className="absolute -inset-4 bg-gradient-to-tr from-violet/20 via-lime/10 to-transparent blur-2xl rounded-3xl pointer-events-none" />
      <div className="relative rounded-lg bg-[#101010] border border-line-dark p-5 shadow-2xl space-y-3">
        <div className="flex items-center justify-between text-[11px] font-mono text-white/50 pb-2 border-b border-white/10">
          <span>STACK TELEMETRY // US-EAST &amp; MUMBAI</span>
          <span className="inline-flex items-center gap-1.5 text-lime">
            <span className="w-2 h-2 rounded-full bg-lime led-blink" />
            LIVE PROBE
          </span>
        </div>

        <div className="space-y-2.5">
          {slabs.map((slab) => (
            <div
              key={slab.label}
              className={`slab-enter ${slab.delay} rounded-md border border-white/10 px-4 py-3.5 flex items-center justify-between gap-3 transition-transform duration-300 hover:-translate-y-0.5`}
              style={{ backgroundColor: slab.bg }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  className="shrink-0"
                  aria-hidden="true"
                >
                  <rect
                    x="2"
                    y="4"
                    width="20"
                    height="16"
                    rx="4"
                    stroke={slab.accent}
                    strokeWidth="1.75"
                  />
                  <line
                    x1="6"
                    y1="10"
                    x2="14"
                    y2="10"
                    stroke="rgba(255,255,255,0.6)"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                  <circle
                    cx="17.5"
                    cy="14.5"
                    r="1.75"
                    fill={slab.accent}
                    className={slab.hasLed ? 'led-blink' : ''}
                  />
                </svg>
                <div className="min-w-0">
                  <p className="text-xs font-mono font-semibold text-white tracking-wide truncate">
                    {slab.label}
                  </p>
                  <p className="text-[11px] text-white/60 truncate">{slab.metric}</p>
                </div>
              </div>
              <span
                className="text-[10px] font-mono font-semibold px-2 py-1 rounded-full shrink-0"
                style={{
                  backgroundColor: 'rgba(255,255,255,0.06)',
                  color: slab.accent,
                }}
              >
                {slab.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
