import ExcelJS from "exceljs";
import { NextRequest, NextResponse } from "next/server";
import { bulkImportUserRowSchema } from "@/lib/validators";
import { getCurrentUser } from "@/server/auth";
import { ensureDbReady } from "@/server/db/bootstrap";

function parseCsvLines(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  const clean = text.replace(/^\uFEFF/, "");

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"' && clean[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === "," || ch === ";") {
      row.push(field.trim());
      field = "";
    } else if (ch === "\n") {
      row.push(field.trim());
      if (row.some((cell) => cell !== "")) rows.push(row);
      row = [];
      field = "";
    } else if (ch !== "\r") {
      field += ch;
    }
  }

  row.push(field.trim());
  if (row.some((cell) => cell !== "")) {
    rows.push(row);
  }
  return rows;
}

function normalizeHeader(raw: string): string {
  const key = raw.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
  if (["name", "nama", "namalengkap", "fullname"].includes(key)) return "name";
  if (["username", "user", "userid", "akun"].includes(key)) return "username";
  if (["password", "katasandi", "sandi", "pass"].includes(key)) {
    return "password";
  }
  if (["role", "peran", "jabatan"].includes(key)) return "role";
  if (
    ["institution", "instansi", "sekolah", "namainstansi", "asal"].includes(key)
  ) {
    return "institution";
  }
  return key;
}

function normalizeRoleValue(raw: string): string {
  const cleaned = raw.trim().toLowerCase().replace(/\s+/g, "_");
  if (!cleaned || cleaned === "peserta" || cleaned === "siswa") return "peserta";
  if (cleaned === "admin" || cleaned === "administrator") return "admin";
  if (cleaned === "super_admin" || cleaned === "superadmin") {
    return "super_admin";
  }
  return cleaned;
}

function cellToString(val: ExcelJS.CellValue): string {
  if (val === null || val === undefined) return "";
  if (typeof val === "object") {
    if ("text" in val && typeof val.text === "string") return val.text;
    if ("result" in val && val.result !== undefined) return String(val.result);
    if ("richText" in val && Array.isArray(val.richText)) {
      return val.richText.map((rt) => rt.text).join("");
    }
  }
  return String(val);
}

export async function POST(req: NextRequest) {
  await ensureDbReady();
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (currentUser.role !== "super_admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const formData = await req.formData().catch(() => null);
  const file = formData?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "File Excel (.xlsx) atau CSV wajib diunggah." },
      { status: 400 }
    );
  }

  if (file.size > 4 * 1024 * 1024) {
    return NextResponse.json(
      { error: "Ukuran file maksimal 4 MB." },
      { status: 400 }
    );
  }

  const filename = file.name.toLowerCase();
  const rawBuffer = Buffer.from(await file.arrayBuffer());
  let matrix: string[][] = [];

  try {
    if (filename.endsWith(".csv") || filename.endsWith(".txt")) {
      matrix = parseCsvLines(rawBuffer.toString("utf-8"));
    } else if (filename.endsWith(".xlsx")) {
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(rawBuffer as unknown as ArrayBuffer);
      const sheet = workbook.worksheets[0];
      if (!sheet) {
        return NextResponse.json(
          { error: "Worksheet pertama pada file Excel tidak ditemukan." },
          { status: 400 }
        );
      }
      sheet.eachRow((excelRow) => {
        const values = Array.isArray(excelRow.values)
          ? excelRow.values.slice(1).map((c) => cellToString(c).trim())
          : [];
        if (values.some((v) => v !== "")) {
          matrix.push(values);
        }
      });
    } else {
      return NextResponse.json(
        { error: "Format file tidak didukung. Gunakan .xlsx atau .csv." },
        { status: 400 }
      );
    }
  } catch {
    return NextResponse.json(
      { error: "Gagal membaca isi file. Pastikan format .xlsx atau .csv valid." },
      { status: 400 }
    );
  }

  if (matrix.length < 2) {
    return NextResponse.json(
      {
        error:
          "File harus memiliki baris header (name, username, password) dan minimal 1 baris data.",
      },
      { status: 400 }
    );
  }

  const headers = matrix[0].map(normalizeHeader);
  const idxMap = {
    name: headers.indexOf("name"),
    username: headers.indexOf("username"),
    password: headers.indexOf("password"),
    role: headers.indexOf("role"),
    institution: headers.indexOf("institution"),
  };

  if (idxMap.name === -1 || idxMap.username === -1 || idxMap.password === -1) {
    return NextResponse.json(
      {
        error:
          "Header wajib memuat kolom: name, username, dan password (opsional: role, institution).",
      },
      { status: 400 }
    );
  }

  const validRows: Array<{
    name: string;
    username: string;
    password: string;
    role: "super_admin" | "admin" | "peserta";
    institution: string;
  }> = [];
  const invalidRows: Array<{ rowNumber: number; username: string; reason: string }> =
    [];

  for (let i = 1; i < matrix.length; i += 1) {
    const rawRow = matrix[i];
    const rowNumber = i + 1;
    const rawUsername = (rawRow[idxMap.username] ?? "").trim();
    const candidate = {
      name: rawRow[idxMap.name] ?? "",
      username: rawUsername,
      password: rawRow[idxMap.password] ?? "",
      role:
        idxMap.role >= 0
          ? normalizeRoleValue(rawRow[idxMap.role] ?? "")
          : "peserta",
      institution:
        idxMap.institution >= 0 ? (rawRow[idxMap.institution] ?? "").trim() : "",
    };

    const parsed = bulkImportUserRowSchema.safeParse(candidate);
    if (!parsed.success) {
      invalidRows.push({
        rowNumber,
        username: rawUsername || "-",
        reason: parsed.error.issues[0]?.message ?? "Data baris tidak valid",
      });
    } else {
      validRows.push(parsed.data);
    }
  }

  return NextResponse.json({
    totalRows: matrix.length - 1,
    validRows,
    invalidRows,
  });
}
