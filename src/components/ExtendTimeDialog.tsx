"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const PRESET_MINUTES = [5, 10, 15, 30, 60] as const;

interface ExtendTimeDialogProps {
  open: boolean;
  title?: string;
  description?: string;
  defaultMinutes?: number;
  maxMinutes?: number;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: (extraMinutes: number) => void;
}

export function ExtendTimeDialog({
  open,
  title = "Perpanjang Waktu Ujian",
  description = "Pilih durasi preset atau masukkan jumlah menit tambahan sesuai kebutuhan.",
  defaultMinutes = 15,
  maxMinutes = 240,
  loading = false,
  onCancel,
  onConfirm,
}: ExtendTimeDialogProps) {
  const [minutesInput, setMinutesInput] = useState(String(defaultMinutes));

  const parsed = Number(minutesInput);
  const isValid =
    Number.isInteger(parsed) && parsed >= 1 && parsed <= maxMinutes;

  const handleCancel = () => {
    setMinutesInput(String(defaultMinutes));
    onCancel();
  };

  return (
    <ConfirmDialog
      open={open}
      title={title}
      description={description}
      confirmLabel={
        isValid ? `Perpanjang +${parsed} Menit` : "Perpanjang Waktu"
      }
      cancelLabel="Batal"
      tone="primary"
      loading={loading}
      disabledConfirm={!isValid}
      onCancel={handleCancel}
      onConfirm={() => {
        if (isValid) {
          onConfirm(parsed);
        }
      }}
    >
      <div className="flex flex-col gap-[12px]">
        <div className="flex flex-wrap gap-[8px]">
          {PRESET_MINUTES.filter((m) => m <= maxMinutes).map((preset) => {
            const active = parsed === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => setMinutesInput(String(preset))}
                className={cn(
                  "cursor-pointer rounded-[8px] px-[12px] py-[6px] text-[13px] font-medium transition",
                  active
                    ? "bg-[#0037b0] text-white"
                    : "border border-[#d5ddf0] bg-[#f4f7ff] text-[#434655] hover:bg-[#eaf0ff] hover:text-[#1d2c63]"
                )}
              >
                +{preset} menit
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-[6px]">
          <Label
            htmlFor="custom-extend-minutes"
            className="text-[13px] font-medium text-[#1a1b23]"
          >
            Tambahan Waktu Kustom (Menit)
          </Label>
          <div className="relative">
            <Input
              id="custom-extend-minutes"
              type="number"
              min={1}
              max={maxMinutes}
              step={1}
              value={minutesInput}
              onChange={(e) => setMinutesInput(e.target.value)}
              placeholder="Contoh: 20"
              className="h-[42px] rounded-[8px] border-[#d5ddf0] bg-[#f4f7ff] pr-[64px] text-[14px] font-medium text-[#1a1b23] shadow-none focus-visible:border-[#0037b0] focus-visible:bg-white focus-visible:ring-[#0037b0]/20"
            />
            <span className="pointer-events-none absolute right-[14px] top-1/2 -translate-y-1/2 text-[13px] text-[#434655]">
              menit
            </span>
          </div>
          {!isValid ? (
            <p className="text-[12px] text-[#dc2626]">
              Masukkan bilangan bulat antara 1 sampai {maxMinutes} menit.
            </p>
          ) : null}
        </div>
      </div>
    </ConfirmDialog>
  );
}
