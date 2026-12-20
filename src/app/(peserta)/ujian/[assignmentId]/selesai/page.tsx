"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Check } from "lucide-react";
import { AppLogo } from "@/components/ui/AppLogo";
import { trpc } from "@/lib/trpc";
import { formatIndonesianDate } from "@/lib/utils";

export default function UjianSelesaiPage() {
  const params = useParams<{ assignmentId: string }>();
  const assignmentId = Number(params.assignmentId);

  const { data, isLoading } = trpc.participantExam.getSubmittedSummary.useQuery(
    { assignmentId: Number.isFinite(assignmentId) ? assignmentId : 1 },
    { enabled: Number.isFinite(assignmentId) }
  );

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="flex items-center justify-between border-b border-[#d5ddf0] bg-white px-6 py-[16px] sm:px-[32px]">
        {data ? (
          <div className="flex items-center gap-[12px]">
            <div className="flex size-[32px] items-center justify-center rounded-[8px] bg-[#0037b0] font-heading text-[16px] font-semibold text-white">
              N
            </div>
            <div className="flex flex-col">
              <span className="font-heading text-[16px] font-semibold text-[#1a1b23]">
                {data.packageTitle}
              </span>
              <span className="text-[12px] font-medium text-[#434655]">
                {data.className} ({data.classCode})
              </span>
            </div>
          </div>
        ) : (
          <AppLogo subtitle="Portal Peserta" />
        )}

        <div className="flex items-center gap-[6px] rounded-full bg-[#dcfce7] px-[12px] py-[6px] text-[#14532d]">
          <Check className="size-4" strokeWidth={2.5} />
          <span className="text-[12px] font-medium">Sesi Selesai</span>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center p-4 sm:p-8">
        {isLoading ? (
          <div className="rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-8 text-[14px] text-[#434655]">
            Memuat konfirmasi pengumpulan...
          </div>
        ) : data ? (
          <div className="flex w-full max-w-[560px] flex-col items-center gap-[20px] rounded-[16px] border border-[#d5ddf0] bg-[#f4f7ff] p-[32px]">
            <div className="flex size-[60px] items-center justify-center rounded-full border border-[#15803d] bg-[#dcfce7] text-[#14532d]">
              <Check className="size-7" strokeWidth={2.5} />
            </div>

            <h1 className="text-center font-heading text-[24px] font-semibold text-[#1a1b23]">
              Ujian Berhasil Dikumpulkan!
            </h1>

            <p className="text-center text-[14px] leading-[21px] text-[#434655]">
              Terima kasih, jawaban Anda untuk{" "}
              <strong className="text-[#1a1b23]">{data.packageTitle}</strong>{" "}
              telah berhasil dikirim dan tercatat di sistem.
            </p>

            <div className="flex w-full flex-col gap-[12px] rounded-[12px] border border-[#d5ddf0] bg-white px-[20px] py-[18px] text-[13px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-[#434655]">Kelas</span>
                <span className="text-right font-semibold text-[#1a1b23]">
                  {data.className} ({data.classCode})
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-[#434655]">
                  Waktu Pengumpulan
                </span>
                <span className="font-semibold text-[#1a1b23]">
                  {formatIndonesianDate(data.submittedAt)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-[#434655]">Soal Terjawab</span>
                <span className="font-semibold text-[#1a1b23]">
                  {data.answeredCount} / {data.totalQuestions} butir soal
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-[#434655]">
                  Status Penilaian
                </span>
                {data.showScoreImmediately && data.score !== null ? (
                  <span className="rounded-full bg-[#dcfce7] px-[10px] py-[3px] text-[12px] font-semibold text-[#14532d]">
                    Skor Akhir: {data.score} (KKM {data.passingScore})
                  </span>
                ) : (
                  <span className="rounded-full bg-[#e2e9fc] px-[10px] py-[3px] text-[12px] font-medium text-[#1d2c63]">
                    Terkumpul • Menunggu rilis nilai
                  </span>
                )}
              </div>
            </div>

            <div className="flex w-full flex-col gap-[12px] pt-[4px] sm:flex-row">
              <Link
                href={`/riwayat-nilai/${data.attemptId}`}
                className="flex flex-1 items-center justify-center rounded-[8px] border border-[#d5ddf0] bg-white px-[18px] py-[11px] text-[14px] font-medium text-[#1a1b23] transition hover:bg-[#eaf0ff]"
              >
                Lihat Riwayat Nilai
              </Link>
              <Link
                href="/"
                className="flex flex-1 items-center justify-center rounded-[8px] bg-[#0037b0] px-[18px] py-[11px] text-[14px] font-medium text-white transition hover:bg-[#002c8f]"
              >
                Kembali ke Kelas Saya
              </Link>
            </div>
          </div>
        ) : (
          <div className="rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-8 text-[14px] text-[#991b1b]">
            Data hasil tidak ditemukan.
          </div>
        )}
      </main>
    </div>
  );
}
