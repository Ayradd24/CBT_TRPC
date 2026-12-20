import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { HistoryNavArrows } from "@/components/HistoryNavArrows";
import { AdminSidebar } from "@/components/layout/AdminSidebar";
import { getCurrentUser } from "@/server/auth";
import { getDb } from "@/server/db";
import { classes } from "@/server/db/schema";

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/admin/login");
  }

  if (user.role !== "admin" && user.role !== "super_admin") {
    redirect("/akses-ditolak?from=/admin&required=admin");
  }

  const db = getDb();
  const activeRows = await db
    .select({ id: classes.id })
    .from(classes)
    .where(eq(classes.status, "aktif"));

  return (
    <div className="flex min-h-screen flex-col bg-white lg:flex-row">
      <AdminSidebar
        adminName={user.name}
        activeClassCount={activeRows.length}
        role={user.role}
      />
      <main className="min-w-0 flex-1 transition-[padding] duration-200 peer-data-[sidebar-hidden=true]:lg:pl-[44px]">
        <div className="mx-auto w-full max-w-[1160px] p-5 sm:p-6 lg:p-[32px]">
          <div className="mb-[18px] print:hidden">
            <HistoryNavArrows />
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
