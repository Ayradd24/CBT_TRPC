"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle } from "lucide-react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { AppLogo } from "@/components/ui/AppLogo";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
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
import { registerPesertaSchema } from "@/lib/validators";

type RegisterValues = z.infer<typeof registerPesertaSchema>;

export default function RegisterPesertaPage() {
  const router = useRouter();
  const utils = trpc.useUtils();

  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerPesertaSchema),
    defaultValues: {
      name: "",
      username: "",
      institution: "",
      password: "",
    },
  });

  const registerMutation = trpc.auth.registerPeserta.useMutation({
    onSuccess: async () => {
      await utils.auth.me.invalidate();
      router.push("/");
      router.refresh();
    },
  });

  const onSubmit = (values: RegisterValues) => {
    registerMutation.mutate(values);
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#f4f7ff] p-4">
      <Card className="w-full max-w-[460px] gap-[18px] rounded-[16px] border-[#d5ddf0] bg-white p-[32px] shadow-[0px_12px_32px_0px_#0d142e29]">
        <CardHeader className="gap-[16px] p-0">
          <AppLogo subtitle="Portal Peserta" />
          <div className="flex flex-col gap-[6px]">
            <CardTitle className="font-heading text-[22px] font-semibold leading-[28px] text-[#1a1b23]">
              Daftar Peserta Baru
            </CardTitle>
            <CardDescription className="text-[13px] leading-[19px] text-[#434655]">
              Buat akun peserta untuk bergabung ke kelas ujian menggunakan kode akses.
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="flex flex-col gap-[16px]"
            >
              {registerMutation.error ? (
                <Alert
                  variant="destructive"
                  className="border-[#fca5a5] bg-[#fee2e2] text-[#991b1b]"
                >
                  <AlertCircle className="size-4" />
                  <AlertDescription className="text-[13px] text-[#991b1b]">
                    {registerMutation.error.message}
                  </AlertDescription>
                </Alert>
              ) : null}

              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem className="gap-[6px]">
                    <FormLabel className="text-[12px] font-medium text-[#1a1b23]">
                      Nama Lengkap
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Nama Peserta"
                        className="h-[42px] rounded-[8px] border-[#d5ddf0] bg-[#f4f7ff] px-[14px] text-[14px] text-[#1a1b23] shadow-none focus-visible:border-[#0037b0] focus-visible:bg-white focus-visible:ring-[#0037b0]/20"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-[12px]" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem className="gap-[6px]">
                    <FormLabel className="text-[12px] font-medium text-[#1a1b23]">
                      Username
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="text"
                        autoCapitalize="none"
                        autoCorrect="off"
                        placeholder="contoh: alya.nabila"
                        className="h-[42px] rounded-[8px] border-[#d5ddf0] bg-[#f4f7ff] px-[14px] text-[14px] text-[#1a1b23] shadow-none focus-visible:border-[#0037b0] focus-visible:bg-white focus-visible:ring-[#0037b0]/20"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-[12px]" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="institution"
                render={({ field }) => (
                  <FormItem className="gap-[6px]">
                    <FormLabel className="text-[12px] font-medium text-[#1a1b23]">
                      Asal Instansi / Sekolah
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Nama Instansi"
                        className="h-[42px] rounded-[8px] border-[#d5ddf0] bg-[#f4f7ff] px-[14px] text-[14px] text-[#1a1b23] shadow-none focus-visible:border-[#0037b0] focus-visible:bg-white focus-visible:ring-[#0037b0]/20"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-[12px]" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem className="gap-[6px]">
                    <FormLabel className="text-[12px] font-medium text-[#1a1b23]">
                      Kata Sandi
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder="Minimal 6 karakter"
                        className="h-[42px] rounded-[8px] border-[#d5ddf0] bg-[#f4f7ff] px-[14px] text-[14px] text-[#1a1b23] shadow-none focus-visible:border-[#0037b0] focus-visible:bg-white focus-visible:ring-[#0037b0]/20"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-[12px]" />
                  </FormItem>
                )}
              />

              <Button
                type="submit"
                disabled={registerMutation.isPending}
                className="h-[42px] w-full cursor-pointer rounded-[8px] bg-[#0037b0] text-[14px] font-medium text-white hover:bg-[#002c8f]"
              >
                {registerMutation.isPending ? "Mendaftarkan..." : "Daftar & Masuk"}
              </Button>
            </form>
          </Form>
        </CardContent>

        <CardFooter className="flex items-center justify-center gap-[6px] border-t border-[#d5ddf0] p-0 pt-[14px] text-[13px]">
          <span className="text-[#434655]">Sudah memiliki akun?</span>
          <Link href="/login" className="font-medium text-[#0037b0] hover:underline">
            Masuk di sini
          </Link>
        </CardFooter>
      </Card>
    </main>
  );
}
