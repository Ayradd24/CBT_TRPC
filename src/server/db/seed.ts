import bcrypt from "bcryptjs";
import { asc, count, eq, inArray, type AnyColumn } from "drizzle-orm";
import type { MySqlTable } from "drizzle-orm/mysql-core";
import type { AppDb } from "./index";
import {
  appSettings,
  attemptAnswers,
  classAssignments,
  classes,
  classMembers,
  examAttempts,
  questionPackages,
  questions,
  users,
} from "./schema";

export async function ensureSeededSuperAdmin(db: AppDb): Promise<void> {
  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.role, "super_admin"))
    .limit(1);

  if (existing.length > 0) {
    return;
  }

  const existingUsername = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.username, "superadmin"))
    .limit(1);

  if (existingUsername.length > 0) {
    await db
      .update(users)
      .set({ role: "super_admin", updatedAt: new Date() })
      .where(eq(users.id, existingUsername[0].id));
    return;
  }

  const superAdminHash = await bcrypt.hash("SuperAdmin123!", 10);
  await db.insert(users).values({
    name: "Nama Super Admin",
    username: "superadmin",
    passwordHash: superAdminHash,
    role: "super_admin",
    institution: "(Nama Instansi)",
  });
}

export async function ensureDefaultAppSettings(db: AppDb): Promise<void> {
  const [existing] = await db.select({ value: count() }).from(appSettings);
  if (existing && Number(existing.value) > 0) {
    return;
  }

  await db.insert(appSettings).values({
    brandName: "(Nama & Logo)",
    logoText: "N",
    logoImageUrl: "",
  });
}

async function insertMany<
  TTable extends MySqlTable & { id: AnyColumn },
>(
  db: AppDb,
  table: TTable,
  values: Array<TTable["$inferInsert"]>
): Promise<Array<TTable["$inferSelect"]>> {
  if (values.length === 0) return [];
  const returned = await db
    .insert(table)
    .values(values as never)
    .$returningId();
  const ids = (returned as Array<{ id: number }>).map((row) => row.id);
  if (ids.length === 0) return [];
  const rows = await db
    .select()
    .from(table as MySqlTable)
    .where(inArray(table.id, ids))
    .orderBy(asc(table.id));
  return rows as Array<TTable["$inferSelect"]>;
}

export async function seedDatabase(db: AppDb): Promise<{ seeded: boolean }> {
  const [existing] = await db.select({ value: count() }).from(users);
  if (existing && Number(existing.value) > 0) {
    await ensureSeededSuperAdmin(db);
    return { seeded: false };
  }

  const adminHash = await bcrypt.hash("Admin123!", 10);
  const pesertaHash = await bcrypt.hash("Peserta123!", 10);

  const insertedUsers = await insertMany(db, users, [
      {
        name: "Nama Admin",
        username: "admin",
        passwordHash: adminHash,
        role: "admin",
        institution: "(Nama & Logo)",
      },
      {
        name: "Nama Peserta",
        username: "peserta",
        passwordHash: pesertaHash,
        role: "peserta",
        institution: "Nama Instansi",
      },
      {
        name: "Alya Nabila",
        username: "alya",
        passwordHash: pesertaHash,
        role: "peserta",
        institution: "SMA Negeri 1 Harapan",
      },
      {
        name: "Bagas Wijaya",
        username: "bagas",
        passwordHash: pesertaHash,
        role: "peserta",
        institution: "SMA Negeri 3 Nusantara",
      },
      {
        name: "Citra Lestari",
        username: "citra",
        passwordHash: pesertaHash,
        role: "peserta",
        institution: "MAN Insan Cendekia",
      },
      {
        name: "Dimas Saputra",
        username: "dimas",
        passwordHash: pesertaHash,
        role: "peserta",
        institution: "SMA Negeri 2 Pelita",
      },
      {
        name: "Eka Pratama",
        username: "eka",
        passwordHash: pesertaHash,
        role: "peserta",
        institution: "SMA Bina Bangsa",
      },
    ]);

  const [adminUser, pesertaMain, alya, bagas, citra, dimas, eka] = insertedUsers;

  const insertedClasses = await insertMany(db, classes, [
      {
        code: "7X4-M9Q",
        name: "Olimpiade Matematika — Kelas A",
        category: "SMA / Olimpiade",
        supervisorName: "Raka Pratama",
        description:
          "Kelas pembinaan intensif bidang aljabar, geometri bidang, dan kombinatorika tingkat SMA.",
        maxParticipants: 80,
        status: "aktif",
        createdById: adminUser.id,
      },
      {
        code: "R3P-82V",
        name: "Seleksi Informatika — Batch 2",
        category: "Informatika / KSN",
        supervisorName: "Tim Akademik",
        description:
          "Pelatihan algoritma, logika pemrograman, struktur data, dan kompleksitas dasar.",
        maxParticipants: 60,
        status: "aktif",
        createdById: adminUser.id,
      },
      {
        code: "N9T-4W7",
        name: "Tryout UTBK Penalaran — Gel. 1",
        category: "UTBK / SNBT",
        supervisorName: "Tim Akademik",
        description:
          "Simulasi Penalaran Umum dan Kuantitatif persiapan UTBK-SNBT.",
        maxParticipants: 120,
        status: "terjadwal",
        createdById: adminUser.id,
      },
      {
        code: "H29-J6D",
        name: "Pembinaan OSN Fisika — Dasar",
        category: "SMA / Olimpiade",
        supervisorName: "Dian Kusuma",
        description: "Materi mekanika klasik, usaha-energi, dan momentum.",
        maxParticipants: 60,
        status: "terjadwal",
        createdById: adminUser.id,
      },
      {
        code: "8ZC-35L",
        name: "Simulasi Matematika — Arsip",
        category: "SMA / Olimpiade",
        supervisorName: "Admin",
        description: "Arsip evaluasi gelombang pembinaan sebelumnya.",
        maxParticipants: 50,
        status: "selesai",
        createdById: adminUser.id,
      },
    ]);

  const [classMat, classInf, classUtbk] = insertedClasses;

  // Enroll participants cleanly (leaving N9T-4W7 & H29-J6D available for Gabung Kelas testing)
  await db.insert(classMembers).values([
    { classId: classMat.id, userId: pesertaMain.id },
    { classId: classInf.id, userId: pesertaMain.id },
    { classId: classMat.id, userId: alya.id },
    { classId: classMat.id, userId: bagas.id },
    { classId: classMat.id, userId: citra.id },
    { classId: classMat.id, userId: dimas.id },
    { classId: classMat.id, userId: eka.id },
    { classId: classInf.id, userId: alya.id },
    { classId: classInf.id, userId: bagas.id },
  ]);

  const insertedPackages = await insertMany(db, questionPackages, [
      {
        title: "Paket Aljabar & Geometri",
        subject: "Matematika",
        status: "siap",
        defaultDurationMinutes: 90,
        passingScore: 75,
        instructions:
          "Bacalah setiap soal dengan saksama. Tidak diperkenankan menggunakan kalkulator atau membuka tab baru selama ujian berlangsung.",
        shuffleQuestionsDefault: true,
        createdById: adminUser.id,
      },
      {
        title: "Paket Logika Pemrograman",
        subject: "Informatika",
        status: "siap",
        defaultDurationMinutes: 90,
        passingScore: 75,
        instructions:
          "Analisis jejak eksekusi algoritma dan kompleksitas waktu dengan teliti sebelum memilih jawaban.",
        shuffleQuestionsDefault: true,
        createdById: adminUser.id,
      },
      {
        title: "Paket Penalaran Umum",
        subject: "UTBK",
        status: "siap",
        defaultDurationMinutes: 75,
        passingScore: 75,
        instructions:
          "Gunakan logika deduktif, induktif, serta ketelitian kuantitatif pada setiap bacaan.",
        shuffleQuestionsDefault: false,
        createdById: adminUser.id,
      },
      {
        title: "Latihan Kombinatorika",
        subject: "Matematika",
        status: "siap",
        defaultDurationMinutes: 60,
        passingScore: 75,
        instructions:
          "Selesaikan soal permutasi, kombinasi, dan peluang dasar dalam waktu 60 menit.",
        shuffleQuestionsDefault: false,
        createdById: adminUser.id,
      },
      {
        title: "Paket Kombinatorika Lanjut",
        subject: "Matematika",
        status: "draf",
        defaultDurationMinutes: 60,
        passingScore: 75,
        instructions: "Paket draf untuk seleksi tahap provinsi.",
        shuffleQuestionsDefault: true,
        createdById: adminUser.id,
      },
    ]);

  const [pkgAljabar, pkgLogika, pkgPenalaran, pkgKombinatorika, pkgKombiLanjut] =
    insertedPackages;

  const aljabarQuestions = await insertMany(db, questions, [
      {
        packageId: pkgAljabar.id,
        orderNo: 1,
        type: "multiple_choice",
        difficulty: "mudah",
        pointsX10: 100,
        prompt:
          "Diketahui sebuah segitiga siku-siku memiliki panjang sisi miring 13 cm dan salah satu sisi tegaknya 5 cm. Berapakah luas segitiga tersebut?",
        optionsJson: [
          { key: "A", label: "24 cm²" },
          { key: "B", label: "30 cm²" },
          { key: "C", label: "60 cm²" },
          { key: "D", label: "65 cm²" },
        ],
        correctKey: "B",
        explanation:
          "Sisi tegak lainnya = √(13² - 5²) = √144 = 12 cm. Luas = ½ × 5 × 12 = 30 cm².",
      },
      {
        packageId: pkgAljabar.id,
        orderNo: 2,
        type: "multiple_choice",
        difficulty: "sedang",
        pointsX10: 100,
        prompt:
          "Jika x dan y adalah bilangan real yang memenuhi x + y = 10 dan xy = 21, berapakah nilai dari x² + y²?",
        optionsJson: [
          { key: "A", label: "42" },
          { key: "B", label: "58" },
          { key: "C", label: "79" },
          { key: "D", label: "100" },
        ],
        correctKey: "B",
        explanation: "x² + y² = (x + y)² - 2xy = 10² - 2(21) = 100 - 42 = 58.",
      },
      {
        packageId: pkgAljabar.id,
        orderNo: 3,
        type: "multiple_choice",
        difficulty: "sedang",
        pointsX10: 100,
        prompt:
          "Jika log₂(x) + log₂(x - 2) = 3, tentukan nilai x bilangan real yang memenuhi persamaan tersebut!",
        optionsJson: [
          { key: "A", label: "2" },
          { key: "B", label: "4" },
          { key: "C", label: "6" },
          { key: "D", label: "8" },
        ],
        correctKey: "B",
        explanation:
          "log₂(x(x - 2)) = 3 → x² - 2x - 8 = 0 → (x - 4)(x + 2) = 0. Karena syarat numerus x > 2, nilai yang memenuhi adalah x = 4.",
      },
      {
        packageId: pkgAljabar.id,
        orderNo: 4,
        type: "multiple_choice",
        difficulty: "mudah",
        pointsX10: 100,
        prompt:
          "Keliling sebuah persegi panjang adalah 56 cm. Jika panjangnya 6 cm lebih panjang dari lebarnya, berapakah luas persegi panjang tersebut?",
        optionsJson: [
          { key: "A", label: "160 cm²" },
          { key: "B", label: "187 cm²" },
          { key: "C", label: "192 cm²" },
          { key: "D", label: "216 cm²" },
        ],
        correctKey: "B",
        explanation:
          "p + l = 28 dan p = l + 6 → 2l + 6 = 28 → l = 11 cm, p = 17 cm. Luas = 17 × 11 = 187 cm².",
      },
      {
        packageId: pkgAljabar.id,
        orderNo: 5,
        type: "multiple_choice",
        difficulty: "sulit",
        pointsX10: 100,
        prompt:
          "Suatu barisan aritmetika memiliki suku ke-4 sama dengan 19 dan suku ke-9 sama dengan 39. Berapakah suku ke-20 barisan tersebut?",
        optionsJson: [
          { key: "A", label: "79" },
          { key: "B", label: "83" },
          { key: "C", label: "87" },
          { key: "D", label: "91" },
        ],
        correctKey: "B",
        explanation:
          "5b = 39 - 19 = 20 → b = 4, U₁ = 19 - 3(4) = 7. U₂₀ = 7 + 19(4) = 83.",
      },
      {
        packageId: pkgAljabar.id,
        orderNo: 6,
        type: "multiple_choice",
        difficulty: "sedang",
        pointsX10: 100,
        prompt:
          "Diketahui lingkaran berpusat di O dengan jari-jari 14 cm. Panjang busur di hadapan sudut pusat 90° adalah ... (π = 22/7)",
        optionsJson: [
          { key: "A", label: "11 cm" },
          { key: "B", label: "22 cm" },
          { key: "C", label: "44 cm" },
          { key: "D", label: "154 cm" },
        ],
        correctKey: "B",
        explanation:
          "Panjang busur = (90°/360°) × 2 × (22/7) × 14 = ¼ × 88 = 22 cm.",
      },
      {
        packageId: pkgAljabar.id,
        orderNo: 7,
        type: "true_false",
        difficulty: "mudah",
        pointsX10: 100,
        prompt:
          "Pernyataan: Jumlah sudut interior sebuah segi enam (heksagon) beraturan adalah 720°.",
        optionsJson: [
          { key: "A", label: "Benar" },
          { key: "B", label: "Salah" },
        ],
        correctKey: "A",
        explanation: "Jumlah sudut interior segi-n = (n - 2) × 180° = (6 - 2) × 180° = 720°.",
      },
      {
        packageId: pkgAljabar.id,
        orderNo: 8,
        type: "short_answer",
        difficulty: "sedang",
        pointsX10: 100,
        prompt: "Jika 3x - 7 = 2x + 9, tentukan nilai dari 2x - 5!",
        optionsJson: [],
        correctKey: "27",
        explanation: "x = 16, sehingga 2(16) - 5 = 32 - 5 = 27.",
      },
    ]);

  await db.insert(questions).values([
    {
      packageId: pkgLogika.id,
      orderNo: 1,
      type: "multiple_choice",
      difficulty: "mudah",
      pointsX10: 125,
      prompt:
        "Kompleksitas waktu terbaik untuk mencari elemen pada array terurut menggunakan Binary Search adalah ...",
      optionsJson: [
        { key: "A", label: "O(1) hingga O(log n)" },
        { key: "B", label: "O(n)" },
        { key: "C", label: "O(n log n)" },
        { key: "D", label: "O(n²)" },
      ],
      correctKey: "A",
      explanation:
        "Binary search membelah ruang pencarian menjadi dua setiap langkah, sehingga rata-rata/terburuknya O(log n) dan terbaiknya O(1).",
    },
    {
      packageId: pkgLogika.id,
      orderNo: 2,
      type: "multiple_choice",
      difficulty: "sedang",
      pointsX10: 125,
      prompt:
        "Struktur data yang bekerja dengan prinsip LIFO (Last In, First Out) adalah ...",
      optionsJson: [
        { key: "A", label: "Queue" },
        { key: "B", label: "Stack" },
        { key: "C", label: "Linked List" },
        { key: "D", label: "Binary Heap" },
      ],
      correctKey: "B",
      explanation: "Stack (tumpukan) mengeluarkan elemen yang terakhir dimasukkan.",
    },
    {
      packageId: pkgLogika.id,
      orderNo: 3,
      type: "multiple_choice",
      difficulty: "sedang",
      pointsX10: 125,
      prompt:
        "Berapa output dari fungsi rekursif f(n): jika n <= 1 return 1, selain itu return n * f(n - 1), untuk f(5)?",
      optionsJson: [
        { key: "A", label: "24" },
        { key: "B", label: "60" },
        { key: "C", label: "120" },
        { key: "D", label: "720" },
      ],
      correctKey: "C",
      explanation: "f(5) = 5 × 4 × 3 × 2 × 1 = 120.",
    },
    {
      packageId: pkgLogika.id,
      orderNo: 4,
      type: "multiple_choice",
      difficulty: "sulit",
      pointsX10: 125,
      prompt:
        "Jika sebuah graf pohon (tree) memiliki 15 simpul (vertex), berapa banyak sisi (edge) yang dimilikinya?",
      optionsJson: [
        { key: "A", label: "13" },
        { key: "B", label: "14" },
        { key: "C", label: "15" },
        { key: "D", label: "16" },
      ],
      correctKey: "B",
      explanation: "Setiap pohon dengan n simpul selalu memiliki tepat n - 1 = 14 sisi.",
    },
  ]);

  await db.insert(questions).values([
    {
      packageId: pkgPenalaran.id,
      orderNo: 1,
      type: "multiple_choice",
      difficulty: "mudah",
      pointsX10: 250,
      prompt:
        "Semua peserta olimpiade membawa kartu ujian. Sebagian siswa kelas XII adalah peserta olimpiade. Simpulan yang tepat adalah ...",
      optionsJson: [
        { key: "A", label: "Semua siswa kelas XII membawa kartu ujian" },
        { key: "B", label: "Sebagian siswa kelas XII membawa kartu ujian" },
        { key: "C", label: "Semua yang membawa kartu ujian adalah siswa kelas XII" },
        { key: "D", label: "Tidak ada siswa kelas XII yang membawa kartu ujian" },
      ],
      correctKey: "B",
      explanation:
        "Karena sebagian siswa kelas XII adalah peserta olimpiade dan semua peserta olimpiade membawa kartu ujian, maka sebagian siswa kelas XII pasti membawa kartu ujian.",
    },
    {
      packageId: pkgPenalaran.id,
      orderNo: 2,
      type: "multiple_choice",
      difficulty: "sedang",
      pointsX10: 250,
      prompt: "Lanjutan pola bilangan berikut: 3, 6, 11, 18, 27, ... adalah ...",
      optionsJson: [
        { key: "A", label: "36" },
        { key: "B", label: "38" },
        { key: "C", label: "40" },
        { key: "D", label: "42" },
      ],
      correctKey: "B",
      explanation: "Selisih antar suku berturut-turut +3, +5, +7, +9, berikutnya +11 → 27 + 11 = 38.",
    },
  ]);

  const kombiQuestions = await insertMany(db, questions, [
      {
        packageId: pkgKombinatorika.id,
        orderNo: 1,
        type: "multiple_choice",
        difficulty: "mudah",
        pointsX10: 200,
        prompt:
          "Berapa banyak susunan kata berbeda yang dapat dibentuk dari semua huruf pada kata SISWA?",
        optionsJson: [
          { key: "A", label: "120 susunan" },
          { key: "B", label: "60 susunan" },
          { key: "C", label: "30 susunan" },
          { key: "D", label: "24 susunan" },
        ],
        correctKey: "B",
        explanation:
          "Permutasi dengan unsur sama: 5! / 2! = 120 / 2 = 60 susunan.",
      },
      {
        packageId: pkgKombinatorika.id,
        orderNo: 2,
        type: "multiple_choice",
        difficulty: "sedang",
        pointsX10: 200,
        prompt:
          "Nilai kombinasi C(7, 3) untuk memilih 3 perwakilan dari 7 siswa adalah ...",
        optionsJson: [
          { key: "A", label: "21" },
          { key: "B", label: "35" },
          { key: "C", label: "42" },
          { key: "D", label: "210" },
        ],
        correctKey: "B",
        explanation: "C(7,3) = (7 × 6 × 5) / (3 × 2 × 1) = 35.",
      },
      {
        packageId: pkgKombinatorika.id,
        orderNo: 3,
        type: "multiple_choice",
        difficulty: "sedang",
        pointsX10: 200,
        prompt:
          "Sebuah dadu bersisi enam dilempar sekali. Peluang munculnya mata dadu bilangan prima adalah ...",
        optionsJson: [
          { key: "A", label: "1/6" },
          { key: "B", label: "1/3" },
          { key: "C", label: "1/2" },
          { key: "D", label: "2/3" },
        ],
        correctKey: "C",
        explanation: "Bilangan prima pada dadu: {2, 3, 5}, sehingga peluangnya 3/6 = 1/2.",
      },
      {
        packageId: pkgKombinatorika.id,
        orderNo: 4,
        type: "multiple_choice",
        difficulty: "sulit",
        pointsX10: 200,
        prompt:
          "Banyaknya bilangan genap 3 angka berbeda yang dapat disusun dari angka {1, 2, 3, 4, 5} adalah ...",
        optionsJson: [
          { key: "A", label: "20" },
          { key: "B", label: "24" },
          { key: "C", label: "36" },
          { key: "D", label: "48" },
        ],
        correctKey: "B",
        explanation:
          "Digit satuan harus genap (2 pilihan: 2 atau 4). Dua digit lainnya dipilih dari 4 dan 3 angka tersisa → 4 × 3 × 2 = 24 bilangan.",
      },
      {
        packageId: pkgKombinatorika.id,
        orderNo: 5,
        type: "multiple_choice",
        difficulty: "mudah",
        pointsX10: 200,
        prompt:
          "Dari kota A ke kota B terdapat 4 jalur, dan dari kota B ke kota C terdapat 3 jalur. Banyak cara perjalanan pulang-pergi A → B → C → B → A jika tidak melewati jalur pergi yang sama adalah ...",
        optionsJson: [
          { key: "A", label: "72" },
          { key: "B", label: "108" },
          { key: "C", label: "144" },
          { key: "D", label: "12" },
        ],
        correctKey: "A",
        explanation: "Pergi: 4 × 3 = 12 cara; Pulang jalur berbeda: 2 × 3 = 6 cara; Total 12 × 6 = 72.",
      },
    ]);

  await db.insert(questions).values([
    {
      packageId: pkgKombiLanjut.id,
      orderNo: 1,
      type: "multiple_choice",
      difficulty: "sulit",
      pointsX10: 100,
      prompt:
        "Banyaknya solusi bilangan bulat non-negatif dari x + y + z = 7 adalah ...",
      optionsJson: [
        { key: "A", label: "28" },
        { key: "B", label: "36" },
        { key: "C", label: "45" },
        { key: "D", label: "56" },
      ],
      correctKey: "B",
      explanation: "Stars and bars: C(7 + 3 - 1, 3 - 1) = C(9, 2) = 36.",
    },
  ]);

  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const fourHoursLater = new Date(now.getTime() + 4 * 60 * 60 * 1000);
  const twoDaysAgo = new Date(now.getTime() - 48 * 60 * 60 * 1000);
  const twoDaysAgoEnd = new Date(now.getTime() - 46 * 60 * 60 * 1000);
  const threeDaysLater = new Date(now.getTime() + 72 * 60 * 60 * 1000);
  const threeDaysLaterEnd = new Date(now.getTime() + 74 * 60 * 60 * 1000);

  const insertedAssignments = await insertMany(db, classAssignments, [
      {
        classId: classMat.id,
        packageId: pkgAljabar.id,
        status: "berlangsung",
        startsAt: oneHourAgo,
        endsAt: fourHoursLater,
        durationMinutes: 90,
        passingScore: 75,
        shuffleQuestions: false,
        shuffleOptions: false,
        showScoreImmediately: true,
      },
      {
        classId: classMat.id,
        packageId: pkgKombinatorika.id,
        status: "selesai",
        startsAt: twoDaysAgo,
        endsAt: twoDaysAgoEnd,
        durationMinutes: 60,
        passingScore: 75,
        shuffleQuestions: false,
        shuffleOptions: false,
        showScoreImmediately: true,
      },
      {
        classId: classInf.id,
        packageId: pkgLogika.id,
        status: "berlangsung",
        startsAt: oneHourAgo,
        endsAt: fourHoursLater,
        durationMinutes: 90,
        passingScore: 75,
        shuffleQuestions: true,
        shuffleOptions: true,
        showScoreImmediately: false,
      },
      {
        classId: classUtbk.id,
        packageId: pkgPenalaran.id,
        status: "terjadwal",
        startsAt: threeDaysLater,
        endsAt: threeDaysLaterEnd,
        durationMinutes: 75,
        passingScore: 75,
        shuffleQuestions: true,
        shuffleOptions: true,
        showScoreImmediately: false,
      },
    ]);

  const [assignAljabar, assignKombi] = insertedAssignments;

  // Seed active & completed attempts for realistic Admin Dashboard, Pantau Sesi, Hasil & Riwayat Nilai
  const activeExpiresAt = new Date(now.getTime() + 45 * 60 * 1000);
  const insertedLiveAttempts = await insertMany(db, examAttempts, [
      {
        assignmentId: assignAljabar.id,
        userId: alya.id,
        status: "in_progress",
        startedAt: new Date(now.getTime() - 35 * 60 * 1000),
        expiresAt: activeExpiresAt,
        answeredCount: 6,
        questionOrderJson: aljabarQuestions.map((q) => q.id),
      },
      {
        assignmentId: assignAljabar.id,
        userId: bagas.id,
        status: "submitted",
        startedAt: new Date(now.getTime() - 55 * 60 * 1000),
        expiresAt: activeExpiresAt,
        submittedAt: new Date(now.getTime() - 10 * 60 * 1000),
        score: 88,
        correctCount: 7,
        wrongCount: 1,
        unansweredCount: 0,
        answeredCount: 8,
        questionOrderJson: aljabarQuestions.map((q) => q.id),
      },
      {
        assignmentId: assignAljabar.id,
        userId: citra.id,
        status: "in_progress",
        startedAt: new Date(now.getTime() - 30 * 60 * 1000),
        expiresAt: activeExpiresAt,
        answeredCount: 4,
        questionOrderJson: aljabarQuestions.map((q) => q.id),
      },
    ]);

  // Answers for Bagas on Aljabar
  const bagasAttempt = insertedLiveAttempts[1];
  await db.insert(attemptAnswers).values(
    aljabarQuestions.map((q, idx) => {
      const selectedKey = idx === 7 ? "25" : q.correctKey;
      const isCorrect = selectedKey === q.correctKey;
      return {
        attemptId: bagasAttempt.id,
        questionId: q.id,
        selectedKey,
        isCorrect,
      };
    })
  );

  // Completed attempts for Latihan Kombinatorika (including Nama Peserta so Riwayat Nilai works immediately!)
  const kombiAttempts = await insertMany(db, examAttempts, [
      {
        assignmentId: assignKombi.id,
        userId: pesertaMain.id,
        status: "submitted",
        startedAt: new Date(twoDaysAgo.getTime()),
        expiresAt: new Date(twoDaysAgo.getTime() + 60 * 60 * 1000),
        submittedAt: new Date(twoDaysAgo.getTime() + 46 * 60 * 1000),
        score: 80,
        correctCount: 4,
        wrongCount: 1,
        unansweredCount: 0,
        answeredCount: 5,
        questionOrderJson: kombiQuestions.map((q) => q.id),
      },
      {
        assignmentId: assignKombi.id,
        userId: alya.id,
        status: "submitted",
        startedAt: new Date(twoDaysAgo.getTime() + 2 * 60 * 1000),
        expiresAt: new Date(twoDaysAgo.getTime() + 62 * 60 * 1000),
        submittedAt: new Date(twoDaysAgo.getTime() + 46 * 60 * 1000),
        score: 80,
        correctCount: 4,
        wrongCount: 1,
        unansweredCount: 0,
        answeredCount: 5,
        questionOrderJson: kombiQuestions.map((q) => q.id),
      },
      {
        assignmentId: assignKombi.id,
        userId: dimas.id,
        status: "submitted",
        startedAt: new Date(twoDaysAgo.getTime() + 3 * 60 * 1000),
        expiresAt: new Date(twoDaysAgo.getTime() + 63 * 60 * 1000),
        submittedAt: new Date(twoDaysAgo.getTime() + 52 * 60 * 1000),
        score: 60,
        correctCount: 3,
        wrongCount: 2,
        unansweredCount: 0,
        answeredCount: 5,
        questionOrderJson: kombiQuestions.map((q) => q.id),
      },
      {
        assignmentId: assignKombi.id,
        userId: eka.id,
        status: "submitted",
        startedAt: new Date(twoDaysAgo.getTime() + 4 * 60 * 1000),
        expiresAt: new Date(twoDaysAgo.getTime() + 64 * 60 * 1000),
        submittedAt: new Date(twoDaysAgo.getTime() + 40 * 60 * 1000),
        score: 100,
        correctCount: 5,
        wrongCount: 0,
        unansweredCount: 0,
        answeredCount: 5,
        questionOrderJson: kombiQuestions.map((q) => q.id),
      },
    ]);

  for (const [attIdx, att] of kombiAttempts.entries()) {
    await db.insert(attemptAnswers).values(
      kombiQuestions.map((q, qIdx) => {
        const makeWrong =
          (attIdx === 0 && qIdx === 3) ||
          (attIdx === 1 && qIdx === 4) ||
          (attIdx === 2 && (qIdx === 1 || qIdx === 3));
        const selectedKey = makeWrong
          ? q.correctKey === "A"
            ? "B"
            : "A"
          : q.correctKey;
        return {
          attemptId: att.id,
          questionId: q.id,
          selectedKey,
          isCorrect: selectedKey === q.correctKey,
        };
      })
    );
  }

  await ensureSeededSuperAdmin(db);
  await ensureDefaultAppSettings(db);

  return { seeded: true };
}
