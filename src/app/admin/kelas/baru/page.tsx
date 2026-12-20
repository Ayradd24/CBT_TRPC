"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Copy, RefreshCw } from "lucide-react";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { DateTime24Input } from "@/components/DateTime24Input";
import { FigmaIcon } from "@/components/ui/FigmaIcon";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { trpc } from "@/lib/trpc";
import { generateClassCode } from "@/lib/utils";
import { createClassSchema } from "@/lib/validators";

type CreateClassValues = z.input<typeof createClassSchema>;

export default function BuatKelasBaruPage() {
  const router = useRouter();
  const utils = trpc.useUtils();
  const [copied, setCopied] = useState(false);

  const { data: packages } = trpc.adminClass.listPackagesForForm.useQuery();

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<CreateClassValues>({
    resolver: zodResolver(createClassSchema),
    defaultValues: {
      name: "",
      category: "SMA / Olimpiade",
      maxParticipants: 60,
      description: "",
      code: generateClassCode(),
      initialStatus: "terjadwal",
      initialPackageId: null,
      initialStartsAt: "",
    },
  });

  const watched = useWatch({ control });

  const createMutation = trpc.adminClass.create.useMutation({
    onSuccess: async (created) => {
      await Promise.all([
        utils.adminClass.list.invalidate(),
        utils.adminDashboard.overview.invalidate(),
      ]);
      router.push(`/admin/kelas?selected=${created.id}`);
    },
  });

  const handleCopy = async () => {
    if (!watched.code) return;
    await navigator.clipboard?.writeText(watched.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const onSubmit = (values: CreateClassValues) => {
    createMutation.mutate({
      ...values,
      maxParticipants: Number(values.maxParticipants),
      initialPackageId: values.initialPackageId
        ? Number(values.initialPackageId)
        : null,
    });
  };

  return (
    <div className="flex flex-col gap-[24px]">
      <div className="flex flex-col gap-[4px]">
        <h1 className="font-heading text-[28px] font-semibold leading-[34px] text-[#1a1b23]">
          Buat Kelas Baru
        </h1>
        <p className="text-[14px] text-[#434655]">
          Buat kelas dengan kode akses unik otomatis dan tugaskan paket soal awal jika diperlukan.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-[24px] lg:grid-cols-12">
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col gap-[18px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[24px] lg:col-span-8"
        >
          <h2 className="font-heading text-[18px] font-semibold text-[#1a1b23]">
            Informasi Dasar Kelas
          </h2>

          {createMutation.error ? (
            <div className="rounded-[8px] border border-[#fca5a5] bg-[#fee2e2] px-[12px] py-[10px] text-[13px] text-[#991b1b]">
              {createMutation.error.message}
            </div>
          ) : null}

          <div className="flex flex-col gap-[6px]">
            <label htmlFor="name" className="text-[12px] font-medium text-[#1a1b23]">
              Nama Kelas *
            </label>
            <input
              id="name"
              type="text"
              placeholder="Persiapan OSN Fisika — Kelas B"
              {...register("name")}
              className="w-full rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[10px] text-[14px] text-[#1a1b23] outline-none focus:border-[#0037b0]"
            />
            {errors.name ? (
              <span className="text-[12px] text-[#dc2626]">{errors.name.message}</span>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-[14px] sm:grid-cols-2">
            <div className="flex flex-col gap-[6px]">
              <label
                htmlFor="category"
                className="text-[12px] font-medium text-[#1a1b23]"
              >
                Kategori / Tingkat
              </label>
              <select
                id="category"
                {...register("category")}
                className="w-full rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[10px] text-[14px] text-[#1a1b23] outline-none focus:border-[#0037b0]"
              >
                <option value="SMA / Olimpiade">SMA / Olimpiade</option>
                <option value="Informatika / KSN">Informatika / KSN</option>
                <option value="UTBK / SNBT">UTBK / SNBT</option>
                <option value="Evaluasi Akademik">Evaluasi Akademik</option>
              </select>
            </div>

            <div className="flex flex-col gap-[6px]">
              <label
                htmlFor="maxParticipants"
                className="text-[12px] font-medium text-[#1a1b23]"
              >
                Batas Maksimal Peserta
              </label>
              <input
                id="maxParticipants"
                type="number"
                min={1}
                max={2000}
                {...register("maxParticipants", { valueAsNumber: true })}
                className="w-full rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[10px] text-[14px] text-[#1a1b23] outline-none focus:border-[#0037b0]"
              />
            </div>
          </div>

          <div className="flex flex-col gap-[6px]">
            <label
              htmlFor="description"
              className="text-[12px] font-medium text-[#1a1b23]"
            >
              Deskripsi Singkat (Opsional)
            </label>
            <textarea
              id="description"
              rows={3}
              placeholder="Kelas pembinaan intensif seleksi tingkat kota dan provinsi..."
              {...register("description")}
              className="w-full rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[10px] text-[14px] text-[#1a1b23] outline-none focus:border-[#0037b0]"
            />
          </div>

          <div className="flex flex-col gap-[6px]">
            <label htmlFor="code" className="text-[12px] font-medium text-[#1a1b23]">
              Kode Akses Kelas (Otomatis)
            </label>
            <div className="flex flex-wrap items-center gap-[10px]">
              <div className="flex flex-1 items-center justify-between rounded-[8px] border border-[#0037b0] bg-white px-[14px] py-[9px]">
                <input
                  id="code"
                  type="text"
                  {...register("code")}
                  onChange={(e) =>
                    setValue("code", e.target.value.toUpperCase())
                  }
                  className="w-full bg-transparent font-mono text-[15px] font-medium text-[#0037b0] outline-none"
                />
                <StatusBadge variant="siap" label="Siap dibagikan" />
              </div>
              <button
                type="button"
                onClick={() => setValue("code", generateClassCode())}
                className="inline-flex cursor-pointer items-center gap-[6px] rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[10px] text-[14px] font-medium text-[#1a1b23] hover:bg-[#eaf0ff]"
              >
                <RefreshCw className="size-4" />
                Acak Kode
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex cursor-pointer items-center gap-[6px] rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[10px] text-[14px] font-medium text-[#1a1b23] hover:bg-[#eaf0ff]"
              >
                {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                {copied ? "Disalin" : "Salin"}
              </button>
            </div>
            {errors.code ? (
              <span className="text-[12px] text-[#dc2626]">{errors.code.message}</span>
            ) : null}
            <p className="text-[12px] text-[#434655]">
              Peserta dapat memasukkan kode ini melalui tombol Gabung Kelas di Portal Peserta.
            </p>
          </div>

          <hr className="border-[#d5ddf0]" />

          <h3 className="font-heading text-[16px] font-semibold text-[#1a1b23]">
            Penugasan Paket Soal Awal (Opsional)
          </h3>

          <div className="flex flex-col gap-[6px]">
            <label
              htmlFor="initialPackageId"
              className="text-[12px] font-medium text-[#1a1b23]"
            >
              Pilih Paket Soal
            </label>
            <select
              id="initialPackageId"
              {...register("initialPackageId")}
              className="w-full rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[10px] text-[14px] text-[#1a1b23] outline-none focus:border-[#0037b0]"
            >
              <option value="">— Tidak menugaskan sekarang —</option>
              {(packages ?? []).map((pkg) => (
                <option key={pkg.id} value={pkg.id}>
                  {pkg.title} ({pkg.questionCount} soal •{" "}
                  {pkg.defaultDurationMinutes} menit)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-[14px] sm:grid-cols-2">
            <div className="flex flex-col gap-[6px]">
              <label
                htmlFor="initialStartsAt"
                className="text-[12px] font-medium text-[#1a1b23]"
              >
                Jadwal Mulai (Opsional)
              </label>
              <Controller
                control={control}
                name="initialStartsAt"
                render={({ field }) => (
                  <DateTime24Input
                    id="initialStartsAt"
                    value={field.value ?? ""}
                    onChange={field.onChange}
                    optional
                  />
                )}
              />
            </div>

            <div className="flex flex-col gap-[6px]">
              <label
                htmlFor="initialStatus"
                className="text-[12px] font-medium text-[#1a1b23]"
              >
                Status Awal Kelas
              </label>
              <select
                id="initialStatus"
                {...register("initialStatus")}
                className="w-full rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[10px] text-[14px] text-[#1a1b23] outline-none focus:border-[#0037b0]"
              >
                <option value="terjadwal">Terjadwal</option>
                <option value="aktif">Aktif</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#d5ddf0] pt-[16px]">
            <span className="text-[12px] text-[#434655]">
              Kode kelas dapat dinonaktifkan kapan saja.
            </span>
            <div className="flex items-center gap-[10px]">
              <Link
                href="/admin/kelas"
                className="rounded-[8px] border border-[#d5ddf0] bg-white px-[16px] py-[10px] text-[14px] font-medium text-[#1a1b23] hover:bg-[#eaf0ff]"
              >
                Batal
              </Link>
              <button
                type="submit"
                disabled={createMutation.isPending}
                className="inline-flex cursor-pointer items-center gap-[8px] rounded-[8px] bg-[#0037b0] px-[16px] py-[10px] text-[14px] font-medium text-white hover:bg-[#002c8f] disabled:opacity-60"
              >
                <FigmaIcon name="plusWhite" size={18} />
                {createMutation.isPending
                  ? "Menyimpan..."
                  : "Simpan & Buat Kelas"}
              </button>
            </div>
          </div>
        </form>

        {/* Pratinjau Kartu Kelas */}
        <aside className="flex flex-col gap-[16px] self-start rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[20px] lg:col-span-4">
          <h2 className="font-heading text-[16px] font-semibold text-[#1a1b23]">
            Pratinjau Kartu Kelas
          </h2>
          <div className="flex flex-col gap-[12px] rounded-[12px] border-2 border-[#0037b0] bg-white p-[20px]">
            <div className="flex items-center justify-between">
              <span className="rounded-[8px] bg-[#eaf0ff] px-[8px] py-[2px] font-mono text-[13px] font-medium text-[#0037b0]">
                {watched.code || "XXX-XXX"}
              </span>
              <StatusBadge variant={watched.initialStatus ?? "terjadwal"} />
            </div>
            <p className="font-heading text-[18px] font-semibold leading-[24px] text-[#1a1b23]">
              {watched.name || "Nama Kelas Baru"}
            </p>
            <p className="text-[12px] font-medium text-[#434655]">
              0 peserta • {watched.initialPackageId ? "1 paket soal" : "0 paket soal"}
            </p>
          </div>

          <div className="flex flex-col gap-[8px] rounded-[8px] bg-[#eaf0ff] p-[14px]">
            <p className="text-[13px] font-semibold text-[#1d2c63]">
              Alur Setelah Kelas Dibuat
            </p>
            <ol className="list-inside list-decimal space-y-1 text-[12px] text-[#434655]">
              <li>Bagikan kode {watched.code || "unik"} kepada peserta.</li>
              <li>Peserta masuk lewat Portal Peserta.</li>
              <li>Pantau peserta &amp; hasil di menu Kelas.</li>
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}
