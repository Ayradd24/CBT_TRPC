"use client";

import { GraduationCap } from "lucide-react";
import { useBranding } from "@/components/BrandingContext";

interface AppLogoProps {
  subtitle: string;
}

export function AppLogo({ subtitle }: AppLogoProps) {
  const { brandName, logoImageUrl } = useBranding();

  return (
    <div className="flex items-center gap-[8px]">
      {logoImageUrl ? (
        <div className="flex size-[36px] shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-[#d5ddf0] bg-white">
          <img
            src={logoImageUrl}
            alt={brandName}
            className="size-full object-contain p-[3px]"
          />
        </div>
      ) : (
        <div className="flex size-[36px] shrink-0 items-center justify-center rounded-[8px] bg-[#0037b0] text-white">
          <GraduationCap className="size-[20px]" strokeWidth={2} />
        </div>
      )}
      <div className="flex min-w-0 flex-col">
        <span className="truncate font-heading text-[18px] font-semibold leading-[22.5px] text-[#1a1b23]">
          {brandName || "(Nama & Logo)"}
        </span>
        <span className="text-[12px] font-medium leading-[16px] tracking-[0.2px] text-[#434655]">
          {subtitle}
        </span>
      </div>
    </div>
  );
}
