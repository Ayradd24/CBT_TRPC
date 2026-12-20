"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { User, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ChangePasswordCard } from "@/components/profile/ChangePasswordCard";
import { trpc } from "@/lib/trpc";
import { updateAdminProfileSchema } from "@/lib/validators";

type AdminProfileValues = z.infer<typeof updateAdminProfileSchema>;

export default function ProfilAdminPage() {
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
  } = useForm<AdminProfileValues>({
    resolver: zodResolver(updateAdminProfileSchema),
    defaultValues: {
      name: "",
      username: "",
    },
  });

  useEffect(() => {
    if (user) {
      reset({ name: user.name, username: user.username });
    }
  }, [user, reset]);

  const updateMutation = trpc.profile.updateAdmin.useMutation({
    onSuccess: async () => {
      setSavedMsg("Perubahan profil admin berhasil disimpan.");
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
      router.push("/admin/login");
      router.refresh();
    },
  });

  const onSubmit = (values: AdminProfileValues) => {
    setSavedMsg("");
    updateMutation.mutate(values);
  };

  if (isLoading) {
    return (
      <div className="rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-8 text-[14px] text-[#434655]">
        Memuat profil admin...
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-[24px]">
      <div className="flex flex-col gap-[4px]">
        <h1 className="font-heading text-[28px] font-semibold leading-[34px] text-[#1a1b23]">
          Profil Admin
        </h1>
        <p className="text-[14px] text-[#434655]">
          Kelola data akun administrator dan sesi masuk Panel Admin.
        </p>
      </div>

      {/* Ringkasan Identitas Admin */}
      <section className="flex items-center gap-[16px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[24px]">
        <div className="flex size-[56px] shrink-0 items-center justify-center rounded-full bg-[#e2e9fc] text-[#1d2c63]">
          <User className="size-[28px]" strokeWidth={2} />
        </div>
        <div className="flex flex-col gap-[4px]">
          <h2 className="font-heading text-[18px] font-semibold text-[#1a1b23]">
            {user?.name ?? "Nama Admin"}
          </h2>
          <p className="text-[14px] text-[#434655]">
            @{user?.username ?? "admin"} • Panel Admin (Nama &amp; Logo)
          </p>
        </div>
      </section>

      {/* Form Informasi Admin (tanpa Peran/Jabatan) */}
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-[18px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[24px]"
      >
        <h2 className="font-heading text-[18px] font-semibold text-[#1a1b23]">
          Informasi Admin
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
              className="w-full rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[10px] text-[14px] text-[#1a1b23] outline-none focus:border-[#0037b0]"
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
              className="w-full rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[10px] text-[14px] text-[#1a1b23] outline-none focus:border-[#0037b0]"
            />
            {errors.username ? (
              <span className="text-[12px] text-[#dc2626]">{errors.username.message}</span>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#d5ddf0] pt-[16px]">
          <span className="text-[12px] text-[#434655]">
            Perubahan nama akan tampil di seluruh panel admin.
          </span>
          <button
            type="submit"
            disabled={updateMutation.isPending}
            className="cursor-pointer rounded-[8px] bg-[#0037b0] px-[18px] py-[10px] text-[14px] font-medium text-white hover:bg-[#002c8f] disabled:opacity-60"
          >
            {updateMutation.isPending ? "Menyimpan..." : "Simpan Perubahan"}
          </button>
        </div>
      </form>

      {/* Ubah Kata Sandi */}
      <ChangePasswordCard />

      {/* Sesi Akun */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] px-[24px] py-[22px]">
        <div className="flex flex-col gap-[4px]">
          <h2 className="font-heading text-[18px] font-semibold text-[#1a1b23]">
            Sesi Akun
          </h2>
          <p className="text-[14px] text-[#434655]">
            Keluar dari akun admin setelah selesai mengelola kelas dan ujian.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setLogoutOpen(true)}
          className="inline-flex cursor-pointer items-center gap-[8px] rounded-[8px] border border-[#fca5a5] bg-[#fee2e2] px-[16px] py-[10px] text-[14px] font-medium text-[#991b1b] hover:bg-[#fecaca]"
        >
          <XCircle className="size-4" />
          Keluar dari Akun
        </button>
      </section>

      <ConfirmDialog
        open={logoutOpen}
        title="Keluar dari Akun Admin?"
        description="Sesi administrator akan diakhiri dan Anda perlu masuk kembali untuk mengakses Panel Admin."
        confirmLabel="Ya, Keluar"
        tone="danger"
        loading={logoutMutation.isPending}
        onCancel={() => setLogoutOpen(false)}
        onConfirm={() => logoutMutation.mutate()}
      />
    </div>
  );
}
