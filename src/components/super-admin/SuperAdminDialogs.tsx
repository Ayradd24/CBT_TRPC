"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  KeyRound,
  Settings2,
  Upload,
  UserPlus,
} from "lucide-react";
import { type ChangeEvent, type ReactNode, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";
import {
  createUserBySuperAdminSchema,
  resetUserPasswordSchema,
  updateUserBySuperAdminSchema,
} from "@/lib/validators";

export type UserRole = "super_admin" | "admin" | "peserta";

export interface ManagedUserRow {
  id: number;
  name: string;
  username: string;
  role: UserRole;
  isActive: boolean;
  institution: string;
  createdAt: Date;
  updatedAt: Date;
}

type CreateUserValues = z.input<typeof createUserBySuperAdminSchema>;
type UpdateUserValues = z.input<typeof updateUserBySuperAdminSchema>;
type ResetPasswordValues = z.infer<typeof resetUserPasswordSchema>;

interface ParsedImportRow {
  name: string;
  username: string;
  password: string;
  role: UserRole;
  institution: string;
}

interface InvalidImportRow {
  rowNumber: number;
  username: string;
  reason: string;
}

const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: "admin", label: "Admin" },
  { value: "peserta", label: "Peserta" },
  { value: "super_admin", label: "Super Admin" },
];

const INPUT_CLASS =
  "h-[40px] rounded-[8px] border-[#d5ddf0] bg-[#f4f7ff] px-[12px] text-[14px] text-[#1a1b23] shadow-none focus-visible:border-[#0037b0] focus-visible:bg-white focus-visible:ring-[#0037b0]/20";

const SELECT_CLASS =
  "h-[40px] w-full rounded-[8px] border border-[#d5ddf0] bg-[#f4f7ff] px-[12px] text-[14px] text-[#1a1b23] outline-none transition focus:border-[#0037b0] focus:bg-white focus:ring-2 focus:ring-[#0037b0]/20 disabled:cursor-not-allowed disabled:opacity-60";

function ModalShell({
  open,
  title,
  description,
  icon,
  maxWidthClass = "max-w-[500px]",
  children,
}: {
  open: boolean;
  title: string;
  description: string;
  icon: ReactNode;
  maxWidthClass?: string;
  children: ReactNode;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d142e]/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`max-h-[92vh] w-full ${maxWidthClass} overflow-y-auto rounded-[16px] border border-[#d5ddf0] bg-white p-[24px] shadow-[0px_12px_32px_0px_#0d142e29] sm:p-[28px]`}
      >
        <div className="mb-[18px] flex items-start gap-[12px]">
          <div className="flex size-[40px] shrink-0 items-center justify-center rounded-[10px] bg-[#eaf0ff] text-[#0037b0]">
            {icon}
          </div>
          <div>
            <h2 className="font-heading text-[18px] font-semibold leading-[24px] text-[#1a1b23]">
              {title}
            </h2>
            <p className="mt-0.5 text-[13px] leading-[19px] text-[#434655]">
              {description}
            </p>
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}

function PasswordInput({
  value,
  onChange,
  onBlur,
  name,
  placeholder,
  autoComplete,
  toggleLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  name: string;
  placeholder: string;
  autoComplete: string;
  toggleLabel: string;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <Input
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        placeholder={placeholder}
        className={`${INPUT_CLASS} pr-[42px]`}
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        className="absolute inset-y-0 right-0 flex items-center px-[12px] text-[#434655] transition hover:text-[#0037b0]"
        aria-label={toggleLabel}
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

export function CreateUserDialog({
  open,
  onClose,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const utils = trpc.useUtils();

  const form = useForm<CreateUserValues>({
    resolver: zodResolver(createUserBySuperAdminSchema),
    defaultValues: {
      name: "",
      username: "",
      password: "",
      role: "admin",
      institution: "",
    },
  });

  useEffect(() => {
    if (open) {
      form.reset({
        name: "",
        username: "",
        password: "",
        role: "admin",
        institution: "",
      });
    }
  }, [open, form]);

  const createMutation = trpc.superAdmin.createUser.useMutation({
    onSuccess: async (res) => {
      await Promise.all([
        utils.superAdmin.listUsers.invalidate(),
        utils.superAdmin.dashboardOverview.invalidate(),
        utils.superAdmin.listAuditLogs.invalidate(),
      ]);
      onSuccess(`Akun baru @${res.user.username} berhasil ditambahkan.`);
      onClose();
    },
  });

  const handleClose = () => {
    createMutation.reset();
    onClose();
  };

  return (
    <ModalShell
      open={open}
      title="Tambah Akun Baru"
      description="Buat akun baru untuk Super Admin, Admin, atau Peserta. Password akan otomatis di-hash dengan bcrypt."
      icon={<UserPlus className="size-5" />}
    >
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit((vals) => {
            createMutation.mutate({
              name: vals.name,
              username: vals.username,
              password: vals.password,
              role: vals.role,
              institution: vals.institution ?? "",
            });
          })}
          className="flex flex-col gap-[14px]"
        >
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem className="gap-[6px]">
                <FormLabel className="text-[13px] font-medium text-[#1a1b23]">
                  Nama Lengkap
                </FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder="Contoh: Budi Santoso"
                    className={INPUT_CLASS}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-1 gap-[12px] sm:grid-cols-2">
            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem className="gap-[6px]">
                  <FormLabel className="text-[13px] font-medium text-[#1a1b23]">
                    Username
                  </FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      autoCapitalize="none"
                      placeholder="contoh_user"
                      className={INPUT_CLASS}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="role"
              render={({ field }) => (
                <FormItem className="gap-[6px]">
                  <FormLabel className="text-[13px] font-medium text-[#1a1b23]">
                    Peran Akun
                  </FormLabel>
                  <FormControl>
                    <select
                      value={field.value}
                      onChange={(e) => field.onChange(e.target.value as UserRole)}
                      onBlur={field.onBlur}
                      className={SELECT_CLASS}
                    >
                      {ROLE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="institution"
            render={({ field }) => (
              <FormItem className="gap-[6px]">
                <FormLabel className="text-[13px] font-medium text-[#1a1b23]">
                  Nama Instansi / Sekolah (Opsional)
                </FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    value={field.value ?? ""}
                    placeholder="Contoh: SMA Negeri 1 Nusantara"
                    className={INPUT_CLASS}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem className="gap-[6px]">
                <FormLabel className="text-[13px] font-medium text-[#1a1b23]">
                  Password Awal
                </FormLabel>
                <FormControl>
                  <PasswordInput
                    name={field.name}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    autoComplete="new-password"
                    placeholder="Minimal 6 karakter"
                    toggleLabel="Tampilkan atau sembunyikan password"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {createMutation.error ? (
            <Alert
              variant="destructive"
              className="rounded-[8px] border-[#fecaca] bg-[#fee2e2] px-[12px] py-[10px] text-[#991b1b]"
            >
              <AlertDescription className="text-[13px] text-[#991b1b]">
                {createMutation.error.message}
              </AlertDescription>
            </Alert>
          ) : null}

          <div className="flex items-center gap-[10px] pt-[6px]">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={createMutation.isPending}
              className="h-[42px] flex-1 cursor-pointer rounded-[8px] border-[#d5ddf0] bg-[#f4f7ff] text-[14px] font-medium text-[#1a1b23] shadow-none hover:bg-[#eaf0ff]"
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending}
              className="h-[42px] flex-1 cursor-pointer rounded-[8px] bg-[#0037b0] text-[14px] font-medium text-white shadow-none hover:bg-[#002c8f]"
            >
              {createMutation.isPending ? "Menyimpan..." : "Buat Akun"}
            </Button>
          </div>
        </form>
      </Form>
    </ModalShell>
  );
}

export function EditUserDialog({
  user,
  currentUserId,
  onClose,
  onSuccess,
}: {
  user: ManagedUserRow | null;
  currentUserId: number;
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const utils = trpc.useUtils();

  const form = useForm<UpdateUserValues>({
    resolver: zodResolver(updateUserBySuperAdminSchema),
    defaultValues: {
      userId: user?.id ?? 1,
      name: user?.name ?? "",
      username: user?.username ?? "",
      role: user?.role ?? "peserta",
      institution: user?.institution ?? "",
    },
  });

  useEffect(() => {
    if (user) {
      form.reset({
        userId: user.id,
        name: user.name,
        username: user.username,
        role: user.role,
        institution: user.institution,
      });
    }
  }, [user, form]);

  const updateMutation = trpc.superAdmin.updateUser.useMutation({
    onSuccess: async (res) => {
      await Promise.all([
        utils.superAdmin.listUsers.invalidate(),
        utils.superAdmin.dashboardOverview.invalidate(),
        utils.superAdmin.listAuditLogs.invalidate(),
        utils.auth.me.invalidate(),
      ]);
      onSuccess(`Pengaturan akun @${res.user.username} berhasil disimpan.`);
      onClose();
    },
  });

  const handleClose = () => {
    updateMutation.reset();
    onClose();
  };

  const isSelf = user?.id === currentUserId;

  return (
    <ModalShell
      open={Boolean(user)}
      title="Pengaturan Akun"
      description={
        user
          ? `Ubah data akun, username, peran, atau instansi untuk @${user.username}.`
          : ""
      }
      icon={<Settings2 className="size-5" />}
    >
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit((vals) => {
            updateMutation.mutate({
              userId: vals.userId,
              name: vals.name,
              username: vals.username,
              role: vals.role,
              institution: vals.institution ?? "",
            });
          })}
          className="flex flex-col gap-[14px]"
        >
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem className="gap-[6px]">
                <FormLabel className="text-[13px] font-medium text-[#1a1b23]">
                  Nama Lengkap
                </FormLabel>
                <FormControl>
                  <Input {...field} className={INPUT_CLASS} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-1 gap-[12px] sm:grid-cols-2">
            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem className="gap-[6px]">
                  <FormLabel className="text-[13px] font-medium text-[#1a1b23]">
                    Username
                  </FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      autoCapitalize="none"
                      className={INPUT_CLASS}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="role"
              render={({ field }) => (
                <FormItem className="gap-[6px]">
                  <FormLabel className="text-[13px] font-medium text-[#1a1b23]">
                    Peran Akun
                  </FormLabel>
                  <FormControl>
                    <select
                      value={field.value}
                      disabled={isSelf}
                      onChange={(e) => field.onChange(e.target.value as UserRole)}
                      onBlur={field.onBlur}
                      className={SELECT_CLASS}
                    >
                      {ROLE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </FormControl>
                  {isSelf ? (
                    <p className="text-[11px] text-[#434655]">
                      Peran akun yang sedang digunakan tidak dapat diturunkan.
                    </p>
                  ) : null}
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="institution"
            render={({ field }) => (
              <FormItem className="gap-[6px]">
                <FormLabel className="text-[13px] font-medium text-[#1a1b23]">
                  Nama Instansi / Sekolah
                </FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    value={field.value ?? ""}
                    placeholder="(Nama Instansi)"
                    className={INPUT_CLASS}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {updateMutation.error ? (
            <Alert
              variant="destructive"
              className="rounded-[8px] border-[#fecaca] bg-[#fee2e2] px-[12px] py-[10px] text-[#991b1b]"
            >
              <AlertDescription className="text-[13px] text-[#991b1b]">
                {updateMutation.error.message}
              </AlertDescription>
            </Alert>
          ) : null}

          <div className="flex items-center gap-[10px] pt-[6px]">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={updateMutation.isPending}
              className="h-[42px] flex-1 cursor-pointer rounded-[8px] border-[#d5ddf0] bg-[#f4f7ff] text-[14px] font-medium text-[#1a1b23] shadow-none hover:bg-[#eaf0ff]"
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={updateMutation.isPending}
              className="h-[42px] flex-1 cursor-pointer rounded-[8px] bg-[#0037b0] text-[14px] font-medium text-white shadow-none hover:bg-[#002c8f]"
            >
              {updateMutation.isPending ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </div>
        </form>
      </Form>
    </ModalShell>
  );
}

export function ResetPasswordDialog({
  user,
  onClose,
  onSuccess,
}: {
  user: ManagedUserRow | null;
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const utils = trpc.useUtils();

  const form = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetUserPasswordSchema),
    defaultValues: {
      userId: user?.id ?? 1,
      newPassword: "",
      confirmNewPassword: "",
    },
  });

  useEffect(() => {
    if (user) {
      form.reset({
        userId: user.id,
        newPassword: "",
        confirmNewPassword: "",
      });
    }
  }, [user, form]);

  const resetMutation = trpc.superAdmin.resetUserPassword.useMutation({
    onSuccess: async (res) => {
      await utils.superAdmin.listAuditLogs.invalidate();
      onSuccess(`Password akun @${res.username} berhasil diperbarui.`);
      onClose();
    },
  });

  const handleClose = () => {
    resetMutation.reset();
    onClose();
  };

  return (
    <ModalShell
      open={Boolean(user)}
      title="Ganti Password Akun"
      description={
        user
          ? `Tetapkan password baru untuk ${user.name} (@${user.username}). Password baru akan langsung di-hash dengan bcrypt.`
          : ""
      }
      icon={<KeyRound className="size-5" />}
    >
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit((vals) => resetMutation.mutate(vals))}
          className="flex flex-col gap-[14px]"
        >
          <FormField
            control={form.control}
            name="newPassword"
            render={({ field }) => (
              <FormItem className="gap-[6px]">
                <FormLabel className="text-[13px] font-medium text-[#1a1b23]">
                  Password Baru
                </FormLabel>
                <FormControl>
                  <PasswordInput
                    name={field.name}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    autoComplete="new-password"
                    placeholder="Minimal 6 karakter"
                    toggleLabel="Tampilkan atau sembunyikan password baru"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="confirmNewPassword"
            render={({ field }) => (
              <FormItem className="gap-[6px]">
                <FormLabel className="text-[13px] font-medium text-[#1a1b23]">
                  Konfirmasi Password Baru
                </FormLabel>
                <FormControl>
                  <PasswordInput
                    name={field.name}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    autoComplete="new-password"
                    placeholder="Ulangi password baru"
                    toggleLabel="Tampilkan atau sembunyikan konfirmasi password"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {resetMutation.error ? (
            <Alert
              variant="destructive"
              className="rounded-[8px] border-[#fecaca] bg-[#fee2e2] px-[12px] py-[10px] text-[#991b1b]"
            >
              <AlertDescription className="text-[13px] text-[#991b1b]">
                {resetMutation.error.message}
              </AlertDescription>
            </Alert>
          ) : null}

          <div className="flex items-center gap-[10px] pt-[6px]">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={resetMutation.isPending}
              className="h-[42px] flex-1 cursor-pointer rounded-[8px] border-[#d5ddf0] bg-[#f4f7ff] text-[14px] font-medium text-[#1a1b23] shadow-none hover:bg-[#eaf0ff]"
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={resetMutation.isPending}
              className="h-[42px] flex-1 cursor-pointer rounded-[8px] bg-[#0037b0] text-[14px] font-medium text-white shadow-none hover:bg-[#002c8f]"
            >
              {resetMutation.isPending ? "Menyimpan..." : "Simpan Password Baru"}
            </Button>
          </div>
        </form>
      </Form>
    </ModalShell>
  );
}

export function BulkImportUsersDialog({
  open,
  onClose,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const utils = trpc.useUtils();
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState("");
  const [fileName, setFileName] = useState("");
  const [validRows, setValidRows] = useState<ParsedImportRow[]>([]);
  const [invalidRows, setInvalidRows] = useState<InvalidImportRow[]>([]);

  const handleClose = () => {
    setParseError("");
    setFileName("");
    setValidRows([]);
    setInvalidRows([]);
    importMutation.reset();
    onClose();
  };

  const importMutation = trpc.superAdmin.bulkImportUsers.useMutation({
    onSuccess: async (res) => {
      await Promise.all([
        utils.superAdmin.listUsers.invalidate(),
        utils.superAdmin.dashboardOverview.invalidate(),
        utils.superAdmin.listAuditLogs.invalidate(),
      ]);
      onSuccess(
        `Impor massal selesai: ${res.importedCount} akun baru dibuat${
          res.skippedCount > 0 ? `, ${res.skippedCount} duplikat dilewati` : ""
        }.`
      );
      setParseError("");
      setFileName("");
      setValidRows([]);
      setInvalidRows([]);
      onClose();
    },
  });

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setParseError("");
    setFileName(file.name);
    setParsing(true);
    importMutation.reset();

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/super-admin/parse-import", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        setParseError(json.error ?? "Gagal membaca file impor.");
        setValidRows([]);
        setInvalidRows([]);
      } else {
        setValidRows(json.validRows ?? []);
        setInvalidRows(json.invalidRows ?? []);
      }
    } catch {
      setParseError("Terjadi kesalahan saat mengunggah file impor.");
    } finally {
      setParsing(false);
      e.target.value = "";
    }
  };

  return (
    <ModalShell
      open={open}
      title="Import Akun Massal (Excel / CSV)"
      description="Unggah daftar peserta atau admin sekaligus dari file .xlsx atau .csv untuk ratusan pengguna."
      icon={<FileSpreadsheet className="size-5" />}
      maxWidthClass="max-w-[640px]"
    >
      <div className="flex flex-col gap-[16px]">
        <div className="flex flex-wrap items-center justify-between gap-[10px] rounded-[10px] border border-[#d5ddf0] bg-[#f4f7ff] p-[14px]">
          <div className="text-[13px] text-[#434655]">
            <p className="font-medium text-[#1a1b23]">
              1. Unduh template kolom baku
            </p>
            <p className="text-[12px]">
              Kolom: <code className="font-mono">name</code>,{" "}
              <code className="font-mono">username</code>,{" "}
              <code className="font-mono">password</code>,{" "}
              <code className="font-mono">role</code>,{" "}
              <code className="font-mono">institution</code>
            </p>
          </div>
          <div className="flex items-center gap-[8px]">
            <a
              href="/api/super-admin/import-template?format=xlsx"
              className="inline-flex h-[34px] items-center gap-[6px] rounded-[8px] border border-[#d5ddf0] bg-white px-[12px] text-[12px] font-medium text-[#0037b0] transition hover:bg-[#eaf0ff]"
            >
              <Download className="size-3.5" />
              Template .xlsx
            </a>
            <a
              href="/api/super-admin/import-template?format=csv"
              className="inline-flex h-[34px] items-center gap-[6px] rounded-[8px] border border-[#d5ddf0] bg-white px-[12px] text-[12px] font-medium text-[#434655] transition hover:bg-[#eaf0ff]"
            >
              <Download className="size-3.5" />
              Template .csv
            </a>
          </div>
        </div>

        <label className="flex cursor-pointer flex-col items-center justify-center gap-[8px] rounded-[12px] border border-dashed border-[#0037b0]/45 bg-[#f9fbff] px-4 py-6 text-center transition hover:bg-[#eaf0ff]/50">
          <Upload className="size-6 text-[#0037b0]" />
          <div className="text-[13px]">
            <span className="font-medium text-[#0037b0]">
              {parsing
                ? "Memproses file..."
                : fileName || "Pilih file .xlsx atau .csv untuk diunggah"}
            </span>
            <p className="mt-0.5 text-[12px] text-[#434655]">
              Maksimal 600 baris per unggahan (password otomatis di-hash bcrypt)
            </p>
          </div>
          <input
            type="file"
            accept=".xlsx,.csv,.txt"
            onChange={handleFileChange}
            disabled={parsing || importMutation.isPending}
            className="hidden"
          />
        </label>

        {parseError ? (
          <Alert
            variant="destructive"
            className="rounded-[8px] border-[#fecaca] bg-[#fee2e2] px-[12px] py-[10px] text-[#991b1b]"
          >
            <AlertDescription className="text-[13px] text-[#991b1b]">
              {parseError}
            </AlertDescription>
          </Alert>
        ) : null}

        {validRows.length > 0 || invalidRows.length > 0 ? (
          <div className="flex flex-col gap-[10px]">
            <div className="flex flex-wrap items-center gap-[10px] text-[13px]">
              <span className="rounded-full bg-[#dcfce7] px-[10px] py-[3px] font-medium text-[#14532d]">
                {validRows.length} baris valid siap diimpor
              </span>
              {invalidRows.length > 0 ? (
                <span className="rounded-full bg-[#fee2e2] px-[10px] py-[3px] font-medium text-[#991b1b]">
                  {invalidRows.length} baris gagal validasi
                </span>
              ) : null}
            </div>

            {validRows.length > 0 ? (
              <div className="max-h-[180px] overflow-auto rounded-[8px] border border-[#d5ddf0]">
                <table className="w-full border-collapse text-left text-[12px]">
                  <thead className="bg-[#f4f7ff] text-[#434655]">
                    <tr>
                      <th className="px-[10px] py-[8px]">Nama</th>
                      <th className="px-[10px] py-[8px]">Username</th>
                      <th className="px-[10px] py-[8px]">Peran</th>
                      <th className="px-[10px] py-[8px]">Instansi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eaf0ff]">
                    {validRows.slice(0, 8).map((r, i) => (
                      <tr key={`${r.username}-${i}`}>
                        <td className="px-[10px] py-[6px] font-medium text-[#1a1b23]">
                          {r.name}
                        </td>
                        <td className="px-[10px] py-[6px] font-mono text-[#0037b0]">
                          @{r.username}
                        </td>
                        <td className="px-[10px] py-[6px]">{r.role}</td>
                        <td className="px-[10px] py-[6px] text-[#434655]">
                          {r.institution || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {validRows.length > 8 ? (
                  <p className="border-t border-[#eaf0ff] bg-[#f9fbff] px-3 py-1.5 text-[11px] text-[#434655]">
                    + {validRows.length - 8} baris lainnya siap diimpor
                  </p>
                ) : null}
              </div>
            ) : null}

            {invalidRows.length > 0 ? (
              <div className="max-h-[120px] overflow-auto rounded-[8px] border border-[#fecaca] bg-[#fff5f5] p-[10px] text-[12px] text-[#991b1b]">
                {invalidRows.slice(0, 10).map((err) => (
                  <p key={`${err.rowNumber}-${err.username}`}>
                    Baris {err.rowNumber} ({err.username}): {err.reason}
                  </p>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        {importMutation.error ? (
          <Alert
            variant="destructive"
            className="rounded-[8px] border-[#fecaca] bg-[#fee2e2] px-[12px] py-[10px] text-[#991b1b]"
          >
            <AlertDescription className="text-[13px] text-[#991b1b]">
              {importMutation.error.message}
            </AlertDescription>
          </Alert>
        ) : null}

        <div className="flex items-center gap-[10px] pt-[6px]">
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={importMutation.isPending}
            className="h-[42px] flex-1 cursor-pointer rounded-[8px] border-[#d5ddf0] bg-[#f4f7ff] text-[14px] font-medium text-[#1a1b23] shadow-none hover:bg-[#eaf0ff]"
          >
            Batal
          </Button>
          <Button
            type="button"
            disabled={validRows.length === 0 || importMutation.isPending}
            onClick={() => importMutation.mutate({ rows: validRows })}
            className="h-[42px] flex-1 cursor-pointer rounded-[8px] bg-[#0037b0] text-[14px] font-medium text-white shadow-none hover:bg-[#002c8f] disabled:opacity-50"
          >
            {importMutation.isPending
              ? "Mengimpor akun..."
              : `Impor ${validRows.length} Akun`}
          </Button>
        </div>
      </div>
    </ModalShell>
  );
}
