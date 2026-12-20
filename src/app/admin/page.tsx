"use client";

import Link from "next/link";
import { useState } from "react";
import { FigmaIcon } from "@/components/ui/FigmaIcon";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { trpc } from "@/lib/trpc";
import { cn, formatHeaderDate, formatTimeWib } from "@/lib/utils";

type ClassFilter = "semua" | "aktif" | "terjadwal" | "selesai";

export default function AdminDashboardPage() {
  const [classStatus, setClassStatus] = useState<ClassFilter>("semua");

  const { data, isLoading } = trpc.adminDashboard.overview.useQuery(
    { classStatus },
    { refetchInterval: 30_000 }
  );

  const stats = data?.stats;
  const counts = data?.statusCounts;

  return (
    <div className="flex flex-col gap-[32px]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-[4px]">
          <h1 className="font-heading text-[28px] font-semibold leading-[34px] tracking-[-0.25px] text-[#1a1b23]">
            Dashboard Admin
          </h1>
          <p className="text-[14px] leading-[20px] text-[#434655]">
            {formatHeaderDate()} • Ringkasan kelas aktif, total paket soal, dan sesi ujian yang sedang berjalan.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-[8px]">
          <Link
            href="/admin/bank-soal/baru"
            className="inline-flex min-h-[40px] items-center justify-center rounded-[8px] border border-[#d5ddf0] bg-[#f4f7ff] px-[17px] py-[10px] text-[14px] font-medium tracking-[0.1px] text-[#1a1b23] transition hover:bg-[#eaf0ff]"
          >
            Buat Paket Soal
          </Link>
          <Link
            href="/admin/kelas/baru"
            className="inline-flex min-h-[40px] items-center justify-center gap-[8px] rounded-[8px] bg-[#0037b0] px-[16px] py-[10px] text-[14px] font-medium tracking-[0.1px] text-white transition hover:bg-[#002c8f]"
          >
            <FigmaIcon name="plusWhite" size={18} />
            Buat Kelas Baru
          </Link>
        </div>
      </div>

      {/* KPI Ringkasan */}
      <section className="grid grid-cols-1 gap-[16px] md:grid-cols-3">
        <div className="flex flex-col gap-[8px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[25px]">
          <div className="flex items-center justify-between">
            <h2 className="text-[12px] font-medium leading-[16px] tracking-[0.2px] text-[#434655]">
              Kelas Aktif
            </h2>
            <FigmaIcon name="statClass" size={20} />
          </div>
          <p className="font-heading text-[28px] font-semibold leading-[34px] tracking-[-0.25px] text-[#1a1b23]">
            {isLoading ? "—" : stats?.activeClassesCount ?? 0}
          </p>
          <p className="text-[12px] font-medium leading-[16px] tracking-[0.2px] text-[#434655]">
            Total {stats?.totalParticipantsCount ?? 0} peserta bergabung
          </p>
        </div>

        <div className="flex flex-col gap-[8px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[25px]">
          <div className="flex items-center justify-between">
            <h2 className="text-[12px] font-medium leading-[16px] tracking-[0.2px] text-[#434655]">
              Total Paket Soal
            </h2>
            <FigmaIcon name="statPackage" size={20} />
          </div>
          <p className="font-heading text-[28px] font-semibold leading-[34px] tracking-[-0.25px] text-[#1a1b23]">
            {isLoading ? "—" : stats?.totalPackagesCount ?? 0}
          </p>
          <p className="text-[12px] font-medium leading-[16px] tracking-[0.2px] text-[#434655]">
            {stats?.totalQuestionsCount ?? 0} butir soal siap ditugaskan
          </p>
        </div>

        <div className="flex flex-col gap-[8px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[25px]">
          <div className="flex items-center justify-between">
            <h2 className="text-[12px] font-medium leading-[16px] tracking-[0.2px] text-[#434655]">
              Sesi Ujian Berjalan
            </h2>
            <FigmaIcon name="statLive" size={20} />
          </div>
          <p className="font-heading text-[28px] font-semibold leading-[34px] tracking-[-0.25px] text-[#1a1b23]">
            {isLoading ? "—" : stats?.runningSessionsCount ?? 0}
          </p>
          <p className="text-[12px] font-medium leading-[16px] tracking-[0.2px] text-[#434655]">
            {stats?.runningParticipantsCount ?? 0} peserta sedang mengerjakan
          </p>
        </div>
      </section>

      {/* Sesi Ujian Sedang Berlangsung */}
      <section className="flex flex-col gap-[16px]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-heading text-[22px] font-semibold leading-[28px] tracking-[-0.15px] text-[#1a1b23]">
            Sesi Ujian Sedang Berlangsung
          </h2>
          <span className="text-[12px] font-medium leading-[16px] tracking-[0.2px] text-[#434655]">
            Diperbarui otomatis setiap 30 detik
          </span>
        </div>

        {data?.runningSessions && data.runningSessions.length > 0 ? (
          <div className="grid grid-cols-1 gap-[16px] md:grid-cols-2">
            {data.runningSessions.map((sesi) => (
              <article
                key={sesi.assignmentId}
                className="flex flex-col justify-between gap-[16px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[25px]"
              >
                <div className="flex flex-col gap-[8px]">
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge variant="berlangsung" />
                    <span className="text-[12px] font-medium leading-[16px] tracking-[0.2px] text-[#434655]">
                      {formatTimeWib(sesi.startsAt)} – {formatTimeWib(sesi.endsAt)}
                    </span>
                  </div>
                  <h3 className="font-heading text-[18px] font-semibold leading-[24px] text-[#1a1b23]">
                    {sesi.className}
                  </h3>
                  <p className="text-[14px] leading-[20px] text-[#434655]">
                    {sesi.packageTitle} • {sesi.activeParticipants} peserta aktif
                  </p>
                </div>

                <div className="flex items-center justify-between rounded-[8px] bg-[#eaf0ff] px-[16px] py-[8px]">
                  <span className="font-mono text-[13px] font-medium leading-[18px] text-[#1a1b23]">
                    Kode Kelas: {sesi.classCode}
                  </span>
                  <Link
                    href={`/admin/sesi/${sesi.assignmentId}`}
                    className="text-[12px] font-medium tracking-[0.2px] text-[#0037b0] hover:underline"
                  >
                    Pantau →
                  </Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[24px] text-[14px] text-[#434655]">
            Belum ada sesi ujian yang sedang berlangsung saat ini.
          </div>
        )}
      </section>

      {/* Daftar Kelas Aktif */}
      <section className="flex flex-col gap-[16px]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-[22px] font-semibold leading-[28px] tracking-[-0.15px] text-[#1a1b23]">
            Daftar Kelas Aktif
          </h2>
          <div className="inline-flex rounded-[8px] border border-[#d5ddf0] bg-[#eaf0ff] p-[4px]">
            {(
              [
                { id: "semua", label: `Semua (${counts?.semua ?? 0})` },
                { id: "aktif", label: `Aktif (${counts?.aktif ?? 0})` },
                { id: "terjadwal", label: `Terjadwal (${counts?.terjadwal ?? 0})` },
                { id: "selesai", label: `Selesai (${counts?.selesai ?? 0})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setClassStatus(tab.id)}
                className={cn(
                  "cursor-pointer rounded-[4px] px-[14px] py-[4px] text-[12px] font-medium tracking-[0.2px] transition",
                  classStatus === tab.id
                    ? "bg-[#f4f7ff] text-[#1a1b23] shadow-xs"
                    : "text-[#434655] hover:text-[#1a1b23]"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff]">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#d5ddf0] bg-[#eaf0ff]">
                <th className="px-[24px] py-[14px] text-[12px] font-medium tracking-[0.2px] text-[#434655]">
                  Nama Kelas
                </th>
                <th className="px-[24px] py-[14px] text-[12px] font-medium tracking-[0.2px] text-[#434655]">
                  Kode Kelas
                </th>
                <th className="px-[24px] py-[14px] text-[12px] font-medium tracking-[0.2px] text-[#434655]">
                  Paket Soal Ditugaskan
                </th>
                <th className="px-[24px] py-[14px] text-[12px] font-medium tracking-[0.2px] text-[#434655]">
                  Peserta
                </th>
                <th className="px-[24px] py-[14px] text-[12px] font-medium tracking-[0.2px] text-[#434655]">
                  Status
                </th>
                <th className="px-[24px] py-[14px] text-right text-[12px] font-medium tracking-[0.2px] text-[#434655]">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#d5ddf0] bg-white">
              {(data?.classes ?? []).map((cls) => (
                <tr key={cls.id} className="transition hover:bg-[#f4f7ff]/70">
                  <td className="px-[24px] py-[16px] text-[15px] font-semibold text-[#1a1b23]">
                    {cls.name}
                  </td>
                  <td className="px-[24px] py-[16px] font-mono text-[13px] font-medium text-[#0037b0]">
                    {cls.code}
                  </td>
                  <td className="px-[24px] py-[16px] text-[14px] text-[#434655]">
                    {cls.assignedPackageLabel}
                  </td>
                  <td className="px-[24px] py-[16px] text-[14px] text-[#1a1b23]">
                    {cls.participantsCount}
                  </td>
                  <td className="px-[24px] py-[16px]">
                    <StatusBadge variant={cls.status} />
                  </td>
                  <td className="px-[24px] py-[16px] text-right">
                    <Link
                      href={
                        cls.status === "selesai"
                          ? `/admin/hasil?classId=${cls.id}`
                          : `/admin/kelas?selected=${cls.id}`
                      }
                      className="text-[13px] font-medium text-[#0037b0] hover:underline"
                    >
                      {cls.status === "selesai" ? "Lihat Rekap" : "Kelola Kelas"}
                    </Link>
                  </td>
                </tr>
              ))}
              {!isLoading && (data?.classes?.length ?? 0) === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-[24px] py-[28px] text-center text-[14px] text-[#434655]"
                  >
                    Tidak ada kelas pada kategori ini.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
