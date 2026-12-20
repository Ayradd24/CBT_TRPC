"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { FigmaIcon } from "@/components/ui/FigmaIcon";
import { trpc } from "@/lib/trpc";
import { cn, formatCountdown, formatPoints } from "@/lib/utils";

interface StartedSessionData {
  attemptId: number;
  assignmentId: number;
  className: string;
  classCode: string;
  packageTitle: string;
  remainingSeconds: number;
  expiresAt: string;
  questions: {
    id: number;
    number: number;
    type: "multiple_choice" | "true_false" | "short_answer";
    difficulty: "mudah" | "sedang" | "sulit";
    pointsX10: number;
    prompt: string;
    options: { key: string; label: string }[];
  }[];
  savedAnswers: Record<number, string>;
}

export default function RuangUjianPage() {
  const params = useParams<{ assignmentId: string }>();
  const router = useRouter();
  const assignmentId = Number(params.assignmentId);

  const [session, setSession] = useState<StartedSessionData | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "offline">("idle");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmChecked, setConfirmChecked] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const startMutation = trpc.participantExam.startOrResume.useMutation();
  const saveAnswerMutation = trpc.participantExam.saveAnswer.useMutation();
  const submitMutation = trpc.participantExam.submitAttempt.useMutation();
  const autoSubmittedRef = useRef(false);
  const startedRef = useRef(false);

  // Start or resume attempt once on mount
  useEffect(() => {
    if (!Number.isFinite(assignmentId) || startedRef.current) return;
    startedRef.current = true;

    startMutation
      .mutateAsync({ assignmentId })
      .then((res) => {
        if (res.alreadySubmitted) {
          router.replace(`/ujian/${assignmentId}/selesai`);
          return;
        }

        // Merge localStorage backup if offline edits existed
        const merged = { ...res.savedAnswers };
        try {
          const raw = localStorage.getItem(`exam_backup_v1_${res.attemptId}`);
          if (raw) {
            const parsed = JSON.parse(raw) as Record<string, string>;
            for (const [k, v] of Object.entries(parsed)) {
              const qId = Number(k);
              if (Number.isFinite(qId) && v && !merged[qId]) {
                merged[qId] = v;
              }
            }
          }
        } catch {
          // Ignore storage read errors
        }

        setSession(res);
        setAnswers(merged);
        setRemainingSeconds(res.remainingSeconds);
      })
      .catch((err) => {
        setErrorMsg(
          err instanceof Error ? err.message : "Gagal memuat ruang ujian."
        );
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assignmentId]);

  const handleFinalSubmit = useCallback(async () => {
    if (!session || submitMutation.isPending) return;
    const answerList = Object.entries(answers)
      .filter(([, val]) => val.trim().length > 0)
      .map(([qId, val]) => ({
        questionId: Number(qId),
        selectedKey: val,
      }));

    try {
      await submitMutation.mutateAsync({
        attemptId: session.attemptId,
        answers: answerList,
      });
      try {
        localStorage.removeItem(`exam_backup_v1_${session.attemptId}`);
      } catch {
        // Ignore
      }
      router.replace(`/ujian/${assignmentId}/selesai`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal mengumpulkan ujian."
      );
    }
  }, [answers, assignmentId, router, session, submitMutation]);

  // Countdown tick tied to server expiresAt
  useEffect(() => {
    if (!session) return;
    const deadlineMs = new Date(session.expiresAt).getTime();

    const interval = setInterval(() => {
      const secs = Math.max(0, Math.floor((deadlineMs - Date.now()) / 1000));
      setRemainingSeconds(secs);
      if (secs <= 0 && !autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        handleFinalSubmit();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [session, handleFinalSubmit]);

  const persistAnswer = useCallback(
    (questionId: number, selectedKey: string) => {
      if (!session) return;

      setAnswers((prev) => {
        const next = { ...prev, [questionId]: selectedKey };
        try {
          localStorage.setItem(
            `exam_backup_v1_${session.attemptId}`,
            JSON.stringify(next)
          );
        } catch {
          // Ignore storage quota error
        }
        return next;
      });

      setSaveState("saving");
      saveAnswerMutation.mutate(
        {
          attemptId: session.attemptId,
          questionId,
          selectedKey,
        },
        {
          onSuccess: () => setSaveState("saved"),
          onError: () => setSaveState("offline"),
        }
      );
    },
    [saveAnswerMutation, session]
  );

  const totalQuestions = session?.questions.length ?? 0;
  const currentQuestion = session?.questions[currentIdx] ?? null;

  const { answeredCount, unansweredNumbers } = useMemo(() => {
    if (!session) return { answeredCount: 0, unansweredNumbers: [] as number[] };
    const missing: number[] = [];
    let count = 0;
    for (const q of session.questions) {
      const val = answers[q.id]?.trim();
      if (val) {
        count += 1;
      } else {
        missing.push(q.number);
      }
    }
    return { answeredCount: count, unansweredNumbers: missing };
  }, [answers, session]);

  if (errorMsg) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#f4f7ff] p-6">
        <div className="flex max-w-[480px] flex-col gap-4 rounded-[12px] border border-[#d5ddf0] bg-white p-6">
          <h1 className="font-heading text-[20px] font-semibold text-[#991b1b]">
            Tidak Dapat Membuka Ruang Ujian
          </h1>
          <p className="text-[14px] text-[#434655]">{errorMsg}</p>
          <Link
            href="/"
            className="w-fit rounded-[8px] bg-[#0037b0] px-4 py-2 text-[14px] font-medium text-white"
          >
            Kembali ke Kelas Saya
          </Link>
        </div>
      </div>
    );
  }

  if (!session || !currentQuestion) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f7ff] p-6 text-[14px] text-[#434655]">
        Menyiapkan ruang ujian dan soal...
      </div>
    );
  }

  const currentAnswer = answers[currentQuestion.id] ?? "";

  return (
    <div className="flex min-h-screen flex-col bg-white">
      {/* Header Fokus Ujian (Tanpa Sidebar Distraksi) */}
      <header className="sticky top-0 z-20 border-b border-[#d5ddf0] bg-[#f4f7ff] px-4 py-[16px] sm:px-8 lg:px-[60px]">
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-[16px]">
            <Link
              href="/"
              title="Kembali ke Kelas Saya"
              className="flex size-[36px] shrink-0 items-center justify-center rounded-[8px] border border-[#d5ddf0] bg-white transition hover:bg-[#eaf0ff]"
            >
              <FigmaIcon name="arrowBack" size={20} />
            </Link>
            <div className="flex flex-col">
              <h1 className="font-heading text-[18px] font-semibold leading-[24px] text-[#1a1b23]">
                {session.packageTitle}
              </h1>
              <p className="text-[12px] font-medium leading-[16px] tracking-[0.2px] text-[#434655]">
                {session.className} ({session.classCode})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-[12px] sm:gap-[16px]">
            <span className="hidden text-[12px] font-medium text-[#434655] sm:inline">
              {saveState === "saving"
                ? "Menyimpan..."
                : saveState === "saved"
                  ? "Tersimpan otomatis"
                  : saveState === "offline"
                    ? "Tersimpan di perangkat (offline)"
                    : "Autosave aktif"}
            </span>

            <div className="flex items-center gap-[6px] rounded-[8px] border border-[#d5ddf0] bg-[#eaf0ff] px-[14px] py-[6px]">
              <FigmaIcon name="timerClock" size={18} />
              <span
                className={cn(
                  "font-mono text-[13px] font-medium leading-[18px]",
                  remainingSeconds <= 300 ? "text-[#991b1b]" : "text-[#1a1b23]"
                )}
              >
                {formatCountdown(remainingSeconds)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                setConfirmChecked(false);
                setConfirmOpen(true);
              }}
              className="cursor-pointer rounded-[8px] bg-[#0037b0] px-[16px] py-[9px] text-[14px] font-medium tracking-[0.1px] text-white transition hover:bg-[#002c8f]"
            >
              Kumpulkan Ujian
            </button>
          </div>
        </div>
      </header>

      {/* Main: Area Pengerjaan Soal */}
      <main className="mx-auto w-full max-w-[1160px] flex-1 p-4 sm:p-8 lg:px-[60px] lg:py-[32px]">
        <div className="grid grid-cols-1 gap-[24px] lg:grid-cols-12">
          {/* Soal & Jawaban (8 col) */}
          <section className="flex flex-col gap-[24px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[24px] sm:p-[33px] lg:col-span-8">
            <div className="flex items-center justify-between border-b border-[#d5ddf0] pb-[17px]">
              <span className="font-heading text-[15px] font-semibold leading-[22px] text-[#0037b0]">
                Soal No. {currentQuestion.number} dari {totalQuestions}
              </span>
              <span className="text-[12px] font-medium leading-[16px] tracking-[0.2px] text-[#434655]">
                {currentQuestion.type === "multiple_choice"
                  ? "Pilihan Ganda"
                  : currentQuestion.type === "true_false"
                    ? "Benar / Salah"
                    : "Isian Singkat"}{" "}
                • Bobot {formatPoints(currentQuestion.pointsX10)} poin
              </span>
            </div>

            <p className="text-[15px] leading-[24px] text-[#1a1b23]">
              {currentQuestion.prompt}
            </p>

            {currentQuestion.type === "short_answer" ? (
              <div className="flex flex-col gap-[8px]">
                <label
                  htmlFor="shortAnswerInput"
                  className="text-[12px] font-medium text-[#434655]"
                >
                  Ketik Jawaban Singkat Anda:
                </label>
                <input
                  id="shortAnswerInput"
                  type="text"
                  value={currentAnswer}
                  onChange={(e) =>
                    persistAnswer(currentQuestion.id, e.target.value)
                  }
                  placeholder="Tulis jawaban di sini..."
                  className="w-full rounded-[8px] border border-[#d5ddf0] bg-white px-[17px] py-[13px] text-[14px] text-[#1a1b23] outline-none focus:border-[#0037b0]"
                />
              </div>
            ) : (
              <div className="flex flex-col gap-[8px]">
                {currentQuestion.options.map((opt) => {
                  const selected = currentAnswer === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => persistAnswer(currentQuestion.id, opt.key)}
                      className={cn(
                        "flex cursor-pointer items-center gap-[16px] rounded-[8px] border p-[17px] text-left transition",
                        selected
                          ? "border-[#0037b0] bg-[#dce1ff]"
                          : "border-[#d5ddf0] bg-white hover:border-[#0037b0]/50"
                      )}
                    >
                      {selected ? (
                        <span className="flex size-[18px] shrink-0 items-center justify-center rounded-full bg-[#0037b0]">
                          <FigmaIcon name="radioCheck" size={14} />
                        </span>
                      ) : (
                        <span className="size-[16px] shrink-0 rounded-full border border-[#6b7280] bg-white" />
                      )}
                      <span
                        className={cn(
                          "font-mono text-[13px] font-medium",
                          selected ? "text-[#1d2c63]" : "text-[#434655]"
                        )}
                      >
                        {opt.key}.
                      </span>
                      <span
                        className={cn(
                          "text-[14px] leading-[20px]",
                          selected ? "font-medium text-[#1d2c63]" : "text-[#1a1b23]"
                        )}
                      >
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex items-center justify-between border-t border-[#d5ddf0] pt-[17px]">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-[6px] rounded-[8px] border border-[#d5ddf0] bg-[#e2e9fc] px-[17px] py-[10px] text-[14px] font-medium text-[#434655] transition hover:bg-[#dce1ff] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FigmaIcon name="prevArrow" size={18} />
                Sebelumnya
              </button>

              {currentIdx < totalQuestions - 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setCurrentIdx((i) => Math.min(totalQuestions - 1, i + 1))
                  }
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-[6px] rounded-[8px] bg-[#0037b0] px-[16px] py-[10px] text-[14px] font-medium text-white transition hover:bg-[#002c8f]"
                >
                  Soal Berikutnya
                  <FigmaIcon name="nextArrow" size={18} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setConfirmChecked(false);
                    setConfirmOpen(true);
                  }}
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-[6px] rounded-[8px] bg-[#0037b0] px-[16px] py-[10px] text-[14px] font-medium text-white transition hover:bg-[#002c8f]"
                >
                  Selesai &amp; Kumpulkan
                </button>
              )}
            </div>
          </section>

          {/* Aside Navigasi Soal (4 col) */}
          <aside className="flex flex-col gap-[16px] self-start rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[25px] lg:col-span-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-[15px] font-semibold text-[#1a1b23]">
                Navigasi Soal
              </h2>
              <span className="text-[12px] font-medium text-[#434655]">
                {answeredCount}/{totalQuestions} terjawab
              </span>
            </div>

            <div className="grid grid-cols-5 gap-[6px]">
              {session.questions.map((q, idx) => {
                const isCurrent = idx === currentIdx;
                const isAnswered = Boolean(answers[q.id]?.trim());
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={cn(
                      "flex h-[40px] cursor-pointer items-center justify-center rounded-[8px] font-mono text-[13px] font-medium transition",
                      isCurrent
                        ? "bg-[#0037b0] text-white"
                        : isAnswered
                          ? "bg-[#dcfce7] text-[#14532d]"
                          : "border border-[#d5ddf0] bg-white text-[#1a1b23] hover:border-[#0037b0]"
                    )}
                  >
                    {q.number}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-[#d5ddf0] pt-[12px] text-[11px] text-[#434655]">
              <span className="flex items-center gap-1.5">
                <span className="size-3 rounded-[3px] bg-[#0037b0]" /> Sedang dibuka
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-3 rounded-[3px] bg-[#dcfce7] border border-[#15803d]/40" /> Sudah dijawab
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-3 rounded-[3px] border border-[#d5ddf0] bg-white" /> Kosong
              </span>
            </div>
          </aside>
        </div>
      </main>

      <ConfirmDialog
        open={confirmOpen}
        title="Konfirmasi Kumpulkan Ujian"
        description="Setelah dikumpulkan, Anda tidak dapat mengubah jawaban kembali. Periksa ringkasan pengerjaan di bawah ini:"
        confirmLabel="Ya, Kumpulkan Ujian"
        cancelLabel="Kembali Mengerjakan"
        loading={submitMutation.isPending}
        disabledConfirm={!confirmChecked}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleFinalSubmit}
      >
        <div className="grid grid-cols-2 gap-[12px]">
          <div className="flex flex-col gap-[4px] rounded-[10px] bg-[#dcfce7] px-[16px] py-[14px] text-[#14532d]">
            <span className="text-[12px] font-medium">Sudah Terjawab</span>
            <p className="font-heading text-[20px] font-semibold">
              {answeredCount} / {totalQuestions} soal
            </p>
          </div>
          <div className="flex flex-col gap-[4px] rounded-[10px] bg-[#fef3c7] px-[16px] py-[14px] text-[#78350f]">
            <span className="text-[12px] font-medium">Belum Dijawab</span>
            <p className="font-heading text-[20px] font-semibold">
              {unansweredNumbers.length} soal
            </p>
          </div>
        </div>

        {unansweredNumbers.length > 0 ? (
          <div className="flex flex-col gap-[8px] rounded-[10px] border border-[#d5ddf0] bg-[#f4f7ff] px-[14px] py-[12px]">
            <span className="text-[12px] font-medium text-[#434655]">
              Nomor soal yang masih kosong (klik untuk membuka):
            </span>
            <div className="flex flex-wrap gap-[8px]">
              {unansweredNumbers.map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => {
                    setConfirmOpen(false);
                    setCurrentIdx(num - 1);
                  }}
                  className="cursor-pointer rounded-[6px] border border-[#d5ddf0] bg-white px-[10px] py-[4px] font-mono text-[12px] font-medium text-[#1a1b23] hover:border-[#0037b0]"
                >
                  {num}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <label className="flex cursor-pointer items-center gap-[8px] text-[13px] font-medium text-[#1a1b23]">
          <input
            type="checkbox"
            checked={confirmChecked}
            onChange={(e) => setConfirmChecked(e.target.checked)}
            className="size-[16px] accent-[#0037b0]"
          />
          Saya yakin ingin mengumpulkan semua jawaban sekarang.
        </label>
      </ConfirmDialog>
    </div>
  );
}
