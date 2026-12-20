import ExcelJS from "exceljs";
import { NextRequest } from "next/server";
import { getCurrentUser } from "@/server/auth";
import { ensureDbReady } from "@/server/db/bootstrap";

export async function GET(req: NextRequest) {
  await ensureDbReady();
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return new Response("Unauthorized", { status: 401 });
  }
  if (currentUser.role !== "super_admin") {
    return new Response("Forbidden", { status: 403 });
  }

  const format = req.nextUrl.searchParams.get("format") === "csv" ? "csv" : "xlsx";

  if (format === "csv") {
    const csv = [
      "name,username,password,role,institution",
      "Andi Wijaya,andi_peserta,Peserta123!,peserta,SMA Negeri 1 Nusantara",
      "Rina Operator,rina_admin,Admin123!,admin,SMA Negeri 1 Nusantara",
    ].join("\n");

    return new Response(`\uFEFF${csv}`, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="template-impor-akun.csv"',
      },
    });
  }

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Platform CBT";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Template Akun");
  sheet.columns = [
    { header: "name", key: "name", width: 28 },
    { header: "username", key: "username", width: 22 },
    { header: "password", key: "password", width: 20 },
    { header: "role", key: "role", width: 16 },
    { header: "institution", key: "institution", width: 28 },
  ];

  sheet.getRow(1).font = { bold: true };
  sheet.addRow({
    name: "Andi Wijaya",
    username: "andi_peserta",
    password: "Peserta123!",
    role: "peserta",
    institution: "SMA Negeri 1 Nusantara",
  });
  sheet.addRow({
    name: "Rina Operator",
    username: "rina_admin",
    password: "Admin123!",
    role: "admin",
    institution: "SMA Negeri 1 Nusantara",
  });

  const guide = workbook.addWorksheet("Petunjuk");
  guide.columns = [
    { header: "Kolom", key: "col", width: 18 },
    { header: "Keterangan", key: "desc", width: 58 },
  ];
  guide.getRow(1).font = { bold: true };
  guide.addRows([
    { col: "name", desc: "Nama lengkap pengguna (minimal 2 karakter)." },
    {
      col: "username",
      desc: "Username unik huruf kecil/angka/titik/underscore/strip (3-40 karakter).",
    },
    { col: "password", desc: "Password awal minimal 6 karakter (otomatis di-hash bcrypt)." },
    {
      col: "role",
      desc: "Isi dengan peserta, admin, atau super_admin (default: peserta jika kosong).",
    },
    { col: "institution", desc: "Nama instansi/sekolah (opsional)." },
  ]);

  const buffer = await workbook.xlsx.writeBuffer();
  return new Response(buffer, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="template-impor-akun.xlsx"',
    },
  });
}
