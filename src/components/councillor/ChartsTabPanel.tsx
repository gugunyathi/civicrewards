import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, CheckCircle2, Clock, Flame, PlusCircle, Sparkles, Vote } from "lucide-react";
import type { PublicWardActivityPayload } from "@/lib/publicWardActivity";

function truncateAxisLabel(value: unknown, maxLen: number): string {
  const s = String(value ?? "");
  return s.length > maxLen ? `${s.slice(0, maxLen - 1)}…` : s;
}

export function ChartsTabPanel({
  activity,
  wardNumber,
  isDark,
  showSamplePreview,
  onToggleSamplePreview,
}: {
  activity: PublicWardActivityPayload;
  wardNumber: string;
  isDark: boolean;
  showSamplePreview: boolean;
  onToggleSamplePreview: () => void;
}) {
  const [isCompactViewport, setIsCompactViewport] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 639px)");
    const update = () => setIsCompactViewport(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const cardSurface = isDark
    ? "bg-[#161b22] border-slate-700/80 text-slate-100 shadow-[0_12px_30px_rgba(0,0,0,0.45)]"
    : "bg-white border-ink/10 text-[#0f172a] shadow-[0_10px_28px_-12px_rgba(42,50,56,0.18)]";

  const axisColor = isDark ? "#94a3b8" : "#475569";
  const gridColor = isDark ? "#1e293b" : "#e2e8f0";
  const tooltipStyle = {
    backgroundColor: isDark ? "#0f172a" : "#ffffff",
    borderColor: isDark ? "#334155" : "#e2e8f0",
    borderRadius: "12px",
    fontSize: "12px",
    color: isDark ? "#f8fafc" : "#0f172a",
  };

  const resolutionRate =
    activity.totalReports > 0
      ? Math.round((activity.resolvedCount / activity.totalReports) * 100)
      : 0;

  const topSuburbsForChart = activity.suburbStats.filter((s) => s.reportCount > 0).slice(0, 8);

  const hasChartData = activity.totalReports > 0;

  return (
    <div className="space-y-5">
      {/* Preview notice if needed */}
      {!activity.hasLiveFeed && (
        <div
          className={`rounded-2xl border p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            isDark
              ? "bg-slate-900/80 border-slate-700 text-slate-300"
              : "bg-mint/60 border-brand/25 text-ink"
          }`}
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <Sparkles
              className={`size-4 mt-0.5 shrink-0 ${isDark ? "text-emerald-400" : "text-brand-deep"}`}
            />
            <div className="text-xs leading-relaxed">
              <p className="font-bold">
                {showSamplePreview
                  ? `Previewing Sample Analytics for Ward ${wardNumber}`
                  : "Live ward report feed is awaiting municipal sync"}
              </p>
              <p className={isDark ? "text-slate-400" : "text-ink/70"}>
                {activity.partyBreakdown.length > 0
                  ? "The 2026 Ballot Composition chart below is live from the IEC registry. Toggle sample ward reports to explore all activity charts."
                  : "Submit a report via the Reporting App or toggle sample activity to inspect the full analytics suite."}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleSamplePreview}
            className={`shrink-0 rounded-xl px-3 py-1.5 font-display text-xs font-bold border transition cursor-pointer ${
              showSamplePreview
                ? isDark
                  ? "bg-slate-800 text-slate-200 border-slate-600 hover:bg-slate-700"
                  : "bg-white text-ink border-ink/15 hover:bg-cream"
                : isDark
                  ? "bg-emerald-500 text-slate-950 border-emerald-400 hover:bg-emerald-400"
                  : "bg-brand text-white border-brand hover:bg-brand-deep"
            }`}
          >
            {showSamplePreview ? "Hide Sample Charts" : "Preview Sample Charts"}
          </button>
        </div>
      )}

      {/* KPI Metric Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
        <div className={`rounded-2xl border p-3 sm:p-4 ${cardSurface}`}>
          <div className="flex items-center justify-between gap-1">
            <span
              className={`text-[10px] sm:text-[11px] font-bold uppercase tracking-wider truncate ${isDark ? "text-slate-400" : "text-ink/60"}`}
            >
              Total Logged
            </span>
            <BarChart3
              className={`size-4 shrink-0 ${isDark ? "text-emerald-400" : "text-brand"}`}
            />
          </div>
          <p className="mt-1.5 font-display text-xl sm:text-2xl font-extrabold tabular-nums">
            {activity.totalReports}
          </p>
          <p className={`text-[11px] mt-0.5 ${isDark ? "text-slate-400" : "text-ink/60"}`}>
            Ward {wardNumber} reports
          </p>
        </div>

        <div className={`rounded-2xl border p-3 sm:p-4 ${cardSurface}`}>
          <div className="flex items-center justify-between gap-1">
            <span
              className={`text-[10px] sm:text-[11px] font-bold uppercase tracking-wider truncate ${isDark ? "text-slate-400" : "text-ink/60"}`}
            >
              Open Backlog
            </span>
            <Clock className="size-4 text-amber-500 shrink-0" />
          </div>
          <p className="mt-1.5 font-display text-xl sm:text-2xl font-extrabold tabular-nums text-amber-500">
            {activity.openCount}
          </p>
          <p
            className={`text-[11px] mt-0.5 tabular-nums ${isDark ? "text-slate-400" : "text-ink/60"}`}
          >
            {activity.pendingCount} pending • {activity.escalatedCount} escalated
          </p>
        </div>

        <div className={`rounded-2xl border p-3 sm:p-4 ${cardSurface}`}>
          <div className="flex items-center justify-between gap-1">
            <span
              className={`text-[10px] sm:text-[11px] font-bold uppercase tracking-wider truncate ${isDark ? "text-slate-400" : "text-ink/60"}`}
            >
              Resolved
            </span>
            <CheckCircle2 className="size-4 text-emerald-500 shrink-0" />
          </div>
          <p className="mt-1.5 font-display text-xl sm:text-2xl font-extrabold tabular-nums text-emerald-500">
            {activity.resolvedCount}
          </p>
          <p
            className={`text-[11px] mt-0.5 tabular-nums ${isDark ? "text-slate-400" : "text-ink/60"}`}
          >
            {resolutionRate}% resolution rate
          </p>
        </div>

        <div className={`rounded-2xl border p-3 sm:p-4 ${cardSurface}`}>
          <div className="flex items-center justify-between gap-1">
            <span
              className={`text-[10px] sm:text-[11px] font-bold uppercase tracking-wider truncate ${isDark ? "text-slate-400" : "text-ink/60"}`}
            >
              Avg Turnaround
            </span>
            <Flame className="size-4 text-sky-500 shrink-0" />
          </div>
          <p className="mt-1.5 font-display text-xl sm:text-2xl font-extrabold tabular-nums">
            {activity.avgResolutionHours != null ? `${activity.avgResolutionHours}h` : "—"}
          </p>
          <p className={`text-[11px] mt-0.5 ${isDark ? "text-slate-400" : "text-ink/60"}`}>
            Time to repair confirmation
          </p>
        </div>
      </div>

      {/* Activity Charts */}
      {!hasChartData ? (
        <div
          className={`rounded-2xl border border-dashed p-8 text-center space-y-3 ${cardSurface}`}
        >
          <p className="font-display text-base font-extrabold">
            No ward reports available to graph yet
          </p>
          <p className={`text-xs max-w-md mx-auto ${isDark ? "text-slate-400" : "text-ink/65"}`}>
            Log an issue via the Reporting App or click Preview Sample Charts above to inspect the
            14-day trend, service category donut, and suburb hotspot breakdown.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <Link
              to="/ReportApp"
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-display text-xs font-bold transition ${
                isDark
                  ? "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                  : "bg-brand text-white hover:bg-brand-deep"
              }`}
            >
              <PlusCircle className="size-3.5" />
              Open Reporting App
            </Link>
            <button
              type="button"
              onClick={onToggleSamplePreview}
              className={`rounded-xl px-3.5 py-2 font-display text-xs font-bold border transition cursor-pointer ${
                isDark
                  ? "border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
                  : "border-ink/15 bg-white text-ink hover:bg-cream"
              }`}
            >
              Preview Sample Charts
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* 14-Day Activity Trend */}
          <div className={`rounded-2xl border p-4 sm:p-5 md:col-span-2 ${cardSurface}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="font-display text-sm sm:text-base font-extrabold">
                  14-Day Ward Activity Trend
                </h3>
                <p className={`text-[11px] ${isDark ? "text-slate-400" : "text-ink/65"}`}>
                  Daily reported issues vs resolved municipal tickets
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-bold">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-amber-500" />
                  Opened
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-emerald-500" />
                  Resolved
                </span>
              </div>
            </div>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={activity.dailyTrend}
                  margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="gradOpened" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#F59E0B" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gradResolved" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis dataKey="dayLabel" tick={{ fill: axisColor, fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fill: axisColor, fontSize: 11 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area
                    type="monotone"
                    dataKey="opened"
                    name="Opened"
                    stroke="#F59E0B"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#gradOpened)"
                  />
                  <Area
                    type="monotone"
                    dataKey="resolved"
                    name="Resolved"
                    stroke="#10B981"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#gradResolved)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Reports by Service Category */}
          <div className={`rounded-2xl border p-4 sm:p-5 ${cardSurface}`}>
            <h3 className="font-display text-sm sm:text-base font-extrabold">
              Reports by Service Category
            </h3>
            <p className={`text-[11px] mb-3 ${isDark ? "text-slate-400" : "text-ink/65"}`}>
              Distribution across municipal utility &amp; street desks
            </p>
            <div className="h-[190px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={activity.byCategory}
                    dataKey="count"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    innerRadius={44}
                    outerRadius={74}
                    paddingAngle={2}
                  >
                    {activity.byCategory.map((entry) => (
                      <Cell key={entry.category} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-2 gap-1.5 mt-2">
              {activity.byCategory.map((c) => (
                <div key={c.category} className="flex items-center justify-between text-xs gap-1">
                  <span className="flex items-center gap-1.5 min-w-0 truncate">
                    <span
                      className="size-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: c.color }}
                    />
                    <span className="truncate">{c.label}</span>
                  </span>
                  <span className="font-bold tabular-nums shrink-0">{c.count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Reports by Resolution Pipeline Status */}
          <div className={`rounded-2xl border p-4 sm:p-5 ${cardSurface}`}>
            <h3 className="font-display text-sm sm:text-base font-extrabold">
              Resolution Status Pipeline
            </h3>
            <p className={`text-[11px] mb-3 ${isDark ? "text-slate-400" : "text-ink/65"}`}>
              Active queue vs escalated and closed reports
            </p>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={activity.byStatus}
                  margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fill: axisColor, fontSize: 11 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" name="Reports" radius={[8, 8, 0, 0]}>
                    {activity.byStatus.map((entry) => (
                      <Cell key={entry.bucket} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Suburb Hotspot Activity */}
          {topSuburbsForChart.length > 0 && (
            <div className={`rounded-2xl border p-4 sm:p-5 md:col-span-2 ${cardSurface}`}>
              <h3 className="font-display text-sm sm:text-base font-extrabold">
                Suburb Activity Hotspots
              </h3>
              <p className={`text-[11px] mb-3 ${isDark ? "text-slate-400" : "text-ink/65"}`}>
                Total logged vs open issues per area inside Ward {wardNumber}
              </p>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={topSuburbsForChart}
                    layout="vertical"
                    margin={{ top: 4, right: 12, left: isCompactViewport ? 0 : 10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fill: axisColor, fontSize: isCompactViewport ? 10 : 11 }}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={isCompactViewport ? 82 : 110}
                      tickFormatter={(val) => truncateAxisLabel(val, isCompactViewport ? 11 : 18)}
                      tick={{ fill: axisColor, fontSize: isCompactViewport ? 9 : 11 }}
                    />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar
                      dataKey="reportCount"
                      name="Total Reports"
                      fill="#1B8A6B"
                      radius={[0, 6, 6, 0]}
                    />
                    <Bar
                      dataKey="openCount"
                      name="Open Queue"
                      fill="#F59E0B"
                      radius={[0, 6, 6, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Live 2026 Ballot Composition Chart (Always real from IEC Supabase table when available) */}
      {activity.partyBreakdown.length > 0 && (
        <div className={`rounded-2xl border p-4 sm:p-5 ${cardSurface}`}>
          <div className="flex items-center gap-2 mb-1 min-w-0">
            <Vote className={`size-4 shrink-0 ${isDark ? "text-emerald-400" : "text-brand"}`} />
            <h3 className="font-display text-sm sm:text-base font-extrabold leading-tight">
              2026 Ward {wardNumber} Certified Ballot Composition
            </h3>
          </div>
          <p className={`text-[11px] mb-3 ${isDark ? "text-slate-400" : "text-ink/65"}`}>
            Live candidate count by party standing in Ward {wardNumber} (IEC 16 Sep 2026 list)
          </p>
          <div className="h-[210px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={activity.partyBreakdown}
                layout="vertical"
                margin={{ top: 4, right: 12, left: isCompactViewport ? 0 : 12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fill: axisColor, fontSize: isCompactViewport ? 10 : 11 }}
                />
                <YAxis
                  type="category"
                  dataKey="party"
                  width={isCompactViewport ? 94 : 135}
                  tickFormatter={(val) => truncateAxisLabel(val, isCompactViewport ? 13 : 22)}
                  tick={{ fill: axisColor, fontSize: isCompactViewport ? 9 : 10 }}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Candidates" radius={[0, 6, 6, 0]}>
                  {activity.partyBreakdown.map((p) => (
                    <Cell key={p.party} fill={p.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
