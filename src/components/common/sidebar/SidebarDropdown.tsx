"use client";

import { useSidebarMobile } from "@/src/context/SidebarContext";
import { SidebarDropdownProps } from "@/src/types/sidebar";
import clsx from "clsx";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";

interface ExtendedDropdownProps extends SidebarDropdownProps {
    isCollapsed: boolean;
}

export default function SidebarDropdown({ item, isCollapsed }: ExtendedDropdownProps) {
    const pathname = usePathname();
    const { closeSidebar } = useSidebarMobile();
    const isChildActive = item.subMenu?.some((sub) => pathname === sub.path) ?? false;
    const [isOpen, setIsOpen] = useState<boolean>(() => isChildActive);
    const [showTooltip, setShowTooltip] = useState(false);
    const [tooltipPos, setTooltipPos] = useState({ top: 0, left: 0 });
    const wrapperRef = useRef<HTMLDivElement>(null);

    const isDropdownOpen = !isCollapsed && isOpen;

    const handleMouseEnter = () => {
        if (!isCollapsed || !wrapperRef.current) return;
        const rect = wrapperRef.current.getBoundingClientRect();
        setTooltipPos({ top: rect.top + rect.height / 2, left: rect.right + 10 });
        setShowTooltip(true);
    };

    const handleMouseLeave = () => setShowTooltip(false);

    return (
        <div className="w-full">
            <div
                ref={wrapperRef}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
            >
                <button
                    onClick={() => !isCollapsed && setIsOpen(!isOpen)}
                    disabled={isCollapsed}
                    className={clsx(
                        "group relative w-full flex items-center gap-3 rounded-xl py-1.5 px-[11px] text-sm font-semibold transition-colors",
                        isChildActive && !isDropdownOpen
                            ? "bg-linear-to-r from-primary/15 to-primary/5 text-primary"
                            : isChildActive
                                ? "text-primary hover:bg-base-200"
                                : "text-base-content/80 hover:bg-base-200 hover:text-base-content"
                    )}
                >
                    {/* garis penanda menu aktif di tepi kiri sidebar */}
                    <span className={clsx(
                        "absolute -left-3 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-linear-to-b from-primary to-blue-400 transition-opacity duration-300",
                        isChildActive ? "opacity-100" : "opacity-0"
                    )} />

                    <span className={clsx(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all duration-200",
                        isChildActive
                            ? "bg-linear-to-br from-primary to-blue-400 text-primary-content shadow-md shadow-primary/25"
                            : "text-base-content/50 group-hover:bg-primary/10 group-hover:text-primary group-hover:scale-105"
                    )}>
                        {item.icon}
                    </span>

                    <span className={clsx(
                        "min-w-0 flex-1 truncate text-left transition-opacity ease-in-out",
                        isCollapsed ? "opacity-0 duration-150" : "opacity-100 duration-300 delay-100",
                        isChildActive && "font-bold"
                    )}>
                        {item.name}
                    </span>

                    <ChevronDown
                        size={16}
                        className={clsx(
                            "shrink-0 transition-all duration-300 ease-in-out",
                            isChildActive ? "text-primary" : "text-base-content/40",
                            isDropdownOpen ? 'rotate-180' : '',
                            isCollapsed ? "opacity-0" : "opacity-100"
                        )}
                    />
                </button>
            </div>

            {isCollapsed && showTooltip && typeof document !== "undefined" && createPortal(
                <div
                    className="fixed z-[9999] px-2.5 py-1.5 rounded-md bg-neutral text-neutral-content text-xs font-medium whitespace-nowrap shadow-lg pointer-events-none"
                    style={{ top: tooltipPos.top, left: tooltipPos.left, transform: "translateY(-50%)" }}
                >
                    {item.name}
                </div>,
                document.body
            )}

            <div
                className={clsx(
                    "ml-[26px] border-l-2 pl-3 space-y-0.5 transition-all duration-300 overflow-hidden",
                    isChildActive ? "border-primary/25" : "border-base-300",
                    isDropdownOpen ? 'max-h-40 opacity-100 py-1 mt-0.5 visible' : 'max-h-0 opacity-0 py-0 invisible'
                )}
            >
                {item.subMenu?.map((sub) => {
                    const isSubActive = pathname === sub.path;

                    return (
                        <Link
                            key={sub.id}
                            href={sub.path}
                            onClick={() => {
                                if (window.innerWidth < 768) {
                                    closeSidebar();
                                }
                            }}
                            className={clsx(
                                "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm whitespace-nowrap transition-colors",
                                isSubActive
                                    ? "bg-linear-to-r from-primary/15 to-primary/5 text-primary font-semibold"
                                    : "font-medium text-base-content/60 hover:bg-base-200 hover:text-base-content"
                            )}
                        >
                            <span className={clsx(
                                "h-1.5 w-1.5 shrink-0 rounded-full transition-colors",
                                isSubActive ? "bg-primary ring-4 ring-primary/20" : "bg-base-content/25"
                            )} />
                            <span className="truncate">{sub.name}</span>
                        </Link>
                    );
                })}
            </div>
        </div>
    )
}
