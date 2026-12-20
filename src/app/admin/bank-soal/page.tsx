"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Suspense, useState } from "react";
import { FigmaIcon } from "@/components/ui/FigmaIcon";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { trpc } from "@/lib/trpc";
import { cn, formatPoints } from "@/lib/utils";

function BankSoalContent() {
  const searchParams = useSearchParams();
  const initialPkg = Number(searchParams.get("packageId"));

  const utils = trpc.useUtils();
  const { data: packages, isLoading } = trpc.adminBank.list.useQuery();
  const [selectedId, setSelectedId] = useState<number | null>(
    Number.isFinite(initialPkg) && initialPkg > 0 ? initialPkg : null
  );

  const selectedPkg =
    packages?.find((p) => p.id === selectedId) ?? packages?.[0] ?? null;

  const deleteQuestionMutation = trpc.adminBank.deleteQuestion.useMutation({
    onSuccess: async () => {
      await utils.adminBank.list.invalidate();
    },
  });

  const toggleStatusMutation = trpc.adminBank.updatePackageStatus.useMutation({
    onSuccess: async () => {
      await utils.adminBank.list.invalidate();
    },
  });

  return (
    <div className="flex flex-col gap-[28px]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-[4px]">
          <h1 className="font-heading text-[28px] font-semibold leading-[34px] tracking-[-0.25px] text-[#1a1b23]">
            Bank Soal
          </h1>
          <p className="text-[14px] leading-[20px] text-[#434655]">
            Susun paket soal dan kelola butir pertanyaan secara terstruktur.
          </p>
        </div>

        <Link
          href="/admin/bank-soal/baru"
          className="inline-flex min-h-[40px] items-center justify-center gap-[8px] rounded-[8px] bg-[#0037b0] px-[16px] py-[10px] text-[14px] font-medium tracking-[0.1px] text-white transition hover:bg-[#002c8f]"
        >
          <FigmaIcon name="plusWhite" size={18} />
          Buat Paket Soal
        </Link>
      </div>

      {isLoading ? (
        <div className="rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-8 text-[14px] text-[#434655]">
          Memuat paket soal...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-[24px] lg:grid-cols-12">
          {/* Left: Paket Soal list */}
          <section className="flex flex-col gap-[10px] lg:col-span-4">
            <h2 className="font-heading text-[18px] font-semibold text-[#1a1b23]">
              Paket Soal ({packages?.length ?? 0})
            </h2>
            <div className="flex flex-col gap-[8px]">
              {(packages ?? []).map((pkg) => {
                const active = selectedPkg?.id === pkg.id;
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => setSelectedId(pkg.id)}
                    className={cn(
                      "flex cursor-pointer flex-col gap-[4px] rounded-[12px] bg-[#f4f7ff] p-[18px] text-left transition",
                      active
                        ? "border-2 border-[#0037b0]"
                        : "border border-[#d5ddf0] hover:border-[#0037b0]/60"
                    )}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="font-heading text-[15px] font-semibold text-[#1a1b23]">
                        {pkg.title}
                      </span>
                      <StatusBadge variant={pkg.status} />
                    </div>
                    <span className="text-[12px] font-medium tracking-[0.2px] text-[#434655]">
                      {pkg.questionCount} soal • {pkg.defaultDurationMinutes}{" "}
                      menit • {pkg.subject}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Right: Editor Butir Soal */}
          <section className="flex flex-col gap-[20px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[25px] lg:col-span-8">
            {selectedPkg ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#d5ddf0] pb-[16px]">
                  <div className="flex flex-col gap-[4px]">
                    <div className="flex flex-wrap items-center gap-[10px]">
                      <h2 className="font-heading text-[22px] font-semibold leading-[28px] text-[#1a1b23]">
                        {selectedPkg.title}
                      </h2>
                      <button
                        type="button"
                        onClick={() =>
                          toggleStatusMutation.mutate({
                            packageId: selectedPkg.id,
                            status:
                              selectedPkg.status === "siap" ? "draf" : "siap",
                          })
                        }
                        className="cursor-pointer"
                        title="Klik untuk ubah status Siap / Draf"
                      >
                        <StatusBadge variant={selectedPkg.status} />
                      </button>
                    </div>
                    <span className="text-[12px] font-medium text-[#434655]">
                      {selectedPkg.questionCount} butir soal • Durasi{" "}
                      {selectedPkg.defaultDurationMinutes} menit • Batas tuntas{" "}
                      {selectedPkg.passingScore}
                    </span>
                  </div>

                  <Link
                    href={`/admin/bank-soal/${selectedPkg.id}/tambah-soal`}
                    className="inline-flex min-h-[38px] items-center gap-[6px] rounded-[8px] bg-[#0037b0] px-[14px] py-[8px] text-[13px] font-medium text-white hover:bg-[#002c8f]"
                  >
                    <FigmaIcon name="plusWhite" size={16} />
                    Tambah Soal Baru
                  </Link>
                </div>

                {selectedPkg.questions.length > 0 ? (
                  <div className="flex flex-col gap-[12px]">
                    {selectedPkg.questions.map((q, idx) => (
                      <article
                        key={q.id}
                        className="flex flex-col gap-[12px] rounded-[10px] border border-[#d5ddf0] bg-white p-[18px]"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-[8px]">
                            <span className="font-mono text-[13px] font-semibold text-[#0037b0]">
                              Soal No. {idx + 1}
                            </span>
                            <span className="rounded-full bg-[#e2e9fc] px-[8px] py-[2px] text-[11px] font-medium text-[#1d2c63]">
                              {q.type === "multiple_choice"
                                ? "Pilihan Ganda"
                                : q.type === "true_false"
                                  ? "Benar / Salah"
                                  : "Isian Singkat"}{" "}
                              • {formatPoints(q.pointsX10)} poin
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              deleteQuestionMutation.mutate({
                                questionId: q.id,
                              })
                            }
                            disabled={deleteQuestionMutation.isPending}
                            className="inline-flex cursor-pointer items-center gap-1 text-[12px] font-medium text-[#991b1b] hover:underline"
                          >
                            <Trash2 className="size-3.5" />
                            Hapus
                          </button>
                        </div>

                        <p className="text-[14px] leading-[22px] text-[#1a1b23]">
                          {q.prompt}
                        </p>

                        {q.optionsJson.length > 0 ? (
                          <div className="grid grid-cols-1 gap-[8px] sm:grid-cols-2">
                            {q.optionsJson.map((opt) => {
                              const isKey = opt.key === q.correctKey;
                              return (
                                <div
                                  key={opt.key}
                                  className={cn(
                                    "flex items-center justify-between rounded-[8px] border px-[12px] py-[8px] text-[13px]",
                                    isKey
                                      ? "border-[#15803d] bg-[#dcfce7] text-[#14532d]"
                                      : "border-[#d5ddf0] bg-[#f4f7ff] text-[#1a1b23]"
                                  )}
                                >
                                  <span>
                                    <strong className="mr-2 font-mono">
                                      {opt.key}.
                                    </strong>
                                    {opt.label}
                                  </span>
                                  {isKey ? (
                                    <span className="text-[11px] font-semibold">
                                      Kunci
                                    </span>
                                  ) : null}
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="w-fit rounded-[8px] border border-[#15803d] bg-[#dcfce7] px-[12px] py-[6px] text-[13px] font-medium text-[#14532d]">
                            Kunci Jawaban: {q.correctKey}
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-[10px] border border-dashed border-[#d5ddf0] bg-white p-[24px] text-center text-[14px] text-[#434655]">
                    Paket soal ini belum memiliki butir pertanyaan. Klik{" "}
                    <strong className="text-[#0037b0]">Tambah Soal Baru</strong>{" "}
                    untuk mulai mengisi soal.
                  </div>
                )}
              </>
            ) : (
              <p className="text-[14px] text-[#434655]">
                Pilih paket soal di sebelah kiri.
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default function BankSoalPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-8 text-[14px] text-[#434655]">
          Memuat bank soal...
        </div>
      }
    >
      <BankSoalContent />
    </Suspense>
  );
}
