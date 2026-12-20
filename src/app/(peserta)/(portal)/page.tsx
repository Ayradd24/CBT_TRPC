"use client";

import Link from "next/link";
import { FigmaIcon } from "@/components/ui/FigmaIcon";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { trpc } from "@/lib/trpc";
import {
  formatHeaderDate,
  formatIndonesianDate,
  formatTimeWib,
} from "@/lib/utils";

export default function KelasSayaPage() {
  const { data: classes, isLoading } = trpc.participantClass.myClasses.useQuery();

  return (
    <div className="flex flex-col gap-[32px]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-[4px]">
          <h1 className="font-heading text-[28px] font-semibold leading-[34px] tracking-[-0.25px] text-[#1a1b23]">
            Kelas Saya
          </h1>
          <p className="text-[14px] leading-[20px] text-[#434655]">
            {formatHeaderDate()} • Pilih kelas untuk melihat dan mengerjakan ujian yang ditugaskan admin.
          </p>
        </div>

        <Link
          href="/gabung-kelas"
          className="inline-flex min-h-[40px] items-center justify-center gap-[8px] rounded-[8px] bg-[#0037b0] px-[16px] py-[10px] text-[14px] font-medium tracking-[0.1px] text-white transition hover:bg-[#002c8f]"
        >
          <FigmaIcon name="plusWhite" size={18} />
          Gabung Kelas
        </Link>
      </div>

      {isLoading ? (
        <div className="rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-8 text-[14px] text-[#434655]">
          Memuat kelas Anda...
        </div>
      ) : classes && classes.length > 0 ? (
        <section className="grid grid-cols-1 gap-[16px] lg:grid-cols-2">
          {classes.map((cls) => (
            <article
              key={cls.id}
              className="flex flex-col gap-[16px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[25px]"
            >
              <header className="flex flex-col gap-[8px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-[8px] bg-[#eaf0ff] px-[8px] py-[2px] font-mono text-[13px] font-medium text-[#0037b0]">
                    {cls.code}
                  </span>
                  {cls.activeExamCount > 0 ? (
                    <StatusBadge
                      variant="aktif"
                      label={`${cls.activeExamCount} Ujian Aktif`}
                    />
                  ) : (
                    <StatusBadge variant={cls.status} />
                  )}
                </div>
                <h2 className="font-heading text-[18px] font-semibold leading-[24px] text-[#1a1b23]">
                  {cls.name}
                </h2>
                <p className="text-[14px] leading-[20px] text-[#434655]">
                  Pembina: {cls.supervisorName} • {cls.assignedCount} paket soal
                  ditugaskan
                </p>
              </header>

              <div className="flex flex-col gap-[8px]">
                {cls.exams.length > 0 ? (
                  cls.exams.map((exam) => {
                    const isCompleted =
                      exam.attemptStatus === "submitted" ||
                      exam.attemptStatus === "force_finished";
                    const isLive = exam.status === "berlangsung";

                    if (isCompleted && exam.attemptId) {
                      return (
                        <Link
                          key={exam.assignmentId}
                          href={`/riwayat-nilai/${exam.attemptId}`}
                          className="flex items-center justify-between gap-3 rounded-[8px] border border-[#d5ddf0] bg-[#eaf0ff] p-[17px] transition hover:border-[#0037b0]"
                        >
                          <div className="flex flex-col gap-[4px]">
                            <span className="text-[15px] font-semibold leading-[22px] text-[#1a1b23]">
                              {exam.packageTitle}
                            </span>
                            <span className="text-[12px] font-medium tracking-[0.2px] text-[#434655]">
                              {exam.questionCount} soal • Sudah dikerjakan
                            </span>
                          </div>
                          <span className="font-mono text-[13px] font-medium text-[#1a1b23]">
                            Skor: {exam.attemptScore ?? 0}
                          </span>
                        </Link>
                      );
                    }

                    return (
                      <div
                        key={exam.assignmentId}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[#d5ddf0] bg-white p-[17px]"
                      >
                        <div className="flex flex-col gap-[4px]">
                          <span className="text-[15px] font-semibold leading-[22px] text-[#1a1b23]">
                            {exam.packageTitle}
                          </span>
                          <span className="text-[12px] font-medium tracking-[0.2px] text-[#434655]">
                            {exam.questionCount} soal •{" "}
                            {exam.attemptStatus === "in_progress"
                              ? `Sedang mengerjakan • Sisa waktu ${exam.remainingMinutes} menit`
                              : isLive
                                ? `${exam.remainingMinutes} menit efektif (maks. ${exam.durationMinutes} mnt, tutup ${formatTimeWib(exam.endsAt)})`
                                : exam.status === "selesai"
                                  ? `Jadwal berakhir (${formatTimeWib(exam.endsAt)})`
                                  : `${exam.durationMinutes} menit • Dibuka ${formatIndonesianDate(exam.startsAt)}`}
                          </span>
                        </div>
                        {isLive ? (
                          <Link
                            href={
                              exam.attemptStatus === "in_progress"
                                ? `/ujian/${exam.assignmentId}`
                                : `/ujian/${exam.assignmentId}/persiapan`
                            }
                            className="inline-flex items-center justify-center rounded-[8px] bg-[#0037b0] px-[16px] py-[8px] text-[14px] font-medium tracking-[0.1px] text-white transition hover:bg-[#002c8f]"
                          >
                            {exam.attemptStatus === "in_progress"
                              ? "Lanjutkan Ujian"
                              : "Mulai Ujian"}
                          </Link>
                        ) : (
                          <span className="rounded-[8px] bg-[#f4f7ff] px-[12px] py-[7px] text-[12px] font-medium text-[#434655]">
                            {exam.status === "terjadwal"
                              ? "Terjadwal"
                              : "Ditutup"}
                          </span>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <div className="rounded-[8px] border border-dashed border-[#d5ddf0] bg-white p-[16px] text-[13px] text-[#434655]">
                    Belum ada ujian yang ditugaskan admin di kelas ini.
                  </div>
                )}
              </div>
            </article>
          ))}
        </section>
      ) : (
        <div className="flex flex-col items-start gap-3 rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[28px]">
          <h2 className="font-heading text-[18px] font-semibold text-[#1a1b23]">
            Anda belum bergabung ke kelas mana pun
          </h2>
          <p className="text-[14px] text-[#434655]">
            Minta kode kelas dari pembina atau admin, lalu klik tombol Gabung Kelas.
          </p>
          <Link
            href="/gabung-kelas"
            className="inline-flex items-center gap-[8px] rounded-[8px] bg-[#0037b0] px-[16px] py-[10px] text-[14px] font-medium text-white"
          >
            Gabung Kelas Sekarang
          </Link>
        </div>
      )}
    </div>
  );
}
