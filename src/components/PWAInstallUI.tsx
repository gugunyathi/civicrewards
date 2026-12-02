import React, { useState } from "react";
import { Download, Monitor, Share, Smartphone, WifiOff, X } from "lucide-react";
import { useOnlineStatus, usePWAInstall } from "@/hooks/usePWAInstall";
import { useBottomSheetDismiss } from "@/lib/useTouchGestures";

interface PWAInstallButtonProps {
  variant?: "header" | "compact" | "drawer";
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = "header",
  className = "",
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const { sheetStyle, handleProps } = useBottomSheetDismiss({
    onClose: () => setShowGuide(false),
  });

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  const buttonClasses =
    variant === "drawer"
      ? "w-full flex items-center justify-center gap-2 rounded-xl bg-[#FAFAFA] py-3 text-sm font-semibold text-[#111827] border border-[#E5E7EB] transition hover:border-[#059669] hover:text-[#059669]"
      : variant === "compact"
        ? "inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#111827] border border-[#E5E7EB] transition hover:border-[#059669] hover:text-[#059669] shrink-0 whitespace-nowrap"
        : "inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-[#111827] border border-[#E5E7EB] transition hover:border-[#059669] hover:text-[#059669] shrink-0 whitespace-nowrap cursor-pointer";

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`${buttonClasses} ${className}`}
        title="Install CivicRewards app on Windows, iPhone, or Android"
      >
        <Download className="size-3.5 sm:size-4 shrink-0" />
        <span>{isIOS ? "Install iOS App" : "Install App"}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-ink/60 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-150"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuide(false);
          }}
        >
          <div
            style={sheetStyle}
            className="mobile-sheet-enter relative w-full max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-[2rem] bg-white p-5 sm:p-7 safe-bottom-pb shadow-2xl border border-ink/10 text-ink"
          >
            <div
              {...handleProps}
              className="sm:hidden mx-auto mb-3 flex w-full justify-center py-1 touch-none cursor-grab"
              aria-hidden="true"
            >
              <span className="h-1.5 w-11 rounded-full bg-ink/20" />
            </div>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              aria-label="Close install guide"
              className="absolute right-4 top-4 grid size-10 sm:size-9 place-items-center rounded-full bg-cream text-ink hover:bg-mint active:scale-95 transition"
            >
              <X className="size-4" />
            </button>

            <div className="flex flex-col items-center text-center">
              <img
                src="/assets/aistudio/Civic_Rewards_Official_Logo_968f1c27.png"
                alt="CivicRewards South Africa Official Logo"
                className="h-24 w-auto object-contain rounded-2xl"
              />
              <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-mint px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-brand-deep">
                Progressive Web App
              </span>
              <h3
                id="pwa-install-title"
                className="mt-2 font-display text-xl sm:text-2xl font-extrabold text-ink"
              >
                Install CivicRewards App
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-ink/75">
                Get fast, standalone access from your home screen or desktop taskbar on Windows,
                iPhone, and Android.
              </p>
            </div>

            <div className="mt-5 space-y-3 text-left">
              {isIOS ? (
                <div className="rounded-2xl bg-cream p-4 border border-ink/10 space-y-2">
                  <p className="font-display text-sm font-extrabold text-brand-deep flex items-center gap-2">
                    <Share className="size-4 text-accent-warm shrink-0" />
                    On iPhone &amp; iPad (Safari)
                  </p>
                  <ol className="list-decimal list-inside space-y-1.5 text-xs sm:text-sm text-ink/80 leading-relaxed">
                    <li>
                      Tap the <strong>Share</strong> button in the Safari toolbar.
                    </li>
                    <li>
                      Scroll down and tap <strong>Add to Home Screen</strong>.
                    </li>
                    <li>
                      Tap <strong>Add</strong> in the top-right corner to install.
                    </li>
                  </ol>
                </div>
              ) : (
                <>
                  <div className="rounded-2xl bg-cream p-3.5 border border-ink/10 space-y-1">
                    <p className="font-display text-xs sm:text-sm font-extrabold text-brand-deep flex items-center gap-2">
                      <Smartphone className="size-4 text-brand shrink-0" />
                      Android (Chrome / Edge / Samsung)
                    </p>
                    <p className="text-xs text-ink/80 leading-relaxed">
                      Open the browser menu (<strong>⋮</strong>) and tap{" "}
                      <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                    </p>
                  </div>

                  <div className="rounded-2xl bg-cream p-3.5 border border-ink/10 space-y-1">
                    <p className="font-display text-xs sm:text-sm font-extrabold text-brand-deep flex items-center gap-2">
                      <Share className="size-4 text-accent-warm shrink-0" />
                      iPhone &amp; iPad (Safari)
                    </p>
                    <p className="text-xs text-ink/80 leading-relaxed">
                      Tap <strong>Share</strong> in Safari, then choose{" "}
                      <strong>Add to Home Screen</strong>.
                    </p>
                  </div>

                  <div className="rounded-2xl bg-cream p-3.5 border border-ink/10 space-y-1">
                    <p className="font-display text-xs sm:text-sm font-extrabold text-brand-deep flex items-center gap-2">
                      <Monitor className="size-4 text-brand-deep shrink-0" />
                      Windows PC (Chrome / Edge)
                    </p>
                    <p className="text-xs text-ink/80 leading-relaxed">
                      Click the <strong>Install</strong> icon in the address bar, or open menu →{" "}
                      <strong>Apps</strong> → <strong>Install CivicRewards</strong>.
                    </p>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-brand py-2.5 font-display text-sm font-bold text-white shadow-[0_3px_0_oklch(0.475_0.094_162.9)] hover:bg-brand-deep active:scale-[0.98] transition"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const [dismissed, setDismissed] = useState(false);

  if (isOnline || dismissed) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 right-4 sm:right-auto z-[90] flex items-center justify-between gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white shadow-lg"
    >
      <div className="flex items-center gap-2 min-w-0">
        <WifiOff className="size-3.5 shrink-0" />
        <span className="truncate">Offline Mode — Cached CivicRewards data is active.</span>
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss offline notice"
        className="shrink-0 grid size-9 sm:size-7 place-items-center rounded-md hover:bg-black/15 active:scale-95 transition"
      >
        <X className="size-3.5" />
      </button>
    </div>
  );
};
