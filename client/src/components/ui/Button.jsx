import React from 'react';
import { Link } from 'react-router-dom';

const VARIANTS = {
  primary:
    'bg-lime text-ink hover:bg-lime-2 border border-transparent shadow-sm font-semibold',
  secondary:
    'bg-ink text-white hover:bg-ink-2 border border-transparent font-semibold',
  'secondary-dark':
    'bg-white/10 text-white hover:bg-white/20 border border-white/15 font-medium',
  outline:
    'bg-transparent text-ink hover:bg-ink hover:text-white border border-ink/25 font-medium',
  ghost:
    'bg-transparent text-ink hover:bg-black/5 border border-transparent font-medium',
  danger:
    'bg-red-600 text-white hover:bg-red-700 border border-transparent font-semibold',
};

const SIZES = {
  sm: 'px-3.5 py-2 text-xs rounded-sm gap-1.5',
  md: 'px-5 py-2.5 text-sm rounded-sm gap-2',
  lg: 'px-6 py-3.5 text-base rounded-md gap-2.5',
};

export function Button({
  variant = 'primary',
  size = 'md',
  block = false,
  to,
  href,
  className = '',
  children,
  ...rest
}) {
  const classes = [
    'inline-flex items-center justify-center transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap',
    VARIANTS[variant] || VARIANTS.primary,
    SIZES[size] || SIZES.md,
    block ? 'w-full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  if (to) {
    return (
      <Link to={to} className={classes} {...rest}>
        {children}
      </Link>
    );
  }

  if (href) {
    return (
      <a href={href} className={classes} {...rest}>
        {children}
      </a>
    );
  }

  return (
    <button className={classes} {...rest}>
      {children}
    </button>
  );
}
