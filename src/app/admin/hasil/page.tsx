"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { FigmaIcon } from "@/components/ui/FigmaIcon";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { trpc } from "@/lib/trpc";
import { formatIndonesianDate } from "@/lib/utils";

function AdminHasilContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialClassId = Number(searchParams.get("classId"));

  const [classId, setClassId] = useState<number | null>(
    Number.isFinite(initialClassId) && initialClassId > 0
      ? initialClassId
      : null
  );
  const [packageId, setPackageId] = useState<number | null>(null);
  const [search, setSearch] = useState("");

  const { data, isLoading } = trpc.adminResult.overview.useQuery({
    classId,
    packageId,
    search,
  });

  return (
    <div className="flex flex-col gap-[24px]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-[4px]">
          <h1 className="font-heading text-[28px] font-semibold leading-[34px] tracking-[-0.25px] text-[#1a1b23]">
            Hasil &amp; Nilai
          </h1>
          <p className="text-[14px] leading-[20px] text-[#434655]">
            Rekap skor peserta dikelompokkan berdasarkan kelas dan paket soal yang dikerjakan.
          </p>
        </div>

        <Link
          href={`/admin/hasil/export${
            classId ? `?classId=${classId}` : ""
          }`}
          className="inline-flex min-h-[40px] items-center gap-[8px] rounded-[8px] bg-[#0037b0] px-[16px] py-[10px] text-[14px] font-medium text-white transition hover:bg-[#002c8f]"
        >
          <FigmaIcon name="exportWhite" size={18} />
          Export Excel
        </Link>
      </div>

      {/* Filter Bar */}
      <section className="grid grid-cols-1 gap-[16px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[25px] md:grid-cols-3">
        <div className="flex flex-col gap-[4px]">
          <label
            htmlFor="filterClass"
            className="text-[12px] font-medium text-[#1a1b23]"
          >
            Kelompokkan per Kelas
          </label>
          <select
            id="filterClass"
            value={classId ?? ""}
            onChange={(e) =>
              setClassId(e.target.value ? Number(e.target.value) : null)
            }
            className="w-full rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[9px] text-[14px] text-[#1a1b23] outline-none focus:border-[#0037b0]"
          >
            <option value="">
              Semua Kelas ({data?.classes.length ?? 0})
            </option>
            {(data?.classes ?? []).map((cls) => (
              <option key={cls.id} value={cls.id}>
                {cls.code} — {cls.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-[4px]">
          <label
            htmlFor="filterPkg"
            className="text-[12px] font-medium text-[#1a1b23]"
          >
            Filter Paket Soal
          </label>
          <select
            id="filterPkg"
            value={packageId ?? ""}
            onChange={(e) =>
              setPackageId(e.target.value ? Number(e.target.value) : null)
            }
            className="w-full rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[9px] text-[14px] text-[#1a1b23] outline-none focus:border-[#0037b0]"
          >
            <option value="">Semua Paket Soal</option>
            {(data?.packages ?? []).map((pkg) => (
              <option key={pkg.id} value={pkg.id}>
                {pkg.title}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-[4px]">
          <label
            htmlFor="searchPeserta"
            className="text-[12px] font-medium text-[#1a1b23]"
          >
            Cari Peserta atau Kode Kelas
          </label>
          <input
            id="searchPeserta"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Ketik nama peserta..."
            className="w-full rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[9px] text-[14px] text-[#1a1b23] outline-none focus:border-[#0037b0]"
          />
        </div>
      </section>

      {/* Ringkasan nilai */}
      <section className="grid grid-cols-1 gap-[16px] md:grid-cols-3">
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
            Dari {data?.stats.completedCount ?? 0} peserta selesai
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
            Pada kelas {data?.stats.highestClassCode ?? "-"}
          </p>
        </div>

        <div className="flex flex-col gap-[8px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[25px]">
          <div className="flex items-center justify-between">
            <h2 className="text-[12px] font-medium text-[#434655]">
              Tingkat Ketuntasan
            </h2>
            <FigmaIcon name="statPass" size={20} />
          </div>
          <p className="font-heading text-[28px] font-semibold text-[#1a1b23]">
            {isLoading ? "—" : `${data?.stats.passRate ?? 0}%`}
          </p>
          <p className="text-[12px] font-medium text-[#434655]">
            {data?.stats.passedCount ?? 0} peserta mencapai nilai KKM
          </p>
        </div>
      </section>

      {/* Tabel Rekap */}
      <div className="overflow-x-auto rounded-[12px] border border-[#d5ddf0] bg-white">
        <table className="w-full min-w-[780px] border-collapse text-left">
          <thead>
            <tr className="border-b border-[#d5ddf0] bg-[#eaf0ff]">
              <th className="px-[20px] py-[14px] text-[12px] font-medium text-[#434655]">
                Nama Peserta
              </th>
              <th className="px-[20px] py-[14px] text-[12px] font-medium text-[#434655]">
                Kelas
              </th>
              <th className="px-[20px] py-[14px] text-[12px] font-medium text-[#434655]">
                Paket Soal
              </th>
              <th className="px-[20px] py-[14px] text-[12px] font-medium text-[#434655]">
                Waktu Selesai
              </th>
              <th className="px-[20px] py-[14px] text-[12px] font-medium text-[#434655]">
                Skor Akhir
              </th>
              <th className="px-[20px] py-[14px] text-[12px] font-medium text-[#434655]">
                Keterangan
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#d5ddf0]">
            {(data?.rows ?? []).map((row) => (
              <tr
                key={row.attemptId}
                onClick={() => router.push(`/admin/hasil/${row.attemptId}`)}
                className="cursor-pointer transition hover:bg-[#f4f7ff]"
              >
                <td className="px-[20px] py-[16px]">
                  <p className="text-[14px] font-semibold text-[#1a1b23]">
                    {row.participantName}
                  </p>
                  <p className="text-[12px] text-[#434655]">
                    {row.institution || `@${row.participantUsername}`}
                  </p>
                </td>
                <td className="px-[20px] py-[16px]">
                  <span className="font-mono text-[12px] font-medium text-[#0037b0]">
                    {row.classCode}
                  </span>
                  <p className="text-[13px] text-[#434655]">{row.className}</p>
                </td>
                <td className="px-[20px] py-[16px] text-[14px] text-[#1a1b23]">
                  {row.packageTitle}
                </td>
                <td className="px-[20px] py-[16px] text-[13px] text-[#434655]">
                  {formatIndonesianDate(row.submittedAt)}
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
                  Belum ada data hasil ujian yang sesuai dengan filter.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function AdminHasilPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-8 text-[14px] text-[#434655]">
          Memuat hasil ujian...
        </div>
      }
    >
      <AdminHasilContent />
    </Suspense>
  );
}
