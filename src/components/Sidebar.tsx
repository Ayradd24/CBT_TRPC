"use client";

import {
  ChevronDown,
  ChevronRight,
  type LucideIcon,
  Menu,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AppLogo } from "@/components/ui/AppLogo";
import { FigmaIcon, type FigmaIconName } from "@/components/ui/FigmaIcon";
import { cn } from "@/lib/utils";

export interface SidebarSubItem {
  href: string;
  label: string;
  active: boolean;
}

export interface SidebarNavItem {
  href: string;
  label: string;
  active: boolean;
  icon: FigmaIconName | LucideIcon;
  badge?: number;
  children?: readonly SidebarSubItem[];
}

export interface SidebarSecondaryLink {
  href: string;
  label: string;
  icon: LucideIcon;
  showChevron?: boolean;
}

export interface SidebarProfileInfo {
  href: string;
  name: string;
  roleLabel: string;
  active: boolean;
  avatarVariant?: "default" | "super_admin";
}

export interface SidebarProps {
  homeHref: string;
  subtitle: string;
  ariaLabel: string;
  navItems: readonly SidebarNavItem[];
  secondaryLink?: SidebarSecondaryLink;
  profile: SidebarProfileInfo;
  widthClass?: string;
}

function NavItemIcon({ icon }: { icon: FigmaIconName | LucideIcon }) {
  if (typeof icon === "string") {
    return <FigmaIcon name={icon} size={20} />;
  }
  const Icon = icon;
  return <Icon className="size-[19px] shrink-0" strokeWidth={2} />;
}

export function Sidebar({
  homeHref,
  subtitle,
  ariaLabel,
  navItems,
  secondaryLink,
  profile,
  widthClass = "w-[258px]",
}: SidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopOpen, setDesktopOpen] = useState(true);
  const [manualToggle, setManualToggle] = useState<Record<string, boolean>>({});

  const SecondaryIcon = secondaryLink?.icon;

  const sidebarBody = (
    <div className="flex h-full flex-col justify-between bg-[#f4f7ff] px-[20px] py-[24px]">
      <div className="flex flex-col gap-[28px] overflow-y-auto">
        <div className="flex items-center justify-between gap-[8px]">
          <Link
            href={homeHref}
            onClick={() => setMobileOpen(false)}
            className="min-w-0 flex-1"
          >
            <AppLogo subtitle={subtitle} />
          </Link>

          <button
            type="button"
            onClick={() => setDesktopOpen(false)}
            title="Sembunyikan sidebar"
            aria-label="Sembunyikan sidebar"
            className="hidden size-[34px] shrink-0 cursor-pointer items-center justify-center rounded-full text-[#434655] transition-colors hover:bg-[#eaf0ff] hover:text-[#0037b0] lg:inline-flex"
          >
            <Menu className="size-[18px]" strokeWidth={2.2} />
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-[8px] p-1 text-[#434655] lg:hidden"
            aria-label="Tutup menu"
          >
            <X className="size-5" />
          </button>
        </div>

        <nav className="flex flex-col gap-[4px]" aria-label={ariaLabel}>
          {navItems.map((item) => {
            const children = item.children ?? [];
            const hasChildren = children.length > 0;
            const hasActiveChild = children.some((child) => child.active);
            const groupActive = item.active || hasActiveChild;
            const isExpanded = manualToggle[item.href] ?? groupActive;

            return (
              <div key={item.href} className="flex flex-col">
                <div
                  className={cn(
                    "flex items-center justify-between rounded-[8px] transition-colors",
                    item.active && !hasActiveChild
                      ? "bg-[#dce1ff] text-[#1d2c63]"
                      : groupActive
                        ? "bg-[#eaf0ff] text-[#1d2c63]"
                        : "text-[#434655] hover:bg-[#eaf0ff]"
                  )}
                >
                  <Link
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex min-w-0 flex-1 items-center justify-between py-[8px] pl-[14px] pr-[8px]"
                  >
                    <span className="flex min-w-0 items-center gap-[8px]">
                      <NavItemIcon icon={item.icon} />
                      <span className="truncate text-[14px] font-medium leading-[20px] tracking-[0.1px]">
                        {item.label}
                      </span>
                    </span>
                    {typeof item.badge === "number" ? (
                      <span className="ml-2 shrink-0 rounded-full bg-[#dce1ff] px-[8px] py-[2px] text-[12px] font-medium leading-[16px] tracking-[0.2px] text-[#1d2c63]">
                        {item.badge}
                      </span>
                    ) : null}
                  </Link>

                  {hasChildren ? (
                    <button
                      type="button"
                      onClick={() =>
                        setManualToggle((prev) => ({
                          ...prev,
                          [item.href]: !isExpanded,
                        }))
                      }
                      aria-expanded={isExpanded}
                      aria-label={`Buka submenu ${item.label}`}
                      className="mr-[6px] flex size-[26px] shrink-0 cursor-pointer items-center justify-center rounded-[6px] text-current opacity-80 transition hover:bg-white/60 hover:opacity-100"
                    >
                      {isExpanded ? (
                        <ChevronDown className="size-[15px]" />
                      ) : (
                        <ChevronRight className="size-[15px]" />
                      )}
                    </button>
                  ) : null}
                </div>

                {hasChildren && isExpanded ? (
                  <div className="ml-[22px] mt-[4px] mb-[4px] flex flex-col gap-[2px] border-l-2 border-[#d5ddf0] pl-[10px]">
                    {children.map((child) => (
                      <Link
                        key={child.href}
                        href={child.href}
                        onClick={() => setMobileOpen(false)}
                        className={cn(
                          "flex items-center gap-[8px] rounded-[7px] px-[10px] py-[6px] text-[13px] font-medium leading-[18px] transition-colors",
                          child.active
                            ? "bg-[#dce1ff] text-[#1d2c63]"
                            : "text-[#434655] hover:bg-[#eaf0ff] hover:text-[#1d2c63]"
                        )}
                      >
                        <span
                          className={cn(
                            "size-[5px] shrink-0 rounded-full",
                            child.active ? "bg-[#0037b0]" : "bg-[#9ca8c9]"
                          )}
                        />
                        <span className="truncate">{child.label}</span>
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}

          {secondaryLink && SecondaryIcon ? (
            <Link
              href={secondaryLink.href}
              onClick={() => setMobileOpen(false)}
              className="mt-[8px] flex items-center justify-between rounded-[8px] border border-[#d5ddf0] bg-white px-[14px] py-[8px] text-[#1d2c63] transition-colors hover:border-[#0037b0] hover:bg-[#eaf0ff]"
            >
              <span className="flex items-center gap-[8px]">
                <SecondaryIcon className="size-[18px] shrink-0 text-[#0037b0]" />
                <span className="text-[13px] font-medium leading-[18px]">
                  {secondaryLink.label}
                </span>
              </span>
              {secondaryLink.showChevron ? (
                <ChevronRight className="size-[16px] text-[#434655]" />
              ) : null}
            </Link>
          ) : null}
        </nav>
      </div>

      <div className="border-t border-[#d5ddf0] pt-[17px]">
        <Link
          href={profile.href}
          onClick={() => setMobileOpen(false)}
          className={cn(
            "flex items-center gap-[10px] rounded-[10px] border bg-white px-[10px] py-[8px] transition-colors",
            profile.active
              ? "border-[#0037b0] ring-1 ring-[#0037b0]"
              : "border-[#d5ddf0] hover:border-[#0037b0]"
          )}
        >
          <div
            className={cn(
              "flex size-[36px] shrink-0 items-center justify-center rounded-full",
              profile.avatarVariant === "super_admin"
                ? "bg-[#dce1ff] text-[#0037b0]"
                : "bg-[#e2e9fc] text-[#1d2c63]"
            )}
          >
            {profile.avatarVariant === "super_admin" ? (
              <ShieldCheck className="size-[18px]" strokeWidth={2} />
            ) : (
              <User className="size-[18px]" strokeWidth={2} />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-medium leading-[20px] tracking-[0.1px] text-[#1a1b23]">
              {profile.name}
            </p>
            <p
              className={cn(
                "flex items-center gap-[4px] text-[12px] font-medium leading-[16px] tracking-[0.2px]",
                profile.avatarVariant === "super_admin"
                  ? "text-[#0037b0]"
                  : "text-[#434655]"
              )}
            >
              {profile.roleLabel}
            </p>
          </div>
          <ChevronRight className="size-[16px] shrink-0 text-[#434655]" />
        </Link>
      </div>
    </div>
  );

  return (
    <>
      <header className="flex items-center justify-between border-b border-[#d5ddf0] bg-[#f4f7ff] px-4 py-3 lg:hidden">
        <Link href={homeHref}>
          <AppLogo subtitle={subtitle} />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex items-center gap-2 rounded-[8px] border border-[#d5ddf0] bg-white px-3 py-2 text-[13px] font-medium text-[#1a1b23]"
        >
          <Menu className="size-4" />
          Menu
        </button>
      </header>

      <aside
        data-open={desktopOpen ? "true" : "false"}
        aria-hidden={!desktopOpen}
        className={cn(
          "hidden shrink-0 border-[#d5ddf0] bg-[#f4f7ff] transition-all duration-200 lg:sticky lg:top-0 lg:block lg:h-screen",
          desktopOpen
            ? `${widthClass} border-r opacity-100`
            : "w-0 overflow-hidden border-r-0 opacity-0 pointer-events-none"
        )}
      >
        <div className={cn("h-full", widthClass)}>{sidebarBody}</div>
      </aside>

      {!desktopOpen ? (
        <div className="hidden lg:block">
          <button
            type="button"
            onClick={() => setDesktopOpen(true)}
            title="Tampilkan sidebar"
            aria-label="Tampilkan sidebar"
            className="fixed left-4 top-[28px] z-40 inline-flex size-[40px] cursor-pointer items-center justify-center rounded-full border border-[#d5ddf0] bg-[#f4f7ff] text-[#0037b0] shadow-sm transition-colors hover:border-[#0037b0] hover:bg-[#eaf0ff]"
          >
            <Menu className="size-[18px]" strokeWidth={2.2} />
          </button>
        </div>
      ) : null}

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-[270px] max-w-[84vw] border-r border-[#d5ddf0] bg-[#f4f7ff] shadow-xl">
            {sidebarBody}
          </div>
          <div
            className="flex-1 bg-black/30"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      ) : null}

      <span
        aria-hidden="true"
        className="peer hidden"
        data-sidebar-hidden={desktopOpen ? "false" : "true"}
      />
    </>
  );
}
