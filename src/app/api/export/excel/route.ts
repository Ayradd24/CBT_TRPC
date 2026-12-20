import ExcelJS from "exceljs";
import { asc, desc } from "drizzle-orm";
import { NextRequest } from "next/server";
import { formatIndonesianDate } from "@/lib/utils";
import { getCurrentUser } from "@/server/auth";
import { getDb } from "@/server/db";
import { ensureDbReady } from "@/server/db/bootstrap";
import {
  classAssignments,
  classes,
  examAttempts,
  questionPackages,
  users,
} from "@/server/db/schema";

const DEFAULT_COLUMNS = [
  "name",
  "class",
  "package",
  "submittedAt",
  "score",
  "status",
];

function csvEscape(val: string | number): string {
  const s = String(val);
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function GET(req: NextRequest) {
  await ensureDbReady();
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return new Response("Unauthorized", { status: 401 });
  }
  if (currentUser.role !== "admin" && currentUser.role !== "super_admin") {
    return new Response("Forbidden", { status: 403 });
  }

  const params = req.nextUrl.searchParams;
  const classIdParam = params.get("classId");
  const packageIdParam = params.get("packageId");
  const format = params.get("format") === "csv" ? "csv" : "xlsx";
  const colsParam = params.get("cols");

  const classIdFilter = classIdParam ? Number(classIdParam) : null;
  const packageIdFilter = packageIdParam ? Number(packageIdParam) : null;
  const selectedCols = colsParam
    ? colsParam.split(",").filter(Boolean)
    : DEFAULT_COLUMNS;

  const db = getDb();
  const [allClasses, allPackages, allAssignments, allAttempts, allUsers] =
    await Promise.all([
      db.select().from(classes).orderBy(asc(classes.id)),
      db.select().from(questionPackages).orderBy(asc(questionPackages.id)),
      db.select().from(classAssignments),
      db
        .select()
        .from(examAttempts)
        .orderBy(desc(examAttempts.submittedAt), desc(examAttempts.id)),
      db
        .select({
          id: users.id,
          name: users.name,
          username: users.username,
          institution: users.institution,
        })
        .from(users),
    ]);

  const classMap = new Map(allClasses.map((c) => [c.id, c]));
  const pkgMap = new Map(allPackages.map((p) => [p.id, p]));
  const assignMap = new Map(allAssignments.map((a) => [a.id, a]));
  const userMap = new Map(allUsers.map((u) => [u.id, u]));

  const finished = allAttempts.filter(
    (a) => a.status === "submitted" || a.status === "force_finished"
  );

  const exportRows = finished
    .map((att) => {
      const assign = assignMap.get(att.assignmentId);
      if (!assign) return null;
      const cls = classMap.get(assign.classId);
      const pkg = pkgMap.get(assign.packageId);
      const usr = userMap.get(att.userId);
      if (!cls || !pkg || !usr) return null;
      if (classIdFilter && cls.id !== classIdFilter) return null;
      if (packageIdFilter && pkg.id !== packageIdFilter) return null;

      const score = att.score ?? 0;
      const passed = score >= assign.passingScore;
      const durationMin =
        att.submittedAt && att.startedAt
          ? Math.max(
              1,
              Math.round(
                (att.submittedAt.getTime() - att.startedAt.getTime()) / 60_000
              )
            )
          : assign.durationMinutes;

      return {
        name: usr.name,
        class: `${cls.code} — ${cls.name}`,
        package: pkg.title,
        submittedAt: formatIndonesianDate(att.submittedAt ?? att.startedAt),
        score,
        status: passed ? "Tuntas" : "Remedial",
        correctWrong: `${att.correctCount} Benar / ${att.wrongCount} Salah`,
        duration: `${durationMin} menit`,
        classId: cls.id,
        classCode: cls.code,
        className: cls.name,
      };
    })
    .filter((r): r is NonNullable<typeof r> => r !== null);

  const columnDefs: {
    id: string;
    header: string;
    key: string;
    width: number;
  }[] = [
    { id: "name", header: "Nama Peserta", key: "name", width: 26 },
    { id: "class", header: "Kode & Nama Kelas", key: "class", width: 34 },
    { id: "package", header: "Paket Soal", key: "package", width: 28 },
    { id: "submittedAt", header: "Waktu Selesai", key: "submittedAt", width: 24 },
    { id: "score", header: "Skor Akhir", key: "score", width: 14 },
    { id: "status", header: "Keterangan", key: "status", width: 16 },
    {
      id: "correctWrong",
      header: "Jumlah Benar & Salah",
      key: "correctWrong",
      width: 24,
    },
    { id: "duration", header: "Durasi Pengerjaan", key: "duration", width: 18 },
  ];

  const activeColumns = columnDefs.filter((c) => selectedCols.includes(c.id));
  const colsToExport =
    activeColumns.length > 0 ? activeColumns : columnDefs.slice(0, 6);

  if (format === "csv") {
    const headerLine = colsToExport.map((c) => csvEscape(c.header)).join(",");
    const dataLines = exportRows.map((row) =>
      colsToExport
        .map((col) =>
          csvEscape((row as Record<string, string | number>)[col.key] ?? "")
        )
        .join(",")
    );
    const csvContent = "\uFEFF" + [headerLine, ...dataLines].join("\r\n");
    return new Response(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="rekap-nilai-peserta.csv"',
      },
    });
  }

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "(Nama & Logo) Panel Admin";
  workbook.created = new Date();

  const summarySheet = workbook.addWorksheet("Ringkasan Kelas");
  summarySheet.columns = [
    { header: "Kode Kelas", key: "code", width: 16 },
    { header: "Nama Kelas", key: "name", width: 36 },
    { header: "Jumlah Peserta Selesai", key: "count", width: 24 },
    { header: "Rata-rata Skor", key: "avg", width: 18 },
    { header: "Skor Tertinggi", key: "max", width: 18 },
  ];

  const byClass = new Map<number, typeof exportRows>();
  for (const row of exportRows) {
    const arr = byClass.get(row.classId) ?? [];
    arr.push(row);
    byClass.set(row.classId, arr);
  }

  for (const [, rows] of byClass) {
    const avg = Number(
      (rows.reduce((s, r) => s + r.score, 0) / rows.length).toFixed(1)
    );
    const maxScore = Math.max(...rows.map((r) => r.score));
    summarySheet.addRow({
      code: rows[0].classCode,
      name: rows[0].className,
      count: rows.length,
      avg,
      max: maxScore,
    });
  }

  summarySheet.getRow(1).font = { bold: true };

  const detailSheet = workbook.addWorksheet("Rekap Nilai Peserta");
  detailSheet.columns = colsToExport.map((c) => ({
    header: c.header,
    key: c.key,
    width: c.width,
  }));
  detailSheet.getRow(1).font = { bold: true };

  for (const row of exportRows) {
    const obj: Record<string, string | number> = {};
    for (const c of colsToExport) {
      obj[c.key] = (row as Record<string, string | number>)[c.key] ?? "";
    }
    detailSheet.addRow(obj);
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return new Response(buffer, {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="rekap-nilai-peserta.xlsx"',
    },
  });
}
