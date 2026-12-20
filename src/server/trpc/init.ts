import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { getCurrentUser, type SessionUser } from "@/server/auth";
import { getDb, type AppDb } from "@/server/db";
import { ensureDbReady } from "@/server/db/bootstrap";

export interface TRPCContext {
  db: AppDb;
  user: SessionUser | null;
}

export async function createTRPCContext(): Promise<TRPCContext> {
  await ensureDbReady();
  const db = getDb();
  const user = await getCurrentUser();
  return { db, user };
}

const t = initTRPC.context<TRPCContext>().create({
  transformer: superjson,
});

export const createTRPCRouter = t.router;
export const publicProcedure = t.procedure;

export const protectedProcedure = t.procedure.use(async ({ ctx, next }) => {
  if (!ctx.user) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Silakan masuk terlebih dahulu untuk mengakses halaman ini.",
    });
  }
  return next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});

export const adminProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  if (ctx.user.role !== "admin" && ctx.user.role !== "super_admin") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Akses ditolak: hanya akun Admin atau Super Admin yang diizinkan.",
    });
  }
  return next();
});

export const superAdminProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  if (ctx.user.role !== "super_admin") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Akses ditolak: hanya Super Admin yang diizinkan.",
    });
  }
  return next();
});

export const pesertaProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  if (ctx.user.role !== "peserta") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Akses ditolak: gunakan akun Peserta untuk fitur ini.",
    });
  }
  return next();
});
