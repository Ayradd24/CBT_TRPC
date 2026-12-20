import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { HistoryNavArrows } from "@/components/HistoryNavArrows";
import { PesertaSidebar } from "@/components/layout/PesertaSidebar";
import { getCurrentUser } from "@/server/auth";

export default async function PesertaPortalLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role === "super_admin") {
    redirect("/super-admin");
  }

  if (user.role !== "peserta") {
    redirect("/admin");
  }

  return (
    <div className="flex min-h-screen flex-col bg-white lg:flex-row">
      <PesertaSidebar participantName={user.name} />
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
