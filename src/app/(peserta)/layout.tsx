import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { getCurrentUser } from "@/server/auth";

export default async function PesertaAuthLayout({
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

  return <>{children}</>;
}
