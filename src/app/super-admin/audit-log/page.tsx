"use client";

import { History, Search } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";

type CategoryFilter = "all" | "user" | "exam" | "settings";

const CATEGORY_TABS: { value: CategoryFilter; label: string }[] = [
  { value: "all", label: "Semua Aktivitas" },
  { value: "user", label: "Akun & Keamanan" },
  { value: "exam", label: "Sesi & Ujian" },
  { value: "settings", label: "Identitas & Logo" },
];

const ACTION_BADGES: Record<string, { label: string; className: string }> = {
  USER_CREATED: {
    label: "Tambah Akun",
    className: "bg-[#dcfce7] text-[#14532d]",
  },
  USERS_BULK_IMPORTED: {
    label: "Import Massal",
    className: "bg-[#dcfce7] text-[#14532d]",
  },
  USER_UPDATED: {
    label: "Ubah Akun",
    className: "bg-[#eaf0ff] text-[#1d2c63]",
  },
  USER_STATUS_CHANGED: {
    label: "Status Akun",
    className: "bg-[#fef3c7] text-[#78350f]",
  },
  USER_PASSWORD_RESET: {
    label: "Reset Password",
    className: "bg-[#dce1ff] text-[#0037b0]",
  },
  USER_CHANGED_OWN_PASSWORD: {
    label: "Ganti Password",
    className: "bg-[#eaf0ff] text-[#1d2c63]",
  },
  USER_DELETED: {
    label: "Hapus Akun",
    className: "bg-[#fee2e2] text-[#991b1b]",
  },
  BRANDING_UPDATED: {
    label: "Ubah Identitas",
    className: "bg-[#dce1ff] text-[#0037b0]",
  },
  ATTEMPT_EXTENDED_TIME: {
    label: "Tambah Waktu",
    className: "bg-[#eaf0ff] text-[#0037b0]",
  },
  ATTEMPT_FORCE_FINISHED: {
    label: "Kumpulkan Paksa",
    className: "bg-[#fef3c7] text-[#78350f]",
  },
  ATTEMPT_RESET: {
    label: "Reset Ujian",
    className: "bg-[#fee2e2] text-[#991b1b]",
  },
  SESSION_EXTENDED: {
    label: "Perpanjang Sesi",
    className: "bg-[#eaf0ff] text-[#0037b0]",
  },
  SESSION_FORCE_CLOSED: {
    label: "Tutup Sesi",
    className: "bg-[#fee2e2] text-[#991b1b]",
  },
};

function formatDateTimeId(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(date);
}

export default function SuperAdminAuditLogPage() {
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);

  const { data, isLoading } = trpc.superAdmin.listAuditLogs.useQuery({
    category,
    search: deferredSearch,
    limit: 100,
  });

  const logs = data?.logs ?? [];

  return (
    <div className="flex flex-col gap-[24px]">
      <div>
        <h1 className="font-heading text-[28px] font-semibold leading-[34px] text-[#1a1b23]">
          Log Aktivitas Sistem
        </h1>
        <p className="mt-1 text-[14px] text-[#434655]">
          Riwayat audit pengelolaan akun, perubahan password, identitas global,
          dan kontrol darurat ujian.
        </p>
      </div>

      <Card className="flex-col justify-between gap-[12px] rounded-[12px] border-[#d5ddf0] bg-white p-[16px] shadow-none md:flex-row md:items-center">
        <div className="flex flex-wrap items-center gap-[8px]">
          {CATEGORY_TABS.map((tab) => {
            const active = category === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setCategory(tab.value)}
                className={cn(
                  "cursor-pointer rounded-[8px] px-[14px] py-[8px] text-[13px] font-medium transition",
                  active
                    ? "bg-[#0037b0] text-white"
                    : "border border-[#d5ddf0] bg-[#f4f7ff] text-[#434655] hover:bg-[#eaf0ff] hover:text-[#1d2c63]"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:max-w-[300px]">
          <Search className="pointer-events-none absolute left-[12px] top-1/2 size-4 -translate-y-1/2 text-[#434655]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari pelaku atau aktivitas..."
            className="h-[40px] rounded-[8px] border-[#d5ddf0] bg-[#f4f7ff] pl-[36px] pr-[12px] text-[13px] text-[#1a1b23] shadow-none focus-visible:border-[#0037b0] focus-visible:bg-white focus-visible:ring-[#0037b0]/20"
          />
        </div>
      </Card>

      <Card className="overflow-hidden rounded-[12px] border-[#d5ddf0] bg-white py-0 shadow-none">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#d5ddf0] bg-[#f4f7ff] text-[12px] font-semibold uppercase tracking-[0.4px] text-[#434655]">
                <th className="px-[20px] py-[14px]">Waktu</th>
                <th className="px-[16px] py-[14px]">Pelaku</th>
                <th className="px-[16px] py-[14px]">Aksi</th>
                <th className="px-[20px] py-[14px]">Ringkasan Aktivitas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eaf0ff] text-[13px]">
              {isLoading ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-[20px] py-[40px] text-center text-[#434655]"
                  >
                    Memuat log aktivitas...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-[20px] py-[48px] text-center text-[#434655]"
                  >
                    <div className="flex flex-col items-center gap-2">
                      <History className="size-6 text-[#0037b0]/50" />
                      <span>
                        Belum ada aktivitas tercatat yang sesuai dengan filter.
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                logs.map((log) => {
                  const badge = ACTION_BADGES[log.action] ?? {
                    label: log.action,
                    className: "bg-[#eaf0ff] text-[#1d2c63]",
                  };
                  return (
                    <tr key={log.id} className="hover:bg-[#f9fbff]">
                      <td className="whitespace-nowrap px-[20px] py-[14px] text-[12px] text-[#434655]">
                        {formatDateTimeId(log.createdAt)}
                      </td>
                      <td className="px-[16px] py-[14px]">
                        <p className="font-medium text-[#1a1b23]">
                          {log.actorName}
                        </p>
                        <p className="font-mono text-[11px] text-[#0037b0]">
                          @{log.actorUsername} • {log.actorRole}
                        </p>
                      </td>
                      <td className="px-[16px] py-[14px]">
                        <span
                          className={cn(
                            "inline-flex rounded-full px-[10px] py-[3px] text-[11px] font-medium whitespace-nowrap",
                            badge.className
                          )}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-[20px] py-[14px] text-[#1a1b23]">
                        {log.summary}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
