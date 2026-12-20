import { LoginFormCard } from "@/components/auth/LoginFormCard";

export default function PesertaLoginPage() {
  return (
    <LoginFormCard
      role="peserta"
      subtitle="Portal Peserta"
      title="Masuk ke Akun Peserta"
      description="Masukkan username dan kata sandi terdaftar untuk melihat kelas serta mengikuti ujian."
      usernameLabel="Username Peserta"
      usernamePlaceholder="peserta"
      submitLabel="Masuk ke Portal Peserta"
      redirectTo="/"
      demoUsername="peserta"
      demoPassword="Peserta123!"
      demoCaption="Demo Peserta"
      registerHref="/register"
      switchRoleHref="/admin/login"
      switchRoleLabel="Masuk sebagai Administrator →"
    />
  );
}
