import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useRouterState } from "@tanstack/react-router";

export function FloatingReportButton() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });

  const [portalHost, setPortalHost] = useState<HTMLElement | null>(null);
  const [canScrollUp, setCanScrollUp] = useState(false);
  const [canScrollDown, setCanScrollDown] = useState(false);

  useEffect(() => {
    if (typeof document !== "undefined") {
      setPortalHost(document.body);
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const updateScrollState = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight = document.documentElement.scrollHeight;
      const viewHeight = window.innerHeight;
      setCanScrollUp(scrollTop > 40);
      setCanScrollDown(scrollTop + viewHeight < docHeight - 40);
    };

    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState, { passive: true });
    const observer = new ResizeObserver(updateScrollState);
    observer.observe(document.body);

    return () => {
      window.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
      observer.disconnect();
    };
  }, [pathname]);

  const scrollStep = (direction: "up" | "down") => {
    if (typeof window === "undefined") return;
    const distance = Math.round(window.innerHeight * 0.72) * (direction === "up" ? -1 : 1);
    window.scrollBy({ top: distance, behavior: "smooth" });
  };

  const isHome = pathname === "/";
  const isReportApp = pathname === "/ReportApp" || pathname === "/ReportApp/";
  const isDashboard = pathname.startsWith("/councillor/dashboard");
  const showArrows = canScrollUp || canScrollDown;

  const widget = (
    <div
      style={{ position: "fixed" }}
      className={`fixed right-3.5 sm:right-6 z-[55] flex flex-col items-end gap-2 ${
        isHome
          ? "hidden md:flex bottom-8"
          : isDashboard
            ? "bottom-[max(5.5rem,calc(env(safe-area-inset-bottom)+4.75rem))] md:bottom-6"
            : "bottom-[max(3.5rem,calc(env(safe-area-inset-bottom)+2.75rem))] sm:bottom-8"
      }`}
    >
      {showArrows && (
        <div
          aria-label="Page scroll controls"
          className="inline-flex flex-col overflow-hidden rounded-full border border-ink/15 bg-white/95 text-ink shadow-[0_6px_18px_-4px_rgba(15,23,42,0.28)] backdrop-blur-md dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-100"
        >
          <button
            type="button"
            onClick={() => scrollStep("up")}
            disabled={!canScrollUp}
            aria-label="Scroll up"
            title="Scroll up"
            className="grid size-11 sm:size-10 place-items-center transition hover:bg-mint/70 active:scale-95 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-4"
              aria-hidden="true"
            >
              <path d="m18 15-6-6-6 6" />
            </svg>
          </button>
          <span className="h-px w-full bg-ink/10 dark:bg-slate-700" />
          <button
            type="button"
            onClick={() => scrollStep("down")}
            disabled={!canScrollDown}
            aria-label="Scroll down"
            title="Scroll down"
            className="grid size-11 sm:size-10 place-items-center transition hover:bg-mint/70 active:scale-95 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-4"
              aria-hidden="true"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
        </div>
      )}

      {/* Hide the Report CTA on the Reporting App itself so it never overlaps form controls */}
      {!isReportApp && (
        <Link
          to="/ReportApp"
          aria-label="Open CivicRewards Reporting App"
          title="Report an issue in your ward"
          className="inline-flex items-center gap-2 rounded-full bg-red-600 px-3.5 sm:px-4 py-2.5 sm:py-3 font-display text-xs sm:text-sm font-extrabold text-white shadow-[0_8px_24px_-4px_rgba(220,38,38,0.6),0_3px_0_rgb(153,27,27)] border border-white/25 transition duration-200 hover:bg-red-700 hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-none"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-4 sm:size-[18px] shrink-0"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M8 12h8" />
            <path d="M12 8v8" />
          </svg>
          <span className="whitespace-nowrap">Report Issue</span>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="hidden sm:inline size-3.5 opacity-85 shrink-0"
            aria-hidden="true"
          >
            <rect width="14" height="20" x="5" y="2" rx="2" ry="2" />
            <path d="M12 18h.01" />
          </svg>
        </Link>
      )}
    </div>
  );

  return portalHost ? createPortal(widget, portalHost) : widget;
}
