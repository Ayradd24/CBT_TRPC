"use client";

import { ShieldCheck } from "lucide-react";
import { usePathname } from "next/navigation";
import { Sidebar, type SidebarSubItem } from "@/components/Sidebar";

interface AdminSidebarProps {
  adminName: string;
  activeClassCount: number;
  role?: "admin" | "super_admin";
}

export function AdminSidebar({
  adminName,
  activeClassCount,
  role = "admin",
}: AdminSidebarProps) {
  const pathname = usePathname();

  const isDashboard = pathname === "/admin";
  const isSesi = pathname.startsWith("/admin/sesi/");
  const isKelasTugaskan =
    pathname.startsWith("/admin/kelas/") && pathname.endsWith("/tugaskan");
  const isKelasSection = pathname.startsWith("/admin/kelas") || isSesi;

  const isBankTambahSoal =
    pathname.startsWith("/admin/bank-soal/") &&
    pathname.endsWith("/tambah-soal");
  const isBankSection = pathname.startsWith("/admin/bank-soal");

  const isHasilExport = pathname === "/admin/hasil/export";
  const isHasilDetail =
    pathname.startsWith("/admin/hasil/") && !isHasilExport;
  const isHasilSection = pathname.startsWith("/admin/hasil");

  const isProfil = pathname.startsWith("/admin/profil");

  const kelasChildren: SidebarSubItem[] = [
    ...(isKelasTugaskan
      ? [
          {
            href: pathname,
            label: "Tugaskan Paket Soal",
            active: true,
          },
        ]
      : []),
    ...(isSesi
      ? [
          {
            href: pathname,
            label: "Pantau Sesi Ujian",
            active: true,
          },
        ]
      : []),
  ];

  const bankChildren: SidebarSubItem[] = isBankTambahSoal
    ? [
        {
          href: pathname,
          label: "Kelola Butir Soal",
          active: true,
        },
      ]
    : [];

  const hasilChildren: SidebarSubItem[] = [
    ...(isHasilExport
      ? [
          {
            href: "/admin/hasil/export",
            label: "Export Excel / CSV",
            active: true,
          },
        ]
      : []),
    ...(isHasilDetail
      ? [
          {
            href: pathname,
            label: "Detail Jawaban",
            active: true,
          },
        ]
      : []),
  ];

  return (
    <Sidebar
      homeHref="/admin"
      subtitle="Panel Admin"
      ariaLabel="Navigasi admin"
      navItems={[
        {
          href: "/admin",
          label: "Dashboard",
          active: isDashboard,
          icon: isDashboard ? "dashboardActive" : "dashboardIdle",
        },
        {
          href: "/admin/kelas",
          label: "Kelas",
          active: isKelasSection,
          icon: isKelasSection ? "kelasActive" : "kelasIdle",
          badge: activeClassCount,
          children: kelasChildren.length > 0 ? kelasChildren : undefined,
        },
        {
          href: "/admin/bank-soal",
          label: "Bank Soal",
          active: isBankSection,
          icon: isBankSection ? "bankSoalActive" : "bankSoalIdle",
          children: bankChildren.length > 0 ? bankChildren : undefined,
        },
        {
          href: "/admin/hasil",
          label: "Hasil & Nilai",
          active: isHasilSection,
          icon: isHasilSection ? "hasilActive" : "hasilIdle",
          children: hasilChildren.length > 0 ? hasilChildren : undefined,
        },
      ]}
      secondaryLink={
        role === "super_admin"
          ? {
              href: "/super-admin",
              label: "Panel Super Admin",
              icon: ShieldCheck,
            }
          : undefined
      }
      profile={{
        href: "/admin/profil",
        name: adminName,
        roleLabel: role === "super_admin" ? "Super Admin" : "Admin",
        active: isProfil,
      }}
    />
  );
}
