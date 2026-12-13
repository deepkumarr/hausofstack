import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export function Breadcrumbs({ items = [], dark = false }) {
  if (!items.length) return null;
  return (
    <nav aria-label="Breadcrumb" className="mb-4">
      <ol
        className={`flex flex-wrap items-center gap-1.5 text-xs ${
          dark ? 'text-white/65' : 'text-[var(--grey)]'
        }`}
      >
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
              {idx > 0 && <ChevronRight className="w-3.5 h-3.5 opacity-50" />}
              {item.to && !isLast ? (
                <Link
                  to={item.to}
                  className={`hover:underline ${dark ? 'hover:text-white' : 'hover:text-ink'}`}
                >
                  {item.label}
                </Link>
              ) : (
                <span className={isLast ? (dark ? 'text-white font-medium' : 'text-ink font-medium') : ''}>
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
