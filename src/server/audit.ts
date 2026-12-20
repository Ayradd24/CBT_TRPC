import type { SessionUser } from "./auth";
import type { AppDb } from "./db";
import { auditLogs } from "./db/schema";

export type AuditAction =
  | "USER_CREATED"
  | "USER_UPDATED"
  | "USER_STATUS_CHANGED"
  | "USER_PASSWORD_RESET"
  | "USER_DELETED"
  | "USERS_BULK_IMPORTED"
  | "USER_CHANGED_OWN_PASSWORD"
  | "BRANDING_UPDATED"
  | "ATTEMPT_RESET"
  | "ATTEMPT_EXTENDED_TIME"
  | "ATTEMPT_FORCE_FINISHED"
  | "SESSION_EXTENDED"
  | "SESSION_FORCE_CLOSED";

export type AuditTargetType = "user" | "settings" | "attempt" | "assignment";

interface RecordAuditLogInput {
  actor: Pick<SessionUser, "id" | "name" | "username" | "role">;
  action: AuditAction;
  targetType: AuditTargetType;
  targetId?: number | null;
  summary: string;
  metadata?: Record<string, unknown>;
}

export async function recordAuditLog(
  db: AppDb,
  input: RecordAuditLogInput
): Promise<void> {
  await db.insert(auditLogs).values({
    actorId: input.actor.id,
    actorName: input.actor.name,
    actorUsername: input.actor.username,
    actorRole: input.actor.role,
    action: input.action,
    targetType: input.targetType,
    targetId: input.targetId ?? null,
    summary: input.summary,
    metadataJson: input.metadata ?? {},
  });
}
