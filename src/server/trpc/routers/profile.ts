import bcrypt from "bcryptjs";
import { TRPCError } from "@trpc/server";
import { and, eq, ne } from "drizzle-orm";
import {
  changePasswordSchema,
  updateAdminProfileSchema,
  updatePesertaProfileSchema,
} from "@/lib/validators";
import { recordAuditLog } from "@/server/audit";
import { users } from "@/server/db/schema";
import {
  adminProcedure,
  createTRPCRouter,
  pesertaProcedure,
  protectedProcedure,
} from "../init";

export const profileRouter = createTRPCRouter({
  get: protectedProcedure.query(({ ctx }) => {
    return ctx.user;
  }),

  updateAdmin: adminProcedure
    .input(updateAdminProfileSchema)
    .mutation(async ({ ctx, input }) => {
      const username = input.username.trim().toLowerCase();
      const [dup] = await ctx.db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.username, username), ne(users.id, ctx.user.id)))
        .limit(1);

      if (dup) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "Username tersebut sudah digunakan oleh akun lain.",
        });
      }

      await ctx.db
        .update(users)
        .set({
          name: input.name.trim(),
          username,
          updatedAt: new Date(),
        })
        .where(eq(users.id, ctx.user.id));

      const [updated] = await ctx.db
        .select({
          id: users.id,
          name: users.name,
          username: users.username,
          role: users.role,
          institution: users.institution,
        })
        .from(users)
        .where(eq(users.id, ctx.user.id))
        .limit(1);

      return updated;
    }),

  updatePeserta: pesertaProcedure
    .input(updatePesertaProfileSchema)
    .mutation(async ({ ctx, input }) => {
      const username = input.username.trim().toLowerCase();
      const [dup] = await ctx.db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.username, username), ne(users.id, ctx.user.id)))
        .limit(1);

      if (dup) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "Username tersebut sudah digunakan oleh akun lain.",
        });
      }

      await ctx.db
        .update(users)
        .set({
          name: input.name.trim(),
          username,
          institution: input.institution.trim(),
          updatedAt: new Date(),
        })
        .where(eq(users.id, ctx.user.id));

      const [updated] = await ctx.db
        .select({
          id: users.id,
          name: users.name,
          username: users.username,
          role: users.role,
          institution: users.institution,
        })
        .from(users)
        .where(eq(users.id, ctx.user.id))
        .limit(1);

      return updated;
    }),

  changePassword: protectedProcedure
    .input(changePasswordSchema)
    .mutation(async ({ ctx, input }) => {
      const [user] = await ctx.db
        .select({
          id: users.id,
          passwordHash: users.passwordHash,
        })
        .from(users)
        .where(eq(users.id, ctx.user.id))
        .limit(1);

      if (!user) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Akun tidak ditemukan.",
        });
      }

      const isCurrentValid = await bcrypt.compare(
        input.currentPassword,
        user.passwordHash
      );

      if (!isCurrentValid) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Kata sandi saat ini tidak sesuai.",
        });
      }

      const newHash = await bcrypt.hash(input.newPassword, 10);
      await ctx.db
        .update(users)
        .set({
          passwordHash: newHash,
          updatedAt: new Date(),
        })
        .where(eq(users.id, ctx.user.id));

      await recordAuditLog(ctx.db, {
        actor: ctx.user,
        action: "USER_CHANGED_OWN_PASSWORD",
        targetType: "user",
        targetId: ctx.user.id,
        summary: `Akun @${ctx.user.username} mengganti password pribadinya`,
      });

      return { ok: true };
    }),
});
