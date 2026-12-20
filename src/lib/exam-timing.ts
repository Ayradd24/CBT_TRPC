export type ScheduleStatus = "berlangsung" | "terjadwal" | "selesai";

/**
 * Resolves live schedule status using both stored DB status and start/end window.
 */
export function resolveEffectiveScheduleStatus(
  storedStatus: ScheduleStatus,
  startsAt: Date | number,
  endsAt: Date | number,
  nowMs = Date.now()
): ScheduleStatus {
  if (storedStatus === "selesai") return "selesai";
  const startMs = typeof startsAt === "number" ? startsAt : startsAt.getTime();
  const endMs = typeof endsAt === "number" ? endsAt : endsAt.getTime();
  if (nowMs >= endMs) return "selesai";
  if (nowMs >= startMs) return "berlangsung";
  return "terjadwal";
}

/**
 * Computes participant attempt deadline as min(startedAt + durationMinutes, endsAt).
 */
export function computeAttemptExpiresAtMs(
  startedAtMs: number,
  assignmentEndsAtMs: number,
  durationMinutes: number
): number {
  const durationDeadlineMs = startedAtMs + durationMinutes * 60_000;
  return Math.min(durationDeadlineMs, assignmentEndsAtMs);
}

/**
 * Computes effective remaining minutes before starting or while resuming an attempt.
 */
export function computeEffectiveRemainingMinutes(
  durationMinutes: number,
  endsAtMs: number,
  attemptExpiresAtMs?: number | null,
  nowMs = Date.now()
): number {
  if (typeof attemptExpiresAtMs === "number") {
    return Math.max(0, Math.ceil((attemptExpiresAtMs - nowMs) / 60_000));
  }
  const windowRemainingMinutes = Math.max(
    0,
    Math.ceil((endsAtMs - nowMs) / 60_000)
  );
  return Math.min(durationMinutes, windowRemainingMinutes);
}
