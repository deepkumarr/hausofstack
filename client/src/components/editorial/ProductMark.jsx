import React from 'react';

export function ProductMark({ name = 'Host', logoUrl = '', color = '#6B46E5', size = 'md' }) {
  const dim = size === 'sm' ? 'w-8 h-8 text-xs' : size === 'lg' ? 'w-12 h-12 text-base' : 'w-10 h-10 text-sm';
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  return (
    <div className="inline-flex items-center gap-2.5 min-w-0">
      {logoUrl ? (
        <img
          src={logoUrl}
          alt={name}
          width={40}
          height={40}
          loading="lazy"
          className={`${dim} rounded-sm object-contain bg-white border border-line p-1 shrink-0`}
        />
      ) : (
        <span
          className={`${dim} rounded-sm font-display font-bold text-white flex items-center justify-center shrink-0`}
          style={{ backgroundColor: color || '#6B46E5' }}
        >
          {initials || 'HS'}
        </span>
      )}
      <span className="font-display font-semibold text-ink truncate">{name}</span>
    </div>
  );
}
