import React from 'react';

export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse bg-black/10 rounded-md ${className}`} />;
}

export function CardGridSkeleton({ count = 6 }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="bg-white rounded-md border border-line p-4 space-y-3">
          <Skeleton className="h-44 w-full" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-6 w-full" />
          <Skeleton className="h-4 w-5/6" />
        </div>
      ))}
    </div>
  );
}
