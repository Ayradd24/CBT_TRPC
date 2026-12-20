"use client";

import {
  Activity,
  CheckCircle2,
  Clock,
  Power,
  RotateCcw,
  Search,
  Timer,
} from "lucide-react";
import { useDeferredValue, useState } from "react";
import { ExtendTimeDialog } from "@/components/ExtendTimeDialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";

type ExtendTarget =
  | { kind: "session"; assignmentId: number; title: string }
  | { kind: "participant"; attemptId: number; name: string; username: string };

type ParticipantActionTarget = {
  type: "force_finish" | "reset";
  attemptId: number;
  name: string;
  username: string;
};

type SessionActionTarget = {
  type: "end_session";
  assignmentId: number;
  title: string;
};

const ATTEMPT_BADGE: Record<
  "not_started" | "in_progress" | "submitted" | "force_finished",
  { label: string; className: string }
> = {
  not_started: {
    label: "Belum Mulai",
    className: "bg-[#f4f7ff] text-[#434655]",
  },
  in_progress: {
    label: "Mengerjakan",
    className: "bg-[#dcfce7] text-[#14532d]",
  },
  submitted: {
    label: "Selesai",
    className: "bg-[#e2e9fc] text-[#1d2c63]",
  },
  force_finished: {
    label: "Dikumpulkan Paksa",
    className: "bg-[#fef3c7] text-[#78350f]",
  },
};

function formatTimeId(value: Date | string | null): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export default function SuperAdminSesiUjianPage() {
  const utils = trpc.useUtils();
  const [manualSelectedId, setManualSelectedId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);

  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [extendTarget, setExtendTarget] = useState<ExtendTarget | null>(null);
  const [participantAction, setParticipantAction] =
    useState<ParticipantActionTarget | null>(null);
  const [sessionAction, setSessionAction] =
    useState<SessionActionTarget | null>(null);

  const { data: monitoringData, isLoading: loadingSessions } =
    trpc.superAdmin.listExamMonitoring.useQuery();

  const sessions = monitoringData?.sessions ?? [];
  const selectedAssignmentId =
    manualSelectedId ?? sessions[0]?.assignmentId ?? null;

  const { data: detailData, isLoading: loadingDetail } =
    trpc.superAdmin.getSessionMonitorDetail.useQuery(
      {
        assignmentId: selectedAssignmentId ?? 0,
        search: deferredSearch,
      },
      {
        enabled: Boolean(selectedAssignmentId),
      }
    );

  const refreshAll = async () => {
    await Promise.all([
      utils.superAdmin.listExamMonitoring.invalidate(),
      utils.superAdmin.getSessionMonitorDetail.invalidate(),
      utils.superAdmin.dashboardOverview.invalidate(),
      utils.superAdmin.listAuditLogs.invalidate(),
    ]);
  };

  const extendParticipantMutation =
    trpc.superAdmin.extendAttemptTime.useMutation({
      onSuccess: async (_res, variables) => {
        setExtendTarget(null);
        setBanner({
          type: "success",
          text: `Waktu pengerjaan peserta berhasil ditambah +${variables.extraMinutes} menit.`,
        });
        await refreshAll();
      },
      onError: (err) => {
        setExtendTarget(null);
        setBanner({ type: "error", text: err.message });
      },
    });

  const forceFinishMutation = trpc.superAdmin.forceFinishAttempt.useMutation({
    onSuccess: async () => {
      const targetName = participantAction?.username ?? "peserta";
      setParticipantAction(null);
      setBanner({
        type: "success",
        text: `Ujian @${targetName} berhasil dikumpulkan paksa dan dinilai.`,
      });
      await refreshAll();
    },
    onError: (err) => {
      setParticipantAction(null);
      setBanner({ type: "error", text: err.message });
    },
  });

  const resetAttemptMutation =
    trpc.superAdmin.resetParticipantAttempt.useMutation({
      onSuccess: async () => {
        const targetName = participantAction?.username ?? "peserta";
        setParticipantAction(null);
        setBanner({
          type: "success",
          text: `Riwayat ujian @${targetName} telah direset. Peserta kini dapat mengerjakan ulang dari awal.`,
        });
        await refreshAll();
      },
      onError: (err) => {
        setParticipantAction(null);
        setBanner({ type: "error", text: err.message });
      },
    });

  const extendSessionMutation = trpc.adminDashboard.extendSession.useMutation({
    onSuccess: async (_res, variables) => {
      setExtendTarget(null);
      setBanner({
        type: "success",
        text: `Waktu seluruh sesi ujian berhasil diperpanjang +${variables.extraMinutes} menit.`,
      });
      await refreshAll();
    },
    onError: (err) => {
      setExtendTarget(null);
      setBanner({ type: "error", text: err.message });
    },
  });

  const endSessionMutation = trpc.adminDashboard.endSession.useMutation({
    onSuccess: async () => {
      setSessionAction(null);
      setBanner({
        type: "success",
        text: "Sesi ujian berhasil ditutup paksa dan seluruh jawaban dinilai.",
      });
      await refreshAll();
    },
    onError: (err) => {
      setSessionAction(null);
      setBanner({ type: "error", text: err.message });
    },
  });

  const activeSession = sessions.find(
    (s) => s.assignmentId === selectedAssignmentId
  );

  return (
    <div className="flex flex-col gap-[24px]">
      <div>
        <h1 className="font-heading text-[28px] font-semibold leading-[34px] text-[#1a1b23]">
          Kontrol Darurat Sesi &amp; Reset Ujian
        </h1>
        <p className="mt-1 text-[14px] text-[#434655]">
          Pantau seluruh kelas ujian, tambah waktu pengerjaan bila peserta
          terkendala teknis, kumpulkan paksa, atau reset attempt untuk ujian
          ulang.
        </p>
      </div>

      {banner ? (
        <Alert
          variant={banner.type === "error" ? "destructive" : "default"}
          className={
            banner.type === "error"
              ? "rounded-[10px] border-[#fecaca] bg-[#fee2e2] px-[16px] py-[12px] text-[#991b1b]"
              : "rounded-[10px] border-[#bbf7d0] bg-[#dcfce7] px-[16px] py-[12px] text-[#14532d]"
          }
        >
          <AlertDescription
            className={cn(
              "flex items-center justify-between gap-2 text-[13px] font-medium",
              banner.type === "error" ? "text-[#991b1b]" : "text-[#14532d]"
            )}
          >
            <span>{banner.text}</span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="text-[12px] underline opacity-80 hover:opacity-100"
            >
              Tutup
            </button>
          </AlertDescription>
        </Alert>
      ) : null}

      {/* Daftar Sesi Lintas Kelas */}
      <div className="flex flex-col gap-[10px]">
        <h2 className="font-heading text-[16px] font-semibold text-[#1a1b23]">
          Pilih Sesi Ujian ({sessions.length})
        </h2>
        {loadingSessions ? (
          <Card className="rounded-[12px] border-[#d5ddf0] bg-white p-[24px] text-center text-[13px] text-[#434655] shadow-none">
            Memuat daftar sesi ujian...
          </Card>
        ) : sessions.length === 0 ? (
          <Card className="rounded-[12px] border-[#d5ddf0] bg-white p-[24px] text-center text-[13px] text-[#434655] shadow-none">
            Belum ada penugasan sesi ujian di sistem.
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-[12px] md:grid-cols-2 xl:grid-cols-3">
            {sessions.map((s) => {
              const selected = s.assignmentId === selectedAssignmentId;
              return (
                <button
                  key={s.assignmentId}
                  type="button"
                  onClick={() => setManualSelectedId(s.assignmentId)}
                  className={cn(
                    "flex cursor-pointer flex-col gap-[10px] rounded-[12px] border p-[16px] text-left transition",
                    selected
                      ? "border-[#0037b0] bg-[#f4f7ff] ring-1 ring-[#0037b0]"
                      : "border-[#d5ddf0] bg-white hover:border-[#0037b0]/60"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-heading text-[15px] font-semibold text-[#1a1b23]">
                        {s.packageTitle}
                      </p>
                      <p className="truncate text-[12px] text-[#434655]">
                        {s.className} ({s.classCode})
                      </p>
                    </div>
                    <StatusBadge variant={s.status} />
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#434655]">
                    <span>{s.totalMembers} anggota</span>
                    <span>•</span>
                    <span className="font-medium text-[#15803d]">
                      {s.inProgressCount} mengerjakan
                    </span>
                    <span>•</span>
                    <span>
                      {s.submittedCount + s.forceFinishedCount} selesai
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Kontrol Sesi & Tabel Peserta Terpilih */}
      {activeSession ? (
        <Card className="flex-col gap-[18px] rounded-[12px] border-[#d5ddf0] bg-white p-[20px] shadow-none">
          <div className="flex flex-col justify-between gap-[14px] border-b border-[#eaf0ff] pb-[16px] lg:flex-row lg:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-[8px]">
                <Activity className="size-4 text-[#0037b0]" />
                <h2 className="font-heading text-[18px] font-semibold text-[#1a1b23]">
                  {activeSession.packageTitle}
                </h2>
                <StatusBadge variant={activeSession.status} />
              </div>
              <p className="mt-1 text-[13px] text-[#434655]">
                {activeSession.className} • Batas sesi:{" "}
                {formatTimeId(activeSession.endsAt)} ({activeSession.durationMinutes}{" "}
                menit)
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-[8px]">
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  setExtendTarget({
                    kind: "session",
                    assignmentId: activeSession.assignmentId,
                    title: activeSession.packageTitle,
                  })
                }
                className="h-[38px] cursor-pointer rounded-[8px] border-[#d5ddf0] bg-[#f4f7ff] px-[14px] text-[13px] font-medium text-[#0037b0] shadow-none hover:bg-[#eaf0ff]"
              >
                <Timer className="size-4" />
                Perpanjang Waktu Sesi
              </Button>

              {activeSession.status !== "selesai" ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    setSessionAction({
                      type: "end_session",
                      assignmentId: activeSession.assignmentId,
                      title: activeSession.packageTitle,
                    })
                  }
                  className="h-[38px] cursor-pointer rounded-[8px] border-[#fecaca] bg-[#fee2e2] px-[14px] text-[13px] font-medium text-[#991b1b] shadow-none hover:bg-[#fecaca]"
                >
                  <Power className="size-4" />
                  Tutup Sesi Paksa
                </Button>
              ) : null}
            </div>
          </div>

          <div className="flex flex-col justify-between gap-[10px] sm:flex-row sm:items-center">
            <p className="text-[13px] font-medium text-[#1a1b23]">
              Daftar Peserta Kelas ({detailData?.participants.length ?? 0})
            </p>
            <div className="relative w-full sm:max-w-[280px]">
              <Search className="pointer-events-none absolute left-[12px] top-1/2 size-4 -translate-y-1/2 text-[#434655]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari peserta..."
                className="h-[38px] rounded-[8px] border-[#d5ddf0] bg-[#f4f7ff] pl-[36px] pr-[12px] text-[13px] text-[#1a1b23] shadow-none focus-visible:border-[#0037b0] focus-visible:bg-white focus-visible:ring-[#0037b0]/20"
              />
            </div>
          </div>

          <div className="overflow-x-auto rounded-[10px] border border-[#d5ddf0]">
            <table className="w-full min-w-[820px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#d5ddf0] bg-[#f4f7ff] text-[11px] font-semibold uppercase tracking-[0.4px] text-[#434655]">
                  <th className="px-[16px] py-[12px]">Peserta</th>
                  <th className="px-[12px] py-[12px]">Status Pengerjaan</th>
                  <th className="px-[12px] py-[12px]">Terjawab / Skor</th>
                  <th className="px-[12px] py-[12px]">Batas Waktu</th>
                  <th className="px-[16px] py-[12px] text-right">
                    Kontrol Darurat
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eaf0ff]">
                {loadingDetail ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-[16px] py-[32px] text-center text-[#434655]"
                    >
                      Memuat daftar peserta sesi...
                    </td>
                  </tr>
                ) : (detailData?.participants.length ?? 0) === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-[16px] py-[32px] text-center text-[#434655]"
                    >
                      Tidak ada peserta pada kelas ini atau tidak cocok dengan
                      pencarian.
                    </td>
                  </tr>
                ) : (
                  detailData?.participants.map((p) => {
                    const badge = ATTEMPT_BADGE[p.attemptStatus];
                    return (
                      <tr key={p.userId} className="hover:bg-[#f9fbff]">
                        <td className="px-[16px] py-[12px]">
                          <p className="font-medium text-[#1a1b23]">{p.name}</p>
                          <p className="font-mono text-[11px] text-[#0037b0]">
                            @{p.username}
                            {!p.userIsActive ? " • (Nonaktif)" : ""}
                          </p>
                        </td>

                        <td className="px-[12px] py-[12px]">
                          <span
                            className={cn(
                              "inline-flex rounded-full px-[10px] py-[2px] text-[11px] font-medium",
                              badge.className
                            )}
                          >
                            {badge.label}
                          </span>
                          {p.tabSwitchCount > 0 ? (
                            <p className="mt-1 text-[11px] text-[#78350f]">
                              Pindah tab: {p.tabSwitchCount}x
                            </p>
                          ) : null}
                        </td>

                        <td className="px-[12px] py-[12px] text-[#1a1b23]">
                          {p.attemptId ? (
                            <>
                              <span>{p.answeredCount} dijawab</span>
                              {p.score !== null ? (
                                <span className="ml-2 font-semibold text-[#0037b0]">
                                  • Nilai {p.score}
                                </span>
                              ) : null}
                            </>
                          ) : (
                            "—"
                          )}
                        </td>

                        <td className="px-[12px] py-[12px] text-[#434655]">
                          {formatTimeId(p.expiresAt)}
                        </td>

                        <td className="px-[16px] py-[12px]">
                          {p.attemptId ? (
                            <div className="flex items-center justify-end gap-[6px]">
                              {p.attemptStatus === "in_progress" ? (
                                <>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={extendParticipantMutation.isPending}
                                    onClick={() =>
                                      setExtendTarget({
                                        kind: "participant",
                                        attemptId: p.attemptId!,
                                        name: p.name,
                                        username: p.username,
                                      })
                                    }
                                    className="h-[32px] cursor-pointer rounded-[8px] border-[#d5ddf0] bg-[#f4f7ff] px-[10px] text-[12px] font-medium text-[#0037b0] shadow-none hover:bg-[#eaf0ff]"
                                  >
                                    <Clock className="size-3.5" />
                                    Perpanjang
                                  </Button>

                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                      setParticipantAction({
                                        type: "force_finish",
                                        attemptId: p.attemptId!,
                                        name: p.name,
                                        username: p.username,
                                      })
                                    }
                                    className="h-[32px] cursor-pointer rounded-[8px] border-[#fde68a] bg-[#fef3c7] px-[10px] text-[12px] font-medium text-[#78350f] shadow-none hover:bg-[#fde68a]"
                                  >
                                    <CheckCircle2 className="size-3.5" />
                                    Kumpulkan
                                  </Button>
                                </>
                              ) : null}

                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  setParticipantAction({
                                    type: "reset",
                                    attemptId: p.attemptId!,
                                    name: p.name,
                                    username: p.username,
                                  })
                                }
                                className="h-[32px] cursor-pointer rounded-[8px] border-[#fecaca] bg-[#fee2e2] px-[10px] text-[12px] font-medium text-[#991b1b] shadow-none hover:bg-[#fecaca]"
                              >
                                <RotateCcw className="size-3.5" />
                                Reset Ujian
                              </Button>
                            </div>
                          ) : (
                            <p className="text-right text-[12px] text-[#434655]">
                              Belum ada attempt
                            </p>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      <ConfirmDialog
        open={Boolean(participantAction)}
        title={
          participantAction?.type === "reset"
            ? "Reset Pengerjaan Ujian Peserta?"
            : "Kumpulkan Paksa Ujian Peserta?"
        }
        description={
          participantAction
            ? participantAction.type === "reset"
              ? `Semua jawaban dan skor ${participantAction.name} (@${participantAction.username}) pada sesi ini akan dihapus sehingga peserta dapat mengulang ujian dari awal.`
              : `Ujian ${participantAction.name} (@${participantAction.username}) akan langsung diakhiri dan dinilai berdasarkan jawaban tersimpan.`
            : undefined
        }
        confirmLabel={
          participantAction?.type === "reset"
            ? "Ya, Reset Ujian"
            : "Ya, Kumpulkan Paksa"
        }
        cancelLabel="Batal"
        tone="danger"
        loading={
          forceFinishMutation.isPending || resetAttemptMutation.isPending
        }
        onCancel={() => setParticipantAction(null)}
        onConfirm={() => {
          if (!participantAction) return;
          if (participantAction.type === "reset") {
            resetAttemptMutation.mutate({
              attemptId: participantAction.attemptId,
            });
          } else {
            forceFinishMutation.mutate({
              attemptId: participantAction.attemptId,
            });
          }
        }}
      />

      <ExtendTimeDialog
        open={Boolean(extendTarget)}
        title={
          extendTarget?.kind === "participant"
            ? "Perpanjang Waktu Peserta"
            : "Perpanjang Waktu Seluruh Sesi"
        }
        description={
          extendTarget?.kind === "participant"
            ? `Tambahkan waktu kustom (menit) untuk ${extendTarget.name} (@${extendTarget.username}).`
            : extendTarget
              ? `Tambahkan durasi waktu untuk sesi "${extendTarget.title}" dan seluruh peserta yang sedang mengerjakan.`
              : undefined
        }
        defaultMinutes={15}
        maxMinutes={extendTarget?.kind === "participant" ? 180 : 240}
        loading={
          extendSessionMutation.isPending || extendParticipantMutation.isPending
        }
        onCancel={() => setExtendTarget(null)}
        onConfirm={(extraMinutes) => {
          if (!extendTarget) return;
          if (extendTarget.kind === "participant") {
            extendParticipantMutation.mutate({
              attemptId: extendTarget.attemptId,
              extraMinutes,
            });
          } else {
            extendSessionMutation.mutate({
              assignmentId: extendTarget.assignmentId,
              extraMinutes,
            });
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(sessionAction)}
        title="Tutup Paksa Seluruh Sesi Ujian?"
        description={
          sessionAction
            ? `Sesi "${sessionAction.title}" akan ditutup sekarang dan semua peserta yang masih mengerjakan akan dikumpulkan otomatis.`
            : undefined
        }
        confirmLabel="Ya, Tutup Sesi"
        cancelLabel="Batal"
        tone="danger"
        loading={endSessionMutation.isPending}
        onCancel={() => setSessionAction(null)}
        onConfirm={() => {
          if (sessionAction) {
            endSessionMutation.mutate({
              assignmentId: sessionAction.assignmentId,
            });
          }
        }}
      />
    </div>
  );
}
