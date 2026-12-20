"use client";

import { Calendar, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const MONTH_NAMES_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

const SHORT_MONTHS_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Ags",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

const DAY_HEADERS_ID = ["Sn", "Sl", "Rb", "Km", "Jm", "Sb", "Mg"] as const;

const HOURS_24 = Array.from({ length: 24 }, (_, i) =>
  String(i).padStart(2, "0")
);
const MINUTES_60 = Array.from({ length: 60 }, (_, i) =>
  String(i).padStart(2, "0")
);

function parseParts(value: string): {
  year: number;
  month: number;
  day: number;
  hour: string;
  minute: string;
  valid: boolean;
} {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value.trim());
  if (!m) {
    const now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth(),
      day: now.getDate(),
      hour: "08",
      minute: "00",
      valid: false,
    };
  }
  return {
    year: Number(m[1]),
    month: Number(m[2]) - 1,
    day: Number(m[3]),
    hour: m[4],
    minute: m[5],
    valid: true,
  };
}

function formatParts(
  year: number,
  month: number,
  day: number,
  hour: string,
  minute: string
): string {
  const mm = String(month + 1).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${year}-${mm}-${dd}T${hour}:${minute}`;
}

function formatDisplayLabel(value: string): string {
  const p = parseParts(value);
  if (!p.valid) return "";
  return `${p.day} ${SHORT_MONTHS_ID[p.month]} ${p.year}, ${p.hour}:${p.minute}`;
}

interface DateTime24InputProps {
  id?: string;
  value?: string;
  onChange: (value: string) => void;
  optional?: boolean;
}

export function DateTime24Input({
  id,
  value = "",
  onChange,
  optional = false,
}: DateTime24InputProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const parts = parseParts(value);

  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(parts.year);
  const [viewMonth, setViewMonth] = useState(parts.month);

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const toggleOpen = () => {
    if (!open) {
      const curr = parseParts(value);
      setViewYear(curr.year);
      setViewMonth(curr.month);
    }
    setOpen((prev) => !prev);
  };

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const firstWeekday = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cells: Array<number | null> = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const today = new Date();
  const displayText = formatDisplayLabel(value);

  const selectDay = (day: number) => {
    onChange(formatParts(viewYear, viewMonth, day, parts.hour, parts.minute));
  };

  const selectToday = () => {
    const y = today.getFullYear();
    const m = today.getMonth();
    const d = today.getDate();
    setViewYear(y);
    setViewMonth(m);
    onChange(formatParts(y, m, d, parts.hour, parts.minute));
  };

  return (
    <div ref={containerRef} className="relative">
      <div
        className={cn(
          "flex h-[42px] w-full items-center justify-between gap-[8px] rounded-[8px] border bg-white px-[14px] text-[14px] transition-colors",
          open
            ? "border-[#0037b0] ring-2 ring-[#0037b0]/15"
            : "border-[#d5ddf0] hover:border-[#9fb2e3]"
        )}
      >
        <button
          id={id}
          type="button"
          onClick={toggleOpen}
          aria-expanded={open}
          className="flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 text-left outline-none"
        >
          <span
            className={cn(
              "truncate",
              displayText ? "font-medium text-[#1a1b23]" : "text-[#6b7280]"
            )}
          >
            {displayText || "Pilih tanggal & jam..."}
          </span>
          <Calendar className="size-[16px] shrink-0 text-[#434655]" />
        </button>

        {optional && value ? (
          <button
            type="button"
            onClick={() => onChange("")}
            title="Kosongkan jadwal"
            aria-label="Kosongkan jadwal"
            className="inline-flex size-[22px] shrink-0 cursor-pointer items-center justify-center rounded-full text-[#434655] transition hover:bg-[#fee2e2] hover:text-[#dc2626]"
          >
            <X className="size-3.5" />
          </button>
        ) : null}
      </div>

      {open ? (
        <div className="absolute left-0 top-full z-50 mt-[6px] w-[288px] rounded-[12px] border border-[#d5ddf0] bg-white p-[14px] shadow-[0px_12px_32px_0px_#0d142e29]">
          {/* Navigasi Bulan */}
          <div className="mb-[10px] flex items-center justify-between">
            <button
              type="button"
              onClick={prevMonth}
              aria-label="Bulan sebelumnya"
              className="flex size-[28px] cursor-pointer items-center justify-center rounded-[6px] text-[#434655] hover:bg-[#eaf0ff] hover:text-[#0037b0]"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="text-[13px] font-semibold text-[#1a1b23]">
              {MONTH_NAMES_ID[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              onClick={nextMonth}
              aria-label="Bulan berikutnya"
              className="flex size-[28px] cursor-pointer items-center justify-center rounded-[6px] text-[#434655] hover:bg-[#eaf0ff] hover:text-[#0037b0]"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>

          {/* Grid Kalender */}
          <div className="mb-[4px] grid grid-cols-7 gap-[2px] text-center text-[11px] font-medium text-[#434655]">
            {DAY_HEADERS_ID.map((d) => (
              <span key={d} className="py-1">
                {d}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-[2px]">
            {cells.map((day, idx) => {
              if (!day) {
                return <span key={`empty-${idx}`} />;
              }
              const isSelected =
                parts.valid &&
                parts.year === viewYear &&
                parts.month === viewMonth &&
                parts.day === day;
              const isToday =
                today.getFullYear() === viewYear &&
                today.getMonth() === viewMonth &&
                today.getDate() === day;

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => selectDay(day)}
                  className={cn(
                    "flex h-[30px] w-full cursor-pointer items-center justify-center rounded-[6px] text-[12px] font-medium transition",
                    isSelected
                      ? "bg-[#0037b0] text-white"
                      : isToday
                        ? "border border-[#0037b0]/40 bg-[#f4f7ff] text-[#0037b0] hover:bg-[#eaf0ff]"
                        : "text-[#1a1b23] hover:bg-[#eaf0ff]"
                  )}
                >
                  {day}
                </button>
              );
            })}
          </div>

          {/* Waktu 24 Jam */}
          <div className="mt-[12px] flex items-center justify-between gap-[8px] border-t border-[#eaf0ff] pt-[12px]">
            <span className="text-[12px] font-medium text-[#434655]">
              Jam (24j)
            </span>
            <div className="flex items-center gap-[4px]">
              <select
                aria-label="Jam format 24 jam"
                value={parts.hour}
                onChange={(e) =>
                  onChange(
                    formatParts(
                      parts.year,
                      parts.month,
                      parts.day,
                      e.target.value,
                      parts.minute
                    )
                  )
                }
                className="h-[32px] cursor-pointer rounded-[6px] border border-[#d5ddf0] bg-[#f4f7ff] px-[8px] font-mono text-[13px] font-medium text-[#1a1b23] outline-none focus:border-[#0037b0]"
              >
                {HOURS_24.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
              <span className="font-mono text-[13px] font-semibold text-[#434655]">
                :
              </span>
              <select
                aria-label="Menit"
                value={parts.minute}
                onChange={(e) =>
                  onChange(
                    formatParts(
                      parts.year,
                      parts.month,
                      parts.day,
                      parts.hour,
                      e.target.value
                    )
                  )
                }
                className="h-[32px] cursor-pointer rounded-[6px] border border-[#d5ddf0] bg-[#f4f7ff] px-[8px] font-mono text-[13px] font-medium text-[#1a1b23] outline-none focus:border-[#0037b0]"
              >
                {MINUTES_60.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-[10px] flex items-center justify-between">
            <button
              type="button"
              onClick={selectToday}
              className="cursor-pointer text-[12px] font-medium text-[#0037b0] hover:underline"
            >
              Hari Ini
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="cursor-pointer rounded-[6px] bg-[#0037b0] px-[12px] py-[5px] text-[12px] font-medium text-white hover:bg-[#002c8f]"
            >
              Selesai
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
