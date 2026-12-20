"use client";

import { createContext, useContext, useEffect, type ReactNode } from "react";
import { trpc } from "@/lib/trpc";

export interface AppBranding {
  brandName: string;
  logoText: string;
  logoImageUrl: string;
}

export const DEFAULT_BRANDING: AppBranding = {
  brandName: "(Nama & Logo)",
  logoText: "N",
  logoImageUrl: "",
};

const BrandingContext = createContext<AppBranding>(DEFAULT_BRANDING);

export function BrandingProvider({ children }: { children: ReactNode }) {
  const { data } = trpc.settings.getBranding.useQuery(undefined, {
    initialData: DEFAULT_BRANDING,
    staleTime: 30_000,
  });

  const branding = data ?? DEFAULT_BRANDING;

  useEffect(() => {
    if (typeof document !== "undefined" && branding.brandName) {
      document.title = `${branding.brandName} — Platform Ujian & Kelas`;
    }
  }, [branding.brandName]);

  return (
    <BrandingContext.Provider value={branding}>
      {children}
    </BrandingContext.Provider>
  );
}

export function useBranding(): AppBranding {
  return useContext(BrandingContext);
}
