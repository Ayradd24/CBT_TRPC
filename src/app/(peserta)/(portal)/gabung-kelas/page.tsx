"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { useState } from "react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { trpc } from "@/lib/trpc";
import { formatIndonesianDate } from "@/lib/utils";

export default function GabungKelasPage() {
  const router = useRouter();
  const utils = trpc.useUtils();

  const [codeInput, setCodeInput] = useState("N9T-4W7");
  const [checkedCode, setCheckedCode] = useState<string>("N9T-4W7");

  const { data: myClasses } = trpc.participantClass.myClasses.useQuery();
  const previewQuery = trpc.participantClass.previewByCode.useQuery(
    { code: checkedCode },
    { enabled: checkedCode.length >= 4 }
  );

  const joinMutation = trpc.participantClass.joinByCode.useMutation({
    onSuccess: async () => {
      await utils.participantClass.myClasses.invalidate();
      router.push("/");
    },
  });

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = codeInput.trim().toUpperCase();
    if (cleaned.length >= 4) {
      setCheckedCode(cleaned);
    }
  };

  const previewClass =
    previewQuery.data?.found === true ? previewQuery.data.classInfo : null;

  return (
    <div className="flex flex-col gap-[24px]">
      <div className="flex flex-col gap-[4px]">
        <h1 className="font-heading text-[28px] font-semibold leading-[34px] text-[#1a1b23]">
          Gabung Kelas Baru
        </h1>
        <p className="text-[14px] text-[#434655]">
          Masukkan kode akses kelas yang dibagikan pembina atau admin untuk mengakses paket ujian.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-[24px] lg:grid-cols-12">
        <div className="flex flex-col gap-[20px] rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[24px] lg:col-span-8">
          <h2 className="font-heading text-[18px] font-semibold text-[#1a1b23]">
            Masukkan Kode Akses Kelas
          </h2>

          <form onSubmit={handleCheck} className="flex flex-col gap-[8px]">
            <label htmlFor="kode" className="text-[12px] font-medium text-[#1a1b23]">
              Kode Kelas *
            </label>
            <div className="flex flex-wrap items-center gap-[10px]">
              <input
                id="kode"
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                placeholder="Contoh: N9T-4W7"
                className="min-w-[200px] flex-1 rounded-[8px] border border-[#0037b0] bg-white px-[14px] py-[10px] font-mono text-[15px] font-medium text-[#0037b0] outline-none"
              />
              <button
                type="submit"
                className="cursor-pointer rounded-[8px] border border-[#d5ddf0] bg-white px-[16px] py-[10px] text-[14px] font-medium text-[#1a1b23] hover:bg-[#eaf0ff]"
              >
                Periksa Kode
              </button>
            </div>
            <p className="text-[12px] text-[#434655]">
              Contoh format kode tersedia: <code className="font-mono">N9T-4W7</code> atau{" "}
              <code className="font-mono">H29-J6D</code>.
            </p>
          </form>

          {joinMutation.error ? (
            <div className="rounded-[8px] border border-[#fca5a5] bg-[#fee2e2] px-[12px] py-[10px] text-[13px] text-[#991b1b]">
              {joinMutation.error.message}
            </div>
          ) : null}

          {previewQuery.isLoading ? (
            <div className="rounded-[12px] border border-[#d5ddf0] bg-white p-[20px] text-[13px] text-[#434655]">
              Memeriksa kode kelas...
            </div>
          ) : previewQuery.data && !previewQuery.data.found ? (
            <div className="rounded-[12px] border border-[#fca5a5] bg-[#fee2e2] p-[18px] text-[13px] text-[#991b1b]">
              Kode kelas <strong className="font-mono">{checkedCode}</strong> tidak ditemukan. Periksa kembali kode dari admin.
            </div>
          ) : previewClass ? (
            <div className="flex flex-col gap-[10px]">
              <span className="text-[13px] font-semibold text-[#1d2c63]">
                Pratinjau Kelas Ditemukan
              </span>
              <div className="flex flex-col gap-[12px] rounded-[12px] border-2 border-[#0037b0] bg-white p-[20px]">
                <div className="flex items-center justify-between">
                  <span className="rounded-[8px] bg-[#eaf0ff] px-[8px] py-[2px] font-mono text-[13px] font-medium text-[#0037b0]">
                    {previewClass.code}
                  </span>
                  <StatusBadge variant={previewClass.status} />
                </div>
                <h3 className="font-heading text-[18px] font-semibold text-[#1a1b23]">
                  {previewClass.name}
                </h3>
                <p className="text-[13px] text-[#434655]">
                  Pembina: {previewClass.supervisorName} • {previewClass.memberCount} peserta sudah bergabung •{" "}
                  {previewClass.assignments.length} paket soal
                </p>

                {previewClass.assignments[0] ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[#d5ddf0] bg-[#f4f7ff] px-[14px] py-[12px]">
                    <div className="flex flex-col gap-[2px]">
                      <span className="text-[14px] font-semibold text-[#1a1b23]">
                        {previewClass.assignments[0].packageTitle}
                      </span>
                      <span className="text-[12px] text-[#434655]">
                        {previewClass.assignments[0].questionCount} soal •{" "}
                        {previewClass.assignments[0].durationMinutes} menit • Dibuka{" "}
                        {formatIndonesianDate(previewClass.assignments[0].startsAt)}
                      </span>
                    </div>
                    <StatusBadge variant={previewClass.assignments[0].status} />
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#d5ddf0] pt-[16px]">
            <span className="text-[12px] text-[#434655]">
              Kelas langsung tampil di halaman Kelas Saya.
            </span>
            <div className="flex items-center gap-[10px]">
              <Link
                href="/"
                className="rounded-[8px] border border-[#d5ddf0] bg-white px-[16px] py-[10px] text-[14px] font-medium text-[#1a1b23] hover:bg-[#eaf0ff]"
              >
                Batal
              </Link>
              <button
                type="button"
                disabled={
                  !previewClass ||
                  previewClass.alreadyJoined ||
                  joinMutation.isPending
                }
                onClick={() =>
                  previewClass &&
                  joinMutation.mutate({ code: previewClass.code })
                }
                className="inline-flex cursor-pointer items-center gap-[8px] rounded-[8px] bg-[#0037b0] px-[16px] py-[10px] text-[14px] font-medium text-white hover:bg-[#002c8f] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus className="size-4" />
                {previewClass?.alreadyJoined
                  ? "Sudah Tergabung"
                  : joinMutation.isPending
                    ? "Bergabung..."
                    : "Gabung ke Kelas Ini"}
              </button>
            </div>
          </div>
        </div>

        <aside className="flex flex-col gap-[16px] self-start rounded-[12px] border border-[#d5ddf0] bg-[#f4f7ff] p-[20px] lg:col-span-4">
          <h2 className="font-heading text-[16px] font-semibold text-[#1a1b23]">
            Cara Bergabung ke Kelas
          </h2>
          <div className="flex flex-col gap-[8px] rounded-[8px] bg-[#eaf0ff] p-[14px]">
            <p className="text-[13px] font-semibold text-[#1d2c63]">
              Langkah Cepat
            </p>
            <ol className="list-inside list-decimal space-y-1 text-[12px] text-[#434655]">
              <li>Minta kode akses kelas dari pembina atau admin.</li>
              <li>Masukkan kode lalu klik Periksa Kode.</li>
              <li>Pastikan nama kelas sesuai, lalu klik Gabung.</li>
            </ol>
          </div>
          <div className="flex flex-col gap-[4px] rounded-[8px] border border-[#d5ddf0] bg-white px-[16px] py-[14px]">
            <span className="text-[12px] font-medium text-[#434655]">
              Kelas Yang Sudah Diikuti
            </span>
            <p className="font-heading text-[18px] font-semibold text-[#1a1b23]">
              {myClasses?.length ?? 0} kelas aktif
            </p>
            <span className="text-[12px] text-[#434655]">
              {myClasses && myClasses.length > 0
                ? myClasses.map((c) => c.code).join(", ")
                : "Belum bergabung"}
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
