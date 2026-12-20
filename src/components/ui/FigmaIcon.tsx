export const FIGMA_ICONS = {
  dashboardActive: "/icons/23b4438da3776a8e.svg",
  dashboardIdle: "/icons/ce6b3c3b71bfb0f4.svg",
  kelasActive: "/icons/bffe770bc86381bb.svg",
  kelasIdle: "/icons/da04663c77eac587.svg",
  bankSoalActive: "/icons/ef823eb0b858f245.svg",
  bankSoalIdle: "/icons/1e66d1ace81b6dfa.svg",
  hasilActive: "/icons/fd7e76d4a18376c0.svg",
  hasilIdle: "/icons/0b73241742f280a2.svg",
  riwayatActive: "/icons/ebfced2b768c4e3e.svg",
  riwayatIdle: "/icons/87558f5032a6f0ac.svg",
  plusWhite: "/icons/0164129862532458.svg",
  plusSmall: "/icons/25edc2481a3322ef.svg",
  exportWhite: "/icons/ff733fd5fef8f44d.svg",
  statClass: "/icons/a9d1ee97fb44e974.svg",
  statPackage: "/icons/d9e0291ba56059e6.svg",
  statLive: "/icons/a7f4553f74c2d758.svg",
  statAvg: "/icons/6e5816f73fd4cad3.svg",
  statTop: "/icons/0304aa22dbcf576d.svg",
  statPass: "/icons/7705edaec9af55b3.svg",
  statCount: "/icons/d7564375de75585e.svg",
  arrowBack: "/icons/6b53a8507adf0714.svg",
  timerClock: "/icons/70e28726da9fe3c3.svg",
  prevArrow: "/icons/afd19f7d02208ead.svg",
  nextArrow: "/icons/5e41e1a5491c0621.svg",
  radioCheck: "/icons/2202e0e5eafd5a3f.svg",
  selectChevron: "/icons/ce39ab13010ad15e.svg",
  logout: "/icons/d6680821f2f1c1f6.svg",
} as const;

export type FigmaIconName = keyof typeof FIGMA_ICONS;

interface FigmaIconProps {
  name: FigmaIconName;
  size?: number;
  className?: string;
}

export function FigmaIcon({ name, size = 20, className = "" }: FigmaIconProps) {
  return (
    <img
      src={FIGMA_ICONS[name]}
      alt=""
      width={size}
      height={size}
      aria-hidden="true"
      className={className}
      style={{ width: size, height: size, flexShrink: 0 }}
    />
  );
}
