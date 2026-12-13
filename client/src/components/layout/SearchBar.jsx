import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';

export function SearchBar({ initialValue = '', placeholder = 'Search hosting reviews, guides, tags...', onSubmit, className = '' }) {
  const [query, setQuery] = useState(initialValue);
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (onSubmit) {
      onSubmit(trimmed);
    } else {
      navigate(`/search?q=${encodeURIComponent(trimmed)}`);
    }
  };

  return (
    <form onSubmit={handleSubmit} role="search" className={`relative flex items-center ${className}`}>
      <Search className="w-4 h-4 text-[var(--grey)] absolute left-3.5 pointer-events-none" />
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={placeholder}
        aria-label="Search articles"
        className="w-full pl-10 pr-24 py-2.5 text-sm bg-white border border-line rounded-sm text-ink placeholder:text-[var(--grey)] focus:border-ink focus:outline-none"
      />
      <button
        type="submit"
        className="absolute right-1.5 px-3 py-1.5 text-xs font-semibold rounded-sm bg-ink text-white hover:bg-ink-2 transition-colors"
      >
        Search
      </button>
    </form>
  );
}
