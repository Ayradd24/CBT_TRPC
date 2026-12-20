import { z } from "zod";

const usernameRule = z
  .string()
  .trim()
  .min(3, "Username minimal 3 karakter")
  .max(50, "Username maksimal 50 karakter")
  .regex(
    /^[a-zA-Z0-9._-]+$/,
    "Username hanya boleh huruf, angka, titik, underscore, atau tanda hubung"
  );

export const loginSchema = z.object({
  username: z.string().trim().min(3, "Username minimal 3 karakter").max(80),
  password: z.string().min(4, "Kata sandi minimal 4 karakter"),
  rememberMe: z.boolean().default(true),
  expectedRole: z.enum(["super_admin", "admin", "peserta"]).optional(),
});

export const userRoleSchema = z.enum(["super_admin", "admin", "peserta"]);

export const createUserBySuperAdminSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(80),
  username: usernameRule,
  password: z.string().min(6, "Password minimal 6 karakter").max(100),
  role: userRoleSchema,
  institution: z.string().trim().max(100).optional().default(""),
});

export const updateUserBySuperAdminSchema = z.object({
  userId: z.number().int().positive(),
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(80),
  username: usernameRule,
  role: userRoleSchema,
  institution: z.string().trim().max(100).optional().default(""),
});

export const resetUserPasswordSchema = z
  .object({
    userId: z.number().int().positive(),
    newPassword: z
      .string()
      .min(6, "Password baru minimal 6 karakter")
      .max(100),
    confirmNewPassword: z.string().min(1, "Konfirmasi password wajib diisi"),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: "Konfirmasi password baru tidak sama",
    path: ["confirmNewPassword"],
  });

export const deleteUserSchema = z.object({
  userId: z.number().int().positive(),
});

export const registerPesertaSchema = z.object({
  name: z.string().min(2, "Nama lengkap minimal 2 karakter").max(120),
  username: usernameRule,
  institution: z.string().min(2, "Asal instansi minimal 2 karakter").max(160),
  password: z.string().min(6, "Kata sandi minimal 6 karakter").max(100),
});

export const updateAdminProfileSchema = z.object({
  name: z.string().min(2, "Nama lengkap minimal 2 karakter").max(120),
  username: usernameRule,
});

export const updatePesertaProfileSchema = z.object({
  name: z.string().min(2, "Nama lengkap minimal 2 karakter").max(120),
  username: usernameRule,
  institution: z.string().min(2, "Nama instansi minimal 2 karakter").max(160),
});

export const createClassSchema = z.object({
  name: z.string().min(3, "Nama kelas minimal 3 karakter").max(150),
  category: z.string().min(2, "Pilih kategori kelas").max(80),
  maxParticipants: z.coerce.number().int().min(1).max(2000),
  description: z.string().max(500).optional().default(""),
  code: z
    .string()
    .trim()
    .min(5, "Kode kelas minimal 5 karakter")
    .max(12)
    .regex(/^[A-Z0-9-]+$/, "Kode hanya huruf kapital, angka, dan tanda hubung"),
  initialStatus: z.enum(["aktif", "terjadwal"]).default("terjadwal"),
  initialPackageId: z.coerce.number().int().positive().nullable().optional(),
  initialStartsAt: z.string().optional(),
});

export const assignPackageSchema = z.object({
  classId: z.coerce.number().int().positive(),
  packageId: z.coerce.number().int().positive(),
  startsAt: z.string().min(1, "Waktu mulai wajib diisi"),
  endsAt: z.string().min(1, "Batas akhir wajib diisi"),
  durationMinutes: z.coerce.number().int().min(5).max(360),
  passingScore: z.coerce.number().int().min(0).max(100),
  shuffleQuestions: z.boolean().default(true),
  shuffleOptions: z.boolean().default(true),
  showScoreImmediately: z.boolean().default(false),
});

export const createPackageSchema = z.object({
  title: z.string().min(3, "Judul paket minimal 3 karakter").max(150),
  subject: z.string().min(2, "Mata pelajaran wajib diisi").max(80),
  status: z.enum(["draf", "siap"]).default("draf"),
  defaultDurationMinutes: z.coerce.number().int().min(5).max(360),
  passingScore: z.coerce.number().int().min(0).max(100),
  instructions: z.string().max(1000).optional().default(""),
  shuffleQuestionsDefault: z.boolean().default(true),
});

export const questionOptionSchema = z.object({
  key: z.string().min(1).max(4),
  label: z.string().min(1, "Teks opsi tidak boleh kosong").max(500),
});

export const createQuestionSchema = z.object({
  packageId: z.coerce.number().int().positive(),
  type: z.enum(["multiple_choice", "true_false", "short_answer"]),
  difficulty: z.enum(["mudah", "sedang", "sulit"]).default("sedang"),
  pointsX10: z.coerce.number().int().min(5).max(1000).default(25),
  prompt: z.string().min(4, "Pertanyaan minimal 4 karakter").max(2000),
  options: z.array(questionOptionSchema).min(0).max(6),
  correctKey: z.string().min(1, "Kunci jawaban wajib ditentukan"),
  explanation: z.string().max(1500).optional().default(""),
});

export const joinClassSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(4, "Masukkan kode kelas yang valid")
    .max(16),
});

export const saveAnswerSchema = z.object({
  attemptId: z.coerce.number().int().positive(),
  questionId: z.coerce.number().int().positive(),
  selectedKey: z.string().max(200),
});

export const submitAttemptSchema = z.object({
  attemptId: z.coerce.number().int().positive(),
  answers: z
    .array(
      z.object({
        questionId: z.coerce.number().int().positive(),
        selectedKey: z.string().max(200),
      })
    )
    .optional(),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(4, "Kata sandi saat ini wajib diisi"),
    newPassword: z
      .string()
      .min(6, "Kata sandi baru minimal 6 karakter")
      .max(100, "Kata sandi maksimal 100 karakter"),
    confirmNewPassword: z
      .string()
      .min(1, "Konfirmasi kata sandi baru wajib diisi"),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: "Konfirmasi kata sandi baru tidak cocok",
    path: ["confirmNewPassword"],
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "Kata sandi baru harus berbeda dari kata sandi saat ini",
    path: ["newPassword"],
  });

export const toggleUserStatusSchema = z.object({
  userId: z.number().int().positive(),
  isActive: z.boolean(),
});

export const bulkImportUserRowSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(80),
  username: usernameRule,
  password: z.string().min(6, "Password minimal 6 karakter").max(100),
  role: userRoleSchema.default("peserta"),
  institution: z.string().trim().max(100).optional().default(""),
});

export const bulkImportUsersSchema = z.object({
  rows: z
    .array(bulkImportUserRowSchema)
    .min(1, "Minimal harus ada 1 baris akun untuk diimpor")
    .max(600, "Maksimal 600 akun per sekali impor"),
});

export const updateBrandingSchema = z.object({
  brandName: z
    .string()
    .trim()
    .min(2, "Nama instansi/aplikasi minimal 2 karakter")
    .max(80, "Nama instansi maksimal 80 karakter"),
  logoText: z.string().trim().max(3).optional(),
  logoImageUrl: z
    .string()
    .trim()
    .max(400_000, "Ukuran gambar logo terlalu besar (maksimal ~280KB)")
    .refine(
      (val) =>
        val === "" ||
        val.startsWith("/") ||
        val.startsWith("https://") ||
        val.startsWith("http://") ||
        /^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/i.test(
          val
        ),
      "Format logo harus berupa URL valid atau gambar PNG/JPG/WebP/SVG"
    )
    .default(""),
});

export const auditLogFilterSchema = z
  .object({
    category: z
      .enum(["all", "user", "settings", "exam"])
      .default("all"),
    search: z.string().optional().default(""),
    limit: z.number().int().min(10).max(200).default(80),
  })
  .optional();

export const extendAttemptSchema = z.object({
  attemptId: z.coerce.number().int().positive(),
  extraMinutes: z.coerce.number().int().min(1).max(180).default(15),
});

export const attemptActionSchema = z.object({
  attemptId: z.coerce.number().int().positive(),
});
