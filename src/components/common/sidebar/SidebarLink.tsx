"use client";

import { useSidebarMobile } from "@/src/context/SidebarContext";
import { SidebarLinkProps } from "@/src/types/sidebar";
import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";

interface ExtendedLinkProps extends SidebarLinkProps {
    isCollapsed: boolean;
}

export default function SidebarLink({ item, isCollapsed }: ExtendedLinkProps) {
    const pathname = usePathname();
    const { closeSidebar } = useSidebarMobile();
    const isActive = pathname === item.path;
    const [showTooltip, setShowTooltip] = useState(false);
    const [tooltipPos, setTooltipPos] = useState({ top: 0, left: 0 });
    const wrapperRef = useRef<HTMLDivElement>(null);

    const handleMouseEnter = () => {
        if (!isCollapsed || !wrapperRef.current) return;
        const rect = wrapperRef.current.getBoundingClientRect();
        setTooltipPos({ top: rect.top + rect.height / 2, left: rect.right + 10 });
        setShowTooltip(true);
    };

    const handleMouseLeave = () => setShowTooltip(false);

    return (
        <div
            ref={wrapperRef}
            // tooltip hanya untuk mouse (di layar sentuh tooltip bisa tertinggal setelah diketuk)
            onPointerEnter={(e) => e.pointerType === "mouse" && handleMouseEnter()}
            onPointerLeave={handleMouseLeave}
        >
            <Link
                href={item.path}
                onClick={() => {
                    if (window.innerWidth < 768) {
                        closeSidebar();
                    }
                }}
                className={clsx(
                    "group relative flex items-center gap-3 rounded-xl py-1.5 px-[11px] text-sm font-semibold transition-colors",
                    isActive
                        ? "bg-linear-to-r from-primary/15 to-primary/5 text-primary"
                        : "text-base-content/80 hover:bg-base-200 hover:text-base-content"
                )}
            >
                {/* garis penanda menu aktif di tepi kiri sidebar */}
                <span className={clsx(
                    "absolute -left-3 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-linear-to-b from-primary to-blue-400 transition-opacity duration-300",
                    isActive ? "opacity-100" : "opacity-0"
                )} />

                <span className={clsx(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all duration-200",
                    isActive
                        ? "bg-linear-to-br from-primary to-blue-400 text-primary-content shadow-md shadow-primary/25"
                        : "text-base-content/50 group-hover:bg-primary/10 group-hover:text-primary group-hover:scale-105"
                )}>
                    {item.icon}
                </span>

                <span className={clsx(
                    "min-w-0 flex-1 truncate transition-opacity ease-in-out",
                    isCollapsed ? "opacity-0 duration-150" : "opacity-100 duration-300 delay-100"
                )}>
                    {item.name}
                </span>
            </Link>

            {isCollapsed && showTooltip && typeof document !== "undefined" && createPortal(
                <div
                    className="fixed z-[9999] px-2.5 py-1.5 rounded-md bg-neutral text-neutral-content text-xs font-medium whitespace-nowrap shadow-lg pointer-events-none"
                    style={{ top: tooltipPos.top, left: tooltipPos.left, transform: "translateY(-50%)" }}
                >
                    {item.name}
                </div>,
                document.body
            )}
        </div>
    )
}
