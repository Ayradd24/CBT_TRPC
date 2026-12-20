"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { User } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { FigmaIcon } from "@/components/ui/FigmaIcon";
import { ChangePasswordCard } from "@/components/profile/ChangePasswordCard";
import { trpc } from "@/lib/trpc";
import { updatePesertaProfileSchema } from "@/lib/validators";

type PesertaProfileValues = z.infer<typeof updatePesertaProfileSchema>;

export default function ProfilPesertaPage() {
  const router = useRouter();
  const utils = trpc.useUtils();
  const [savedMsg, setSavedMsg] = useState("");
  const [logoutOpen, setLogoutOpen] = useState(false);

  const { data: user, isLoading } = trpc.profile.get.useQuery();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PesertaProfileValues>({
    resolver: zodResolver(updatePesertaProfileSchema),
    defaultValues: {
      name: "",
      username: "",
      institution: "",
    },
  });

  useEffect(() => {
    if (user) {
      reset({
        name: user.name,
        username: user.username,
        institution: user.institution,
      });
    }
  }, [user, reset]);

  const updateMutation = trpc.profile.updatePeserta.useMutation({
    onSuccess: async () => {
      setSavedMsg("Profil peserta berhasil diperbarui.");
      await Promise.all([
        utils.profile.get.invalidate(),
        utils.auth.me.invalidate(),
      ]);
      router.refresh();
    },
  });

  const logoutMutation = trpc.auth.logout.useMutation({
    onSuccess: async () => {
      await utils.auth.me.invalidate();
      router.push("/login");
      router.refresh();
    },
  });

  const onSubmit = (values: PesertaProfileValues) => {
    setSavedMsg("");
    updateMutation.mutate(values);
  };

  if (isLoading) {
    return (
      <div className="rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-8 text-[14px] text-[#434655]">
        Memuat profil peserta...
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-[24px]">
      <div className="flex flex-col gap-[4px]">
        <h1 className="font-heading text-[28px] font-semibold leading-[34px] text-[#1a1b23]">
          Profil Peserta
        </h1>
        <p className="text-[14px] text-[#434655]">
          Kelola identitas peserta dan sesi akun Anda.
        </p>
      </div>

      {/* Ringkasan Identitas */}
      <section className="flex items-center gap-[16px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[24px]">
        <div className="flex size-[56px] shrink-0 items-center justify-center rounded-full bg-[#e2e9fc] text-[#1d2c63]">
          <User className="size-[28px]" strokeWidth={2} />
        </div>
        <div className="flex flex-col gap-[4px]">
          <h2 className="font-heading text-[18px] font-semibold text-[#1a1b23]">
            {user?.name ?? "Nama Peserta"}
          </h2>
          <p className="text-[14px] text-[#434655]">
            @{user?.username ?? "peserta"} • {user?.institution || "Nama Instansi"}
          </p>
        </div>
      </section>

      {/* Form Informasi Peserta */}
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-[18px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[25px]"
      >
        <h2 className="font-heading text-[18px] font-semibold text-[#1a1b23]">
          Informasi Peserta
        </h2>

        {updateMutation.error ? (
          <div className="rounded-[8px] border border-[#fca5a5] bg-[#fee2e2] px-[12px] py-[10px] text-[13px] text-[#991b1b]">
            {updateMutation.error.message}
          </div>
        ) : null}

        {savedMsg ? (
          <div className="rounded-[8px] border border-[#15803d] bg-[#dcfce7] px-[12px] py-[10px] text-[13px] text-[#14532d]">
            {savedMsg}
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-[16px] sm:grid-cols-2">
          <div className="flex flex-col gap-[6px]">
            <label htmlFor="name" className="text-[12px] font-medium text-[#1a1b23]">
              Nama Lengkap
            </label>
            <input
              id="name"
              type="text"
              {...register("name")}
              className="w-full rounded-[8px] border border-[#d5ddf0] bg-white px-[17px] py-[9px] text-[14px] text-[#1a1b23] outline-none focus:border-[#0037b0]"
            />
            {errors.name ? (
              <span className="text-[12px] text-[#dc2626]">{errors.name.message}</span>
            ) : null}
          </div>

          <div className="flex flex-col gap-[6px]">
            <label htmlFor="username" className="text-[12px] font-medium text-[#1a1b23]">
              Username
            </label>
            <input
              id="username"
              type="text"
              autoCapitalize="none"
              autoCorrect="off"
              {...register("username")}
              className="w-full rounded-[8px] border border-[#d5ddf0] bg-white px-[17px] py-[9px] text-[14px] text-[#1a1b23] outline-none focus:border-[#0037b0]"
            />
            {errors.username ? (
              <span className="text-[12px] text-[#dc2626]">{errors.username.message}</span>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-[6px]">
          <label
            htmlFor="institution"
            className="text-[12px] font-medium text-[#1a1b23]"
          >
            Asal Instansi / Sekolah
          </label>
          <input
            id="institution"
            type="text"
            {...register("institution")}
            className="w-full rounded-[8px] border border-[#d5ddf0] bg-white px-[17px] py-[9px] text-[14px] text-[#1a1b23] outline-none focus:border-[#0037b0]"
          />
          {errors.institution ? (
            <span className="text-[12px] text-[#dc2626]">
              {errors.institution.message}
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#d5ddf0] pt-[12px]">
          <span className="text-[12px] font-medium text-[#434655]">
            Pastikan nama sesuai dengan kartu identitas ujian.
          </span>
          <button
            type="submit"
            disabled={updateMutation.isPending}
            className="cursor-pointer rounded-[8px] bg-[#0037b0] px-[24px] py-[10px] text-[14px] font-medium text-white hover:bg-[#002c8f] disabled:opacity-60"
          >
            {updateMutation.isPending ? "Menyimpan..." : "Simpan Perubahan"}
          </button>
        </div>
      </form>

      {/* Ubah Kata Sandi */}
      <ChangePasswordCard />

      {/* Sesi Akun */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[25px]">
        <div className="flex flex-col gap-[4px]">
          <h2 className="font-heading text-[18px] font-semibold text-[#1a1b23]">
            Sesi Akun
          </h2>
          <p className="text-[14px] text-[#434655]">
            Keluar dari akun Anda setelah selesai mengikuti ujian.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setLogoutOpen(true)}
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-[8px] rounded-[8px] bg-[#ffdad6] px-[16px] py-[10px] text-[14px] font-medium text-[#991b1b] hover:bg-[#fca5a5]"
        >
          <FigmaIcon name="logout" size={18} />
          Keluar dari Akun
        </button>
      </section>

      <ConfirmDialog
        open={logoutOpen}
        title="Keluar dari Akun?"
        description="Apakah Anda yakin ingin keluar dari Portal Peserta? Pastikan semua ujian aktif sudah dikumpulkan."
        confirmLabel="Ya, Keluar"
        tone="danger"
        loading={logoutMutation.isPending}
        onCancel={() => setLogoutOpen(false)}
        onConfirm={() => logoutMutation.mutate()}
      />
    </div>
  );
}
