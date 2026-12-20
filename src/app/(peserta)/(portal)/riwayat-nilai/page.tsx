"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FigmaIcon } from "@/components/ui/FigmaIcon";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { trpc } from "@/lib/trpc";
import { formatIndonesianDate } from "@/lib/utils";

export default function RiwayatNilaiPage() {
  const router = useRouter();
  const [classId, setClassId] = useState<number | null>(null);

  const { data, isLoading } = trpc.participantHistory.list.useQuery({
    classId,
  });

  return (
    <div className="flex flex-col gap-[32px]">
      <div className="flex flex-col gap-[4px]">
        <h1 className="font-heading text-[28px] font-semibold leading-[34px] tracking-[-0.25px] text-[#1a1b23]">
          Riwayat Nilai
        </h1>
        <p className="text-[14px] leading-[20px] text-[#434655]">
          Rekap hasil ujian yang telah Anda selesaikan beserta pembahasan jawaban.
        </p>
      </div>

      {/* KPI Ringkasan */}
      <section className="grid grid-cols-1 gap-[16px] md:grid-cols-3">
        <div className="flex flex-col gap-[8px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[25px]">
          <div className="flex items-center justify-between">
            <h2 className="text-[12px] font-medium text-[#434655]">
              Ujian Selesai
            </h2>
            <FigmaIcon name="statCount" size={20} />
          </div>
          <p className="font-heading text-[28px] font-semibold text-[#1a1b23]">
            {isLoading ? "—" : data?.stats.completedCount ?? 0}
          </p>
          <p className="text-[12px] font-medium text-[#434655]">
            Dari {data?.stats.joinedClassCount ?? 0} kelas yang diikuti
          </p>
        </div>

        <div className="flex flex-col gap-[8px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[25px]">
          <div className="flex items-center justify-between">
            <h2 className="text-[12px] font-medium text-[#434655]">
              Rata-rata Skor
            </h2>
            <FigmaIcon name="statAvg" size={20} />
          </div>
          <p className="font-heading text-[28px] font-semibold text-[#1a1b23]">
            {isLoading
              ? "—"
              : String(data?.stats.averageScore ?? 0).replace(".", ",")}
          </p>
          <p className="text-[12px] font-medium text-[#434655]">
            Akumulasi seluruh ujian selesai
          </p>
        </div>

        <div className="flex flex-col gap-[8px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[25px]">
          <div className="flex items-center justify-between">
            <h2 className="text-[12px] font-medium text-[#434655]">
              Skor Tertinggi
            </h2>
            <FigmaIcon name="statTop" size={20} />
          </div>
          <p className="font-heading text-[28px] font-semibold text-[#1a1b23]">
            {isLoading ? "—" : data?.stats.highestScore ?? 0}
          </p>
          <p className="text-[12px] font-medium text-[#434655]">
            {data?.stats.highestPackageTitle ?? "-"}
          </p>
        </div>
      </section>

      {/* Tabel Riwayat Ujian */}
      <section className="flex flex-col gap-[16px]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-[22px] font-semibold leading-[28px] text-[#1a1b23]">
            Daftar Ujian Selesai
          </h2>

          <select
            aria-label="Filter berdasarkan kelas"
            value={classId ?? ""}
            onChange={(e) =>
              setClassId(e.target.value ? Number(e.target.value) : null)
            }
            className="min-w-[220px] rounded-[8px] border border-[#d5ddf0] bg-[#f4f7ff] px-[14px] py-[9px] text-[14px] text-[#1a1b23] outline-none focus:border-[#0037b0]"
          >
            <option value="">Semua Kelas</option>
            {(data?.joinedClasses ?? []).map((cls) => (
              <option key={cls.id} value={cls.id}>
                {cls.code} — {cls.name}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto rounded-[12px] border border-[#d5ddf0] bg-white">
          <table className="w-full min-w-[740px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#d5ddf0] bg-[#eaf0ff]">
                <th className="px-[20px] py-[14px] text-[12px] font-medium text-[#434655]">
                  Paket Soal
                </th>
                <th className="px-[20px] py-[14px] text-[12px] font-medium text-[#434655]">
                  Kelas
                </th>
                <th className="px-[20px] py-[14px] text-[12px] font-medium text-[#434655]">
                  Waktu Selesai
                </th>
                <th className="px-[20px] py-[14px] text-[12px] font-medium text-[#434655]">
                  Benar
                </th>
                <th className="px-[20px] py-[14px] text-[12px] font-medium text-[#434655]">
                  Skor
                </th>
                <th className="px-[20px] py-[14px] text-[12px] font-medium text-[#434655]">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#d5ddf0]">
              {(data?.rows ?? []).map((row) => (
                <tr
                  key={row.attemptId}
                  onClick={() =>
                    router.push(`/riwayat-nilai/${row.attemptId}`)
                  }
                  className="cursor-pointer transition hover:bg-[#f4f7ff]"
                >
                  <td className="px-[20px] py-[16px] text-[14px] font-semibold text-[#1a1b23]">
                    {row.packageTitle}
                  </td>
                  <td className="px-[20px] py-[16px]">
                    <span className="font-mono text-[12px] font-medium text-[#0037b0]">
                      {row.classCode}
                    </span>
                    <p className="text-[13px] text-[#434655]">{row.className}</p>
                  </td>
                  <td className="px-[20px] py-[16px] text-[13px] text-[#434655]">
                    {formatIndonesianDate(row.submittedAt)}
                  </td>
                  <td className="px-[20px] py-[16px] text-[14px] text-[#1a1b23]">
                    {row.correctCount} / {row.totalQuestions}
                  </td>
                  <td className="px-[20px] py-[16px] font-mono text-[15px] font-semibold text-[#0037b0]">
                    {row.score}
                  </td>
                  <td className="px-[20px] py-[16px]">
                    <StatusBadge variant={row.passed ? "tuntas" : "remedial"} />
                  </td>
                </tr>
              ))}
              {!isLoading && (data?.rows.length ?? 0) === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-[20px] py-[28px] text-center text-[14px] text-[#434655]"
                  >
                    Belum ada riwayat ujian yang selesai.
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
