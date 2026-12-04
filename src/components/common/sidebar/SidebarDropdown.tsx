"use client";

import { useSidebarMobile } from "@/src/context/SidebarContext";
import { SidebarDropdownProps } from "@/src/types/sidebar";
import clsx from "clsx";
import { ChevronDown, ChevronRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

interface ExtendedDropdownProps extends SidebarDropdownProps {
    isCollapsed: boolean;
    // buka/tutup diatur Sidebar: hanya satu dropdown terbuka (akordeon)
    isOpen: boolean;
    onToggle: () => void;
}

// jeda sebelum popup ditutup, agar mouse sempat pindah dari ikon ke popup
const JEDA_TUTUP_MS = 150;

export default function SidebarDropdown({ item, isCollapsed, isOpen, onToggle }: ExtendedDropdownProps) {
    const pathname = usePathname();
    const { closeSidebar } = useSidebarMobile();
    const isChildActive = item.subMenu?.some((sub) => pathname === sub.path) ?? false;
    const wrapperRef = useRef<HTMLDivElement>(null);
    const popupRef = useRef<HTMLDivElement>(null);
    const timerTutup = useRef<ReturnType<typeof setTimeout> | null>(null);

    // popup sub-menu di samping saat sidebar diciutkan
    const [popupBuka, setPopupBuka] = useState(false);
    const [posisiPopup, setPosisiPopup] = useState<{ left: number; top?: number; bottom?: number }>({ left: 0 });

    const isDropdownOpen = !isCollapsed && isOpen;
    const tampilPopup = isCollapsed && popupBuka;

    const batalTutup = () => {
        if (timerTutup.current) {
            clearTimeout(timerTutup.current);
            timerTutup.current = null;
        }
    };

    const bukaPopup = () => {
        if (!isCollapsed || !wrapperRef.current) return;
        batalTutup();
        const rect = wrapperRef.current.getBoundingClientRect();
        // dekat bawah layar: popup dibuka ke atas agar tidak terpotong
        const dekatBawah = rect.top > window.innerHeight - 260;
        setPosisiPopup(
            dekatBawah
                ? { left: rect.right + 10, bottom: window.innerHeight - rect.bottom }
                : { left: rect.right + 10, top: rect.top }
        );
        setPopupBuka(true);
    };

    const tutupPopupNanti = () => {
        batalTutup();
        timerTutup.current = setTimeout(() => setPopupBuka(false), JEDA_TUTUP_MS);
    };

    // popup bisa juga dibuka dengan klik (layar sentuh): tutup saat klik di luar / Esc
    useEffect(() => {
        if (!tampilPopup) return;

        const klikLuar = (e: MouseEvent) => {
            const target = e.target as Node;
            if (wrapperRef.current?.contains(target) || popupRef.current?.contains(target)) return;
            setPopupBuka(false);
        };
        const tekanEsc = (e: KeyboardEvent) => {
            if (e.key === "Escape") setPopupBuka(false);
        };

        document.addEventListener("mousedown", klikLuar);
        document.addEventListener("keydown", tekanEsc);
        return () => {
            document.removeEventListener("mousedown", klikLuar);
            document.removeEventListener("keydown", tekanEsc);
        };
    }, [tampilPopup]);

    useEffect(() => () => batalTutup(), []);

    const handleKlik = () => {
        if (isCollapsed) {
            if (popupBuka) setPopupBuka(false);
            else bukaPopup();
            return;
        }
        onToggle();
    };

    return (
        <div className="w-full">
            <div
                ref={wrapperRef}
                onMouseEnter={bukaPopup}
                onMouseLeave={() => isCollapsed && tutupPopupNanti()}
            >
                <button
                    onClick={handleKlik}
                    aria-expanded={isCollapsed ? tampilPopup : isDropdownOpen}
                    className={clsx(
                        "group relative w-full flex items-center gap-3 rounded-xl py-1.5 px-[11px] text-sm font-semibold transition-colors cursor-pointer",
                        (isChildActive && !isDropdownOpen) || tampilPopup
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
                            : tampilPopup
                                ? "bg-primary/10 text-primary"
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

            {/* Popup sub-menu saat sidebar diciutkan */}
            {tampilPopup && typeof document !== "undefined" && createPortal(
                <div
                    ref={popupRef}
                    onMouseEnter={batalTutup}
                    onMouseLeave={tutupPopupNanti}
                    className="fixed z-[9999] w-56 overflow-hidden rounded-xl border border-base-300 bg-base-100 shadow-xl shadow-primary/10"
                    style={posisiPopup}
                >
                    <div className="h-1 bg-linear-to-r from-primary to-blue-400" />
                    <div className="flex items-center gap-2.5 border-b border-base-200 px-3 py-2.5">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            {item.icon}
                        </span>
                        <span className="truncate text-sm font-bold">{item.name}</span>
                    </div>
                    <div className="space-y-0.5 p-1.5">
                        {item.subMenu?.map((sub) => {
                            const isSubActive = pathname === sub.path;

                            return (
                                <Link
                                    key={sub.id}
                                    href={sub.path}
                                    onClick={() => setPopupBuka(false)}
                                    className={clsx(
                                        "group/sub flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm whitespace-nowrap transition-colors",
                                        isSubActive
                                            ? "bg-linear-to-r from-primary/15 to-primary/5 text-primary font-semibold"
                                            : "font-medium text-base-content/70 hover:bg-base-200 hover:text-base-content"
                                    )}
                                >
                                    <span className={clsx(
                                        "h-1.5 w-1.5 shrink-0 rounded-full transition-colors",
                                        isSubActive ? "bg-primary ring-4 ring-primary/20" : "bg-base-content/25 group-hover/sub:bg-primary/60"
                                    )} />
                                    <span className="min-w-0 flex-1 truncate">{sub.name}</span>
                                    <ChevronRight size={14} className={clsx(
                                        "shrink-0 transition-opacity",
                                        isSubActive ? "text-primary opacity-100" : "text-base-content/30 opacity-0 group-hover/sub:opacity-100"
                                    )} />
                                </Link>
                            );
                        })}
                    </div>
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
