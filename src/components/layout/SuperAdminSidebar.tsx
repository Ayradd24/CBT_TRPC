"use client";

import {
  Activity,
  History,
  LayoutDashboard,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import { usePathname } from "next/navigation";
import { Sidebar } from "@/components/Sidebar";

interface SuperAdminSidebarProps {
  name: string;
  totalAccounts: number;
}

export function SuperAdminSidebar({
  name,
  totalAccounts,
}: SuperAdminSidebarProps) {
  const pathname = usePathname();

  const isDashboard = pathname === "/super-admin";
  const isManajemenAkun = pathname.startsWith("/super-admin/akun");
  const isSesiUjian = pathname.startsWith("/super-admin/sesi-ujian");
  const isPengaturan = pathname.startsWith("/super-admin/pengaturan");
  const isAuditLog = pathname.startsWith("/super-admin/audit-log");
  const isProfil = pathname.startsWith("/super-admin/profil");

  return (
    <Sidebar
      homeHref="/super-admin"
      subtitle="Panel Super Admin"
      ariaLabel="Navigasi super admin"
      widthClass="w-[252px]"
      navItems={[
        {
          href: "/super-admin",
          label: "Dashboard",
          active: isDashboard,
          icon: isDashboard ? "dashboardActive" : "dashboardIdle",
        },
        {
          href: "/super-admin/akun",
          label: "Manajemen Akun",
          active: isManajemenAkun,
          icon: Users,
          badge: totalAccounts,
        },
        {
          href: "/super-admin/sesi-ujian",
          label: "Kontrol Sesi Ujian",
          active: isSesiUjian,
          icon: Activity,
        },
        {
          href: "/super-admin/pengaturan",
          label: "Nama & Logo",
          active: isPengaturan,
          icon: SlidersHorizontal,
        },
        {
          href: "/super-admin/audit-log",
          label: "Log Aktivitas",
          active: isAuditLog,
          icon: History,
        },
      ]}
      secondaryLink={{
        href: "/admin",
        label: "Masuk Panel Admin",
        icon: LayoutDashboard,
        showChevron: true,
      }}
      profile={{
        href: "/super-admin/profil",
        name,
        roleLabel: "Super Admin",
        active: isProfil,
        avatarVariant: "super_admin",
      }}
    />
  );
}
