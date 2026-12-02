import React from "react";
import { X, Receipt, FileText, Calendar } from "lucide-react";
import { ReceiptData } from "./CardPaymentModal";
import { useBottomSheetDismiss } from "@/lib/useTouchGestures";

interface ReceiptHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  receipts: ReceiptData[];
  onSelectReceipt: (receipt: ReceiptData) => void;
}

export const ReceiptHistoryModal: React.FC<ReceiptHistoryModalProps> = ({
  isOpen,
  onClose,
  receipts,
  onSelectReceipt,
}) => {
  const { sheetStyle, handleProps } = useBottomSheetDismiss({ onClose });

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={sheetStyle}
        className="mobile-sheet-enter relative w-full max-w-xl overflow-hidden rounded-t-3xl sm:rounded-[2.2rem] bg-white shadow-2xl border border-ink/10 max-h-[90dvh] sm:max-h-[88dvh] flex flex-col"
      >
        {/* Drag handle */}
        <div
          {...handleProps}
          className="sm:hidden flex w-full justify-center pt-2.5 pb-1 bg-gradient-to-r from-cream to-mint/30 touch-none cursor-grab"
          aria-hidden="true"
        >
          <span className="h-1.5 w-11 rounded-full bg-ink/20" />
        </div>

        {/* Header */}
        <div
          {...handleProps}
          className="flex items-center justify-between gap-2 border-b border-ink/10 bg-gradient-to-r from-cream to-mint/30 px-4 sm:px-6 py-3 sm:py-4"
        >
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="grid size-9 sm:size-10 place-items-center rounded-xl bg-brand text-white shadow-sm font-display font-extrabold text-lg shrink-0">
              <Receipt className="size-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-base sm:text-lg font-extrabold text-ink leading-tight truncate">
                Billing &amp; Tax Invoices
              </h3>
              <p className="text-[11px] sm:text-xs text-ink/60 font-semibold truncate">
                View paid partner tier receipts &amp; tax compliance docs
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="grid size-10 place-items-center rounded-full text-ink/60 hover:bg-black/5 hover:text-ink active:scale-95 transition shrink-0"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto overscroll-contain p-4 sm:p-6 safe-bottom-pb space-y-4 flex-1">
          {receipts.length === 0 ? (
            <div className="py-12 text-center text-ink/60">
              <FileText className="mx-auto size-12 text-ink/20 mb-3" />
              <p className="font-display font-bold text-base text-ink">No Payment History Yet</p>
              <p className="text-xs max-w-xs mx-auto mt-1">
                Select a sponsorship tier to complete card payment and generate your first
                SARS-compliant Tax Invoice.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {receipts.map((r) => (
                <button
                  type="button"
                  key={r.transactionId}
                  onClick={() => onSelectReceipt(r)}
                  className="w-full text-left flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-2xl bg-cream p-4 border border-ink/10 hover:border-brand/40 active:scale-[0.98] transition cursor-pointer min-h-[44px]"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-display font-extrabold text-sm text-brand-deep">
                        {r.tierName} Tier
                      </span>
                      <span className="rounded-full bg-mint px-2 py-0.5 text-[10px] font-extrabold text-brand-deep uppercase">
                        PAID
                      </span>
                    </div>
                    <p className="text-xs text-ink/60 font-mono break-all">
                      Invoice: {r.invoiceNumber}
                    </p>
                    <p className="text-[11px] text-ink/50 flex items-center gap-1">
                      <Calendar className="size-3 shrink-0" /> {r.date} · {r.cardBrand} ••••{" "}
                      {r.cardLast4}
                    </p>
                  </div>
                  <div className="sm:text-right shrink-0">
                    <p className="font-display font-extrabold text-base text-ink">
                      R {r.totalAmount.toLocaleString()}
                    </p>
                    <span className="text-xs font-bold text-brand hover:underline inline-flex items-center gap-1 mt-1">
                      View Invoice →
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
