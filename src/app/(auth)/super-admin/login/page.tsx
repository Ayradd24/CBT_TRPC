import { LoginFormCard } from "@/components/auth/LoginFormCard";

export default function SuperAdminLoginPage() {
  return (
    <LoginFormCard
      role="super_admin"
      subtitle="Super Admin"
      title="Masuk ke Panel Super Admin"
      description="Kelola seluruh akun admin dan peserta, atur peran, serta perbarui kata sandi pengguna."
      usernameLabel="Username Super Admin"
      usernamePlaceholder="superadmin"
      submitLabel="Masuk ke Panel Super Admin"
      redirectTo="/super-admin"
      demoUsername="superadmin"
      demoPassword="SuperAdmin123!"
      demoCaption="Demo Super Admin"
      switchRoleHref="/admin/login"
      switchRoleLabel="← Masuk sebagai Administrator"
      secondarySwitchHref="/login"
      secondarySwitchLabel="← Portal Peserta"
    />
  );
}
