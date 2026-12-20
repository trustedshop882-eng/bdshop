import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  MessageCircle,
  Package,
  Phone,
  RefreshCw,
  ShoppingBag,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';
import { AnalyticsSummary, BusinessAdvisorSummary } from '../types';
import { apiGetAnalyticsSummary, normalizeWhatsAppNumber } from '../utils/helpers';
import { apiGetBusinessAdvisor } from '../utils/apiExtended';

interface AdminAnalyticsTabProps {
  adminToken: string;
  onBack?: () => void;
}

type AdvisorTab = 'dashboard' | 'product' | 'promotion';
type DateRange = 'realtime' | 'yesterday' | '7d' | '30d';
type SortKey = 'visitors' | 'revenue' | 'unitsSold' | 'addToCart';

export const AdminAnalyticsTab: React.FC<AdminAnalyticsTabProps> = ({ adminToken, onBack }) => {
  const [advisorTab, setAdvisorTab] = useState<AdvisorTab>('dashboard');
  const [range, setRange] = useState<DateRange>('realtime');
  const [sortBy, setSortBy] = useState<SortKey>('revenue');
  const [advisor, setAdvisor] = useState<BusinessAdvisorSummary | null>(null);
  const [legacy, setLegacy] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!adminToken) return;
    setLoading(true);
    const [adv, sum] = await Promise.all([
      apiGetBusinessAdvisor(range, adminToken),
      apiGetAnalyticsSummary(adminToken),
    ]);
    if (adv) setAdvisor(adv);
    if (sum) setLegacy(sum);
    setLoading(false);
  }, [adminToken, range]);

  useEffect(() => {
    void load();
  }, [load]);

  const sortedProducts = useMemo(() => {
    const rows = [...(advisor?.productPerformance || [])];
    rows.sort((a, b) => (Number(b[sortBy]) || 0) - (Number(a[sortBy]) || 0));
    return rows;
  }, [advisor?.productPerformance, sortBy]);

  // SVG chart helper (00-23 hours Today vs Yesterday)
  const chartData = useMemo(() => {
    const today = advisor?.hourlyToday || new Array(24).fill(0);
    const yesterday = advisor?.hourlyYesterday || new Array(24).fill(0);
    const maxVal = Math.max(1, ...today, ...yesterday);
    const w = 600;
    const h = 150;
    const padX = 24;
    const padY = 16;
    const stepX = (w - padX * 2) / 23;
    const toPoints = (arr: number[]) =>
      arr
        .map((v, i) => {
          const x = padX + i * stepX;
          const y = h - padY - ((v || 0) / maxVal) * (h - padY * 2);
          return `${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(' ');
    return { w, h, padX, padY, maxVal, todayPts: toPoints(today), yestPts: toPoints(yesterday) };
  }, [advisor?.hourlyToday, advisor?.hourlyYesterday]);

  const renderGrowth = (g: number) => {
    const pos = g >= 0;
    return (
      <span
        className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-black tabular-nums ${
          pos ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'
        }`}
      >
        {pos ? <TrendingUp className="h-2.5 w-2.5" /> : <TrendingDown className="h-2.5 w-2.5" />}
        {pos ? '+' : ''}
        {g}%
      </span>
    );
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-extrabold text-[#0B1E38] hover:bg-slate-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>
          )}
          <div>
            <h2 className="text-lg font-black text-[#0B1E38]">Business Advisor</h2>
            <p className="text-[11px] font-medium text-slate-500">
              Real-time revenue, visitors, hourly trend & product ranking
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B1E38] px-3 py-2 text-xs font-extrabold text-white disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Main Tabs: Dashboard | Product | Promotion */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5">
        {(
          [
            { id: 'dashboard', label: 'Dashboard' },
            { id: 'product', label: 'Product' },
            { id: 'promotion', label: 'Promotion' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setAdvisorTab(tab.id)}
            className={`cursor-pointer rounded-xl py-2 text-xs font-black transition ${
              advisorTab === tab.id
                ? 'bg-[#F85606] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Date Range Selector */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'realtime', label: 'Realtime' },
            { id: 'yesterday', label: 'Yesterday' },
            { id: '7d', label: 'Last 7 days' },
            { id: '30d', label: 'Last 30 days' },
          ] as const
        ).map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => setRange(r.id)}
            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-[11px] font-extrabold transition ${
              range === r.id
                ? 'bg-[#0B1E38] text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      {advisorTab === 'dashboard' && (
        <>
          {/* 3 KPI Cards with Growth % */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500">Revenue (BDT)</span>
                {renderGrowth(advisor?.revenueGrowth ?? 0)}
              </div>
              <p className="mt-2 text-2xl font-black text-[#F85606] tabular-nums">
                ৳{(advisor?.revenue ?? 0).toLocaleString()}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500">Orders</span>
                {renderGrowth(advisor?.ordersGrowth ?? 0)}
              </div>
              <p className="mt-2 text-2xl font-black text-[#0B1E38] tabular-nums">
                {(advisor?.ordersCount ?? 0).toLocaleString()}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500">Visitors</span>
                {renderGrowth(advisor?.visitorsGrowth ?? 0)}
              </div>
              <p className="mt-2 flex items-center gap-2 text-2xl font-black text-emerald-700 tabular-nums">
                <Users className="h-5 w-5" />
                {(advisor?.visitorsCount ?? legacy?.todayUniqueVisitors ?? 0).toLocaleString()}
              </p>
            </div>
          </div>

          {/* Hourly 00-23 Today vs Yesterday Trend Chart */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-black text-[#0B1E38]">
                Hourly Visitors Trend (00–23)
              </h3>
              <div className="flex items-center gap-3 text-[10px] font-bold">
                <span className="inline-flex items-center gap-1 text-[#F85606]">
                  <span className="h-2 w-2 rounded-full bg-[#F85606]" /> Today
                </span>
                <span className="inline-flex items-center gap-1 text-slate-400">
                  <span className="h-2 w-2 rounded-full bg-slate-300" /> Yesterday
                </span>
              </div>
            </div>
            <div className="w-full overflow-x-auto">
              <svg viewBox={`0 0 ${chartData.w} ${chartData.h}`} className="h-40 w-full min-w-[320px]">
                {[0, 0.5, 1].map((f) => {
                  const y = chartData.h - chartData.padY - f * (chartData.h - chartData.padY * 2);
                  return (
                    <line
                      key={f}
                      x1={chartData.padX}
                      x2={chartData.w - chartData.padX}
                      y1={y}
                      y2={y}
                      stroke="#E2E8F0"
                      strokeDasharray="4 4"
                    />
                  );
                })}
                <polyline
                  fill="none"
                  stroke="#CBD5E1"
                  strokeWidth="2.5"
                  points={chartData.yestPts}
                />
                <polyline
                  fill="none"
                  stroke="#F85606"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={chartData.todayPts}
                />
              </svg>
              <div className="flex justify-between px-4 text-[10px] font-bold text-slate-400">
                <span>00:00</span>
                <span>06:00</span>
                <span>12:00</span>
                <span>18:00</span>
                <span>23:00</span>
              </div>
            </div>
          </div>
        </>
      )}

      {(advisorTab === 'product' || advisorTab === 'dashboard') && (
        /* Ranked Product Table */
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
            <h3 className="text-xs font-black text-[#0B1E38]">Product Performance Ranking</h3>
            <div className="flex flex-wrap gap-1">
              {(
                [
                  { id: 'visitors', label: 'By Visitor' },
                  { id: 'revenue', label: 'By Revenue' },
                  { id: 'unitsSold', label: 'By Units Sold' },
                  { id: 'addToCart', label: 'By Add to Cart' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSortBy(s.id)}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 text-[10px] font-extrabold ${
                    sortBy === s.id
                      ? 'bg-[#F85606] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] text-[10px] font-black uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">#</th>
                  <th className="px-3 py-2.5">Product</th>
                  <th className="px-3 py-2.5 text-right">Visitors</th>
                  <th className="px-3 py-2.5 text-right">Add to Cart</th>
                  <th className="px-3 py-2.5 text-right">Units Sold</th>
                  <th className="px-4 py-2.5 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedProducts.slice(0, 25).map((pv, idx) => (
                  <tr key={pv.productId} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-black text-slate-400">{idx + 1}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-[#F8FAFC]">
                          {pv.image ? (
                            <img src={pv.image} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <Package className="h-4 w-4 text-slate-400" />
                          )}
                        </div>
                        <span className="max-w-[180px] truncate font-bold text-[#0B1E38]">
                          {pv.title}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right font-bold tabular-nums">{pv.visitors}</td>
                    <td className="px-3 py-2.5 text-right font-bold text-indigo-600 tabular-nums">
                      {pv.addToCart}
                    </td>
                    <td className="px-3 py-2.5 text-right font-bold text-emerald-700 tabular-nums">
                      {pv.unitsSold}
                    </td>
                    <td className="px-4 py-2.5 text-right font-black text-[#F85606] tabular-nums">
                      ৳{pv.revenue.toLocaleString()}
                    </td>
                  </tr>
                ))}
                {sortedProducts.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                      No product performance records yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {advisorTab === 'promotion' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                <ShoppingBag className="h-4 w-4 text-[#F85606]" />
                All-Time Visitors
              </div>
              <p className="mt-1.5 text-2xl font-black text-[#0B1E38] tabular-nums">
                {legacy?.allTimeVisitors ?? 0}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                <ArrowUpRight className="h-4 w-4 text-emerald-600" />
                Captured Leads Today
              </div>
              <p className="mt-1.5 text-2xl font-black text-emerald-600 tabular-nums">
                {legacy?.todayLeadsCount ?? 0}
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="border-b border-slate-100 px-4 py-3">
              <h3 className="text-xs font-black text-[#0B1E38]">
                Potential Customers / Leads ({legacy?.leads?.length ?? 0})
              </h3>
            </div>
            <div className="divide-y divide-slate-100">
              {(legacy?.leads || []).map((lead) => {
                const waDigits = normalizeWhatsAppNumber(lead.phone);
                return (
                  <div key={lead.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-[#0B1E38]">{lead.name}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[9px] font-black ${
                            lead.status === 'Ordered'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {lead.status}
                        </span>
                      </div>
                      <p className="text-[11px] font-semibold text-slate-500">
                        {lead.phone} • {lead.interestedProduct}
                      </p>
                    </div>
                    {lead.phone && (
                      <div className="flex gap-1.5">
                        <a
                          href={`tel:${lead.phone}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#0B1E38] px-2.5 py-1 text-[10px] font-extrabold text-white"
                        >
                          <Phone className="h-3 w-3" /> Call
                        </a>
                        {waDigits && (
                          <a
                            href={`https://wa.me/${waDigits}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[10px] font-extrabold text-white"
                          >
                            <MessageCircle className="h-3 w-3" /> WA
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
              {(!legacy?.leads || legacy.leads.length === 0) && (
                <p className="px-4 py-8 text-center text-xs text-slate-400">
                  No checkout leads recorded yet.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
