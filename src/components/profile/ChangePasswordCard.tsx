"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, CheckCircle2, Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";
import { changePasswordSchema } from "@/lib/validators";

type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
type PasswordFieldName = keyof ChangePasswordValues;

const PASSWORD_FIELDS: {
  name: PasswordFieldName;
  label: string;
  placeholder: string;
  colSpanFull?: boolean;
}[] = [
  {
    name: "currentPassword",
    label: "Kata Sandi Saat Ini",
    placeholder: "Masukkan kata sandi saat ini",
    colSpanFull: true,
  },
  {
    name: "newPassword",
    label: "Kata Sandi Baru",
    placeholder: "Minimal 6 karakter",
  },
  {
    name: "confirmNewPassword",
    label: "Konfirmasi Kata Sandi Baru",
    placeholder: "Ulangi kata sandi baru",
  },
];

export function ChangePasswordCard() {
  const [successMsg, setSuccessMsg] = useState("");
  const [visibility, setVisibility] = useState<Record<PasswordFieldName, boolean>>({
    currentPassword: false,
    newPassword: false,
    confirmNewPassword: false,
  });

  const form = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmNewPassword: "",
    },
  });

  const changePasswordMutation = trpc.profile.changePassword.useMutation({
    onSuccess: () => {
      form.reset();
      setSuccessMsg("Kata sandi akun berhasil diperbarui.");
    },
  });

  const onSubmit = (values: ChangePasswordValues) => {
    setSuccessMsg("");
    changePasswordMutation.mutate(values);
  };

  return (
    <section className="flex flex-col gap-[18px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[24px]">
      <div className="flex flex-col gap-[4px]">
        <h2 className="font-heading text-[18px] font-semibold text-[#1a1b23]">
          Keamanan &amp; Kata Sandi
        </h2>
        <p className="text-[13px] text-[#434655]">
          Ganti kata sandi secara berkala untuk menjaga keamanan akun Anda.
        </p>
      </div>

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col gap-[16px]"
        >
          {changePasswordMutation.error ? (
            <Alert
              variant="destructive"
              className="border-[#fca5a5] bg-[#fee2e2] text-[#991b1b]"
            >
              <AlertCircle className="size-4" />
              <AlertDescription className="text-[13px] text-[#991b1b]">
                {changePasswordMutation.error.message}
              </AlertDescription>
            </Alert>
          ) : null}

          {successMsg ? (
            <Alert className="border-[#15803d] bg-[#dcfce7] text-[#14532d]">
              <CheckCircle2 className="size-4 text-[#14532d]" />
              <AlertDescription className="text-[13px] text-[#14532d]">
                {successMsg}
              </AlertDescription>
            </Alert>
          ) : null}

          <div className="grid grid-cols-1 gap-[16px] sm:grid-cols-2">
            {PASSWORD_FIELDS.map((cfg) => {
              const isVisible = visibility[cfg.name];
              return (
                <FormField
                  key={cfg.name}
                  control={form.control}
                  name={cfg.name}
                  render={({ field }) => (
                    <FormItem
                      className={cfg.colSpanFull ? "gap-[6px] sm:col-span-2" : "gap-[6px]"}
                    >
                      <FormLabel className="text-[12px] font-medium text-[#1a1b23]">
                        {cfg.label}
                      </FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input
                            type={isVisible ? "text" : "password"}
                            placeholder={cfg.placeholder}
                            className="h-[42px] rounded-[8px] border-[#d5ddf0] bg-white pr-[40px] pl-[14px] text-[14px] text-[#1a1b23] shadow-none focus-visible:border-[#0037b0] focus-visible:ring-[#0037b0]/20"
                            {...field}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setVisibility((prev) => ({
                                ...prev,
                                [cfg.name]: !prev[cfg.name],
                              }))
                            }
                            aria-label={
                              isVisible
                                ? `Sembunyikan ${cfg.label}`
                                : `Lihat ${cfg.label}`
                            }
                            className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#434655] hover:text-[#1a1b23]"
                          >
                            {isVisible ? (
                              <EyeOff className="size-4" />
                            ) : (
                              <Eye className="size-4" />
                            )}
                          </button>
                        </div>
                      </FormControl>
                      <FormMessage className="text-[12px]" />
                    </FormItem>
                  )}
                />
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#d5ddf0] pt-[14px]">
            <span className="text-[12px] text-[#434655]">
              Gunakan minimal 6 karakter kombinasi huruf, angka, atau simbol.
            </span>
            <Button
              type="submit"
              disabled={changePasswordMutation.isPending}
              className="h-[40px] cursor-pointer rounded-[8px] bg-[#0037b0] px-[18px] text-[14px] font-medium text-white hover:bg-[#002c8f]"
            >
              {changePasswordMutation.isPending
                ? "Menyimpan..."
                : "Perbarui Kata Sandi"}
            </Button>
          </div>
        </form>
      </Form>
    </section>
  );
}
