import { createTRPCRouter } from "./init";
import { adminBankRouter } from "./routers/adminBank";
import { adminClassRouter } from "./routers/adminClass";
import { adminDashboardRouter } from "./routers/adminDashboard";
import { adminResultRouter } from "./routers/adminResult";
import { authRouter } from "./routers/auth";
import { participantClassRouter } from "./routers/participantClass";
import { participantExamRouter } from "./routers/participantExam";
import { participantHistoryRouter } from "./routers/participantHistory";
import { profileRouter } from "./routers/profile";
import { settingsRouter } from "./routers/settings";
import { superAdminRouter } from "./routers/superAdmin";

export const appRouter = createTRPCRouter({
  auth: authRouter,
  profile: profileRouter,
  settings: settingsRouter,
  superAdmin: superAdminRouter,
  adminDashboard: adminDashboardRouter,
  adminClass: adminClassRouter,
  adminBank: adminBankRouter,
  adminResult: adminResultRouter,
  participantClass: participantClassRouter,
  participantExam: participantExamRouter,
  participantHistory: participantHistoryRouter,
});

export type AppRouter = typeof appRouter;
