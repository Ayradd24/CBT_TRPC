"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { cn, formatPoints } from "@/lib/utils";

type QuestionType = "multiple_choice" | "true_false" | "short_answer";
type Difficulty = "mudah" | "sedang" | "sulit";

const KEYS = ["A", "B", "C", "D", "E"] as const;

export default function TambahSoalPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const packageId = Number(params.id);
  const utils = trpc.useUtils();

  const { data: pkgContext, isLoading } =
    trpc.adminBank.getPackageContext.useQuery(
      { packageId: Number.isFinite(packageId) ? packageId : 1 },
      { enabled: Number.isFinite(packageId) }
    );

  const [qType, setQType] = useState<QuestionType>("multiple_choice");
  const [difficulty, setDifficulty] = useState<Difficulty>("sedang");
  const [pointsX10, setPointsX10] = useState(25);
  const [prompt, setPrompt] = useState("");
  const [options, setOptions] = useState([
    { key: "A", label: "" },
    { key: "B", label: "" },
    { key: "C", label: "" },
    { key: "D", label: "" },
  ]);
  const [correctKey, setCorrectKey] = useState("B");
  const [shortAnswerKey, setShortAnswerKey] = useState("");
  const [explanation, setExplanation] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [savedNotice, setSavedNotice] = useState("");

  const addQuestionMutation = trpc.adminBank.addQuestion.useMutation();

  const submitQuestion = async (addAnother: boolean) => {
    setErrorMessage("");
    setSavedNotice("");

    if (prompt.trim().length < 4) {
      setErrorMessage("Pertanyaan minimal 4 karakter.");
      return;
    }

    if (qType === "multiple_choice") {
      if (options.some((o) => !o.label.trim())) {
        setErrorMessage("Semua opsi jawaban yang ditampilkan wajib diisi.");
        return;
      }
      if (!options.some((o) => o.key === correctKey)) {
        setErrorMessage("Pilih satu kunci jawaban yang valid.");
        return;
      }
    }

    if (qType === "short_answer" && !shortAnswerKey.trim()) {
      setErrorMessage("Kunci jawaban isian singkat wajib diisi.");
      return;
    }

    try {
      await addQuestionMutation.mutateAsync({
        packageId,
        type: qType,
        difficulty,
        pointsX10,
        prompt: prompt.trim(),
        options: qType === "multiple_choice" ? options : [],
        correctKey:
          qType === "short_answer"
            ? shortAnswerKey.trim()
            : correctKey,
        explanation: explanation.trim(),
      });

      await Promise.all([
        utils.adminBank.list.invalidate(),
        utils.adminBank.getPackageContext.invalidate({ packageId }),
      ]);

      if (addAnother) {
        setPrompt("");
        setOptions([
          { key: "A", label: "" },
          { key: "B", label: "" },
          { key: "C", label: "" },
          { key: "D", label: "" },
        ]);
        setCorrectKey("B");
        setShortAnswerKey("");
        setExplanation("");
        setSavedNotice("Butir soal berhasil disimpan. Silakan tambahkan soal berikutnya.");
      } else {
        router.push(`/admin/bank-soal?packageId=${packageId}`);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Gagal menyimpan soal."
      );
    }
  };

  if (isLoading) {
    return (
      <div className="rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-8 text-[14px] text-[#434655]">
        Memuat editor soal...
      </div>
    );
  }

  if (!pkgContext) {
    return (
      <div className="rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-8 text-[14px] text-[#991b1b]">
        Paket soal tidak ditemukan.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-[24px]">
      <div className="flex flex-col gap-[4px]">
        <h1 className="font-heading text-[28px] font-semibold leading-[34px] text-[#1a1b23]">
          Tambah Butir Soal — No. {pkgContext.nextOrderNo}
        </h1>
        <p className="text-[14px] text-[#434655]">
          Tambahkan pertanyaan baru beserta opsi jawaban dan kunci jawaban ke dalam{" "}
          {pkgContext.packageInfo.title}.
        </p>
      </div>

      <div className="flex flex-col gap-[18px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[24px]">
        {errorMessage ? (
          <div className="rounded-[8px] border border-[#fca5a5] bg-[#fee2e2] px-[12px] py-[10px] text-[13px] text-[#991b1b]">
            {errorMessage}
          </div>
        ) : null}

        {savedNotice ? (
          <div className="rounded-[8px] border border-[#15803d] bg-[#dcfce7] px-[12px] py-[10px] text-[13px] text-[#14532d]">
            {savedNotice}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-[8px]">
            <span className="text-[12px] font-medium text-[#434655]">
              Tipe Soal:
            </span>
            {(
              [
                { id: "multiple_choice", label: "Pilihan Ganda" },
                { id: "true_false", label: "Benar / Salah" },
                { id: "short_answer", label: "Isian Singkat" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setQType(t.id);
                  if (t.id === "true_false") setCorrectKey("A");
                }}
                className={cn(
                  "cursor-pointer rounded-[8px] border px-[12px] py-[6px] text-[13px] font-medium",
                  qType === t.id
                    ? "border-[#0037b0] bg-[#eaf0ff] text-[#0037b0]"
                    : "border-[#d5ddf0] bg-white text-[#434655]"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-[12px]">
            <label className="flex items-center gap-2 rounded-[8px] border border-[#d5ddf0] bg-white px-[12px] py-[6px] text-[13px]">
              <span className="text-[#434655]">Kesulitan:</span>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                className="bg-transparent font-medium text-[#1a1b23] outline-none"
              >
                <option value="mudah">Mudah</option>
                <option value="sedang">Sedang</option>
                <option value="sulit">Sulit</option>
              </select>
            </label>

            <label className="flex items-center gap-2 rounded-full bg-[#e2e9fc] px-[10px] py-[4px] text-[12px] font-medium text-[#1d2c63]">
              <span>Bobot:</span>
              <select
                value={pointsX10}
                onChange={(e) => setPointsX10(Number(e.target.value))}
                className="bg-transparent font-semibold text-[#1d2c63] outline-none"
              >
                <option value={20}>{formatPoints(20)} poin</option>
                <option value={25}>{formatPoints(25)} poin</option>
                <option value={50}>{formatPoints(50)} poin</option>
                <option value={100}>{formatPoints(100)} poin</option>
              </select>
            </label>
          </div>
        </div>

        <div className="flex flex-col gap-[6px]">
          <label
            htmlFor="prompt"
            className="text-[12px] font-medium text-[#1a1b23]"
          >
            Pertanyaan (Soal No. {pkgContext.nextOrderNo}) *
          </label>
          <textarea
            id="prompt"
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Jika log₂(x) + log₂(x - 2) = 3, tentukan nilai x bilangan real..."
            className="w-full rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[10px] text-[14px] text-[#1a1b23] outline-none focus:border-[#0037b0]"
          />
        </div>

        {qType === "multiple_choice" ? (
          <div className="flex flex-col gap-[10px]">
            <span className="text-[12px] font-medium text-[#1a1b23]">
              Opsi Jawaban (pilih satu kunci jawaban benar) *
            </span>
            {options.map((opt, idx) => {
              const isKey = opt.key === correctKey;
              return (
                <div
                  key={opt.key}
                  className={cn(
                    "flex items-center gap-[12px] rounded-[8px] border px-[14px] py-[10px]",
                    isKey
                      ? "border-[#15803d] bg-[#dcfce7]"
                      : "border-[#d5ddf0] bg-white"
                  )}
                >
                  <input
                    type="radio"
                    name="correctKey"
                    checked={isKey}
                    onChange={() => setCorrectKey(opt.key)}
                    className="size-[16px] accent-[#15803d]"
                    aria-label={`Jadikan opsi ${opt.key} sebagai kunci`}
                  />
                  <span
                    className={cn(
                      "font-mono text-[13px] font-medium",
                      isKey ? "text-[#14532d]" : "text-[#434655]"
                    )}
                  >
                    {opt.key}.
                  </span>
                  <input
                    type="text"
                    value={opt.label}
                    onChange={(e) => {
                      const next = [...options];
                      next[idx] = { ...next[idx], label: e.target.value };
                      setOptions(next);
                    }}
                    placeholder={`Isi jawaban opsi ${opt.key}`}
                    className="flex-1 bg-transparent text-[14px] text-[#1a1b23] outline-none"
                  />
                  {isKey ? (
                    <span className="text-[12px] font-medium text-[#14532d]">
                      Kunci
                    </span>
                  ) : null}
                </div>
              );
            })}
            {options.length < KEYS.length ? (
              <button
                type="button"
                onClick={() => {
                  const nextKey = KEYS[options.length];
                  if (nextKey) {
                    setOptions([...options, { key: nextKey, label: "" }]);
                  }
                }}
                className="inline-flex w-fit cursor-pointer items-center gap-[6px] rounded-[8px] border border-[#d5ddf0] bg-white px-[12px] py-[7px] text-[13px] font-medium text-[#0037b0] hover:bg-[#eaf0ff]"
              >
                <Plus className="size-4" />
                Tambah Opsi {KEYS[options.length]}
              </button>
            ) : null}
          </div>
        ) : qType === "true_false" ? (
          <div className="flex flex-col gap-[8px]">
            <span className="text-[12px] font-medium text-[#1a1b23]">
              Pilih Kunci Jawaban Benar / Salah *
            </span>
            <div className="grid grid-cols-1 gap-[10px] sm:grid-cols-2">
              {[
                { key: "A", label: "Benar" },
                { key: "B", label: "Salah" },
              ].map((opt) => (
                <label
                  key={opt.key}
                  className={cn(
                    "flex cursor-pointer items-center justify-between rounded-[8px] border px-[14px] py-[12px]",
                    correctKey === opt.key
                      ? "border-[#15803d] bg-[#dcfce7] text-[#14532d]"
                      : "border-[#d5ddf0] bg-white text-[#1a1b23]"
                  )}
                >
                  <span className="flex items-center gap-3 text-[14px] font-medium">
                    <input
                      type="radio"
                      name="tfKey"
                      checked={correctKey === opt.key}
                      onChange={() => setCorrectKey(opt.key)}
                      className="size-4 accent-[#15803d]"
                    />
                    {opt.key}. {opt.label}
                  </span>
                  {correctKey === opt.key ? (
                    <span className="text-[12px] font-medium">Kunci</span>
                  ) : null}
                </label>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-[6px]">
            <label
              htmlFor="shortAnswerKey"
              className="text-[12px] font-medium text-[#1a1b23]"
            >
              Kunci Jawaban Singkat (Pencocokan Teks Otomatis) *
            </label>
            <input
              id="shortAnswerKey"
              type="text"
              value={shortAnswerKey}
              onChange={(e) => setShortAnswerKey(e.target.value)}
              placeholder="Contoh: 27 atau x = 4"
              className="w-full rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[10px] text-[14px] text-[#1a1b23] outline-none focus:border-[#0037b0]"
            />
          </div>
        )}

        <div className="flex flex-col gap-[6px]">
          <label
            htmlFor="explanation"
            className="text-[12px] font-medium text-[#1a1b23]"
          >
            Pembahasan Singkat (Opsional)
          </label>
          <textarea
            id="explanation"
            rows={2}
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            placeholder="Tuliskan langkah penyelesaian atau alasan kunci jawaban..."
            className="w-full rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[10px] text-[14px] text-[#1a1b23] outline-none focus:border-[#0037b0]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#d5ddf0] pt-[16px]">
          <span className="text-[12px] font-medium text-[#434655]">
            Soal akan ditambahkan sebagai butir ke-{pkgContext.nextOrderNo} pada paket ini.
          </span>
          <div className="flex flex-wrap items-center gap-[10px]">
            <Link
              href={`/admin/bank-soal?packageId=${pkgContext.packageInfo.id}`}
              className="rounded-[8px] border border-[#d5ddf0] bg-white px-[16px] py-[10px] text-[14px] font-medium text-[#1a1b23] hover:bg-[#eaf0ff]"
            >
              Batal
            </Link>
            <button
              type="button"
              disabled={addQuestionMutation.isPending}
              onClick={() => submitQuestion(true)}
              className="cursor-pointer rounded-[8px] border border-[#d5ddf0] bg-white px-[16px] py-[10px] text-[14px] font-medium text-[#1a1b23] hover:bg-[#eaf0ff] disabled:opacity-60"
            >
              Simpan &amp; Tambah Lagi
            </button>
            <button
              type="button"
              disabled={addQuestionMutation.isPending}
              onClick={() => submitQuestion(false)}
              className="cursor-pointer rounded-[8px] bg-[#0037b0] px-[16px] py-[10px] text-[14px] font-medium text-white hover:bg-[#002c8f] disabled:opacity-60"
            >
              {addQuestionMutation.isPending ? "Menyimpan..." : "Simpan Soal"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
