"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { DateTime24Input } from "@/components/DateTime24Input";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { trpc } from "@/lib/trpc";
import { assignPackageSchema } from "@/lib/validators";

type AssignValues = z.input<typeof assignPackageSchema>;

function toLocalDateTimeInput(date: Date): string {
  const tzOffset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - tzOffset).toISOString().slice(0, 16);
}

export default function TugaskanPaketSoalPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const utils = trpc.useUtils();
  const classId = Number(params.id);

  const { data, isLoading } = trpc.adminClass.getAssignFormContext.useQuery(
    { classId: Number.isFinite(classId) ? classId : 1 },
    { enabled: Number.isFinite(classId) }
  );

  const now = new Date();
  const twoHoursLater = new Date(now.getTime() + 2 * 60 * 60 * 1000);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<AssignValues>({
    resolver: zodResolver(assignPackageSchema),
    defaultValues: {
      classId: Number.isFinite(classId) ? classId : 1,
      packageId: 1,
      startsAt: toLocalDateTimeInput(now),
      endsAt: toLocalDateTimeInput(twoHoursLater),
      durationMinutes: 90,
      passingScore: 75,
      shuffleQuestions: true,
      shuffleOptions: true,
      showScoreImmediately: false,
    },
  });

  useEffect(() => {
    if (data?.packages && data.packages.length > 0) {
      const first = data.packages[0];
      setValue("packageId", first.id);
      setValue("durationMinutes", first.defaultDurationMinutes);
      setValue("passingScore", first.passingScore);
    }
  }, [data, setValue]);

  const selectedPkgId = useWatch({ control, name: "packageId" });
  useEffect(() => {
    const pkg = data?.packages.find((p) => p.id === Number(selectedPkgId));
    if (pkg) {
      setValue("durationMinutes", pkg.defaultDurationMinutes);
      setValue("passingScore", pkg.passingScore);
    }
  }, [selectedPkgId, data?.packages, setValue]);

  const assignMutation = trpc.adminClass.assignPackage.useMutation({
    onSuccess: async () => {
      await Promise.all([
        utils.adminClass.list.invalidate(),
        utils.adminDashboard.overview.invalidate(),
      ]);
      router.push(`/admin/kelas?selected=${classId}`);
    },
  });

  const onSubmit = (values: AssignValues) => {
    assignMutation.mutate({
      ...values,
      classId,
      packageId: Number(values.packageId),
      durationMinutes: Number(values.durationMinutes),
      passingScore: Number(values.passingScore),
    });
  };

  if (isLoading) {
    return (
      <div className="rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-8 text-[14px] text-[#434655]">
        Memuat konfigurasi penugasan...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-8 text-[14px] text-[#991b1b]">
        Kelas tidak ditemukan.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-[24px]">
      <div className="flex flex-col gap-[4px]">
        <h1 className="font-heading text-[28px] font-semibold leading-[34px] text-[#1a1b23]">
          Tugaskan Paket Soal ke Kelas
        </h1>
        <p className="text-[14px] text-[#434655]">
          Atur jadwal pelaksanaan, batas ketuntasan, dan pengacakan soal untuk kelas{" "}
          {data.classInfo.name}.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-[24px] lg:grid-cols-12">
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col gap-[18px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[24px] lg:col-span-8"
        >
          <h2 className="font-heading text-[18px] font-semibold text-[#1a1b23]">
            Konfigurasi Penugasan Ujian
          </h2>

          {assignMutation.error ? (
            <div className="rounded-[8px] border border-[#fca5a5] bg-[#fee2e2] px-[12px] py-[10px] text-[13px] text-[#991b1b]">
              {assignMutation.error.message}
            </div>
          ) : null}

          <div className="flex flex-col gap-[6px]">
            <label
              htmlFor="packageId"
              className="text-[12px] font-medium text-[#1a1b23]"
            >
              Pilih Paket Soal dari Bank Soal *
            </label>
            <select
              id="packageId"
              {...register("packageId", { valueAsNumber: true })}
              className="w-full rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[10px] text-[14px] text-[#1a1b23] outline-none focus:border-[#0037b0]"
            >
              {data.packages.map((pkg) => (
                <option key={pkg.id} value={pkg.id}>
                  {pkg.title} ({pkg.questionCount} soal • {pkg.subject})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-[14px] sm:grid-cols-2">
            <div className="flex flex-col gap-[6px]">
              <label
                htmlFor="startsAt"
                className="text-[12px] font-medium text-[#1a1b23]"
              >
                Waktu Mulai Dibuka *
              </label>
              <Controller
                control={control}
                name="startsAt"
                render={({ field }) => (
                  <DateTime24Input
                    id="startsAt"
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
              {errors.startsAt ? (
                <span className="text-[12px] text-[#dc2626]">
                  {errors.startsAt.message}
                </span>
              ) : null}
            </div>

            <div className="flex flex-col gap-[6px]">
              <label
                htmlFor="endsAt"
                className="text-[12px] font-medium text-[#1a1b23]"
              >
                Batas Akhir Pengumpulan *
              </label>
              <Controller
                control={control}
                name="endsAt"
                render={({ field }) => (
                  <DateTime24Input
                    id="endsAt"
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
              {errors.endsAt ? (
                <span className="text-[12px] text-[#dc2626]">
                  {errors.endsAt.message}
                </span>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-[14px] sm:grid-cols-2">
            <div className="flex flex-col gap-[6px]">
              <label
                htmlFor="durationMinutes"
                className="text-[12px] font-medium text-[#1a1b23]"
              >
                Durasi Pengerjaan (Menit)
              </label>
              <input
                id="durationMinutes"
                type="number"
                min={5}
                max={360}
                {...register("durationMinutes", { valueAsNumber: true })}
                className="w-full rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[10px] text-[14px] text-[#1a1b23] outline-none focus:border-[#0037b0]"
              />
              <span className="text-[11px] text-[#434655]">
                Dihitung sejak peserta mulai, dan dibatasi jam akhir pengumpulan jika sisa jadwal lebih singkat.
              </span>
            </div>

            <div className="flex flex-col gap-[6px]">
              <label
                htmlFor="passingScore"
                className="text-[12px] font-medium text-[#1a1b23]"
              >
                Nilai Batas Tuntas (KKM)
              </label>
              <input
                id="passingScore"
                type="number"
                min={0}
                max={100}
                {...register("passingScore", { valueAsNumber: true })}
                className="w-full rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[10px] text-[14px] text-[#1a1b23] outline-none focus:border-[#0037b0]"
              />
            </div>
          </div>

          <div className="flex flex-col gap-[10px]">
            <span className="text-[12px] font-medium text-[#1a1b23]">
              Aturan Pengerjaan Peserta
            </span>

            <label className="flex cursor-pointer items-center gap-[10px] rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[12px] text-[14px] text-[#1a1b23] transition-colors has-[:checked]:border-[#0037b0]">
              <input
                type="checkbox"
                {...register("shuffleQuestions")}
                className="size-[16px] accent-[#0037b0]"
              />
              Acak urutan nomor soal untuk setiap peserta
            </label>

            <label className="flex cursor-pointer items-center gap-[10px] rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[12px] text-[14px] text-[#1a1b23] transition-colors has-[:checked]:border-[#0037b0]">
              <input
                type="checkbox"
                {...register("shuffleOptions")}
                className="size-[16px] accent-[#0037b0]"
              />
              Acak urutan opsi jawaban (A–D)
            </label>

            <label className="flex cursor-pointer items-center gap-[10px] rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[12px] text-[14px] text-[#1a1b23] transition-colors has-[:checked]:border-[#0037b0]">
              <input
                type="checkbox"
                {...register("showScoreImmediately")}
                className="size-[16px] accent-[#0037b0]"
              />
              Tampilkan skor akhir langsung setelah peserta mengumpulkan
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#d5ddf0] pt-[16px]">
            <span className="text-[12px] text-[#434655]">
              Akan muncul otomatis di Portal Peserta.
            </span>
            <div className="flex items-center gap-[10px]">
              <Link
                href={`/admin/kelas?selected=${data.classInfo.id}`}
                className="rounded-[8px] border border-[#d5ddf0] bg-white px-[16px] py-[10px] text-[14px] font-medium text-[#1a1b23] hover:bg-[#eaf0ff]"
              >
                Batal
              </Link>
              <button
                type="submit"
                disabled={assignMutation.isPending}
                className="cursor-pointer rounded-[8px] bg-[#0037b0] px-[16px] py-[10px] text-[14px] font-medium text-white hover:bg-[#002c8f] disabled:opacity-60"
              >
                {assignMutation.isPending
                  ? "Menugaskan..."
                  : "Tugaskan Paket ke Kelas"}
              </button>
            </div>
          </div>
        </form>

        <aside className="flex flex-col gap-[16px] self-start rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[20px] lg:col-span-4">
          <h2 className="font-heading text-[16px] font-semibold text-[#1a1b23]">
            Ringkasan Target Kelas
          </h2>
          <div className="flex flex-col gap-[8px] rounded-[8px] border border-[#d5ddf0] bg-white p-[16px]">
            <span className="w-fit rounded-[8px] bg-[#eaf0ff] px-[8px] py-[2px] font-mono text-[13px] font-medium text-[#0037b0]">
              {data.classInfo.code}
            </span>
            <p className="font-heading text-[16px] font-semibold text-[#1a1b23]">
              {data.classInfo.name}
            </p>
            <p className="text-[12px] font-medium text-[#434655]">
              {data.classInfo.participantsCount} peserta akan menerima penugasan
            </p>
          </div>

          <h3 className="font-heading text-[14px] font-semibold text-[#1a1b23]">
            Paket Lain di Kelas Ini
          </h3>
          <div className="flex flex-col gap-[8px]">
            {data.existingAssignments.length > 0 ? (
              data.existingAssignments.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[12px]"
                >
                  <div>
                    <p className="text-[13px] font-semibold text-[#1a1b23]">
                      {a.packageTitle}
                    </p>
                    <p className="text-[12px] text-[#434655]">
                      {a.questionCount} soal • {a.durationMinutes} menit
                    </p>
                  </div>
                  <StatusBadge variant={a.status} />
                </div>
              ))
            ) : (
              <p className="text-[12px] text-[#434655]">
                Belum ada paket soal di kelas ini.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
