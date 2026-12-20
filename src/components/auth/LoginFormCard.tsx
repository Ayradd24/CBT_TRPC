"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { useState } from "react";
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
import { Checkbox } from "@/components/ui/checkbox";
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
import { loginSchema } from "@/lib/validators";

type LoginFormValues = z.input<typeof loginSchema>;

export interface LoginFormCardProps {
  role: "peserta" | "admin" | "super_admin";
  subtitle: string;
  title: string;
  description: string;
  usernameLabel: string;
  usernamePlaceholder: string;
  submitLabel: string;
  redirectTo: string;
  demoUsername: string;
  demoPassword: string;
  demoCaption: string;
  registerHref?: string;
  switchRoleHref: string;
  switchRoleLabel: string;
  secondarySwitchHref?: string;
  secondarySwitchLabel?: string;
}

export function LoginFormCard({
  role,
  subtitle,
  title,
  description,
  usernameLabel,
  usernamePlaceholder,
  submitLabel,
  redirectTo,
  demoUsername,
  demoPassword,
  demoCaption,
  registerHref,
  switchRoleHref,
  switchRoleLabel,
  secondarySwitchHref,
  secondarySwitchLabel,
}: LoginFormCardProps) {
  const router = useRouter();
  const utils = trpc.useUtils();
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
      rememberMe: true,
      expectedRole: role,
    },
  });

  const loginMutation = trpc.auth.login.useMutation({
    onSuccess: async (data) => {
      await utils.auth.me.invalidate();
      const target =
        data.user.role === "super_admin"
          ? "/super-admin"
          : data.user.role === "admin"
            ? "/admin"
            : redirectTo;
      router.push(target);
      router.refresh();
    },
  });

  const onSubmit = (values: LoginFormValues) => {
    loginMutation.mutate({
      username: values.username,
      password: values.password,
      rememberMe: values.rememberMe ?? true,
      expectedRole: role,
    });
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#f4f7ff] p-4">
      <Card className="w-full max-w-[440px] gap-[20px] rounded-[16px] border-[#d5ddf0] bg-white p-[32px] shadow-[0px_12px_32px_0px_#0d142e29]">
        <CardHeader className="gap-[16px] p-0">
          <AppLogo subtitle={subtitle} />
          <div className="flex flex-col gap-[6px]">
            <CardTitle className="font-heading text-[22px] font-semibold leading-[28px] text-[#1a1b23]">
              {title}
            </CardTitle>
            <CardDescription className="text-[13px] leading-[19px] text-[#434655]">
              {description}
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="flex flex-col gap-[18px]"
            >
              {loginMutation.error ? (
                <Alert
                  variant="destructive"
                  className="border-[#fca5a5] bg-[#fee2e2] text-[#991b1b]"
                >
                  <AlertCircle className="size-4" />
                  <AlertDescription className="text-[13px] text-[#991b1b]">
                    {loginMutation.error.message}
                  </AlertDescription>
                </Alert>
              ) : null}

              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem className="gap-[6px]">
                    <FormLabel className="text-[12px] font-medium text-[#1a1b23]">
                      {usernameLabel}
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="text"
                        autoCapitalize="none"
                        autoCorrect="off"
                        placeholder={usernamePlaceholder}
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
                      <div className="relative">
                        <Input
                          type={showPassword ? "text" : "password"}
                          placeholder="••••••••••••"
                          className="h-[42px] rounded-[8px] border-[#d5ddf0] bg-[#f4f7ff] pr-[40px] pl-[14px] text-[14px] text-[#1a1b23] shadow-none focus-visible:border-[#0037b0] focus-visible:bg-white focus-visible:ring-[#0037b0]/20"
                          {...field}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={
                            showPassword
                              ? "Sembunyikan kata sandi"
                              : "Lihat kata sandi"
                          }
                          className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#434655] hover:text-[#1a1b23]"
                        >
                          {showPassword ? (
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

              <div className="flex items-center justify-between text-[13px]">
                <FormField
                  control={form.control}
                  name="rememberMe"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center gap-[8px] space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={Boolean(field.value)}
                          onCheckedChange={(checked) =>
                            field.onChange(checked === true)
                          }
                          className="size-[16px] cursor-pointer border-[#d5ddf0] data-[state=checked]:border-[#0037b0] data-[state=checked]:bg-[#0037b0]"
                        />
                      </FormControl>
                      <FormLabel className="cursor-pointer font-normal text-[#1a1b23]">
                        Ingat sesi masuk
                      </FormLabel>
                    </FormItem>
                  )}
                />

                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  onClick={() => {
                    form.setValue("username", demoUsername, {
                      shouldValidate: true,
                    });
                    form.setValue("password", demoPassword, {
                      shouldValidate: true,
                    });
                  }}
                  className="h-auto cursor-pointer p-0 text-[13px] font-medium text-[#0037b0]"
                >
                  Isi Akun Demo
                </Button>
              </div>

              <Button
                type="submit"
                disabled={loginMutation.isPending}
                className="h-[42px] w-full cursor-pointer rounded-[8px] bg-[#0037b0] text-[14px] font-medium text-white hover:bg-[#002c8f]"
              >
                {loginMutation.isPending ? "Memproses..." : submitLabel}
              </Button>
            </form>
          </Form>
        </CardContent>

        <CardFooter className="flex flex-col items-center gap-[8px] border-t border-[#d5ddf0] p-0 pt-[14px] text-[13px]">
          {registerHref ? (
            <div className="flex items-center gap-[6px]">
              <span className="text-[#434655]">Belum memiliki akun?</span>
              <Link
                href={registerHref}
                className="font-medium text-[#0037b0] hover:underline"
              >
                Daftar Peserta Baru
              </Link>
            </div>
          ) : null}
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
            <Link
              href={switchRoleHref}
              className="text-[12px] font-medium text-[#434655] hover:text-[#0037b0]"
            >
              {switchRoleLabel}
            </Link>
            {secondarySwitchHref && secondarySwitchLabel ? (
              <Link
                href={secondarySwitchHref}
                className="text-[12px] font-medium text-[#0037b0] hover:underline"
              >
                {secondarySwitchLabel}
              </Link>
            ) : null}
          </div>
        </CardFooter>
      </Card>

      <p className="mt-4 text-center text-[12px] text-[#434655]">
        {demoCaption}:{" "}
        <code className="font-mono text-[#0037b0]">{demoUsername}</code> /{" "}
        <code className="font-mono text-[#0037b0]">{demoPassword}</code>
      </p>
    </main>
  );
}
