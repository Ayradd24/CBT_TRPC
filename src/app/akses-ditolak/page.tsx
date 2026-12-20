import { ShieldAlert } from "lucide-react";
import Link from "next/link";
import { AppLogo } from "@/components/ui/AppLogo";
import { Card } from "@/components/ui/card";
import { getCurrentUser } from "@/server/auth";

const ROLE_LABELS = {
  super_admin: "Super Admin",
  admin: "Administrator",
  peserta: "Peserta",
} as const;

export default async function AksesDitolakPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; required?: string }>;
}) {
  const [user, params] = await Promise.all([getCurrentUser(), searchParams]);

  const homeHref =
    user?.role === "super_admin"
      ? "/super-admin"
      : user?.role === "admin"
        ? "/admin"
        : user?.role === "peserta"
          ? "/"
          : "/login";

  const homeLabel =
    user?.role === "super_admin"
      ? "Kembali ke Dashboard Super Admin"
      : user?.role === "admin"
        ? "Kembali ke Panel Admin"
        : user?.role === "peserta"
          ? "Kembali ke Portal Peserta"
          : "Masuk ke Akun";

  const requiredLabel =
    params.required === "super_admin"
      ? "Super Admin"
      : params.required === "admin"
        ? "Administrator / Super Admin"
        : params.required === "peserta"
          ? "Peserta"
          : "peran yang sesuai";

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#f4f7ff] p-4">
      <Card className="w-full max-w-[460px] gap-[20px] rounded-[16px] border-[#d5ddf0] bg-white p-[32px] text-center shadow-[0px_12px_32px_0px_#0d142e29]">
        <div className="flex justify-center">
          <AppLogo subtitle="Keamanan Akses" />
        </div>

        <div className="mx-auto flex size-[60px] items-center justify-center rounded-full bg-[#fee2e2] text-[#dc2626]">
          <ShieldAlert className="size-8" strokeWidth={2} />
        </div>

        <div className="flex flex-col gap-[8px]">
          <span className="mx-auto inline-flex rounded-full bg-[#fee2e2] px-[12px] py-[3px] text-[12px] font-semibold text-[#991b1b]">
            403 — Akses Ditolak
          </span>
          <h1 className="font-heading text-[24px] font-semibold leading-[30px] text-[#1a1b23]">
            Anda Tidak Memiliki Izin
          </h1>
          <p className="text-[14px] leading-[22px] text-[#434655]">
            {params.from ? (
              <>
                Halaman{" "}
                <code className="rounded bg-[#f4f7ff] px-1.5 py-0.5 font-mono text-[13px] text-[#0037b0]">
                  {params.from}
                </code>{" "}
                hanya tersedia untuk akun{" "}
                <strong className="text-[#1a1b23]">{requiredLabel}</strong>.
              </>
            ) : (
              <>
                Halaman tujuan hanya tersedia untuk akun{" "}
                <strong className="text-[#1a1b23]">{requiredLabel}</strong>.
              </>
            )}
          </p>
          {user ? (
            <p className="text-[13px] text-[#434655]">
              Saat ini Anda masuk sebagai{" "}
              <strong className="text-[#1a1b23]">{user.name}</strong> (
              {ROLE_LABELS[user.role]}).
            </p>
          ) : null}
        </div>

        <Link
          href={homeHref}
          className="inline-flex h-[42px] w-full items-center justify-center rounded-[8px] bg-[#0037b0] px-[18px] text-[14px] font-medium text-white transition hover:bg-[#002c8f]"
        >
          {homeLabel}
        </Link>
      </Card>
    </main>
  );
}
