"use client";

import logo from '@/public/images/koperasi-logo.jpg';
import { useSidebarMobile } from "@/src/context/SidebarContext";
import { logout } from '@/src/features/auth/action';
import { cn } from "@/src/lib/cn";
import { routeAccess } from '@/src/lib/roleAccess';
import { AuthState, Role, SessionPayload } from '@/src/types/auth';
import { MenuItem, MenuItemWithDropdown, SidebarMenuItem } from "@/src/types/sidebar";
import { ChevronDown, FileText, Layers, LayoutDashboard, LogOut, Package, PackageOpen, PanelLeftClose, PanelLeftOpen, Settings2, Store, Warehouse, X } from "lucide-react";
import Image from "next/image";
import Link from 'next/link';
import { usePathname } from "next/navigation";
import { Fragment, useActionState, useState } from "react";
import SidebarDropdown from "./SidebarDropdown";
import SidebarLink from "./SidebarLink";

interface SidebarProps {
    session: SessionPayload | null
}

export default function Sidebar({ session }: SidebarProps) {
    const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
    const { isMobileOpen, closeSidebar } = useSidebarMobile();
    const initialState: AuthState = {};
    const [state, formAction, isPending] = useActionState(logout, initialState);
    const role = (session?.role as Role) ?? "";
    
    const menuData: SidebarMenuItem[] = [
        {
            id: '1',
            name: 'Dashboard',
            icon: <LayoutDashboard size={18} />,
            path: '/dashboard',
        },
        {
            id: '2',
            name: 'Menu Utama',
            icon: <Layers size={18} />,
            subMenu: [
                { id: '2-1', name: 'Daftar Pelanggan', path: '/daftarPelanggan' },
                { id: '2-2', name: 'Daftar Supplier', path: '/daftarSupplier' },
                { id: '2-3', name: 'Daftar Item', path: '/daftarItem' }
            ]
        },
        {
            id: '3',
            name: 'Persediaan',
            icon: <Warehouse size={18} />,
            subMenu: [
                { id: '3-1', name: 'Daftar SON', path: '/daftarSon' },
                { id: '3-2', name: 'Input SON', path: '/inputSon' }
            ]
        },
        {
            id: '4',
            name: 'Pembelian',
            icon: <Package size={18} />,
            subMenu: [
                { id: '4-1', name: 'Daftar Pembelian', path: '/daftarPembelian' },
                { id: '43-2', name: 'Input Pembelian', path: '/inputPembelian' }
            ]
        },
        {
            id: '5',
            name: 'Penjualan',
            icon: <PackageOpen size={18} />,
            subMenu: [
                { id: '5-1', name: 'Daftar Penjualan', path: '/daftarPenjualan' },
                { id: '5-2', name: 'Input Kasir', path: '/inputKasir' },
                { id: '5-3', name: 'Order Belanja', path: '/orderBelanja' }
            ]
        },
        {
            id: '6',
            name: 'Laporan',
            icon: <FileText size={18} />,
            path: '/laporan'
        },
        {
            id: '7',
            name: 'Marketplace',
            icon: <Store size={18} />,
            subMenu: [
                { id: '7-1', name: 'Pre Order', path: '/preOrder' },
                { id: '7-2', name: 'Belanja', path: '/belanja' }
            ]
        },
    ];

    const visibleMenu = menuData.map((item) => {
        if ('subMenu' in item && item.subMenu) {
            const filteredSub = item.subMenu.filter((sub) => {
                const allowed = routeAccess[sub.path];
                return !allowed || allowed.includes(role);
            });

            if (filteredSub.length === 0) return null;
            return { ...item, subMenu: filteredSub };
        }

        if (!item.path) return null;

        const allowed = routeAccess[item.path];
        if (!allowed || allowed.includes(role)) {
            return item;
        }

        return null;
    }).filter((item): item is SidebarMenuItem => item !== null);

    const tampilCollapsed = isCollapsed && !isMobileOpen;

    // akordeon: hanya satu dropdown terbuka. Awalnya (dan tiap pindah halaman) grup halaman aktif yang dibuka.
    const pathname = usePathname();
    const idGrupAktif = visibleMenu.find((m) =>
        "subMenu" in m && m.subMenu?.some((sub) => sub.path === pathname)
    )?.id ?? null;
    const [dropdownTerbuka, setDropdownTerbuka] = useState<string | null>(idGrupAktif);
    const [pathnameSebelum, setPathnameSebelum] = useState(pathname);
    if (pathname !== pathnameSebelum) {
        setPathnameSebelum(pathname);
        if (idGrupAktif) setDropdownTerbuka(idGrupAktif);
    }

    // pengelompokan menu (label di atas tiap grup), mengikuti id menuData
    const grupMenu: Record<string, string> = {
        "1": "Utama",
        "2": "Data Master",
        "3": "Data Master",
        "4": "Transaksi",
        "5": "Transaksi",
        "6": "Lainnya",
        "7": "Lainnya",
    };

    return (
        <>
            {isMobileOpen && (
                <div 
                    className="fixed inset-0 bg-black/40 z-50 backdrop-blur-xs md:hidden" 
                    onClick={closeSidebar}
                />
            )}
            <aside
                className={cn(
                    "bg-base-100 bg-linear-to-b from-base-100 from-60% to-primary/5 border-r border-base-300 transition-all duration-300 z-50 hidden md:flex md:flex-col md:sticky top-0",
                    isCollapsed ? 'sm:w-[78px]' : 'sm:w-[240px]',

                    // Mobile
                    "fixed top-0 left-0 w-[250px] flex flex-col h-dvh md:h-screen",
                    isMobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
                )}
            >
                {/* posisi logo & tombol tetap; saat diciutkan hanya memudar/bergeser halus (tanpa lompat layout) */}
                <div className={cn(
                    "relative mx-3 mt-3 h-[55px] shrink-0 overflow-hidden rounded-xl transition-colors duration-300 ease-in-out",
                    tampilCollapsed ? "bg-transparent" : "bg-linear-to-br from-primary/10 to-blue-400/5 ring-1 ring-inset ring-primary/10"
                )}>
                    <div
                        className={cn(
                            "absolute inset-y-0 left-2 flex items-center gap-2.5 transition-opacity ease-in-out",
                            tampilCollapsed
                                ? "opacity-0 duration-150 pointer-events-none"
                                : "opacity-100 duration-300 delay-100"
                        )}
                    >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-base-100 shadow-sm shadow-primary/10 ring-1 ring-primary/20">
                            <Image
                                src={logo}
                                alt="Login Image"
                                width={26}
                                height={26}
                                className="z-999 shrink-0 rounded-md"
                                priority
                            />
                        </span>
                        <div className="leading-tight">
                            <h1 className="font-black text-lg whitespace-nowrap bg-linear-to-r from-primary to-blue-400 bg-clip-text text-transparent">Kopsa</h1>
                            <p className="text-[10px] font-semibold tracking-wide text-base-content/50 whitespace-nowrap">Koperasi Karyawan</p>
                        </div>
                    </div>
                    
                    <button 
                        onClick={() => {
                            if (window.innerWidth < 768) {
                                closeSidebar();
                            } else {
                                setIsCollapsed(!isCollapsed);
                            }
                        }}
                        className={cn(
                            "absolute top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-base-content/60 transition-all duration-300 ease-in-out cursor-pointer hover:bg-primary/10 hover:text-primary",
                            tampilCollapsed ? "right-[11px]" : "right-1.5"
                        )}
                    >
                        <span className="md:hidden">
                            <X size={20} />
                        </span>
                        <span className="hidden md:block">
                            {!isCollapsed ? <PanelLeftClose size={20} /> : <PanelLeftOpen size={20} />}
                        </span>
                    </button>
                </div>

                {/* px (bukan mx) agar garis penanda menu aktif di tepi kiri tidak terpotong overflow */}
                <div className="mt-4 px-3 space-y-1 flex-1 overflow-y-auto overflow-x-hidden no-scrollbar pb-3">
                    {visibleMenu.map((item, idx) => {
                        const grup = grupMenu[item.id] ?? "Menu";
                        const tampilLabel = idx === 0 || (grupMenu[visibleMenu[idx - 1].id] ?? "Menu") !== grup;

                        return (
                            <Fragment key={item.id}>
                                {tampilLabel && (
                                    // saat diciutkan label memudar, diganti garis pendek di tengah ikon
                                    <div className={cn("relative h-4 overflow-hidden mb-1.5", idx === 0 ? "mt-0" : "mt-4")}>
                                        <span className={cn(
                                            "absolute inset-y-0 left-[11px] text-[10px] font-bold uppercase tracking-widest text-base-content/40 whitespace-nowrap transition-opacity ease-in-out",
                                            tampilCollapsed ? "opacity-0 duration-150" : "opacity-100 duration-300 delay-100"
                                        )}>
                                            {grup}
                                        </span>
                                        <span className={cn(
                                            "absolute left-[19px] top-1/2 h-px w-4 bg-base-300 transition-opacity ease-in-out",
                                            tampilCollapsed ? "opacity-100 duration-300 delay-100" : "opacity-0 duration-150"
                                        )} />
                                    </div>
                                )}
                                {'subMenu' in item && item.subMenu && item.subMenu.length > 0
                                    ? <SidebarDropdown
                                        item={item as MenuItemWithDropdown}
                                        isCollapsed={isCollapsed}
                                        isOpen={dropdownTerbuka === item.id}
                                        onToggle={() => setDropdownTerbuka((id) => (id === item.id ? null : item.id))}
                                    />
                                    : <SidebarLink item={item as MenuItem} isCollapsed={isCollapsed} />}
                            </Fragment>
                        );
                    })}
                </div>

                <div className="sm:hidden mt-auto shrink-0 border-t border-base-300 bg-base-100 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                    <div className="flex items-center justify-between gap-2 rounded-xl bg-base-200/60 p-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-primary to-blue-400 font-bold text-primary-content shadow-md shadow-primary/25">
                                {session?.nama?.charAt(0)?.toUpperCase() || "?"}
                            </div>
                            <div className="min-w-0">
                                <p className="truncate text-sm font-bold">{session?.nama}</p>
                                <p className="truncate text-[11px] text-base-content/50">{session?.role}</p>
                            </div>
                        </div>
                        
                        <div className="dropdown dropdown-top dropdown-end">
                            <div tabIndex={0} className="cursor-pointer rounded-lg p-2 text-base-content/60 hover:bg-primary/10 hover:text-primary">
                                <ChevronDown size={20} />
                            </div>
                            <ul tabIndex={0} className="dropdown-content gap-2 menu bg-base-100 rounded-box z-1 w-52 p-2 shadow-xl border border-base-300 mb-2">
                                <li>
                                    <Link href="/settings">
                                        <Settings2 size={20} />Settings
                                    </Link>
                                </li>
                                <li className="border-t border-base-300 pt-2">
                                    {/* tombol langsung jadi item menu agar seluruh baris bisa diklik (form-nya di luar list) */}
                                    <button
                                        type="submit"
                                        form="form-logout-mobile"
                                        disabled={isPending}
                                        className="w-full flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        <LogOut size={20} />
                                        {isPending ? "Logging out..." : "Logout"}
                                    </button>
                                </li>
                            </ul>
                        </div>
                        <form id="form-logout-mobile" action={formAction} className="hidden" />
                    </div>
                </div>
            </aside>
        </>
    )
}
