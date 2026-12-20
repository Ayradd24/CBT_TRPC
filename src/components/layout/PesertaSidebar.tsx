"use client";

import { usePathname } from "next/navigation";
import { Sidebar, type SidebarSubItem } from "@/components/Sidebar";

interface PesertaSidebarProps {
  participantName: string;
}

export function PesertaSidebar({ participantName }: PesertaSidebarProps) {
  const pathname = usePathname();

  const isGabungKelas = pathname.startsWith("/gabung-kelas");
  const isUjian = pathname.startsWith("/ujian");
  const isKelasSaya = pathname === "/" || isGabungKelas || isUjian;

  const isRiwayatDetail = pathname.startsWith("/riwayat-nilai/");
  const isRiwayat = pathname === "/riwayat-nilai" || isRiwayatDetail;

  const isProfil = pathname.startsWith("/profil");

  const kelasChildren: SidebarSubItem[] = isUjian
    ? [
        {
          href: pathname,
          label: "Ujian Aktif",
          active: true,
        },
      ]
    : [];

  const riwayatChildren: SidebarSubItem[] = isRiwayatDetail
    ? [
        {
          href: pathname,
          label: "Detail Hasil",
          active: true,
        },
      ]
    : [];

  return (
    <Sidebar
      homeHref="/"
      subtitle="Portal Peserta"
      ariaLabel="Navigasi peserta"
      navItems={[
        {
          href: "/",
          label: "Kelas Saya",
          active: isKelasSaya,
          icon: isKelasSaya ? "kelasActive" : "kelasIdle",
          children: kelasChildren.length > 0 ? kelasChildren : undefined,
        },
        {
          href: "/riwayat-nilai",
          label: "Riwayat Nilai",
          active: isRiwayat,
          icon: isRiwayat ? "riwayatActive" : "riwayatIdle",
          children: riwayatChildren.length > 0 ? riwayatChildren : undefined,
        },
      ]}
      profile={{
        href: "/profil",
        name: participantName,
        roleLabel: "Peserta",
        active: isProfil,
      }}
    />
  );
}
