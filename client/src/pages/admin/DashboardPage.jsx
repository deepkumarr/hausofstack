import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { formatDate, getPostPath } from '../../utils/helpers';
import { Skeleton } from '../../components/ui/Skeleton';

export function DashboardPage() {
  const [days, setDays] = useState(7);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'stats', days],
    queryFn: async () => (await api.get(`/admin/stats?days=${days}`)).data.data,
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const counts = data?.counts || {};
  const chart = data?.clicksChart || [];
  const maxClicks = Math.max(1, ...chart.map((c) => c.clicks));

  const statCards = [
    { label: 'Published Posts', value: counts.publishedPosts ?? 0, sub: `${counts.draftPosts ?? 0} drafts` },
    { label: 'Reviews & Guides', value: (counts.reviewsCount ?? 0) + (counts.guidesCount ?? 0), sub: `${counts.reviewsCount ?? 0} reviews · ${counts.guidesCount ?? 0} guides` },
    { label: `Affiliate Clicks (${days}d)`, value: counts.periodClicks ?? 0, sub: 'Anonymized /go/ tracking' },
    { label: 'Subscribers & Inbox', value: counts.subscribersCount ?? 0, sub: `${counts.unreadMessagesCount ?? 0} unread messages` },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold">Dashboard</h1>
          <p className="text-sm opacity-70 mt-1">
            Editorial metrics, affiliate redirects, and recent activity.
          </p>
        </div>

        <div className="inline-flex rounded-sm border border-line bg-white text-ink p-0.5 self-start">
          {[7, 30].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-sm ${
                days === d ? 'bg-ink text-lime' : 'text-ink/70 hover:text-ink'
              }`}
            >
              Last {d} days
            </button>
          ))}
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <div
            key={card.label}
            className="bg-white text-ink border border-line rounded-md p-5 space-y-1.5 shadow-sm"
          >
            <p className="text-xs font-medium text-[var(--grey)]">{card.label}</p>
            <p className="text-3xl font-display font-bold">{card.value}</p>
            <p className="text-xs text-violet font-medium">{card.sub}</p>
          </div>
        ))}
      </div>

      {/* Clicks Chart */}
      <div className="bg-white text-ink border border-line rounded-md p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-lg">
            Affiliate Clicks — Last {days} Days
          </h2>
          <Link to="/admin/affiliates" className="text-xs font-semibold text-violet hover:underline">
            View click logs →
          </Link>
        </div>

        <div className="h-44 flex items-end gap-1.5 pt-4 border-b border-line pb-2">
          {chart.map((point) => {
            const pct = Math.max(4, Math.round((point.clicks / maxClicks) * 100));
            return (
              <div
                key={point.date}
                title={`${point.date}: ${point.clicks} clicks`}
                className="flex-1 flex flex-col items-center gap-1 group min-w-0"
              >
                <span className="text-[10px] font-mono text-[var(--grey)] opacity-0 group-hover:opacity-100">
                  {point.clicks}
                </span>
                <div
                  className="w-full rounded-t-sm bg-ink group-hover:bg-lime transition-colors"
                  style={{ height: `${pct}%` }}
                />
              </div>
            );
          })}
        </div>
        <div className="flex justify-between text-[10px] font-mono text-[var(--grey)]">
          <span>{chart[0]?.date}</span>
          <span>{chart[chart.length - 1]?.date}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Top 10 Posts */}
        <div className="lg:col-span-7 bg-white text-ink border border-line rounded-md p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg">Top Articles by Views</h2>
            <Link to="/admin/posts" className="text-xs font-semibold text-violet hover:underline">
              Manage posts →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-line text-[var(--grey)]">
                  <th className="py-2 pr-3">Title</th>
                  <th className="py-2 px-2">Type</th>
                  <th className="py-2 pl-2 text-right">Views</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {(data?.topPosts || []).map((post) => (
                  <tr key={post._id}>
                    <td className="py-2.5 pr-3">
                      <Link
                        to={`/admin/posts/${post._id}`}
                        className="font-medium hover:text-violet line-clamp-1"
                      >
                        {post.title}
                      </Link>
                      <a
                        href={getPostPath(post)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10px] text-[var(--grey)] hover:underline"
                      >
                        {getPostPath(post)}
                      </a>
                    </td>
                    <td className="py-2.5 px-2 uppercase font-mono text-[10px]">{post.type}</td>
                    <td className="py-2.5 pl-2 text-right font-semibold">
                      {(post.views || 0).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top Affiliates + Recent Activity */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white text-ink border border-line rounded-md p-5 space-y-3">
            <h2 className="font-display font-bold text-lg">Top Affiliate Links</h2>
            <div className="space-y-2.5">
              {(data?.topAffiliates || []).map((aff) => (
                <div
                  key={aff._id}
                  className="flex items-center justify-between text-xs py-1.5 border-b border-line/50 last:border-0"
                >
                  <div>
                    <p className="font-semibold">{aff.name}</p>
                    <p className="text-[11px] font-mono text-[var(--grey)]">/go/{aff.slug}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-lime/35 font-semibold">
                    {aff.clicksCount} clicks
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white text-ink border border-line rounded-md p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg">Recent Activity</h2>
              <Link to="/admin/activity" className="text-xs font-semibold text-violet hover:underline">
                All logs →
              </Link>
            </div>
            <div className="space-y-2.5 max-h-64 overflow-y-auto">
              {(data?.recentActivity || []).map((act) => (
                <div key={act._id} className="text-xs border-b border-line/50 pb-2 last:border-0">
                  <p className="font-medium">{act.summary}</p>
                  <p className="text-[10px] text-[var(--grey)]">
                    {act.actorEmail} · {formatDate(act.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
