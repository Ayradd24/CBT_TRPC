"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ChangePasswordCard } from "@/components/profile/ChangePasswordCard";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { FigmaIcon } from "@/components/ui/FigmaIcon";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { updateAdminProfileSchema } from "@/lib/validators";
import { trpc } from "@/lib/trpc";

type SuperAdminProfileValues = z.infer<typeof updateAdminProfileSchema>;

export default function SuperAdminProfilPage() {
  const router = useRouter();
  const utils = trpc.useUtils();
  const [savedMsg, setSavedMsg] = useState("");
  const [logoutOpen, setLogoutOpen] = useState(false);

  const { data: user, isLoading } = trpc.profile.get.useQuery();

  const form = useForm<SuperAdminProfileValues>({
    resolver: zodResolver(updateAdminProfileSchema),
    defaultValues: {
      name: "",
      username: "",
    },
  });

  useEffect(() => {
    if (user) {
      form.reset({
        name: user.name,
        username: user.username,
      });
    }
  }, [user, form]);

  const updateMutation = trpc.profile.updateAdmin.useMutation({
    onSuccess: async () => {
      setSavedMsg("Profil Super Admin berhasil diperbarui.");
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
      router.push("/super-admin/login");
      router.refresh();
    },
  });

  const onSubmit = (values: SuperAdminProfileValues) => {
    setSavedMsg("");
    updateMutation.mutate(values);
  };

  if (isLoading) {
    return (
      <div className="py-12 text-center text-[14px] text-[#434655]">
        Memuat profil Super Admin...
      </div>
    );
  }

  return (
    <div className="flex max-w-[760px] flex-col gap-[24px]">
      <div>
        <h1 className="font-heading text-[28px] font-semibold leading-[34px] text-[#1a1b23]">
          Profil Super Admin
        </h1>
        <p className="mt-1 text-[14px] text-[#434655]">
          Kelola identitas akun Super Admin, kata sandi, dan sesi masuk Anda.
        </p>
      </div>

      {/* Ringkasan Akun */}
      <Card className="flex-row items-center gap-[16px] rounded-[12px] border-[#d5ddf0] bg-[#f4f7ff] p-[20px] shadow-none">
        <div className="flex size-[56px] shrink-0 items-center justify-center rounded-full bg-[#dce1ff] text-[#0037b0]">
          <ShieldCheck className="size-[28px]" strokeWidth={2} />
        </div>
        <div className="min-w-0">
          <h2 className="truncate font-heading text-[18px] font-semibold text-[#1a1b23]">
            {user?.name ?? "Nama Super Admin"}
          </h2>
          <p className="truncate text-[13px] text-[#434655]">
            @{user?.username ?? "superadmin"} • Super Admin
          </p>
        </div>
      </Card>

      {/* Form Informasi Akun */}
      <Card className="gap-0 rounded-[12px] border-[#d5ddf0] bg-white p-[24px] shadow-none">
        <CardHeader className="mb-[18px] p-0">
          <CardTitle className="font-heading text-[18px] font-semibold text-[#1a1b23]">
            Informasi Akun
          </CardTitle>
          <CardDescription className="text-[13px] text-[#434655]">
            Perubahan nama akan langsung tampil pada sidebar dan kartu akun Anda.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-0">
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="flex flex-col gap-[16px]"
            >
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem className="gap-[6px]">
                    <FormLabel className="text-[13px] font-medium text-[#1a1b23]">
                      Nama Super Admin
                    </FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="Masukkan nama Super Admin"
                        className="h-[42px] rounded-[8px] border-[#d5ddf0] bg-[#f4f7ff] px-[14px] text-[14px] text-[#1a1b23] shadow-none focus-visible:border-[#0037b0] focus-visible:bg-white focus-visible:ring-[#0037b0]/20"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem className="gap-[6px]">
                    <FormLabel className="text-[13px] font-medium text-[#1a1b23]">
                      Username Super Admin
                    </FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        autoCapitalize="none"
                        placeholder="superadmin"
                        className="h-[42px] rounded-[8px] border-[#d5ddf0] bg-[#f4f7ff] px-[14px] text-[14px] text-[#1a1b23] shadow-none focus-visible:border-[#0037b0] focus-visible:bg-white focus-visible:ring-[#0037b0]/20"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {updateMutation.error ? (
                <Alert
                  variant="destructive"
                  className="rounded-[8px] border-[#fecaca] bg-[#fee2e2] px-[12px] py-[10px] text-[#991b1b]"
                >
                  <AlertDescription className="text-[13px] text-[#991b1b]">
                    {updateMutation.error.message}
                  </AlertDescription>
                </Alert>
              ) : null}

              {savedMsg ? (
                <Alert className="rounded-[8px] border-[#bbf7d0] bg-[#dcfce7] px-[12px] py-[10px] text-[#14532d]">
                  <AlertDescription className="text-[13px] font-medium text-[#14532d]">
                    {savedMsg}
                  </AlertDescription>
                </Alert>
              ) : null}

              <div className="flex justify-end pt-2">
                <Button
                  type="submit"
                  disabled={updateMutation.isPending}
                  className="h-[40px] cursor-pointer rounded-[8px] bg-[#0037b0] px-[20px] text-[14px] font-medium text-white shadow-none hover:bg-[#002c8f]"
                >
                  {updateMutation.isPending
                    ? "Menyimpan..."
                    : "Simpan Perubahan Profil"}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      {/* Ubah Password Sendiri */}
      <ChangePasswordCard />

      {/* Sesi Akun */}
      <Card className="flex-col gap-4 rounded-[12px] border-[#d5ddf0] bg-white p-[24px] shadow-none sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-heading text-[16px] font-semibold text-[#1a1b23]">
            Sesi Akun
          </h2>
          <p className="mt-0.5 text-[13px] text-[#434655]">
            Akhiri sesi aktif pada perangkat ini dan kembali ke halaman masuk
            Super Admin.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => setLogoutOpen(true)}
          className="h-[40px] cursor-pointer rounded-[8px] border-[#fecaca] bg-[#fee2e2] px-[16px] text-[13px] font-medium text-[#991b1b] shadow-none hover:bg-[#fecaca] hover:text-[#991b1b]"
        >
          <FigmaIcon name="logout" size={16} />
          Keluar dari Akun
        </Button>
      </Card>

      <ConfirmDialog
        open={logoutOpen}
        title="Keluar dari Akun Super Admin?"
        description="Apakah Anda yakin ingin keluar dari Panel Super Admin? Anda perlu masuk kembali untuk mengelola akun pengguna."
        confirmLabel="Ya, Keluar"
        cancelLabel="Batal"
        tone="danger"
        loading={logoutMutation.isPending}
        onCancel={() => setLogoutOpen(false)}
        onConfirm={() => logoutMutation.mutate()}
      />
    </div>
  );
}
