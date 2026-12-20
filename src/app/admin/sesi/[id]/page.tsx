"use client";

import { useParams, useRouter } from "next/navigation";
import { Clock, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ExtendTimeDialog } from "@/components/ExtendTimeDialog";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { trpc } from "@/lib/trpc";
import {
  cn,
  formatCountdown,
  formatTimeWib,
} from "@/lib/utils";

export default function PantauSesiPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const assignmentId = Number(params.id);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "semua" | "mengerjakan" | "selesai"
  >("semua");
  const [extendDialogOpen, setExtendDialogOpen] = useState(false);
  const [endDialogOpen, setEndDialogOpen] = useState(false);
  const [nowSec, setNowSec] = useState(() => Math.floor(Date.now() / 1000));

  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.adminDashboard.sessionMonitor.useQuery(
    {
      assignmentId: Number.isFinite(assignmentId) ? assignmentId : 1,
      search,
      statusFilter,
    },
    {
      enabled: Number.isFinite(assignmentId),
      refetchInterval: 10_000,
    }
  );

  useEffect(() => {
    const id = setInterval(() => {
      setNowSec(Math.floor(Date.now() / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const extendMutation = trpc.adminDashboard.extendSession.useMutation({
    onSuccess: async () => {
      setExtendDialogOpen(false);
      await utils.adminDashboard.sessionMonitor.invalidate();
      await utils.adminDashboard.overview.invalidate();
    },
  });

  const endSessionMutation = trpc.adminDashboard.endSession.useMutation({
    onSuccess: async () => {
      setEndDialogOpen(false);
      await utils.adminDashboard.sessionMonitor.invalidate();
      await utils.adminDashboard.overview.invalidate();
    },
  });

  const forceFinishMutation =
    trpc.adminDashboard.forceFinishAttempt.useMutation({
      onSuccess: async () => {
        await utils.adminDashboard.sessionMonitor.invalidate();
      },
    });

  const remainingSeconds =
    data?.assignment.status === "selesai"
      ? 0
      : data?.assignment.endsAt
        ? Math.max(
            0,
            Math.floor(new Date(data.assignment.endsAt).getTime() / 1000) -
              nowSec
          )
        : 0;

  if (isLoading) {
    return (
      <div className="rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-8 text-[14px] text-[#434655]">
        Memuat pantauan sesi ujian...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-8 text-[14px] text-[#991b1b]">
        Sesi ujian tidak ditemukan.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-[24px]">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-[6px]">
          <div className="flex flex-wrap items-center gap-[10px]">
            <h1 className="font-heading text-[24px] font-semibold leading-[30px] text-[#1a1b23]">
              {data.classInfo?.name}
            </h1>
            <span className="rounded-[8px] bg-[#eaf0ff] px-[8px] py-[3px] font-mono text-[13px] font-medium text-[#0037b0]">
              {data.classInfo?.code}
            </span>
            <StatusBadge variant={data.assignment.status} />
          </div>
          <p className="text-[14px] text-[#434655]">
            {data.packageInfo?.title} • {data.totalQuestions} butir soal • Jadwal{" "}
            {formatTimeWib(data.assignment.startsAt)} –{" "}
            {formatTimeWib(data.assignment.endsAt)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-[10px]">
          <button
            type="button"
            disabled={
              extendMutation.isPending || data.assignment.status === "selesai"
            }
            onClick={() => setExtendDialogOpen(true)}
            className="inline-flex cursor-pointer items-center gap-[8px] rounded-[8px] border border-[#d5ddf0] bg-[#f4f7ff] px-[16px] py-[10px] text-[14px] font-medium text-[#1a1b23] transition hover:bg-[#eaf0ff] disabled:opacity-50"
          >
            <Clock className="size-[16px]" />
            Perpanjang Waktu
          </button>
          <button
            type="button"
            disabled={data.assignment.status === "selesai"}
            onClick={() => setEndDialogOpen(true)}
            className="inline-flex cursor-pointer items-center gap-[8px] rounded-[8px] border border-[#fca5a5] bg-[#fee2e2] px-[16px] py-[10px] text-[14px] font-medium text-[#991b1b] transition hover:bg-[#fecaca] disabled:opacity-50"
          >
            <XCircle className="size-[16px]" />
            Akhiri Sesi
          </button>
        </div>
      </div>

      {/* Statistik Sesi */}
      <section className="grid grid-cols-1 gap-[16px] md:grid-cols-3">
        <div className="flex flex-col gap-[8px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[20px]">
          <span className="text-[12px] font-medium text-[#434655]">
            Peserta Aktif
          </span>
          <p className="font-heading text-[26px] font-semibold text-[#1a1b23]">
            {data.summary.activeOrJoinedCount} / {data.summary.totalMembers}
          </p>
          <span className="text-[12px] font-medium text-[#434655]">
            Peserta kelas bergabung pada sesi ini
          </span>
        </div>

        <div className="flex flex-col gap-[8px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[20px]">
          <span className="text-[12px] font-medium text-[#434655]">
            Sisa Waktu Sesi
          </span>
          <p className="font-mono text-[26px] font-semibold text-[#1a1b23]">
            {formatCountdown(remainingSeconds)}
          </p>
          <span className="text-[12px] font-medium text-[#434655]">
            Berakhir otomatis pukul {formatTimeWib(data.assignment.endsAt)}
          </span>
        </div>

        <div className="flex flex-col gap-[8px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[20px]">
          <span className="text-[12px] font-medium text-[#434655]">
            Sudah Mengumpulkan
          </span>
          <p className="font-heading text-[26px] font-semibold text-[#1a1b23]">
            {data.summary.submittedCount} peserta
          </p>
          <span className="text-[12px] font-medium text-[#434655]">
            {data.summary.inProgressCount} peserta sedang mengerjakan
          </span>
        </div>
      </section>

      {/* Progres Peserta Real-Time */}
      <section className="flex flex-col gap-[14px]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-[20px] font-semibold text-[#1a1b23]">
            Progres Peserta Real-Time
          </h2>
          <div className="flex flex-wrap items-center gap-[10px]">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama peserta..."
              className="h-[36px] w-[220px] rounded-[8px] border border-[#d5ddf0] bg-white px-[12px] text-[13px] text-[#1a1b23] outline-none focus:border-[#0037b0]"
            />
            <div className="inline-flex rounded-[8px] border border-[#d5ddf0] bg-[#f4f7ff] p-[4px]">
              {(
                [
                  { id: "semua", label: "Semua" },
                  { id: "mengerjakan", label: "Mengerjakan" },
                  { id: "selesai", label: "Selesai" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={cn(
                    "cursor-pointer rounded-[6px] px-[10px] py-[5px] text-[12px] font-medium",
                    statusFilter === tab.id
                      ? "border border-[#d5ddf0] bg-white text-[#1a1b23]"
                      : "text-[#434655] hover:text-[#1a1b23]"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto rounded-[12px] border border-[#d5ddf0] bg-white">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#d5ddf0] bg-[#eaf0ff]">
                <th className="px-[16px] py-[12px] text-[12px] font-medium text-[#434655]">
                  Nama Peserta
                </th>
                <th className="px-[16px] py-[12px] text-[12px] font-medium text-[#434655]">
                  Progres Pengerjaan
                </th>
                <th className="px-[16px] py-[12px] text-[12px] font-medium text-[#434655]">
                  Waktu Mulai
                </th>
                <th className="px-[16px] py-[12px] text-[12px] font-medium text-[#434655]">
                  Status
                </th>
                <th className="px-[16px] py-[12px] text-[12px] font-medium text-[#434655]">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#d5ddf0]">
              {data.participants.map((p) => (
                <tr key={p.userId}>
                  <td className="px-[16px] py-[14px] text-[14px] font-semibold text-[#1a1b23]">
                    {p.name}
                  </td>
                  <td className="px-[16px] py-[14px]">
                    <div className="flex flex-col gap-[5px]">
                      <span className="text-[13px] font-medium text-[#1a1b23]">
                        {p.answeredCount} / {p.totalQuestions} soal (
                        {p.progressPercent}%)
                      </span>
                      <div className="h-[6px] w-[190px] overflow-hidden rounded-full bg-[#e2e9fc]">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all",
                            p.state === "selesai"
                              ? "bg-[#15803d]"
                              : "bg-[#0037b0]"
                          )}
                          style={{ width: `${p.progressPercent}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="px-[16px] py-[14px] font-mono text-[13px] text-[#434655]">
                    {p.startedAt ? formatTimeWib(p.startedAt) : "Belum masuk"}
                  </td>
                  <td className="px-[16px] py-[14px]">
                    {p.state === "mengerjakan" ? (
                      <StatusBadge variant="mengerjakan" />
                    ) : p.state === "selesai" ? (
                      <StatusBadge variant="selesai" />
                    ) : (
                      <StatusBadge variant="terjadwal" label="Belum Mulai" />
                    )}
                  </td>
                  <td className="px-[16px] py-[14px]">
                    {p.state === "mengerjakan" && p.attemptId ? (
                      <button
                        type="button"
                        disabled={forceFinishMutation.isPending}
                        onClick={() =>
                          forceFinishMutation.mutate({
                            attemptId: p.attemptId!,
                          })
                        }
                        className="cursor-pointer text-[13px] font-medium text-[#0037b0] hover:underline"
                      >
                        Selesaikan Paksa
                      </button>
                    ) : p.state === "selesai" && p.attemptId ? (
                      <button
                        type="button"
                        onClick={() =>
                          router.push(`/admin/hasil/${p.attemptId}`)
                        }
                        className="cursor-pointer text-[13px] font-medium text-[#0037b0] hover:underline"
                      >
                        Lihat Hasil ({p.score ?? 0})
                      </button>
                    ) : (
                      <span className="text-[13px] text-[#434655]">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <ExtendTimeDialog
        open={extendDialogOpen}
        title="Perpanjang Waktu Sesi Ujian"
        description={`Tambahkan durasi waktu untuk sesi "${data.packageInfo?.title ?? "-"}" (${data.classInfo?.name ?? "-"}) beserta seluruh peserta yang sedang mengerjakan.`}
        defaultMinutes={15}
        maxMinutes={240}
        loading={extendMutation.isPending}
        onCancel={() => setExtendDialogOpen(false)}
        onConfirm={(extraMinutes) =>
          extendMutation.mutate({
            assignmentId: data.assignment.id,
            extraMinutes,
          })
        }
      />

      <ConfirmDialog
        open={endDialogOpen}
        title="Akhiri Sesi Ujian Sekarang?"
        description="Semua peserta yang masih mengerjakan akan dikumpulkan secara otomatis dan sesi ini ditutup."
        confirmLabel="Ya, Akhiri Sesi"
        tone="danger"
        loading={endSessionMutation.isPending}
        onCancel={() => setEndDialogOpen(false)}
        onConfirm={() =>
          endSessionMutation.mutate({ assignmentId: data.assignment.id })
        }
      />
    </div>
  );
}
