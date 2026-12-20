"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { trpc } from "@/lib/trpc";
import { createPackageSchema } from "@/lib/validators";

type CreatePackageValues = z.input<typeof createPackageSchema>;

export default function BuatPaketSoalPage() {
  const router = useRouter();
  const utils = trpc.useUtils();

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<CreatePackageValues>({
    resolver: zodResolver(createPackageSchema),
    defaultValues: {
      title: "",
      subject: "Matematika",
      status: "draf",
      defaultDurationMinutes: 90,
      passingScore: 75,
      instructions:
        "Bacalah setiap soal dengan saksama. Tidak diperkenankan menggunakan alat hitung elektronik selama ujian berlangsung.",
      shuffleQuestionsDefault: true,
    },
  });

  const watched = useWatch({ control });

  const createMutation = trpc.adminBank.createPackage.useMutation({
    onSuccess: async (created) => {
      await Promise.all([
        utils.adminBank.list.invalidate(),
        utils.adminDashboard.overview.invalidate(),
      ]);
      router.push(`/admin/bank-soal/${created.id}/tambah-soal`);
    },
  });

  const onSubmit = (values: CreatePackageValues) => {
    createMutation.mutate({
      ...values,
      defaultDurationMinutes: Number(values.defaultDurationMinutes),
      passingScore: Number(values.passingScore),
    });
  };

  return (
    <div className="flex flex-col gap-[24px]">
      <div className="flex flex-col gap-[4px]">
        <h1 className="font-heading text-[28px] font-semibold leading-[34px] text-[#1a1b23]">
          Buat Paket Soal Baru
        </h1>
        <p className="text-[14px] text-[#434655]">
          Tentukan informasi dasar paket, durasi bawaan, dan aturan penilaian sebelum mengisi butir soal.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-[24px] lg:grid-cols-12">
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col gap-[18px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[24px] lg:col-span-8"
        >
          <h2 className="font-heading text-[18px] font-semibold text-[#1a1b23]">
            Detail Paket Soal
          </h2>

          {createMutation.error ? (
            <div className="rounded-[8px] border border-[#fca5a5] bg-[#fee2e2] px-[12px] py-[10px] text-[13px] text-[#991b1b]">
              {createMutation.error.message}
            </div>
          ) : null}

          <div className="flex flex-col gap-[6px]">
            <label htmlFor="title" className="text-[12px] font-medium text-[#1a1b23]">
              Judul Paket Soal *
            </label>
            <input
              id="title"
              type="text"
              placeholder="Paket Trigonometri & Kalkulus Dasar"
              {...register("title")}
              className="w-full rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[10px] text-[14px] text-[#1a1b23] outline-none focus:border-[#0037b0]"
            />
            {errors.title ? (
              <span className="text-[12px] text-[#dc2626]">{errors.title.message}</span>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-[14px] sm:grid-cols-2">
            <div className="flex flex-col gap-[6px]">
              <label
                htmlFor="subject"
                className="text-[12px] font-medium text-[#1a1b23]"
              >
                Kategori / Mata Pelajaran
              </label>
              <select
                id="subject"
                {...register("subject")}
                className="w-full rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[10px] text-[14px] text-[#1a1b23] outline-none focus:border-[#0037b0]"
              >
                <option value="Matematika">Matematika</option>
                <option value="Informatika">Informatika</option>
                <option value="Fisika">Fisika</option>
                <option value="UTBK">UTBK</option>
                <option value="Umum">Umum</option>
              </select>
            </div>

            <div className="flex flex-col gap-[6px]">
              <label
                htmlFor="status"
                className="text-[12px] font-medium text-[#1a1b23]"
              >
                Status Paket
              </label>
              <select
                id="status"
                {...register("status")}
                className="w-full rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[10px] text-[14px] text-[#1a1b23] outline-none focus:border-[#0037b0]"
              >
                <option value="draf">Draf (Belum Ditugaskan)</option>
                <option value="siap">Siap Ditugaskan</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-[14px] sm:grid-cols-2">
            <div className="flex flex-col gap-[6px]">
              <label
                htmlFor="defaultDurationMinutes"
                className="text-[12px] font-medium text-[#1a1b23]"
              >
                Durasi Bawaan (Menit)
              </label>
              <input
                id="defaultDurationMinutes"
                type="number"
                min={5}
                max={360}
                {...register("defaultDurationMinutes", { valueAsNumber: true })}
                className="w-full rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[10px] text-[14px] text-[#1a1b23] outline-none focus:border-[#0037b0]"
              />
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

          <div className="flex flex-col gap-[6px]">
            <label
              htmlFor="instructions"
              className="text-[12px] font-medium text-[#1a1b23]"
            >
              Instruksi Pengerjaan untuk Peserta
            </label>
            <textarea
              id="instructions"
              rows={3}
              {...register("instructions")}
              className="w-full rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[10px] text-[14px] text-[#1a1b23] outline-none focus:border-[#0037b0]"
            />
          </div>

          <div className="flex flex-col gap-[8px]">
            <span className="text-[12px] font-medium text-[#1a1b23]">
              Pengaturan Bawaan Paket
            </span>
            <label className="flex cursor-pointer items-center gap-[10px] rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[11px] text-[14px] text-[#1a1b23] transition-colors has-[:checked]:border-[#0037b0]">
              <input
                type="checkbox"
                {...register("shuffleQuestionsDefault")}
                className="size-[16px] accent-[#0037b0]"
              />
              Acak urutan soal secara bawaan saat ditugaskan ke kelas
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-[10px] border-t border-[#d5ddf0] pt-[16px]">
            <Link
              href="/admin/bank-soal"
              className="rounded-[8px] border border-[#d5ddf0] bg-white px-[16px] py-[10px] text-[14px] font-medium text-[#1a1b23] hover:bg-[#eaf0ff]"
            >
              Batal
            </Link>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="cursor-pointer rounded-[8px] bg-[#0037b0] px-[16px] py-[10px] text-[14px] font-medium text-white hover:bg-[#002c8f] disabled:opacity-60"
            >
              {createMutation.isPending
                ? "Menyimpan..."
                : "Simpan & Lanjut Tambah Soal"}
            </button>
          </div>
        </form>

        <aside className="flex flex-col gap-[16px] self-start rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[20px] lg:col-span-4">
          <h2 className="font-heading text-[16px] font-semibold text-[#1a1b23]">
            Pratinjau Paket Soal
          </h2>
          <div className="flex flex-col gap-[10px] rounded-[10px] border border-[#d5ddf0] bg-white p-[18px]">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-[6px] bg-[#eaf0ff] px-[8px] py-[2px] text-[12px] font-medium text-[#0037b0]">
                {watched.subject || "Mata Pelajaran"}
              </span>
              <StatusBadge variant={watched.status ?? "draf"} />
            </div>
            <p className="font-heading text-[16px] font-semibold text-[#1a1b23]">
              {watched.title || "Judul Paket Soal Baru"}
            </p>
            <p className="text-[12px] text-[#434655]">
              {watched.defaultDurationMinutes ?? 90} menit • Batas tuntas{" "}
              {watched.passingScore ?? 75}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
