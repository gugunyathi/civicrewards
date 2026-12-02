import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Building2, Loader2, MapPin, Search, ShieldCheck, User, Vote, X } from "lucide-react";
import {
  searchDirectoryPredictive,
  type PredictiveSuggestion,
  type PredictiveSuggestionKind,
} from "@/lib/predictiveSearch";

interface PredictiveSearchInputProps {
  value: string;
  onChange: (value: string) => void;
  onSelectSuggestion: (suggestion: PredictiveSuggestion) => void;
  localSuggestions: PredictiveSuggestion[];
  scope: "councillor" | "candidates" | "all";
  municipalityId?: string | undefined;
  municipalitySlug?: string | undefined;
  enableRemoteSearch?: boolean | undefined;
  placeholder: string;
  ariaLabel?: string | undefined;
  isDark: boolean;
  size?: "sm" | "md" | undefined;
  emptyHint?: string | undefined;
}

const KIND_LABELS: Record<PredictiveSuggestionKind, string> = {
  municipality: "Municipality",
  ward: "Sitting Ward",
  candidate: "2026 Candidate",
  area: "Suburb / Area",
  party: "Political Party",
};

function SuggestionIcon({ kind, isDark }: { kind: PredictiveSuggestionKind; isDark: boolean }) {
  const cls = `size-3.5 shrink-0 ${isDark ? "text-emerald-400" : "text-[#065F46]"}`;
  switch (kind) {
    case "municipality":
      return <Building2 className={cls} />;
    case "ward":
      return <User className={cls} />;
    case "candidate":
      return <Vote className={cls} />;
    case "area":
      return <MapPin className={cls} />;
    case "party":
      return <ShieldCheck className={cls} />;
  }
}

function highlightMatch(text: string, query: string, isDark: boolean): ReactNode {
  const q = query.trim();
  if (q.length < 2) return text;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return text;
  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + q.length);
  const after = text.slice(idx + q.length);
  return (
    <>
      {before}
      <mark
        className={`rounded-xs px-0.5 font-bold bg-transparent ${
          isDark
            ? "text-[#34D399] underline decoration-[#34D399]/60"
            : "text-[#065F46] underline decoration-[#065F46]/60"
        }`}
      >
        {match}
      </mark>
      {after}
    </>
  );
}

export function PredictiveSearchInput({
  value,
  onChange,
  onSelectSuggestion,
  localSuggestions,
  scope,
  municipalityId,
  municipalitySlug,
  enableRemoteSearch = true,
  placeholder,
  ariaLabel,
  isDark,
  size = "md",
  emptyHint,
}: PredictiveSearchInputProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [remoteSuggestions, setRemoteSuggestions] = useState<PredictiveSuggestion[]>([]);
  const [loadingRemote, setLoadingRemote] = useState(false);
  const reqIdRef = useRef(0);
  const touchMovedRef = useRef(false);

  // Outside click/tap dismissal
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  // Debounced server + Supabase database predictive query
  useEffect(() => {
    if (!enableRemoteSearch) {
      setRemoteSuggestions([]);
      setLoadingRemote(false);
      return;
    }
    const q = value.trim();
    if (q.length < 2) {
      setRemoteSuggestions([]);
      setLoadingRemote(false);
      return;
    }

    const requestId = ++reqIdRef.current;
    setLoadingRemote(true);
    const timer = window.setTimeout(() => {
      searchDirectoryPredictive({
        data: { query: q, scope, municipalityId, municipalitySlug },
      })
        .then((res) => {
          if (reqIdRef.current !== requestId) return;
          setRemoteSuggestions(res.suggestions);
        })
        .catch(() => {
          if (reqIdRef.current !== requestId) return;
          setRemoteSuggestions([]);
        })
        .finally(() => {
          if (reqIdRef.current === requestId) {
            setLoadingRemote(false);
          }
        });
    }, 180);

    return () => window.clearTimeout(timer);
  }, [value, scope, municipalityId, municipalitySlug, enableRemoteSearch]);

  // Merge instant local suggestions + live DB suggestions without duplicates
  const combinedSuggestions = useMemo(() => {
    const q = value.trim();
    if (!q) return [];
    const seen = new Set<string>();
    const out: PredictiveSuggestion[] = [];
    for (const item of [...localSuggestions, ...remoteSuggestions]) {
      const dedupeKey = `${item.kind}:${item.title.toLowerCase()}:${item.wardNumber ?? ""}:${item.municipalitySlug ?? item.municipalityId ?? ""}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      out.push(item);
      if (out.length >= 12) break;
    }
    return out;
  }, [localSuggestions, remoteSuggestions, value]);

  const showDropdown =
    open &&
    value.trim().length >= 1 &&
    (combinedSuggestions.length > 0 || loadingRemote || Boolean(emptyHint));

  const isSm = size === "sm";

  const handleSelect = (item: PredictiveSuggestion) => {
    setOpen(false);
    setActiveIndex(-1);
    onSelectSuggestion(item);
  };

  return (
    <div ref={containerRef} className="relative flex-1 min-w-0">
      <Search
        className={`pointer-events-none absolute top-1/2 -translate-y-1/2 ${
          isSm ? "left-3 size-3.5" : "left-3.5 size-4"
        } ${isDark ? "text-slate-400" : "text-[#6B7280]"}`}
      />

      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-expanded={showDropdown}
        aria-autocomplete="list"
        aria-label={ariaLabel ?? placeholder}
        value={value}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActiveIndex(-1);
        }}
        onKeyDown={(e) => {
          if (!showDropdown) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActiveIndex((prev) =>
              combinedSuggestions.length === 0 ? -1 : (prev + 1) % combinedSuggestions.length,
            );
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActiveIndex((prev) =>
              combinedSuggestions.length === 0
                ? -1
                : prev <= 0
                  ? combinedSuggestions.length - 1
                  : prev - 1,
            );
          } else if (e.key === "Enter") {
            if (activeIndex >= 0 && combinedSuggestions[activeIndex]) {
              e.preventDefault();
              handleSelect(combinedSuggestions[activeIndex]!);
            } else {
              setOpen(false);
            }
          } else if (e.key === "Escape") {
            setOpen(false);
            setActiveIndex(-1);
          }
        }}
        placeholder={placeholder}
        className={`w-full border font-medium transition focus:outline-none focus:ring-2 ${
          isSm
            ? "rounded-xl pl-8 pr-10 py-2.5 sm:py-2 text-base sm:text-xs"
            : "rounded-xl pl-10 pr-16 py-2.5 text-base sm:text-sm"
        } ${
          isDark
            ? "border-white/15 bg-[#131C2E] text-white placeholder:text-slate-400 focus:ring-emerald-400"
            : "border-[#D6CFC0] bg-white text-[#141920] placeholder:text-[#6B7280] shadow-xs focus:ring-[#065F46]"
        }`}
      />

      <div
        className={`absolute top-1/2 -translate-y-1/2 flex items-center gap-1 ${
          isSm ? "right-1.5" : "right-2"
        }`}
      >
        {loadingRemote && (
          <Loader2
            className={`size-3.5 animate-spin ${isDark ? "text-emerald-400" : "text-[#065F46]"}`}
            aria-hidden="true"
          />
        )}
        {value && (
          <button
            type="button"
            onClick={() => {
              onChange("");
              setRemoteSuggestions([]);
              setActiveIndex(-1);
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className={`grid size-9 sm:size-7 place-items-center rounded-lg transition cursor-pointer active:scale-95 ${
              isDark
                ? "text-slate-400 hover:bg-white/10 hover:text-white"
                : "text-[#6B7280] hover:bg-[#F5F2EB] hover:text-[#141920]"
            }`}
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      {showDropdown && (
        <div
          role="listbox"
          className={`absolute left-0 right-0 top-full mt-1.5 z-50 overflow-hidden rounded-xl border shadow-xl max-h-[min(340px,55dvh)] overflow-y-auto overscroll-contain ${
            isDark
              ? "border-white/15 bg-[#0F1728] text-white"
              : "border-[#D6CFC0] bg-white text-[#141920]"
          }`}
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          <div
            className={`flex items-center justify-between px-3 py-1.5 text-[10px] font-mono border-b ${
              isDark
                ? "border-white/10 bg-[#131C2E] text-slate-400"
                : "border-[#EBE6DA] bg-[#F5F2EB] text-[#4B5563]"
            }`}
          >
            <span>
              {loadingRemote
                ? "Searching site & database…"
                : `${combinedSuggestions.length} predictive match${combinedSuggestions.length === 1 ? "" : "es"}`}
            </span>
            <span className="hidden sm:inline">↑↓ navigate · Enter select</span>
          </div>

          {combinedSuggestions.length === 0 ? (
            <div className={`px-3.5 py-3 text-xs ${isDark ? "text-slate-400" : "text-[#6B7280]"}`}>
              {loadingRemote
                ? "Searching wards, suburbs, and database records…"
                : (emptyHint ?? `No instant matches for "${value.trim()}"`)}
            </div>
          ) : (
            <ul className="divide-y divide-current/5">
              {combinedSuggestions.map((item, idx) => {
                const active = idx === activeIndex;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={active}
                      onTouchStart={() => {
                        touchMovedRef.current = false;
                      }}
                      onTouchMove={() => {
                        touchMovedRef.current = true;
                      }}
                      onMouseDown={(e) => {
                        // Prevent input blur from closing dropdown prematurely on mouse click
                        e.preventDefault();
                      }}
                      onClick={() => {
                        if (touchMovedRef.current) {
                          touchMovedRef.current = false;
                          return;
                        }
                        handleSelect(item);
                      }}
                      onMouseEnter={() => setActiveIndex(idx)}
                      className={`w-full min-h-[44px] text-left px-3 py-2.5 flex items-start justify-between gap-2.5 transition cursor-pointer active:scale-[0.99] ${
                        active
                          ? isDark
                            ? "bg-emerald-500/15 text-white"
                            : "bg-[#F5F2EB] text-[#141920]"
                          : isDark
                            ? "hover:bg-white/[0.04]"
                            : "hover:bg-[#FAF8F4]"
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div className="mt-0.5">
                          <SuggestionIcon kind={item.kind} isDark={isDark} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-[13px] font-semibold truncate">
                            {highlightMatch(item.title, value, isDark)}
                          </p>
                          <p
                            className={`text-[11px] truncate ${
                              isDark ? "text-slate-400" : "text-[#6B7280]"
                            }`}
                          >
                            {item.subtitle}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 text-right font-mono text-[10px] leading-tight pt-0.5">
                        <span
                          className={`block font-semibold ${
                            item.claimed
                              ? isDark
                                ? "text-[#34D399]"
                                : "text-[#065F46]"
                              : isDark
                                ? "text-[#38BDF8]"
                                : "text-[#92400E]"
                          }`}
                        >
                          {item.badge ?? KIND_LABELS[item.kind]}
                        </span>
                        <span className={isDark ? "text-slate-500" : "text-[#6B7280]"}>
                          {item.source === "database" ? "Live DB" : KIND_LABELS[item.kind]}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
