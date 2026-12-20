"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";

function getFallbackParentPath(pathname: string): string {
  if (pathname.startsWith("/admin/sesi/")) return "/admin/kelas";
  if (pathname.startsWith("/admin/kelas/")) return "/admin/kelas";
  if (pathname.startsWith("/admin/bank-soal/")) return "/admin/bank-soal";
  if (pathname.startsWith("/admin/hasil/")) return "/admin/hasil";
  if (pathname.startsWith("/admin/profil")) return "/admin";
  if (pathname.startsWith("/admin/")) return "/admin";

  if (pathname.startsWith("/super-admin/")) return "/super-admin";

  if (pathname.startsWith("/riwayat-nilai/")) return "/riwayat-nilai";
  if (
    pathname.startsWith("/gabung-kelas") ||
    pathname.startsWith("/profil") ||
    pathname.startsWith("/ujian")
  ) {
    return "/";
  }

  return pathname.startsWith("/admin")
    ? "/admin"
    : pathname.startsWith("/super-admin")
      ? "/super-admin"
      : "/";
}

export function HistoryNavArrows() {
  const router = useRouter();
  const pathname = usePathname();

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push(getFallbackParentPath(pathname));
  };

  const handleForward = () => {
    router.forward();
  };

  return (
    <div
      className="flex items-center gap-[8px]"
      role="navigation"
      aria-label="Navigasi riwayat halaman"
    >
      <button
        type="button"
        onClick={handleBack}
        title="Halaman sebelumnya"
        aria-label="Kembali ke halaman sebelumnya"
        className="inline-flex size-[34px] cursor-pointer items-center justify-center rounded-full border border-[#d5ddf0] bg-[#f4f7ff] text-[#1d2c63] transition-colors hover:border-[#0037b0] hover:bg-[#eaf0ff] hover:text-[#0037b0]"
      >
        <ArrowLeft className="size-[16px]" strokeWidth={2.2} />
      </button>
      <button
        type="button"
        onClick={handleForward}
        title="Halaman selanjutnya"
        aria-label="Maju ke halaman selanjutnya"
        className="inline-flex size-[34px] cursor-pointer items-center justify-center rounded-full border border-[#d5ddf0] bg-[#f4f7ff] text-[#1d2c63] transition-colors hover:border-[#0037b0] hover:bg-[#eaf0ff] hover:text-[#0037b0]"
      >
        <ArrowRight className="size-[16px]" strokeWidth={2.2} />
      </button>
    </div>
  );
}
