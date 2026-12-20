"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { trpc } from "@/lib/trpc";
import { formatTimeWib } from "@/lib/utils";

export default function InstruksiUjianPage() {
  const params = useParams<{ assignmentId: string }>();
  const router = useRouter();
  const assignmentId = Number(params.assignmentId);

  const [agreed, setAgreed] = useState(false);

  const { data, isLoading } = trpc.participantExam.getPreparation.useQuery(
    { assignmentId: Number.isFinite(assignmentId) ? assignmentId : 1 },
    { enabled: Number.isFinite(assignmentId) }
  );

  if (isLoading) {
    return (
      <div className="rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-8 text-[14px] text-[#434655]">
        Memuat instruksi ujian...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-8 text-[14px] text-[#991b1b]">
        Ujian tidak ditemukan atau Anda tidak terdaftar pada kelas ini.
      </div>
    );
  }

  const alreadySubmitted =
    data.existingAttempt &&
    data.existingAttempt.status !== "in_progress";
  const isScheduleOpen = data.scheduleStatus === "berlangsung";
  const isCappedByDeadline =
    data.effectiveMinutes < data.assignment.durationMinutes;

  return (
    <div className="flex flex-col gap-[24px]">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-[6px]">
          <div className="flex flex-wrap items-center gap-[10px]">
            <h1 className="font-heading text-[26px] font-semibold text-[#1a1b23]">
              {data.packageInfo?.title}
            </h1>
            <StatusBadge variant={data.scheduleStatus} />
          </div>
          <p className="text-[14px] text-[#434655]">
            {data.classInfo?.name} ({data.classInfo?.code}) • Mata Pelajaran:{" "}
            {data.packageInfo?.subject}
          </p>
        </div>
      </div>

      {/* Ringkasan Ujian */}
      <section className="grid grid-cols-1 gap-[16px] md:grid-cols-3">
        <div className="flex flex-col gap-[6px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[20px]">
          <span className="text-[12px] font-medium text-[#434655]">
            Jumlah Soal
          </span>
          <p className="font-heading text-[26px] font-semibold text-[#1a1b23]">
            {data.questionCount} butir
          </p>
          <span className="text-[12px] font-medium text-[#434655]">
            {data.assignment.shuffleQuestions
              ? "Urutan soal diacak otomatis"
              : "Urutan soal standar"}
          </span>
        </div>

        <div className="flex flex-col gap-[6px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[20px]">
          <span className="text-[12px] font-medium text-[#434655]">
            Durasi Pengerjaan Efektif
          </span>
          <p className="font-heading text-[26px] font-semibold text-[#1a1b23]">
            {data.effectiveMinutes} menit
          </p>
          <span className="text-[12px] font-medium text-[#434655]">
            {isCappedByDeadline
              ? `Mengikuti sisa jadwal (maks. ${data.assignment.durationMinutes} mnt, tutup ${formatTimeWib(data.assignment.endsAt)})`
              : `Durasi ${data.assignment.durationMinutes} mnt • Batas akhir ${formatTimeWib(data.assignment.endsAt)}`}
          </span>
        </div>

        <div className="flex flex-col gap-[6px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[20px]">
          <span className="text-[12px] font-medium text-[#434655]">
            Batas Nilai Tuntas
          </span>
          <p className="font-heading text-[26px] font-semibold text-[#1a1b23]">
            {data.assignment.passingScore}
          </p>
          <span className="text-[12px] font-medium text-[#434655]">
            Skala penilaian 0 – 100
          </span>
        </div>
      </section>

      {/* Tata Tertib */}
      <section className="flex flex-col gap-[16px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[24px]">
        <h2 className="font-heading text-[18px] font-semibold text-[#1a1b23]">
          Tata Tertib &amp; Petunjuk Pengerjaan
        </h2>

        {[
          "Waktu berjalan otomatis dan tidak dapat dijeda setelah Anda menekan tombol Mulai Kerjakan.",
          "Setiap pilihan jawaban tersimpan secara otomatis secara berkala selama koneksi aktif.",
          "Dilarang berpindah tab browser atau menutup jendela ujian sebelum menekan Kumpulkan Ujian.",
          "Apabila waktu sesi berakhir (00:00), sistem akan mengumpulkan jawaban terakhir secara otomatis.",
        ].map((rule, idx) => (
          <div
            key={idx}
            className="flex items-start gap-[12px] rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[12px]"
          >
            <span className="rounded-[6px] bg-[#eaf0ff] px-[8px] py-[3px] font-mono text-[12px] font-medium text-[#0037b0]">
              {idx + 1}
            </span>
            <p className="text-[14px] leading-[20px] text-[#1a1b23]">{rule}</p>
          </div>
        ))}

        {data.packageInfo?.instructions ? (
          <div className="rounded-[8px] border border-[#d5ddf0] bg-[#eaf0ff] px-[14px] py-[12px] text-[13px] text-[#1d2c63]">
            <strong>Catatan Pembina:</strong> {data.packageInfo.instructions}
          </div>
        ) : null}

        {alreadySubmitted ? (
          <div className="flex items-center justify-between rounded-[8px] border border-[#15803d] bg-[#dcfce7] p-4">
            <span className="text-[14px] font-medium text-[#14532d]">
              Anda sudah mengumpulkan ujian ini.
            </span>
            <Link
              href={`/riwayat-nilai/${data.existingAttempt!.id}`}
              className="rounded-[8px] bg-[#14532d] px-4 py-2 text-[13px] font-medium text-white"
            >
              Lihat Hasil Nilai
            </Link>
          </div>
        ) : (
          <>
            <label className="flex cursor-pointer items-center gap-[10px] rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[12px] text-[14px] font-medium text-[#1a1b23] transition-colors has-[:checked]:border-[#0037b0]">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="size-[16px] accent-[#0037b0]"
              />
              Saya telah membaca tata tertib dan siap mengerjakan ujian secara mandiri dan jujur.
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#d5ddf0] pt-[16px]">
              <span className="text-[12px] text-[#434655]">
                {isScheduleOpen
                  ? "Pastikan koneksi internet stabil sebelum masuk ruang ujian."
                  : data.scheduleStatus === "terjadwal"
                    ? "Sesi ujian belum dibuka sesuai jadwal."
                    : "Batas akhir jadwal pengerjaan ujian telah berakhir."}
              </span>
              <div className="flex items-center gap-[10px]">
                <Link
                  href="/"
                  className="rounded-[8px] border border-[#d5ddf0] bg-white px-[16px] py-[10px] text-[14px] font-medium text-[#1a1b23] hover:bg-[#eaf0ff]"
                >
                  Kembali
                </Link>
                <button
                  type="button"
                  disabled={!agreed || !isScheduleOpen}
                  onClick={() => router.push(`/ujian/${assignmentId}`)}
                  className="inline-flex cursor-pointer items-center gap-[8px] rounded-[8px] bg-[#0037b0] px-[16px] py-[10px] text-[14px] font-medium text-white hover:bg-[#002c8f] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Mulai Kerjakan Sekarang
                  <ArrowRight className="size-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
