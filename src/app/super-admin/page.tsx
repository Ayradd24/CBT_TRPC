"use client";

import {
  Activity,
  ArrowRight,
  BookOpen,
  Building2,
  FolderKanban,
  History,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
  UserCog,
  Users,
} from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { trpc } from "@/lib/trpc";

function formatShortTime(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export default function SuperAdminDashboardPage() {
  const { data, isLoading } = trpc.superAdmin.dashboardOverview.useQuery();

  const userStats = data?.userStats ?? {
    total: 0,
    active: 0,
    inactive: 0,
    superAdmin: 0,
    admin: 0,
    peserta: 0,
  };
  const platformStats = data?.platformStats ?? {
    totalClasses: 0,
    activeClasses: 0,
    totalPackages: 0,
    readyPackages: 0,
    liveSessions: 0,
    scheduledSessions: 0,
    inProgressAttempts: 0,
    finishedAttempts: 0,
  };
  const branding = data?.branding ?? {
    brandName: "(Nama & Logo)",
    hasCustomLogo: false,
  };
  const highlightedSessions = data?.highlightedSessions ?? [];
  const recentLogs = data?.recentLogs ?? [];

  return (
    <div className="flex flex-col gap-[24px]">
      {/* Header */}
      <div className="flex flex-col justify-between gap-[16px] lg:flex-row lg:items-center">
        <div>
          <h1 className="font-heading text-[28px] font-semibold leading-[34px] text-[#1a1b23]">
            Dashboard Super Admin
          </h1>
          <p className="mt-1 text-[14px] text-[#434655]">
            Ringkasan akun pengguna, aktivitas sesi ujian, identitas instansi,
            dan log perubahan sistem.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-[10px]">
          <Link
            href="/super-admin/sesi-ujian"
            className="inline-flex h-[40px] items-center gap-[8px] rounded-[8px] border border-[#d5ddf0] bg-[#f4f7ff] px-[16px] text-[13px] font-medium text-[#1d2c63] transition hover:bg-[#eaf0ff]"
          >
            <Activity className="size-4 text-[#0037b0]" />
            Kontrol Sesi Ujian
          </Link>

          <Link
            href="/super-admin/akun"
            className="inline-flex h-[40px] items-center gap-[8px] rounded-[8px] bg-[#0037b0] px-[18px] text-[13px] font-medium text-white transition hover:bg-[#002c8f]"
          >
            <Users className="size-4" />
            Kelola Akun
          </Link>
        </div>
      </div>

      {/* 4 KPI Utama */}
      <div className="grid grid-cols-1 gap-[16px] sm:grid-cols-2 xl:grid-cols-4">
        <Card className="flex-row items-center justify-between gap-[12px] rounded-[12px] border-[#d5ddf0] bg-white p-[20px] shadow-none">
          <div>
            <p className="text-[12px] font-medium leading-[16px] tracking-[0.2px] text-[#434655]">
              Total Akun
            </p>
            <p className="mt-[6px] font-heading text-[28px] font-semibold leading-[32px] text-[#1a1b23]">
              {isLoading ? "—" : userStats.total}
            </p>
            <p className="mt-1 text-[11px] text-[#434655]">
              {userStats.active} aktif • {userStats.inactive} nonaktif
            </p>
          </div>
          <div className="flex size-[44px] items-center justify-center rounded-[10px] bg-[#eaf0ff] text-[#0037b0]">
            <Users className="size-5" />
          </div>
        </Card>

        <Card className="flex-row items-center justify-between gap-[12px] rounded-[12px] border-[#d5ddf0] bg-white p-[20px] shadow-none">
          <div>
            <p className="text-[12px] font-medium leading-[16px] tracking-[0.2px] text-[#434655]">
              Pengelola Sistem
            </p>
            <p className="mt-[6px] font-heading text-[28px] font-semibold leading-[32px] text-[#0037b0]">
              {isLoading ? "—" : userStats.superAdmin + userStats.admin}
            </p>
            <p className="mt-1 text-[11px] text-[#434655]">
              {userStats.superAdmin} Super Admin • {userStats.admin} Admin
            </p>
          </div>
          <div className="flex size-[44px] items-center justify-center rounded-[10px] bg-[#dce1ff] text-[#0037b0]">
            <ShieldCheck className="size-5" />
          </div>
        </Card>

        <Card className="flex-row items-center justify-between gap-[12px] rounded-[12px] border-[#d5ddf0] bg-white p-[20px] shadow-none">
          <div>
            <p className="text-[12px] font-medium leading-[16px] tracking-[0.2px] text-[#434655]">
              Peserta Terdaftar
            </p>
            <p className="mt-[6px] font-heading text-[28px] font-semibold leading-[32px] text-[#14532d]">
              {isLoading ? "—" : userStats.peserta}
            </p>
            <p className="mt-1 text-[11px] text-[#434655]">
              {platformStats.finishedAttempts} ujian selesai dikumpulkan
            </p>
          </div>
          <div className="flex size-[44px] items-center justify-center rounded-[10px] bg-[#dcfce7] text-[#14532d]">
            <UserCheck className="size-5" />
          </div>
        </Card>

        <Card className="flex-row items-center justify-between gap-[12px] rounded-[12px] border-[#d5ddf0] bg-white p-[20px] shadow-none">
          <div>
            <p className="text-[12px] font-medium leading-[16px] tracking-[0.2px] text-[#434655]">
              Sesi Ujian Aktif
            </p>
            <p className="mt-[6px] font-heading text-[28px] font-semibold leading-[32px] text-[#1d2c63]">
              {isLoading ? "—" : platformStats.liveSessions}
            </p>
            <p className="mt-1 text-[11px] text-[#434655]">
              {platformStats.inProgressAttempts} peserta sedang mengerjakan
            </p>
          </div>
          <div className="flex size-[44px] items-center justify-center rounded-[10px] bg-[#eaf0ff] text-[#1d2c63]">
            <Activity className="size-5" />
          </div>
        </Card>
      </div>

      {/* Ringkasan Akademik & Identitas */}
      <div className="grid grid-cols-1 gap-[16px] md:grid-cols-3">
        <Card className="flex-row items-center justify-between gap-3 rounded-[12px] border-[#d5ddf0] bg-[#f4f7ff] p-[18px] shadow-none">
          <div className="flex items-center gap-[12px]">
            <div className="flex size-[40px] shrink-0 items-center justify-center rounded-[10px] bg-white text-[#0037b0]">
              <FolderKanban className="size-5" />
            </div>
            <div>
              <p className="text-[12px] font-medium text-[#434655]">
                Kelas Ujian
              </p>
              <p className="font-heading text-[18px] font-semibold text-[#1a1b23]">
                {platformStats.activeClasses} aktif /{" "}
                {platformStats.totalClasses} total
              </p>
            </div>
          </div>
          <Link
            href="/admin/kelas"
            className="text-[12px] font-medium text-[#0037b0] hover:underline"
          >
            Lihat →
          </Link>
        </Card>

        <Card className="flex-row items-center justify-between gap-3 rounded-[12px] border-[#d5ddf0] bg-[#f4f7ff] p-[18px] shadow-none">
          <div className="flex items-center gap-[12px]">
            <div className="flex size-[40px] shrink-0 items-center justify-center rounded-[10px] bg-white text-[#1d2c63]">
              <BookOpen className="size-5" />
            </div>
            <div>
              <p className="text-[12px] font-medium text-[#434655]">
                Bank Soal
              </p>
              <p className="font-heading text-[18px] font-semibold text-[#1a1b23]">
                {platformStats.readyPackages} siap /{" "}
                {platformStats.totalPackages} paket
              </p>
            </div>
          </div>
          <Link
            href="/admin/bank-soal"
            className="text-[12px] font-medium text-[#0037b0] hover:underline"
          >
            Lihat →
          </Link>
        </Card>

        <Card className="flex-row items-center justify-between gap-3 rounded-[12px] border-[#d5ddf0] bg-[#f4f7ff] p-[18px] shadow-none">
          <div className="flex min-w-0 items-center gap-[12px]">
            <div className="flex size-[40px] shrink-0 items-center justify-center rounded-[10px] bg-white text-[#0037b0]">
              <Building2 className="size-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[12px] font-medium text-[#434655]">
                Nama &amp; Logo Global
              </p>
              <p className="truncate font-heading text-[16px] font-semibold text-[#1a1b23]">
                {branding.brandName}
              </p>
              <p className="text-[11px] text-[#434655]">
                {branding.hasCustomLogo ? "Logo kustom terpasang" : "Logo standar"}
              </p>
            </div>
          </div>
          <Link
            href="/super-admin/pengaturan"
            className="shrink-0 text-[12px] font-medium text-[#0037b0] hover:underline"
          >
            Ubah →
          </Link>
        </Card>
      </div>

      {/* 2 Kolom Bawah: Sesi Ujian & Aktivitas Audit Terbaru */}
      <div className="grid grid-cols-1 gap-[20px] xl:grid-cols-2">
        {/* Sesi Ujian */}
        <Card className="flex-col gap-[16px] rounded-[12px] border-[#d5ddf0] bg-white p-[20px] shadow-none">
          <div className="flex items-center justify-between border-b border-[#eaf0ff] pb-[12px]">
            <div className="flex items-center gap-[8px]">
              <UserCog className="size-[18px] text-[#0037b0]" />
              <h2 className="font-heading text-[16px] font-semibold text-[#1a1b23]">
                Ringkasan Sesi Ujian
              </h2>
            </div>
            <Link
              href="/super-admin/sesi-ujian"
              className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0037b0] hover:underline"
            >
              Kontrol Sesi
              <ArrowRight className="size-3.5" />
            </Link>
          </div>

          {isLoading ? (
            <p className="py-8 text-center text-[13px] text-[#434655]">
              Memuat ringkasan sesi...
            </p>
          ) : highlightedSessions.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-[#434655]">
              Belum ada sesi ujian yang dijadwalkan.
            </p>
          ) : (
            <div className="flex flex-col divide-y divide-[#eaf0ff]">
              {highlightedSessions.map((sess) => (
                <div
                  key={sess.assignmentId}
                  className="flex items-center justify-between gap-3 py-[12px] first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-medium text-[#1a1b23]">
                      {sess.packageTitle}
                    </p>
                    <p className="truncate text-[12px] text-[#434655]">
                      {sess.className} ({sess.classCode}) •{" "}
                      {sess.inProgressCount} sedang mengerjakan
                    </p>
                  </div>
                  <StatusBadge variant={sess.status} />
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Log Aktivitas Terbaru */}
        <Card className="flex-col gap-[16px] rounded-[12px] border-[#d5ddf0] bg-white p-[20px] shadow-none">
          <div className="flex items-center justify-between border-b border-[#eaf0ff] pb-[12px]">
            <div className="flex items-center gap-[8px]">
              <History className="size-[18px] text-[#0037b0]" />
              <h2 className="font-heading text-[16px] font-semibold text-[#1a1b23]">
                Log Aktivitas Terbaru
              </h2>
            </div>
            <Link
              href="/super-admin/audit-log"
              className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0037b0] hover:underline"
            >
              Semua Log
              <ArrowRight className="size-3.5" />
            </Link>
          </div>

          {isLoading ? (
            <p className="py-8 text-center text-[13px] text-[#434655]">
              Memuat log aktivitas...
            </p>
          ) : recentLogs.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-[#434655]">
              Belum ada aktivitas sistem yang tercatat.
            </p>
          ) : (
            <div className="flex flex-col divide-y divide-[#eaf0ff]">
              {recentLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-col gap-1 py-[10px] first:pt-0 last:pb-0"
                >
                  <div className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="font-mono font-medium text-[#0037b0]">
                      @{log.actorUsername}
                    </span>
                    <span className="text-[#434655]">
                      {formatShortTime(log.createdAt)}
                    </span>
                  </div>
                  <p className="text-[13px] text-[#1a1b23]">{log.summary}</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Akses Cepat */}
      <Card className="flex-row flex-wrap items-center justify-between gap-3 rounded-[12px] border-[#d5ddf0] bg-[#f4f7ff] px-[20px] py-[14px] shadow-none">
        <div className="flex items-center gap-2 text-[13px] text-[#1d2c63]">
          <SlidersHorizontal className="size-4 text-[#0037b0]" />
          <span>
            Perlu menambah peserta massal dari Excel/CSV atau mereset password?
          </span>
        </div>
        <Link
          href="/super-admin/akun"
          className="text-[13px] font-semibold text-[#0037b0] hover:underline"
        >
          Buka Manajemen Akun →
        </Link>
      </Card>
    </div>
  );
}
