import bcrypt from "bcryptjs";
import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";
import { loginSchema, registerPesertaSchema } from "@/lib/validators";
import { clearSessionCookie, setSessionCookie } from "@/server/auth";
import { users } from "@/server/db/schema";
import { createTRPCRouter, publicProcedure } from "../init";

export const authRouter = createTRPCRouter({
  me: publicProcedure.query(({ ctx }) => {
    return ctx.user;
  }),

  login: publicProcedure.input(loginSchema).mutation(async ({ ctx, input }) => {
    const username = input.username.trim().toLowerCase();
    const [user] = await ctx.db
      .select()
      .from(users)
      .where(eq(users.username, username))
      .limit(1);

    if (!user) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Username atau kata sandi tidak valid.",
      });
    }

    const valid = await bcrypt.compare(input.password, user.passwordHash);
    if (!valid) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Username atau kata sandi tidak valid.",
      });
    }

    if (!user.isActive) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message:
          "Akun Anda sedang dinonaktifkan sementara oleh Super Admin. Hubungi pengelola untuk mengaktifkan kembali.",
      });
    }

    if (input.expectedRole) {
      const allowed =
        input.expectedRole === "super_admin"
          ? user.role === "super_admin"
          : input.expectedRole === "admin"
            ? user.role === "admin" || user.role === "super_admin"
            : user.role === "peserta";
      if (!allowed) {
        const message =
          input.expectedRole === "super_admin"
            ? "Akun ini bukan akun Super Admin."
            : input.expectedRole === "admin"
              ? "Akun ini bukan akun Administrator. Gunakan Portal Peserta."
              : "Akun pengelola tidak dapat masuk lewat Portal Peserta. Gunakan halaman Masuk Admin.";
        throw new TRPCError({
          code: "FORBIDDEN",
          message,
        });
      }
    }

    await setSessionCookie(
      { userId: user.id, role: user.role },
      input.rememberMe
    );

    return {
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        role: user.role,
        institution: user.institution,
      },
    };
  }),

  registerPeserta: publicProcedure
    .input(registerPesertaSchema)
    .mutation(async ({ ctx, input }) => {
      const username = input.username.trim().toLowerCase();
      const [existing] = await ctx.db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.username, username))
        .limit(1);

      if (existing) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "Username sudah terdaftar. Silakan gunakan username lain.",
        });
      }

      const passwordHash = await bcrypt.hash(input.password, 10);
      const [inserted] = await ctx.db
        .insert(users)
        .values({
          name: input.name.trim(),
          username,
          passwordHash,
          role: "peserta",
          institution: input.institution.trim(),
        })
        .$returningId();

      const [created] = await ctx.db
        .select({
          id: users.id,
          name: users.name,
          username: users.username,
          role: users.role,
          institution: users.institution,
        })
        .from(users)
        .where(eq(users.id, inserted.id))
        .limit(1);

      await setSessionCookie({ userId: created.id, role: "peserta" }, true);
      return { user: created };
    }),

  logout: publicProcedure.mutation(async () => {
    await clearSessionCookie();
    return { ok: true };
  }),
});
