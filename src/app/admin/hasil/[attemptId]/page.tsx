"use client";

import { useParams } from "next/navigation";
import { Download } from "lucide-react";
import { useState } from "react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { trpc } from "@/lib/trpc";
import { cn, formatIndonesianDate, formatPoints } from "@/lib/utils";

export default function DetailJawabanAdminPage() {
  const params = useParams<{ attemptId: string }>();
  const attemptId = Number(params.attemptId);
  const [filter, setFilter] = useState<"semua" | "benar" | "salah">("semua");

  const { data, isLoading } = trpc.adminResult.attemptDetail.useQuery(
    { attemptId: Number.isFinite(attemptId) ? attemptId : 1 },
    { enabled: Number.isFinite(attemptId) }
  );

  if (isLoading) {
    return (
      <div className="rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-8 text-[14px] text-[#434655]">
        Memuat detail jawaban peserta...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-8 text-[14px] text-[#991b1b]">
        Data jawaban peserta tidak ditemukan.
      </div>
    );
  }

  const filteredItems = data.items.filter((item) => {
    if (filter === "benar") return item.isCorrect;
    if (filter === "salah") return !item.isCorrect;
    return true;
  });

  return (
    <div className="flex flex-col gap-[24px]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-[6px]">
          <div className="flex flex-wrap items-center gap-[12px]">
            <h1 className="font-heading text-[28px] font-semibold leading-[34px] text-[#1a1b23]">
              Detail Hasil: {data.participant?.name ?? "Peserta"}
            </h1>
            <StatusBadge variant={data.passed ? "tuntas" : "remedial"} />
          </div>
          <p className="text-[14px] text-[#434655]">
            {data.classInfo?.code} • {data.packageInfo?.title} • Selesai pada{" "}
            {formatIndonesianDate(
              data.attempt.submittedAt ?? data.attempt.startedAt
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex cursor-pointer items-center gap-[8px] rounded-[8px] border border-[#d5ddf0] bg-[#f4f7ff] px-[16px] py-[10px] text-[14px] font-medium text-[#1a1b23] hover:bg-[#eaf0ff] print:hidden"
        >
          <Download className="size-4" />
          Unduh PDF Hasil
        </button>
      </div>

      {/* Ringkasan KPI */}
      <section className="grid grid-cols-1 gap-[16px] md:grid-cols-3">
        <div className="flex flex-col gap-[8px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[20px]">
          <span className="text-[12px] font-medium text-[#434655]">
            Skor Akhir
          </span>
          <p className="font-heading text-[28px] font-semibold text-[#0037b0]">
            {data.attempt.score ?? 0}
          </p>
          <span className="text-[12px] font-medium text-[#434655]">
            {data.passed ? "Tuntas" : "Remedial"} (batas nilai{" "}
            {data.assignment.passingScore})
          </span>
        </div>

        <div className="flex flex-col gap-[8px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[20px]">
          <span className="text-[12px] font-medium text-[#434655]">
            Jawaban Benar
          </span>
          <p className="font-heading text-[28px] font-semibold text-[#1a1b23]">
            {data.attempt.correctCount} / {data.totalQuestions}
          </p>
          <span className="text-[12px] font-medium text-[#434655]">
            {data.attempt.wrongCount} jawaban salah •{" "}
            {data.attempt.unansweredCount} kosong
          </span>
        </div>

        <div className="flex flex-col gap-[8px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[20px]">
          <span className="text-[12px] font-medium text-[#434655]">
            Durasi Pengerjaan
          </span>
          <p className="font-heading text-[28px] font-semibold text-[#1a1b23]">
            {data.durationUsedMinutes} menit
          </p>
          <span className="text-[12px] font-medium text-[#434655]">
            Dari batas waktu {data.assignment.durationMinutes} menit
          </span>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-[20px] font-semibold text-[#1a1b23]">
          Rincian Jawaban per Soal
        </h2>
        <div className="inline-flex rounded-[8px] border border-[#d5ddf0] bg-[#f4f7ff] p-[4px] print:hidden">
          {(
            [
              { id: "semua", label: `Semua (${data.totalQuestions})` },
              { id: "benar", label: `Benar (${data.attempt.correctCount})` },
              {
                id: "salah",
                label: `Salah (${data.totalQuestions - data.attempt.correctCount})`,
              },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              className={cn(
                "cursor-pointer rounded-[6px] px-[10px] py-[5px] text-[12px] font-medium",
                filter === t.id
                  ? "border border-[#d5ddf0] bg-white text-[#1a1b23]"
                  : "text-[#434655]"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-[12px]">
        {filteredItems.map((item) => (
          <article
            key={item.questionId}
            className="flex flex-col gap-[12px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] px-[20px] py-[18px]"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[13px] font-medium text-[#0037b0]">
                Soal No. {item.number}
              </span>
              <span
                className={cn(
                  "rounded-full px-[10px] py-[3px] text-[12px] font-medium",
                  item.isCorrect
                    ? "bg-[#dcfce7] text-[#14532d]"
                    : "bg-[#fee2e2] text-[#991b1b]"
                )}
              >
                {item.isCorrect
                  ? `Benar (+${formatPoints(item.pointsX10)} poin)`
                  : "Salah (0 poin)"}
              </span>
            </div>

            <p className="text-[14px] font-medium leading-[22px] text-[#1a1b23]">
              {item.prompt}
            </p>

            <div className="flex flex-wrap gap-[10px]">
              <div
                className={cn(
                  "flex items-center gap-[6px] rounded-[8px] px-[12px] py-[7px] text-[13px]",
                  item.isCorrect
                    ? "bg-[#dcfce7] text-[#14532d]"
                    : "bg-[#fee2e2] text-[#991b1b]"
                )}
              >
                <span className="text-[12px] font-medium">Jawaban Peserta:</span>
                <span className="font-semibold">{item.selectedLabel}</span>
              </div>
              {!item.isCorrect ? (
                <div className="flex items-center gap-[6px] rounded-[8px] bg-[#dcfce7] px-[12px] py-[7px] text-[13px] text-[#14532d]">
                  <span className="text-[12px] font-medium">Kunci Jawaban:</span>
                  <span className="font-semibold">{item.correctLabel}</span>
                </div>
              ) : null}
            </div>

            {item.explanation ? (
              <div className="rounded-[8px] border border-[#d5ddf0] bg-white px-[12px] py-[8px] text-[12px] text-[#434655]">
                <strong className="mr-1.5 text-[#1d2c63]">Pembahasan:</strong>
                {item.explanation}
              </div>
            ) : null}
          </article>
        ))}
      </div>
    </div>
  );
}
