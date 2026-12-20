"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Check, Copy } from "lucide-react";
import { Suspense, useState } from "react";
import { FigmaIcon } from "@/components/ui/FigmaIcon";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { trpc } from "@/lib/trpc";
import { cn, formatIndonesianDate } from "@/lib/utils";

function AdminKelasContent() {
  const searchParams = useSearchParams();
  const initialSelected = Number(searchParams.get("selected"));

  const { data: classList, isLoading } = trpc.adminClass.list.useQuery();
  const [selectedId, setSelectedId] = useState<number | null>(
    Number.isFinite(initialSelected) && initialSelected > 0
      ? initialSelected
      : null
  );
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const effectiveSelected =
    classList?.find((c) => c.id === selectedId) ?? classList?.[0] ?? null;

  const copyCode = async (code: string) => {
    await navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1500);
  };

  return (
    <div className="flex flex-col gap-[28px]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-[4px]">
          <h1 className="font-heading text-[28px] font-semibold leading-[34px] tracking-[-0.25px] text-[#1a1b23]">
            Kelas
          </h1>
          <p className="text-[14px] leading-[20px] text-[#434655]">
            Kelola ruang kelas, kode akses peserta, serta penugasan paket soal.
          </p>
        </div>

        <Link
          href="/admin/kelas/baru"
          className="inline-flex min-h-[40px] items-center justify-center gap-[8px] rounded-[8px] bg-[#0037b0] px-[16px] py-[10px] text-[14px] font-medium tracking-[0.1px] text-white transition hover:bg-[#002c8f]"
        >
          <FigmaIcon name="plusWhite" size={18} />
          Buat Kelas Baru
        </Link>
      </div>

      {isLoading ? (
        <div className="rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-8 text-[14px] text-[#434655]">
          Memuat daftar kelas...
        </div>
      ) : (
        <>
          <section className="grid grid-cols-1 gap-[16px] md:grid-cols-2 lg:grid-cols-3">
            {(classList ?? []).map((cls) => {
              const selected = effectiveSelected?.id === cls.id;
              return (
                <button
                  key={cls.id}
                  type="button"
                  onClick={() => setSelectedId(cls.id)}
                  className={cn(
                    "flex cursor-pointer flex-col justify-between gap-[16px] rounded-[12px] bg-[#f4f7ff] p-[24px] text-left transition",
                    selected
                      ? "border-2 border-[#0037b0]"
                      : "border border-[#d5ddf0] hover:border-[#0037b0]/60"
                  )}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="rounded-[8px] bg-[#eaf0ff] px-[8px] py-[2px] font-mono text-[13px] font-medium text-[#0037b0]">
                      {cls.code}
                    </span>
                    <StatusBadge variant={cls.status} />
                  </div>
                  <div className="flex flex-col gap-[4px]">
                    <h2 className="font-heading text-[18px] font-semibold leading-[24px] text-[#1a1b23]">
                      {cls.name}
                    </h2>
                    <p className="text-[12px] font-medium leading-[16px] tracking-[0.2px] text-[#434655]">
                      {cls.participantsCount} peserta • {cls.assignmentsCount}{" "}
                      paket soal
                    </p>
                  </div>
                </button>
              );
            })}
          </section>

          {effectiveSelected ? (
            <section className="flex flex-col gap-[20px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[25px]">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#d5ddf0] pb-[18px]">
                <div className="flex flex-col gap-[6px]">
                  <div className="flex flex-wrap items-center gap-[10px]">
                    <h2 className="font-heading text-[22px] font-semibold text-[#1a1b23]">
                      {effectiveSelected.name}
                    </h2>
                    <button
                      type="button"
                      onClick={() => copyCode(effectiveSelected.code)}
                      className="inline-flex cursor-pointer items-center gap-[6px] rounded-[8px] bg-[#eaf0ff] px-[10px] py-[3px] font-mono text-[13px] font-medium text-[#0037b0]"
                      title="Salin kode kelas"
                    >
                      {effectiveSelected.code}
                      {copiedCode === effectiveSelected.code ? (
                        <Check className="size-3.5" />
                      ) : (
                        <Copy className="size-3.5" />
                      )}
                    </button>
                  </div>
                  <p className="text-[14px] text-[#434655]">
                    {effectiveSelected.description ||
                      `${effectiveSelected.category} • Maksimal ${effectiveSelected.maxParticipants} peserta`}
                  </p>
                </div>

                <Link
                  href={`/admin/kelas/${effectiveSelected.id}/tugaskan`}
                  className="inline-flex min-h-[40px] items-center gap-[8px] rounded-[8px] bg-[#0037b0] px-[16px] py-[10px] text-[14px] font-medium text-white transition hover:bg-[#002c8f]"
                >
                  <FigmaIcon name="plusWhite" size={18} />
                  Tugaskan Paket Soal
                </Link>
              </div>

              <div className="flex flex-col gap-[10px]">
                <h3 className="font-heading text-[16px] font-semibold text-[#1a1b23]">
                  Paket Soal Ditugaskan ({effectiveSelected.assignments.length})
                </h3>

                {effectiveSelected.assignments.length > 0 ? (
                  <div className="flex flex-col gap-[10px]">
                    {effectiveSelected.assignments.map((assign) => (
                      <div
                        key={assign.id}
                        className="flex flex-wrap items-center justify-between gap-4 rounded-[8px] border border-[#d5ddf0] bg-white px-[18px] py-[14px]"
                      >
                        <div className="flex flex-col gap-[4px]">
                          <div className="flex items-center gap-[8px]">
                            <span className="text-[15px] font-semibold text-[#1a1b23]">
                              {assign.packageTitle}
                            </span>
                            <StatusBadge variant={assign.status} />
                          </div>
                          <span className="text-[12px] font-medium text-[#434655]">
                            {assign.questionCount} soal • {assign.durationMinutes}{" "}
                            menit • Batas nilai {assign.passingScore} •{" "}
                            {formatIndonesianDate(assign.startsAt)}
                          </span>
                        </div>

                        <div className="flex items-center gap-[10px]">
                          {assign.status === "berlangsung" ? (
                            <Link
                              href={`/admin/sesi/${assign.id}`}
                              className="rounded-[8px] bg-[#eaf0ff] px-[12px] py-[7px] text-[13px] font-medium text-[#0037b0] hover:bg-[#dce1ff]"
                            >
                              Pantau Sesi
                            </Link>
                          ) : (
                            <Link
                              href={`/admin/hasil?classId=${effectiveSelected.id}`}
                              className="rounded-[8px] border border-[#d5ddf0] bg-[#f4f7ff] px-[12px] py-[7px] text-[13px] font-medium text-[#1a1b23] hover:bg-[#eaf0ff]"
                            >
                              Lihat Rekap
                            </Link>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-[8px] border border-dashed border-[#d5ddf0] bg-white p-[18px] text-[14px] text-[#434655]">
                    Belum ada paket soal yang ditugaskan ke kelas ini. Klik{" "}
                    <strong className="text-[#0037b0]">
                      Tugaskan Paket Soal
                    </strong>{" "}
                    untuk menjadwalkan ujian.
                  </div>
                )}
              </div>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}

export default function AdminKelasPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-8 text-[14px] text-[#434655]">
          Memuat kelas...
        </div>
      }
    >
      <AdminKelasContent />
    </Suspense>
  );
}
