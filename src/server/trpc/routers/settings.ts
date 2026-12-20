import { eq } from "drizzle-orm";
import { updateBrandingSchema } from "@/lib/validators";
import { recordAuditLog } from "@/server/audit";
import { appSettings } from "@/server/db/schema";
import {
  createTRPCRouter,
  publicProcedure,
  superAdminProcedure,
} from "../init";

export const DEFAULT_BRANDING = {
  brandName: "(Nama & Logo)",
  logoText: "N",
  logoImageUrl: "",
};

export const settingsRouter = createTRPCRouter({
  getBranding: publicProcedure.query(async ({ ctx }) => {
    const [row] = await ctx.db.select().from(appSettings).limit(1);
    if (!row) {
      return DEFAULT_BRANDING;
    }
    return {
      brandName: row.brandName,
      logoText: row.logoText,
      logoImageUrl: row.logoImageUrl,
    };
  }),

  updateBranding: superAdminProcedure
    .input(updateBrandingSchema)
    .mutation(async ({ ctx, input }) => {
      const [existing] = await ctx.db.select().from(appSettings).limit(1);

      const resolvedLogoText =
        (input.logoText && input.logoText.trim()) ||
        input.brandName.replace(/[^A-Za-z0-9]/g, "").slice(0, 1).toUpperCase() ||
        "N";

      let targetId: number;
      if (existing) {
        await ctx.db
          .update(appSettings)
          .set({
            brandName: input.brandName,
            logoText: resolvedLogoText,
            logoImageUrl: input.logoImageUrl,
            updatedById: ctx.user.id,
            updatedAt: new Date(),
          })
          .where(eq(appSettings.id, existing.id));
        targetId = existing.id;
      } else {
        const [inserted] = await ctx.db
          .insert(appSettings)
          .values({
            brandName: input.brandName,
            logoText: resolvedLogoText,
            logoImageUrl: input.logoImageUrl,
            updatedById: ctx.user.id,
          })
          .$returningId();
        targetId = inserted.id;
      }

      const [updated] = await ctx.db
        .select()
        .from(appSettings)
        .where(eq(appSettings.id, targetId))
        .limit(1);

      await recordAuditLog(ctx.db, {
        actor: ctx.user,
        action: "BRANDING_UPDATED",
        targetType: "settings",
        targetId: updated.id,
        summary: `Memperbarui identitas aplikasi menjadi "${updated.brandName}"`,
        metadata: {
          brandName: updated.brandName,
          hasLogoImage: Boolean(updated.logoImageUrl),
        },
      });

      return {
        brandName: updated.brandName,
        logoText: updated.logoText,
        logoImageUrl: updated.logoImageUrl,
      };
    }),
});
