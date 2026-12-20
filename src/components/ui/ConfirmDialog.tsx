"use client";

import type { ReactNode } from "react";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "primary" | "danger";
  loading?: boolean;
  disabledConfirm?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  children?: ReactNode;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "Batal",
  tone = "primary",
  loading = false,
  disabledConfirm = false,
  onCancel,
  onConfirm,
  children,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d142e]/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-[520px] rounded-[16px] border border-[#d5ddf0] bg-white p-[28px] shadow-[0px_12px_32px_0px_#0d142e29]">
        <div className="flex flex-col gap-[16px]">
          <div className="flex flex-col gap-[6px]">
            <h2 className="font-heading text-[20px] font-semibold leading-[26px] text-[#1a1b23]">
              {title}
            </h2>
            {description ? (
              <p className="text-[13px] leading-[20px] text-[#434655]">
                {description}
              </p>
            ) : null}
          </div>

          {children}

          <div className="flex items-center gap-[12px] pt-[6px]">
            <button
              type="button"
              onClick={onCancel}
              disabled={loading}
              className="flex-1 cursor-pointer rounded-[8px] border border-[#d5ddf0] bg-[#f4f7ff] px-[18px] py-[11px] text-[14px] font-medium text-[#1a1b23] transition hover:bg-[#eaf0ff] disabled:opacity-60"
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={loading || disabledConfirm}
              className={
                tone === "danger"
                  ? "flex-1 cursor-pointer rounded-[8px] bg-[#dc2626] px-[18px] py-[11px] text-[14px] font-medium text-white transition hover:bg-[#b91c1c] disabled:cursor-not-allowed disabled:opacity-50"
                  : "flex-1 cursor-pointer rounded-[8px] bg-[#0037b0] px-[18px] py-[11px] text-[14px] font-medium text-white transition hover:bg-[#002c8f] disabled:cursor-not-allowed disabled:opacity-50"
              }
            >
              {loading ? "Memproses..." : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
