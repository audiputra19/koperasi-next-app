'use client';

import { bolehBukaMenu } from "@/src/lib/roleAccess";
import { HakAkses } from "@/src/types/pengaturan";
import { Role, SessionPayload } from "@/src/types/auth";
import clsx from "clsx";
import { ClipboardList, FileText, LayoutDashboard, Package, PackageOpen, ShoppingCart, UserRound, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

interface TabBarMobileProps {
    session: SessionPayload | null;
    hakAkses: HakAkses;
}

export default function TabBarMobile({ session, hakAkses }: TabBarMobileProps) {
    const pathname =  usePathname();
    const role = (session?.role as Role) ?? "Anggota";
    const menuData = [
        {
            id: '0',
            name: 'Ringkasan',
            icon: <Wallet size={22} />,
            path: '/ringkasan',
            onlyRoles: ["Anggota"],
        },
        {
            id: '1',
            name: 'Dashboard',
            icon: <LayoutDashboard size={22} />,
            path: '/dashboard'
        },
        {
            id: '2',
            name: 'Pembelian',
            icon: <Package size={22} />,
            path: '/daftarPembelian'
        },
        {
            id: '3',
            name: 'Penjualan',
            icon: <PackageOpen size={22} />,
            path: '/daftarPenjualan'
        },
        {
            id: '5',
            name: 'Belanja',
            icon: <ShoppingCart size={22} />,
            path: '/belanja',
            onlyRoles: ["Anggota"],
        },
        {
            id: '6',
            name: 'Pre Order',
            icon: <ClipboardList size={22} />,
            path: '/preOrder',
            onlyRoles: ["Anggota"],
        },
        {
            id: '4',
            name: 'Laporan',
            icon: <FileText size={22} />,
            path: '/laporan'
        },
        {
            id: '7',
            name: 'Akun',
            icon: <UserRound size={22} />,
            path: '/settings', // Akun Saya (sama dengan menu Daftar Pelanggan untuk anggota)
            onlyRoles: ["Anggota"],
        }
    ];

    const visibleMenu = menuData.filter((item) => {
        if (item.onlyRoles && !item.onlyRoles.includes(role)) return false;

        return bolehBukaMenu(role, item.path, hakAkses);
    });

    return (
        // tinggi total tetap ±65px (tombol keranjang Belanja memakai bottom-[78px])
        <div className="fixed bottom-0 w-full z-40 bg-base-100 border-t border-base-300 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] px-2 py-2">
            <div
                className="grid place-items-center"
                style={{ gridTemplateColumns: `repeat(${visibleMenu.length}, minmax(0, 1fr))` }}
            >
                {visibleMenu.map((item) => {
                    const isActive = pathname === item.path;

                    return (
                        <Link
                            href={item.path}
                            key={item.id}
                            className="flex w-full flex-col justify-center items-center gap-0.5 active:scale-95 transition-transform"
                        >
                            <div
                                className={clsx(
                                    "px-4 py-1 rounded-full transition-colors duration-200",
                                    isActive
                                        ? "bg-primary text-primary-content shadow-sm"
                                        : "text-base-content/60"
                                )}
                            >
                                {item.icon}
                            </div>
                            <span
                                className={clsx(
                                    "text-[11px] leading-tight truncate max-w-full transition-colors duration-200",
                                    isActive ? "text-primary font-semibold" : "text-base-content/60 font-medium"
                                )}
                            >
                                {item.name}
                            </span>
                        </Link>
                    )
                })}
            </div>
        </div>
    )
} 