"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { GraduationCap, ImagePlus, RotateCcw, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ChangeEvent, useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { updateBrandingSchema } from "@/lib/validators";

type BrandingValues = z.input<typeof updateBrandingSchema>;

const INPUT_CLASS =
  "h-[42px] rounded-[8px] border-[#d5ddf0] bg-[#f4f7ff] px-[14px] text-[14px] text-[#1a1b23] shadow-none focus-visible:border-[#0037b0] focus-visible:bg-white focus-visible:ring-[#0037b0]/20";

export default function SuperAdminPengaturanPage() {
  const router = useRouter();
  const utils = trpc.useUtils();
  const [savedMsg, setSavedMsg] = useState("");
  const [uploadError, setUploadError] = useState("");

  const { data: branding, isLoading } = trpc.settings.getBranding.useQuery();

  const form = useForm<BrandingValues>({
    resolver: zodResolver(updateBrandingSchema),
    defaultValues: {
      brandName: "(Nama & Logo)",
      logoImageUrl: "",
    },
  });

  useEffect(() => {
    if (branding) {
      form.reset({
        brandName: branding.brandName,
        logoImageUrl: branding.logoImageUrl,
      });
    }
  }, [branding, form]);

  const logoImageUrl = useWatch({
    control: form.control,
    name: "logoImageUrl",
  });

  const updateMutation = trpc.settings.updateBranding.useMutation({
    onSuccess: async () => {
      setSavedMsg(
        "Nama dan logo berhasil diperbarui untuk seluruh halaman portal."
      );
      await Promise.all([
        utils.settings.getBranding.invalidate(),
        utils.superAdmin.listAuditLogs.invalidate(),
        utils.superAdmin.dashboardOverview.invalidate(),
      ]);
      router.refresh();
    },
  });

  const handleImageFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError("");

    if (file.size > 260 * 1024) {
      setUploadError(
        "Ukuran file logo maksimal 260 KB (format PNG/JPG/WebP/SVG)."
      );
      e.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (result) {
        form.setValue("logoImageUrl", result, {
          shouldValidate: true,
          shouldDirty: true,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  if (isLoading) {
    return (
      <div className="py-12 text-center text-[14px] text-[#434655]">
        Memuat pengaturan nama dan logo...
      </div>
    );
  }

  return (
    <div className="flex max-w-[720px] flex-col gap-[24px]">
      <div>
        <h1 className="font-heading text-[28px] font-semibold leading-[34px] text-[#1a1b23]">
          Pengaturan Nama &amp; Logo
        </h1>
        <p className="mt-1 text-[14px] text-[#434655]">
          Atur nama platform/instansi dan gambar logo yang ditampilkan pada
          sidebar Admin, Peserta, Super Admin, serta halaman login.
        </p>
      </div>

      <Card className="gap-0 rounded-[12px] border-[#d5ddf0] bg-white p-[24px] shadow-none">
        <CardHeader className="mb-[18px] p-0">
          <CardTitle className="font-heading text-[18px] font-semibold text-[#1a1b23]">
            Identitas Instansi Global
          </CardTitle>
          <CardDescription className="text-[13px] text-[#434655]">
            Ubah nama instansi dan unggah logo resmi instansi Anda.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-0">
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit((values) => {
                setSavedMsg("");
                updateMutation.mutate({
                  brandName: values.brandName,
                  logoImageUrl: values.logoImageUrl ?? "",
                });
              })}
              className="flex flex-col gap-[16px]"
            >
              <FormField
                control={form.control}
                name="brandName"
                render={({ field }) => (
                  <FormItem className="gap-[6px]">
                    <FormLabel className="text-[13px] font-medium text-[#1a1b23]">
                      Nama Instansi / Platform
                    </FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="Contoh: SMA Negeri 1 Nusantara"
                        className={INPUT_CLASS}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex flex-col gap-[10px] rounded-[10px] border border-[#d5ddf0] bg-[#f9fbff] p-[16px]">
                <span className="text-[13px] font-medium text-[#1a1b23]">
                  Logo Instansi
                </span>

                <div className="flex flex-wrap items-center gap-[12px]">
                  <div className="flex size-[44px] shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-[#d5ddf0] bg-white">
                    {logoImageUrl ? (
                      <img
                        src={logoImageUrl}
                        alt="Logo terpilih"
                        className="size-full object-contain p-[4px]"
                      />
                    ) : (
                      <div className="flex size-full items-center justify-center bg-[#0037b0] text-white">
                        <GraduationCap className="size-5" />
                      </div>
                    )}
                  </div>

                  <label className="inline-flex h-[38px] cursor-pointer items-center gap-[6px] rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] text-[13px] font-medium text-[#0037b0] transition hover:bg-[#eaf0ff]">
                    <ImagePlus className="size-4" />
                    Unggah File Logo
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      onChange={handleImageFile}
                      className="hidden"
                    />
                  </label>

                  {logoImageUrl ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        form.setValue("logoImageUrl", "", { shouldDirty: true })
                      }
                      className="h-[38px] cursor-pointer rounded-[8px] border-[#fecaca] bg-[#fee2e2] px-[12px] text-[13px] font-medium text-[#991b1b] shadow-none hover:bg-[#fecaca]"
                    >
                      <Trash2 className="size-3.5" />
                      Hapus Logo
                    </Button>
                  ) : null}

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      form.reset({
                        brandName: "(Nama & Logo)",
                        logoImageUrl: "",
                      });
                    }}
                    className="h-[38px] cursor-pointer rounded-[8px] border-[#d5ddf0] bg-white px-[12px] text-[13px] font-medium text-[#434655] shadow-none hover:bg-[#eaf0ff]"
                  >
                    <RotateCcw className="size-3.5" />
                    Kembalikan Default
                  </Button>
                </div>

                <p className="text-[12px] text-[#434655]">
                  Format PNG, JPG, WebP, atau SVG (maksimal 260 KB). Jika tidak
                  mengunggah file, sistem menampilkan ikon logo standar.
                </p>

                {uploadError ? (
                  <p className="text-[12px] font-medium text-[#dc2626]">
                    {uploadError}
                  </p>
                ) : null}
              </div>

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
                    : "Simpan Nama & Logo"}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
