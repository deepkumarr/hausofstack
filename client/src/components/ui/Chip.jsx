import React from 'react';
import { Link } from 'react-router-dom';

export function Chip({ label, color, to, variant = 'soft', className = '' }) {
  const base =
    variant === 'lime'
      ? 'bg-lime text-ink'
      : variant === 'dark'
        ? 'bg-ink-2 text-white border border-line-dark'
        : variant === 'violet'
          ? 'bg-violet-soft text-violet'
          : 'bg-white/80 text-ink border border-line';

  const classes = `inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${base} ${className}`;

  const dot = color ? (
    <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
  ) : null;

  if (to) {
    return (
      <Link to={to} className={`${classes} hover:border-ink`}>
        {dot}
        {label}
      </Link>
    );
  }

  return (
    <span className={classes}>
      {dot}
      {label}
    </span>
  );
}
