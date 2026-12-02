import { useEffect, useId, useState } from "react";
import { Link } from "@tanstack/react-router";
import { BarChart3, CheckCircle2, Clock, Flame, PlusCircle, Sparkles, Vote } from "lucide-react";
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
import type { PublicWardActivityPayload } from "@/lib/publicWardActivity";
import {
  DA_THEME,
  getPartyEditorialStyle,
  type PartyTheme,
} from "@/components/councillor/partyTheme";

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
  variant = "default",
  partyTheme = DA_THEME,
}: {
  activity: PublicWardActivityPayload;
  wardNumber: string;
  isDark: boolean;
  showSamplePreview: boolean;
  onToggleSamplePreview: () => void;
  variant?: "default" | "ward115";
  partyTheme?: PartyTheme;
}) {
  const isW115 = variant === "ward115";
  const palette = partyTheme.editorial;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [isCompactViewport, setIsCompactViewport] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 639px)");
    const update = () => setIsCompactViewport(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const cardSurface = isW115
    ? isDark
      ? "rounded-[3px] border border-[var(--ward-sapphire)]/35 bg-[var(--ward-pager-bg)] text-[var(--ward-ivory)]"
      : "rounded-[3px] border border-[var(--ward-border)] bg-white text-[var(--ward-navy)]"
    : isDark
      ? "rounded-2xl border bg-[#161b22] border-slate-700/80 text-slate-100 shadow-[0_12px_30px_rgba(0,0,0,0.45)]"
      : "rounded-2xl border bg-white border-ink/10 text-[#0f172a] shadow-[0_10px_28px_-12px_rgba(42,50,56,0.18)]";

  const axisColor = isW115
    ? isDark
      ? palette.mist
      : palette.secondary
    : isDark
      ? "#94a3b8"
      : "#475569";
  const gridColor = isW115
    ? isDark
      ? `${palette.sapphire}45`
      : `${palette.border}88`
    : isDark
      ? "#1e293b"
      : "#e2e8f0";
  const tooltipStyle = isW115
    ? {
        backgroundColor: isDark ? palette.navy : "#ffffff",
        borderColor: isDark ? palette.sapphire : palette.border,
        borderRadius: "2px",
        fontSize: "12px",
        color: isDark ? palette.ivory : palette.navy,
      }
    : {
        backgroundColor: isDark ? "#0f172a" : "#ffffff",
        borderColor: isDark ? "#334155" : "#e2e8f0",
        borderRadius: "12px",
        fontSize: "12px",
        color: isDark ? "#f8fafc" : "#0f172a",
      };

  const primaryBtnClass = isW115
    ? isDark
      ? "rounded-[2px] bg-[var(--ward-sky)] text-[var(--ward-navy)] hover:bg-white font-semibold"
      : "rounded-[2px] bg-[var(--ward-royal)] text-white hover:bg-[var(--ward-sapphire)] font-semibold"
    : isDark
      ? "rounded-xl bg-emerald-500 text-slate-950 hover:bg-emerald-400 font-display font-bold"
      : "rounded-xl bg-brand text-white hover:bg-brand-deep font-display font-bold";

  const secondaryBtnClass = isW115
    ? isDark
      ? "rounded-[2px] border border-[var(--ward-sky)]/30 bg-transparent text-[var(--ward-ivory)] hover:bg-[var(--ward-sapphire)]/25 font-semibold"
      : "rounded-[2px] border border-[var(--ward-border)] bg-white text-[var(--ward-navy)] hover:bg-[var(--ward-ivory)] font-semibold"
    : isDark
      ? "rounded-xl border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 font-display font-bold"
      : "rounded-xl border-ink/15 bg-white text-ink hover:bg-cream font-display font-bold";

  const headingFontClass = isW115
    ? "ward115-font-serif text-xl sm:text-2xl leading-tight"
    : "font-display text-sm sm:text-base font-extrabold";

  const subTextClass = isW115
    ? isDark
      ? "text-[var(--ward-mist)]"
      : "text-[var(--ward-secondary)]"
    : isDark
      ? "text-slate-400"
      : "text-ink/65";

  const kpiLabelClass = isW115
    ? `text-[10px] font-semibold uppercase tracking-[0.06em] truncate ${
        isDark ? "text-[var(--ward-sky)]" : "text-[var(--ward-secondary)]"
      }`
    : `text-[10px] sm:text-[11px] font-bold uppercase tracking-wider truncate ${
        isDark ? "text-slate-400" : "text-ink/60"
      }`;

  const kpiNumClass = isW115
    ? "mt-1.5 ward115-font-serif text-3xl sm:text-4xl tabular-nums leading-none"
    : "mt-1.5 font-display text-xl sm:text-2xl font-extrabold tabular-nums";

  const openedColor = isW115 ? palette.water : "#F59E0B";
  const resolvedColor = isW115 ? palette.royal : "#10B981";
  const resolvedLineStroke = isW115 ? (isDark ? palette.sky : palette.royal) : "#10B981";
  const piePalette = palette.piePalette;

  const resolutionRate =
    activity.totalReports > 0
      ? Math.round((activity.resolvedCount / activity.totalReports) * 100)
      : 0;

  const topSuburbsForChart = activity.suburbStats.filter((s) => s.reportCount > 0).slice(0, 8);
  const hasChartData = activity.totalReports > 0;

  return (
    <div className="space-y-6" style={isW115 ? getPartyEditorialStyle(partyTheme) : undefined}>
      {/* Preview notice if needed */}
      {!activity.hasLiveFeed && (
        <div
          className={`border p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            isW115
              ? isDark
                ? "rounded-[3px] bg-[var(--ward-pager-bg)] border-[var(--ward-sapphire)]/40 text-[var(--ward-ivory)]"
                : "rounded-[3px] bg-[var(--ward-ivory)] border-[var(--ward-border)] text-[var(--ward-navy)]"
              : isDark
                ? "rounded-2xl bg-slate-900/80 border-slate-700 text-slate-300"
                : "rounded-2xl bg-mint/60 border-brand/25 text-ink"
          }`}
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <Sparkles
              className={`size-4 mt-0.5 shrink-0 ${
                isW115
                  ? isDark
                    ? "text-[var(--ward-sky)]"
                    : "text-[var(--ward-royal)]"
                  : isDark
                    ? "text-emerald-400"
                    : "text-brand-deep"
              }`}
            />
            <div className="text-xs leading-relaxed">
              <p className="font-semibold">
                {showSamplePreview
                  ? `Previewing sample analytics for Ward ${wardNumber}`
                  : "Live ward report feed is awaiting municipal sync"}
              </p>
              <p className={subTextClass}>
                {activity.partyBreakdown.length > 0
                  ? "The 2026 Ballot Composition chart below is live from the IEC registry. Toggle sample ward reports to explore all activity charts."
                  : "Submit a report via the Reporting App or toggle sample activity to inspect the full analytics suite."}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleSamplePreview}
            className={`shrink-0 px-3.5 py-2.5 min-h-[44px] sm:min-h-[38px] text-xs border transition cursor-pointer whitespace-nowrap active:scale-[0.98] ${
              showSamplePreview ? secondaryBtnClass : primaryBtnClass
            }`}
          >
            {showSamplePreview ? "Hide Sample Charts" : "Preview Sample Charts"}
          </button>
        </div>
      )}

      {/* KPI Metric Strip */}
      <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-4 gap-3">
        <div className={`p-4 ${cardSurface}`}>
          <div className="flex items-center justify-between gap-1">
            <span className={kpiLabelClass}>Total Logged</span>
            <BarChart3
              className={`size-4 shrink-0 ${
                isW115
                  ? isDark
                    ? "text-[var(--ward-sky)]"
                    : "text-[var(--ward-royal)]"
                  : isDark
                    ? "text-emerald-400"
                    : "text-brand"
              }`}
            />
          </div>
          <p className={kpiNumClass}>{activity.totalReports}</p>
          <p className={`text-[11px] mt-1.5 ${subTextClass}`}>Ward {wardNumber} reports</p>
        </div>

        <div className={`p-4 ${cardSurface}`}>
          <div className="flex items-center justify-between gap-1">
            <span className={kpiLabelClass}>Open Backlog</span>
            <Clock
              className={`size-4 shrink-0 ${
                isW115 ? "text-[var(--ward-water)]" : "text-amber-500"
              }`}
            />
          </div>
          <p
            className={`${kpiNumClass} ${
              isW115
                ? isDark
                  ? "text-[var(--ward-sky)]"
                  : "text-[var(--ward-sapphire)]"
                : "text-amber-500"
            }`}
          >
            {activity.openCount}
          </p>
          <p className={`text-[11px] mt-1.5 tabular-nums ${subTextClass}`}>
            {activity.pendingCount} pending · {activity.escalatedCount} escalated
          </p>
        </div>

        <div className={`p-4 ${cardSurface}`}>
          <div className="flex items-center justify-between gap-1">
            <span className={kpiLabelClass}>Resolved</span>
            <CheckCircle2
              className={`size-4 shrink-0 ${
                isW115
                  ? isDark
                    ? "text-[var(--ward-sky)]"
                    : "text-[var(--ward-royal)]"
                  : "text-emerald-500"
              }`}
            />
          </div>
          <p
            className={`${kpiNumClass} ${
              isW115 ? (isDark ? "text-white" : "text-[var(--ward-royal)]") : "text-emerald-500"
            }`}
          >
            {activity.resolvedCount}
          </p>
          <p className={`text-[11px] mt-1.5 tabular-nums ${subTextClass}`}>
            {resolutionRate}% resolution rate
          </p>
        </div>

        <div className={`p-4 ${cardSurface}`}>
          <div className="flex items-center justify-between gap-1">
            <span className={kpiLabelClass}>Avg Turnaround</span>
            <Flame
              className={`size-4 shrink-0 ${
                isW115 ? "text-[var(--ward-water)]" : "text-[#38BDF8]"
              }`}
            />
          </div>
          <p className={kpiNumClass}>
            {activity.avgResolutionHours != null ? `${activity.avgResolutionHours}h` : "—"}
          </p>
          <p className={`text-[11px] mt-1.5 ${subTextClass}`}>Time to repair confirmation</p>
        </div>
      </div>

      {/* Activity Charts */}
      {!hasChartData ? (
        <div className={`border-dashed p-8 text-center space-y-3 ${cardSurface}`}>
          <p
            className={
              isW115 ? "ward115-font-serif text-2xl" : "font-display text-base font-extrabold"
            }
          >
            No ward reports available to graph yet
          </p>
          <p className={`text-xs max-w-md mx-auto ${subTextClass}`}>
            Log an issue via the Reporting App or click Preview Sample Charts above to inspect the
            14-day trend, service category donut, and suburb hotspot breakdown.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            <Link
              to="/ReportApp"
              className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] text-xs transition active:scale-[0.98] ${primaryBtnClass}`}
            >
              <PlusCircle className="size-3.5" />
              Open Reporting App
            </Link>
            <button
              type="button"
              onClick={onToggleSamplePreview}
              className={`px-3.5 py-2.5 min-h-[44px] text-xs border transition cursor-pointer active:scale-[0.98] ${secondaryBtnClass}`}
            >
              Preview Sample Charts
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* 14-Day Activity Trend */}
          <div className={`p-4 sm:p-5 md:col-span-2 ${cardSurface}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
              <div>
                <h3 className={headingFontClass}>14-Day Ward Activity Trend</h3>
                <p className={`text-[11px] mt-0.5 ${subTextClass}`}>
                  Daily reported issues vs resolved municipal tickets
                </p>
              </div>
              <div className="flex items-center gap-3.5 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: openedColor }}
                  />
                  Opened
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: resolvedLineStroke }}
                  />
                  Resolved
                </span>
              </div>
            </div>
            <div className="h-[220px] w-full" data-no-swipe="true">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={activity.dailyTrend}
                  margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id={`gradOpened-${uid}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={openedColor} stopOpacity={0.35} />
                      <stop offset="95%" stopColor={openedColor} stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id={`gradResolved-${uid}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={resolvedLineStroke} stopOpacity={0.32} />
                      <stop offset="95%" stopColor={resolvedLineStroke} stopOpacity={0} />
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
                    stroke={openedColor}
                    strokeWidth={2}
                    fillOpacity={1}
                    fill={`url(#gradOpened-${uid})`}
                    isAnimationActive={false}
                  />
                  <Area
                    type="monotone"
                    dataKey="resolved"
                    name="Resolved"
                    stroke={resolvedLineStroke}
                    strokeWidth={2}
                    fillOpacity={1}
                    fill={`url(#gradResolved-${uid})`}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Reports by Service Category */}
          <div className={`p-4 sm:p-5 ${cardSurface}`}>
            <h3 className={headingFontClass}>Reports by Service Category</h3>
            <p className={`text-[11px] mt-0.5 mb-3 ${subTextClass}`}>
              Distribution across municipal utility &amp; street desks
            </p>
            <div className="h-[190px] w-full" data-no-swipe="true">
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
                    isAnimationActive={false}
                  >
                    {activity.byCategory.map((entry, idx) => (
                      <Cell
                        key={entry.category}
                        fill={isW115 ? piePalette[idx % piePalette.length]! : entry.color}
                      />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-1.5 mt-2">
              {activity.byCategory.map((c, idx) => (
                <div key={c.category} className="flex items-center justify-between text-xs gap-1">
                  <span className="flex items-center gap-1.5 min-w-0 truncate">
                    <span
                      className="size-2.5 rounded-full shrink-0"
                      style={{
                        backgroundColor: isW115 ? piePalette[idx % piePalette.length]! : c.color,
                      }}
                    />
                    <span className="truncate">{c.label}</span>
                  </span>
                  <span className="font-bold tabular-nums shrink-0">{c.count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Reports by Resolution Pipeline Status */}
          <div className={`p-4 sm:p-5 ${cardSurface}`}>
            <h3 className={headingFontClass}>Resolution Status Pipeline</h3>
            <p className={`text-[11px] mt-0.5 mb-3 ${subTextClass}`}>
              Active queue vs escalated and closed reports
            </p>
            <div className="h-[220px] w-full" data-no-swipe="true">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={activity.byStatus}
                  margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fill: axisColor, fontSize: 11 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar
                    dataKey="count"
                    name="Reports"
                    radius={isW115 ? [2, 2, 0, 0] : [8, 8, 0, 0]}
                    isAnimationActive={false}
                  >
                    {activity.byStatus.map((entry, idx) => (
                      <Cell
                        key={entry.bucket}
                        fill={isW115 ? piePalette[idx % piePalette.length]! : entry.color}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Suburb Hotspot Activity */}
          {topSuburbsForChart.length > 0 && (
            <div className={`p-4 sm:p-5 md:col-span-2 ${cardSurface}`}>
              <h3 className={headingFontClass}>Suburb Activity Hotspots</h3>
              <p className={`text-[11px] mt-0.5 mb-3 ${subTextClass}`}>
                Total logged vs open issues per area inside Ward {wardNumber}
              </p>
              <div className="h-[220px] w-full" data-no-swipe="true">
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
                      fill={isW115 ? resolvedColor : "#1B8A6B"}
                      radius={isW115 ? [0, 2, 2, 0] : [0, 6, 6, 0]}
                      isAnimationActive={false}
                    />
                    <Bar
                      dataKey="openCount"
                      name="Open Queue"
                      fill={openedColor}
                      radius={isW115 ? [0, 2, 2, 0] : [0, 6, 6, 0]}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Live 2026 Ballot Composition Chart */}
      {activity.partyBreakdown.length > 0 && (
        <div className={`p-4 sm:p-5 ${cardSurface}`}>
          <div className="flex items-center gap-2 mb-1 min-w-0">
            <Vote
              className={`size-4 shrink-0 ${
                isW115
                  ? isDark
                    ? "text-[var(--ward-sky)]"
                    : "text-[var(--ward-royal)]"
                  : isDark
                    ? "text-emerald-400"
                    : "text-brand"
              }`}
            />
            <h3 className={headingFontClass}>
              2026 Ward {wardNumber} Certified Ballot Composition
            </h3>
          </div>
          <p className={`text-[11px] mb-3 ${subTextClass}`}>
            Live candidate count by party standing in Ward {wardNumber} (IEC 16 Sep 2026 list)
          </p>
          <div className="h-[210px] w-full" data-no-swipe="true">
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
                <Bar
                  dataKey="count"
                  name="Candidates"
                  radius={isW115 ? [0, 2, 2, 0] : [0, 6, 6, 0]}
                  isAnimationActive={false}
                >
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
