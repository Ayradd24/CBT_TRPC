"use client";

import {
  Ban,
  CheckCircle2,
  FileSpreadsheet,
  KeyRound,
  Search,
  Settings2,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useDeferredValue, useState } from "react";
import {
  BulkImportUsersDialog,
  CreateUserDialog,
  EditUserDialog,
  type ManagedUserRow,
  ResetPasswordDialog,
  type UserRole,
} from "@/components/super-admin/SuperAdminDialogs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";

type RoleFilter = "all" | UserRole;
type StatusFilter = "all" | "active" | "inactive";

const ROLE_TABS: { value: RoleFilter; label: string }[] = [
  { value: "all", label: "Semua Peran" },
  { value: "super_admin", label: "Super Admin" },
  { value: "admin", label: "Admin" },
  { value: "peserta", label: "Peserta" },
];

const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Semua Status" },
  { value: "active", label: "Aktif" },
  { value: "inactive", label: "Nonaktif" },
];

const ROLE_BADGE_STYLE: Record<UserRole, { label: string; className: string }> =
  {
    super_admin: {
      label: "Super Admin",
      className: "bg-[#dce1ff] text-[#0037b0]",
    },
    admin: {
      label: "Admin",
      className: "bg-[#eaf0ff] text-[#1d2c63]",
    },
    peserta: {
      label: "Peserta",
      className: "bg-[#dcfce7] text-[#14532d]",
    },
  };

export default function SuperAdminAkunPage() {
  const router = useRouter();
  const utils = trpc.useUtils();

  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);

  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<ManagedUserRow | null>(null);
  const [resettingUser, setResettingUser] = useState<ManagedUserRow | null>(
    null
  );
  const [togglingUser, setTogglingUser] = useState<ManagedUserRow | null>(null);
  const [deletingUser, setDeletingUser] = useState<ManagedUserRow | null>(null);

  const { data, isLoading } = trpc.superAdmin.listUsers.useQuery({
    role: roleFilter,
    status: statusFilter,
    search: deferredSearch,
  });

  const invalidateUserViews = async () => {
    await Promise.all([
      utils.superAdmin.listUsers.invalidate(),
      utils.superAdmin.dashboardOverview.invalidate(),
      utils.superAdmin.listAuditLogs.invalidate(),
    ]);
  };

  const toggleStatusMutation = trpc.superAdmin.toggleUserStatus.useMutation({
    onSuccess: async (res) => {
      setTogglingUser(null);
      setBanner({
        type: "success",
        text: `Akun @${res.user.username} berhasil ${
          res.user.isActive ? "diaktifkan kembali" : "dinonaktifkan sementara"
        }.`,
      });
      await invalidateUserViews();
      router.refresh();
    },
    onError: (err) => {
      setTogglingUser(null);
      setBanner({ type: "error", text: err.message });
    },
  });

  const deleteMutation = trpc.superAdmin.deleteUser.useMutation({
    onSuccess: async () => {
      const removedUsername = deletingUser?.username ?? "pengguna";
      setDeletingUser(null);
      setBanner({
        type: "success",
        text: `Akun @${removedUsername} berhasil dihapus.`,
      });
      await invalidateUserViews();
      router.refresh();
    },
    onError: (err) => {
      setDeletingUser(null);
      setBanner({
        type: "error",
        text: err.message,
      });
    },
  });

  const stats = data?.stats ?? {
    totalCount: 0,
    superAdminCount: 0,
    adminCount: 0,
    pesertaCount: 0,
    activeCount: 0,
    inactiveCount: 0,
  };
  const usersList = data?.users ?? [];
  const currentUserId = data?.currentUserId ?? -1;

  const showSuccessBanner = (text: string) => {
    setBanner({ type: "success", text });
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-[24px]">
      {/* Header */}
      <div className="flex flex-col justify-between gap-[16px] lg:flex-row lg:items-center">
        <div>
          <h1 className="font-heading text-[28px] font-semibold leading-[34px] text-[#1a1b23]">
            Manajemen Akun Pengguna
          </h1>
          <p className="mt-1 text-[14px] text-[#434655]">
            Tambah akun satuan atau impor Excel/CSV massal, atur peran, reset
            password, serta aktif/nonaktifkan akun sementara.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-[10px]">
          <Button
            type="button"
            variant="outline"
            onClick={() => setImportOpen(true)}
            className="h-[42px] cursor-pointer rounded-[8px] border-[#d5ddf0] bg-[#f4f7ff] px-[16px] text-[14px] font-medium text-[#1d2c63] shadow-none hover:bg-[#eaf0ff]"
          >
            <FileSpreadsheet className="size-4 text-[#0037b0]" />
            Import Excel / CSV
          </Button>

          <Button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="h-[42px] cursor-pointer rounded-[8px] bg-[#0037b0] px-[18px] text-[14px] font-medium text-white shadow-none hover:bg-[#002c8f]"
          >
            <UserPlus className="size-4" />
            Tambah Akun Baru
          </Button>
        </div>
      </div>

      {/* KPI Ringkasan */}
      <div className="grid grid-cols-1 gap-[16px] sm:grid-cols-2 xl:grid-cols-4">
        <Card className="flex-row items-center justify-between gap-[12px] rounded-[12px] border-[#d5ddf0] bg-white p-[20px] shadow-none">
          <div>
            <p className="text-[12px] font-medium leading-[16px] tracking-[0.2px] text-[#434655]">
              Total Akun
            </p>
            <p className="mt-[6px] font-heading text-[28px] font-semibold leading-[32px] text-[#1a1b23]">
              {stats.totalCount}
            </p>
            <p className="mt-1 text-[11px] text-[#434655]">
              {stats.activeCount} aktif • {stats.inactiveCount} nonaktif
            </p>
          </div>
          <div className="flex size-[44px] items-center justify-center rounded-[10px] bg-[#eaf0ff] text-[#0037b0]">
            <Users className="size-5" />
          </div>
        </Card>

        <Card className="flex-row items-center justify-between gap-[12px] rounded-[12px] border-[#d5ddf0] bg-white p-[20px] shadow-none">
          <div>
            <p className="text-[12px] font-medium leading-[16px] tracking-[0.2px] text-[#434655]">
              Super Admin
            </p>
            <p className="mt-[6px] font-heading text-[28px] font-semibold leading-[32px] text-[#0037b0]">
              {stats.superAdminCount}
            </p>
          </div>
          <div className="flex size-[44px] items-center justify-center rounded-[10px] bg-[#dce1ff] text-[#0037b0]">
            <ShieldCheck className="size-5" />
          </div>
        </Card>

        <Card className="flex-row items-center justify-between gap-[12px] rounded-[12px] border-[#d5ddf0] bg-white p-[20px] shadow-none">
          <div>
            <p className="text-[12px] font-medium leading-[16px] tracking-[0.2px] text-[#434655]">
              Akun Admin
            </p>
            <p className="mt-[6px] font-heading text-[28px] font-semibold leading-[32px] text-[#1d2c63]">
              {stats.adminCount}
            </p>
          </div>
          <div className="flex size-[44px] items-center justify-center rounded-[10px] bg-[#eaf0ff] text-[#1d2c63]">
            <UserCog className="size-5" />
          </div>
        </Card>

        <Card className="flex-row items-center justify-between gap-[12px] rounded-[12px] border-[#d5ddf0] bg-white p-[20px] shadow-none">
          <div>
            <p className="text-[12px] font-medium leading-[16px] tracking-[0.2px] text-[#434655]">
              Akun Peserta
            </p>
            <p className="mt-[6px] font-heading text-[28px] font-semibold leading-[32px] text-[#14532d]">
              {stats.pesertaCount}
            </p>
          </div>
          <div className="flex size-[44px] items-center justify-center rounded-[10px] bg-[#dcfce7] text-[#14532d]">
            <UserCheck className="size-5" />
          </div>
        </Card>
      </div>

      {/* Feedback Banner */}
      {banner ? (
        <Alert
          variant={banner.type === "error" ? "destructive" : "default"}
          className={
            banner.type === "error"
              ? "rounded-[10px] border-[#fecaca] bg-[#fee2e2] px-[16px] py-[12px] text-[#991b1b]"
              : "rounded-[10px] border-[#bbf7d0] bg-[#dcfce7] px-[16px] py-[12px] text-[#14532d]"
          }
        >
          <AlertDescription
            className={cn(
              "flex items-center justify-between gap-2 text-[13px] font-medium",
              banner.type === "error" ? "text-[#991b1b]" : "text-[#14532d]"
            )}
          >
            <span>{banner.text}</span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="text-[12px] underline opacity-80 hover:opacity-100"
            >
              Tutup
            </button>
          </AlertDescription>
        </Alert>
      ) : null}

      {/* Filter & Pencarian */}
      <Card className="flex-col gap-[12px] rounded-[12px] border-[#d5ddf0] bg-white p-[16px] shadow-none">
        <div className="flex flex-col justify-between gap-[12px] md:flex-row md:items-center">
          <div className="flex flex-wrap items-center gap-[8px]">
            {ROLE_TABS.map((tab) => {
              const active = roleFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setRoleFilter(tab.value)}
                  className={cn(
                    "cursor-pointer rounded-[8px] px-[13px] py-[7px] text-[13px] font-medium transition",
                    active
                      ? "bg-[#0037b0] text-white"
                      : "border border-[#d5ddf0] bg-[#f4f7ff] text-[#434655] hover:bg-[#eaf0ff] hover:text-[#1d2c63]"
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:max-w-[290px]">
            <Search className="pointer-events-none absolute left-[12px] top-1/2 size-4 -translate-y-1/2 text-[#434655]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, username, instansi..."
              className="h-[40px] rounded-[8px] border-[#d5ddf0] bg-[#f4f7ff] pl-[36px] pr-[12px] text-[13px] text-[#1a1b23] shadow-none focus-visible:border-[#0037b0] focus-visible:bg-white focus-visible:ring-[#0037b0]/20"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-[8px] border-t border-[#eaf0ff] pt-[10px]">
          <span className="text-[12px] font-medium text-[#434655]">
            Status akun:
          </span>
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={cn(
                  "cursor-pointer rounded-full px-[12px] py-[4px] text-[12px] font-medium transition",
                  active
                    ? "bg-[#dce1ff] text-[#0037b0]"
                    : "bg-[#f4f7ff] text-[#434655] hover:bg-[#eaf0ff]"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Tabel Daftar Akun */}
      <Card className="overflow-hidden rounded-[12px] border-[#d5ddf0] bg-white py-0 shadow-none">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#d5ddf0] bg-[#f4f7ff] text-[12px] font-semibold uppercase tracking-[0.4px] text-[#434655]">
                <th className="px-[20px] py-[14px]">Nama Pengguna</th>
                <th className="px-[16px] py-[14px]">Username</th>
                <th className="px-[16px] py-[14px]">Peran</th>
                <th className="px-[16px] py-[14px]">Status</th>
                <th className="px-[16px] py-[14px]">Instansi</th>
                <th className="px-[20px] py-[14px] text-right">Pengaturan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eaf0ff] text-[14px]">
              {isLoading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-[20px] py-[40px] text-center text-[#434655]"
                  >
                    Memuat daftar akun...
                  </td>
                </tr>
              ) : usersList.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-[20px] py-[40px] text-center text-[#434655]"
                  >
                    Tidak ada akun yang cocok dengan filter atau pencarian saat
                    ini.
                  </td>
                </tr>
              ) : (
                usersList.map((u) => {
                  const roleBadge = ROLE_BADGE_STYLE[u.role];
                  const isSelf = u.id === currentUserId;
                  return (
                    <tr
                      key={u.id}
                      className={cn(
                        "transition-colors hover:bg-[#f9fbff]",
                        !u.isActive && "bg-[#fffafa]"
                      )}
                    >
                      <td className="px-[20px] py-[14px]">
                        <div className="flex items-center gap-[8px]">
                          <span
                            className={cn(
                              "font-medium text-[#1a1b23]",
                              !u.isActive && "text-[#6b7280] line-through"
                            )}
                          >
                            {u.name}
                          </span>
                          {isSelf ? (
                            <span className="rounded-full bg-[#e2e9fc] px-[8px] py-[2px] text-[11px] font-medium text-[#1d2c63]">
                              Akun Anda
                            </span>
                          ) : null}
                        </div>
                      </td>

                      <td className="px-[16px] py-[14px] font-mono text-[13px] text-[#0037b0]">
                        @{u.username}
                      </td>

                      <td className="px-[16px] py-[14px]">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full px-[10px] py-[3px] text-[12px] font-medium",
                            roleBadge.className
                          )}
                        >
                          {roleBadge.label}
                        </span>
                      </td>

                      <td className="px-[16px] py-[14px]">
                        {u.isActive ? (
                          <span className="inline-flex items-center gap-[6px] rounded-full bg-[#dcfce7] px-[10px] py-[3px] text-[12px] font-medium text-[#14532d]">
                            <span className="size-[6px] rounded-full bg-[#15803d]" />
                            Aktif
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-[6px] rounded-full bg-[#fee2e2] px-[10px] py-[3px] text-[12px] font-medium text-[#991b1b]">
                            Nonaktif
                          </span>
                        )}
                      </td>

                      <td className="px-[16px] py-[14px] text-[13px] text-[#434655]">
                        {u.institution || "—"}
                      </td>

                      <td className="px-[20px] py-[14px]">
                        <div className="flex items-center justify-end gap-[6px]">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setEditingUser(u)}
                            className="h-[34px] cursor-pointer rounded-[8px] border-[#d5ddf0] bg-[#f4f7ff] px-[10px] text-[12px] font-medium text-[#1d2c63] shadow-none hover:bg-[#eaf0ff]"
                          >
                            <Settings2 className="size-3.5" />
                            Atur
                          </Button>

                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setResettingUser(u)}
                            className="h-[34px] cursor-pointer rounded-[8px] border-[#d5ddf0] bg-white px-[10px] text-[12px] font-medium text-[#0037b0] shadow-none hover:bg-[#eaf0ff]"
                          >
                            <KeyRound className="size-3.5" />
                            Password
                          </Button>

                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isSelf}
                            onClick={() => setTogglingUser(u)}
                            className={cn(
                              "h-[34px] cursor-pointer rounded-[8px] px-[10px] text-[12px] font-medium shadow-none disabled:cursor-not-allowed disabled:opacity-45",
                              u.isActive
                                ? "border-[#fde68a] bg-[#fef3c7] text-[#78350f] hover:bg-[#fde68a]"
                                : "border-[#bbf7d0] bg-[#dcfce7] text-[#14532d] hover:bg-[#bbf7d0]"
                            )}
                          >
                            {u.isActive ? (
                              <>
                                <Ban className="size-3.5" />
                                Nonaktifkan
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="size-3.5" />
                                Aktifkan
                              </>
                            )}
                          </Button>

                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isSelf}
                            onClick={() => setDeletingUser(u)}
                            aria-label={`Hapus akun ${u.username}`}
                            className="h-[34px] cursor-pointer rounded-[8px] border-[#fecaca] bg-[#fee2e2] px-[10px] text-[12px] font-medium text-[#991b1b] shadow-none hover:bg-[#fecaca] disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            <Trash2 className="size-3.5" />
                            Hapus
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Modals */}
      <CreateUserDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSuccess={showSuccessBanner}
      />

      <BulkImportUsersDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onSuccess={showSuccessBanner}
      />

      <EditUserDialog
        user={editingUser}
        currentUserId={currentUserId}
        onClose={() => setEditingUser(null)}
        onSuccess={showSuccessBanner}
      />

      <ResetPasswordDialog
        user={resettingUser}
        onClose={() => setResettingUser(null)}
        onSuccess={showSuccessBanner}
      />

      <ConfirmDialog
        open={Boolean(togglingUser)}
        title={
          togglingUser?.isActive
            ? "Nonaktifkan Akun Sementara?"
            : "Aktifkan Akun Kembali?"
        }
        description={
          togglingUser
            ? togglingUser.isActive
              ? `Akun ${togglingUser.name} (@${togglingUser.username}) tidak akan dapat masuk dan sesi aktifnya langsung diputus hingga Anda mengaktifkannya kembali.`
              : `Akun ${togglingUser.name} (@${togglingUser.username}) akan dapat masuk kembali ke sistem.`
            : undefined
        }
        confirmLabel={
          togglingUser?.isActive ? "Ya, Nonaktifkan" : "Ya, Aktifkan"
        }
        cancelLabel="Batal"
        tone={togglingUser?.isActive ? "danger" : "primary"}
        loading={toggleStatusMutation.isPending}
        onCancel={() => setTogglingUser(null)}
        onConfirm={() => {
          if (togglingUser) {
            toggleStatusMutation.mutate({
              userId: togglingUser.id,
              isActive: !togglingUser.isActive,
            });
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingUser)}
        title="Hapus Akun Pengguna?"
        description={
          deletingUser
            ? `Apakah Anda yakin ingin menghapus akun ${deletingUser.name} (@${deletingUser.username})? Riwayat ujian atau keanggotaan kelas akun ini juga akan dihapus permanen.`
            : undefined
        }
        confirmLabel="Ya, Hapus Akun"
        cancelLabel="Batal"
        tone="danger"
        loading={deleteMutation.isPending}
        onCancel={() => setDeletingUser(null)}
        onConfirm={() => {
          if (deletingUser) {
            deleteMutation.mutate({ userId: deletingUser.id });
          }
        }}
      />
    </div>
  );
}
