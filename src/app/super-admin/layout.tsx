import { count } from "drizzle-orm";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { HistoryNavArrows } from "@/components/HistoryNavArrows";
import { SuperAdminSidebar } from "@/components/layout/SuperAdminSidebar";
import { getCurrentUser } from "@/server/auth";
import { getDb } from "@/server/db";
import { users } from "@/server/db/schema";

export default async function SuperAdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/super-admin/login");
  }

  if (user.role !== "super_admin") {
    redirect("/akses-ditolak?from=/super-admin&required=super_admin");
  }

  const db = getDb();
  const [totalRow] = await db.select({ value: count() }).from(users);

  return (
    <div className="flex min-h-screen flex-col bg-white lg:flex-row">
      <SuperAdminSidebar
        name={user.name}
        totalAccounts={Number(totalRow?.value ?? 0)}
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
