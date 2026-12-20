"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Download } from "lucide-react";
import { Suspense, useState } from "react";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";

const COLUMN_OPTIONS = [
  { id: "name", label: "Nama Peserta" },
  { id: "class", label: "Kode & Nama Kelas" },
  { id: "package", label: "Paket Soal" },
  { id: "submittedAt", label: "Waktu Selesai" },
  { id: "score", label: "Skor Akhir" },
  { id: "status", label: "Keterangan (Tuntas / Remedial)" },
  { id: "correctWrong", label: "Jumlah Benar & Salah" },
  { id: "duration", label: "Durasi Pengerjaan" },
] as const;

function ExportRekapContent() {
  const searchParams = useSearchParams();
  const initialClassId = Number(searchParams.get("classId"));

  const [classId, setClassId] = useState<number | null>(
    Number.isFinite(initialClassId) && initialClassId > 0
      ? initialClassId
      : null
  );
  const [packageId, setPackageId] = useState<number | null>(null);
  const [format, setFormat] = useState<"xlsx" | "csv">("xlsx");
  const [selectedCols, setSelectedCols] = useState<string[]>([
    "name",
    "class",
    "package",
    "submittedAt",
    "score",
    "status",
  ]);

  const { data } = trpc.adminResult.overview.useQuery({
    classId,
    packageId,
    search: "",
  });

  const toggleCol = (colId: string) => {
    setSelectedCols((prev) =>
      prev.includes(colId)
        ? prev.length > 1
          ? prev.filter((c) => c !== colId)
          : prev
        : [...prev, colId]
    );
  };

  const params = new URLSearchParams();
  if (classId) params.set("classId", String(classId));
  if (packageId) params.set("packageId", String(packageId));
  params.set("format", format);
  params.set("cols", selectedCols.join(","));
  const downloadUrl = `/api/export/excel?${params.toString()}`;

  return (
    <div className="flex flex-col gap-[24px]">
      <div className="flex flex-col gap-[4px]">
        <h1 className="font-heading text-[28px] font-semibold leading-[34px] text-[#1a1b23]">
          Export Rekap Nilai
        </h1>
        <p className="text-[14px] text-[#434655]">
          Atur filter kelas, format file, dan kolom data yang akan disertakan dalam laporan.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-[24px] lg:grid-cols-12">
        <div className="flex flex-col gap-[20px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[24px] lg:col-span-8">
          <h2 className="font-heading text-[18px] font-semibold text-[#1a1b23]">
            Konfigurasi Laporan
          </h2>

          <div className="grid grid-cols-1 gap-[14px] sm:grid-cols-2">
            <div className="flex flex-col gap-[6px]">
              <label
                htmlFor="expClass"
                className="text-[12px] font-medium text-[#1a1b23]"
              >
                Cakupan Kelas
              </label>
              <select
                id="expClass"
                value={classId ?? ""}
                onChange={(e) =>
                  setClassId(e.target.value ? Number(e.target.value) : null)
                }
                className="w-full rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[10px] text-[14px] text-[#1a1b23]"
              >
                <option value="">
                  Semua Kelas ({data?.classes.length ?? 0})
                </option>
                {(data?.classes ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-[6px]">
              <label
                htmlFor="expPkg"
                className="text-[12px] font-medium text-[#1a1b23]"
              >
                Filter Paket Soal
              </label>
              <select
                id="expPkg"
                value={packageId ?? ""}
                onChange={(e) =>
                  setPackageId(e.target.value ? Number(e.target.value) : null)
                }
                className="w-full rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[10px] text-[14px] text-[#1a1b23]"
              >
                <option value="">Semua Paket Soal</option>
                {(data?.packages ?? []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-[8px]">
            <span className="text-[12px] font-medium text-[#1a1b23]">
              Format Berkas
            </span>
            <div className="grid grid-cols-1 gap-[12px] sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setFormat("xlsx")}
                className={cn(
                  "flex cursor-pointer flex-col gap-[6px] rounded-[10px] bg-white px-[16px] py-[14px] text-left",
                  format === "xlsx"
                    ? "border-2 border-[#0037b0]"
                    : "border border-[#d5ddf0]"
                )}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="text-[14px] font-semibold text-[#1a1b23]">
                    Microsoft Excel (.xlsx)
                  </span>
                  <span className="rounded-full bg-[#e2e9fc] px-[10px] py-[3px] text-[12px] font-medium text-[#1d2c63]">
                    Utama
                  </span>
                </div>
                <span className="text-[12px] text-[#434655]">
                  Lengkap dengan sheet ringkasan kelas
                </span>
              </button>

              <button
                type="button"
                onClick={() => setFormat("csv")}
                className={cn(
                  "flex cursor-pointer flex-col gap-[6px] rounded-[10px] bg-white px-[16px] py-[14px] text-left",
                  format === "csv"
                    ? "border-2 border-[#0037b0]"
                    : "border border-[#d5ddf0]"
                )}
              >
                <span className="text-[14px] font-semibold text-[#1a1b23]">
                  CSV Standar (.csv)
                </span>
                <span className="text-[12px] text-[#434655]">
                  Tabel datar ringan untuk olah data
                </span>
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-[8px]">
            <span className="text-[12px] font-medium text-[#1a1b23]">
              Kolom Data yang Disertakan
            </span>
            <div className="grid grid-cols-1 gap-[10px] sm:grid-cols-2">
              {COLUMN_OPTIONS.map((col) => {
                const checked = selectedCols.includes(col.id);
                return (
                  <label
                    key={col.id}
                    className={cn(
                      "flex cursor-pointer items-center gap-[8px] rounded-[8px] border bg-white px-[12px] py-[10px] text-[13px] text-[#1a1b23]",
                      checked ? "border-[#0037b0]" : "border-[#d5ddf0]"
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleCol(col.id)}
                      className="size-[16px] accent-[#0037b0]"
                    />
                    {col.label}
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#d5ddf0] pt-[16px]">
            <span className="text-[12px] font-medium text-[#434655]">
              Estimasi output: {data?.rows.length ?? 0} baris data peserta
            </span>
            <div className="flex items-center gap-[10px]">
              <Link
                href="/admin/hasil"
                className="rounded-[8px] border border-[#d5ddf0] bg-white px-[16px] py-[10px] text-[14px] font-medium text-[#1a1b23] hover:bg-[#eaf0ff]"
              >
                Batal
              </Link>
              <a
                href={downloadUrl}
                className="inline-flex items-center gap-[8px] rounded-[8px] bg-[#0037b0] px-[16px] py-[10px] text-[14px] font-medium text-white hover:bg-[#002c8f]"
              >
                <Download className="size-4" />
                {format === "xlsx" ? "Unduh File Excel" : "Unduh File CSV"}
              </a>
            </div>
          </div>
        </div>

        {/* Pratinjau */}
        <aside className="flex flex-col gap-[14px] self-start rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[20px] lg:col-span-4">
          <h2 className="font-heading text-[16px] font-semibold text-[#1a1b23]">
            Pratinjau Struktur Berkas
          </h2>
          <div className="rounded-[8px] bg-[#eaf0ff] px-[10px] py-[6px] font-mono text-[12px] font-medium text-[#0037b0]">
            rekap-nilai-peserta.{format}
          </div>
          <div className="flex flex-col gap-[8px] rounded-[8px] border border-[#d5ddf0] bg-white p-[14px] text-[12px]">
            <p className="font-semibold text-[#1d2c63]">
              {format === "xlsx" ? "2 Sheet Tersedia:" : "1 Tabel CSV Datar:"}
            </p>
            {format === "xlsx" ? (
              <ul className="list-inside list-disc space-y-1 text-[#434655]">
                <li>Sheet 1: Ringkasan Kelas</li>
                <li>Sheet 2: Rekap Nilai Peserta ({selectedCols.length} kolom)</li>
              </ul>
            ) : (
              <p className="text-[#434655]">
                Berisi {selectedCols.length} kolom terpilih dengan encoding UTF-8.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function ExportRekapPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-8 text-[14px] text-[#434655]">
          Memuat halaman ekspor...
        </div>
      }
    >
      <ExportRekapContent />
    </Suspense>
  );
}
