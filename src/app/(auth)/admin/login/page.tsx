import { LoginFormCard } from "@/components/auth/LoginFormCard";

export default function AdminLoginPage() {
  return (
    <LoginFormCard
      role="admin"
      subtitle="Panel Admin"
      title="Masuk ke Panel Admin"
      description="Gunakan akun administrator untuk mengelola kelas, paket soal, dan hasil ujian."
      usernameLabel="Username Admin"
      usernamePlaceholder="admin"
      submitLabel="Masuk ke Panel Admin"
      redirectTo="/admin"
      demoUsername="admin"
      demoPassword="Admin123!"
      demoCaption="Demo Admin"
      switchRoleHref="/login"
      switchRoleLabel="← Masuk sebagai Peserta"
      secondarySwitchHref="/super-admin/login"
      secondarySwitchLabel="Masuk sebagai Super Admin →"
    />
  );
}
