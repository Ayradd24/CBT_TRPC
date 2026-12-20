import { cn } from "@/lib/utils";

type BadgeVariant =
  | "berlangsung"
  | "aktif"
  | "terjadwal"
  | "selesai"
  | "siap"
  | "draf"
  | "tuntas"
  | "remedial"
  | "mengerjakan";

const LABELS: Record<BadgeVariant, string> = {
  berlangsung: "Berlangsung",
  aktif: "Aktif",
  terjadwal: "Terjadwal",
  selesai: "Selesai",
  siap: "Siap",
  draf: "Draf",
  tuntas: "Tuntas",
  remedial: "Remedial",
  mengerjakan: "Mengerjakan",
};

export function StatusBadge({
  variant,
  label,
}: {
  variant: BadgeVariant;
  label?: string;
}) {
  const isGreen =
    variant === "berlangsung" ||
    variant === "aktif" ||
    variant === "tuntas" ||
    variant === "mengerjakan" ||
    variant === "siap";
  const isAmber = variant === "terjadwal" || variant === "draf";
  const isRed = variant === "remedial";

  const showDot =
    variant === "berlangsung" ||
    variant === "aktif" ||
    variant === "mengerjakan";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-[6px] rounded-full px-[10px] py-[2px] text-[12px] font-medium leading-[16px] tracking-[0.2px] whitespace-nowrap",
        isGreen && "bg-[#dcfce7] text-[#14532d]",
        isAmber && "bg-[#fef3c7] text-[#78350f]",
        isRed && "bg-[#fee2e2] text-[#991b1b]",
        !isGreen && !isAmber && !isRed && "bg-[#e2e9fc] text-[#1d2c63]"
      )}
    >
      {showDot ? (
        <span className="size-[6px] shrink-0 rounded-full bg-[#15803d]" />
      ) : null}
      {label ?? LABELS[variant]}
    </span>
  );
}
