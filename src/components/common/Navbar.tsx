"use client";

import { useSidebarMobile } from "@/src/context/SidebarContext";
import { logout } from "@/src/features/auth/action";
import { useKasirStore } from "@/src/store/useKasirStore";
import { useLaporanStore } from "@/src/store/useLaporanStore";
import { usePembelianStore } from "@/src/store/usePembelianStore";
import { AuthState, SessionPayload } from "@/src/types/auth";
import { ChevronDown, ChevronRight, LogOut, Menu, Settings2, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useActionState } from "react";

interface NavbarProps {
    session: SessionPayload | null
}

// judul navbar yang tidak bisa dibentuk dari nama URL
const judulKhusus: Record<string, string> = { settings: "Pengaturan" };
const judulKhususNonAdmin: Record<string, string> = { settings: "Akun Saya" };

export default function Navbar({ session }: NavbarProps) {
    const pathname = usePathname();
    const { openSidebar } = useSidebarMobile();
    const lastSegment = pathname.split("/").pop() || "";
    const formattedTitle = (session?.role === "Admin" ? judulKhusus : judulKhususNonAdmin)[lastSegment] ?? (lastSegment
        ? lastSegment
              // Menambahkan spasi sebelum huruf kapital (misal: daftarBelanja -> daftar Belanja)
              .replace(/([A-Z])/g, " $1")
              // Memastikan huruf pertama dari seluruh string menjadi kapital
              .replace(/^./, (str) => str.toUpperCase())
              // Membersihkan spasi di awal jika ada
              .trim()
        : "Home");
    const initialState: AuthState = {};
    const [state, formAction, isPending] = useActionState(logout, initialState);
    
    const resetKasir = useKasirStore((s) => s.resetKasir);
    const resetLaporan = useLaporanStore((s) => s.resetLaporan);
    const resetPembelian = usePembelianStore((s) => s.resetPembelian);

    const handleLogoutSubmit = () => {
        // reset semua store client-side, jalan SEBELUM/BERSAMAAN request logout ke server
        resetKasir();
        resetLaporan();
        resetPembelian();
    };

    return (
        <div className="sticky top-0 px-5 py-3 bg-base-100 border-b border-base-300 z-40">
            <div className="flex justify-between items-center">
                <div className="flex items-center gap-3">
                    <button 
                        onClick={openSidebar} 
                        className="md:hidden p-1 rounded-md hover:bg-base-300 transition-colors cursor-pointer"
                    >
                        <Menu size={24} />
                    </button>
                    <div className="flex items-center gap-2.5">
                        <span className="hidden sm:block h-5 w-1 rounded-full bg-linear-to-b from-primary to-blue-400" />
                        <h1 className="font-bold">{formattedTitle}</h1>
                    </div>
                </div>
                <div className="hidden sm:block">
                    {/* seluruh blok profil = tombol dropdown (dropdown CSS daisyUI, tanpa JS) */}
                    <div className="dropdown dropdown-bottom dropdown-end group">
                        <div
                            tabIndex={0}
                            role="button"
                            className="flex items-center gap-2.5 rounded-xl py-1 pl-1 pr-2 transition-colors cursor-pointer hover:bg-base-200 group-focus-within:bg-base-200"
                        >
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-linear-to-br from-primary to-blue-400 font-bold text-primary-content shadow-sm ring-2 ring-primary/15">
                                {session?.nama?.charAt(0)?.toUpperCase()}
                            </div>
                            <div className="text-left leading-tight">
                                <p className="text-sm font-bold">{session?.nama?.split(" ").slice(0, 2).join(" ")}</p>
                                <p className="text-xs font-medium text-base-content/50">{session?.role ? session.role : "Anggota"}</p>
                            </div>
                            <ChevronDown size={16} className="ml-1 text-base-content/50 transition-transform duration-200 group-focus-within:rotate-180" />
                        </div>

                        <div
                            tabIndex={0}
                            className="dropdown-content z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-xl shadow-base-content/5"
                        >
                            {/* kepala: siapa yang sedang login */}
                            <div className="relative overflow-hidden bg-linear-to-br from-primary to-blue-400 px-4 py-3.5 text-primary-content">
                                <div className="pointer-events-none absolute -right-6 -top-8 h-24 w-24 rounded-full bg-white/10" />
                                <div className="relative flex items-center gap-3">
                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-lg font-bold text-primary shadow-sm">
                                        {session?.nama?.charAt(0)?.toUpperCase() || "?"}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-bold">{session?.nama}</p>
                                        <div className="mt-1 flex min-w-0 items-center gap-1.5 text-[11px]">
                                            <span className="shrink-0 rounded-full bg-white/20 px-2 py-px font-medium">{session?.role ? session.role : "Anggota"}</span>
                                            {session?.userId ? <span className="truncate text-white/80">ID {session.userId}</span> : null}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="p-1.5">
                                {/* Admin: Pengaturan lengkap; role lain: Akun Saya (profil & ganti password) */}
                                {session && (
                                    <>
                                        <Link
                                            href="/settings"
                                            onClick={() => {
                                                (document.activeElement as HTMLElement | null)?.blur();
                                            }}
                                            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors hover:bg-base-200 active:bg-base-200"
                                        >
                                            {session.role === "Admin"
                                                ? <Settings2 size={17} className="shrink-0 text-base-content/50" />
                                                : <UserRound size={17} className="shrink-0 text-base-content/50" />}
                                            <span className="min-w-0 flex-1 truncate">{session.role === "Admin" ? "Pengaturan" : "Akun Saya"}</span>
                                            <ChevronRight size={16} className="shrink-0 text-base-content/30" />
                                        </Link>
                                        <div className="mx-3 my-1 h-px bg-base-200" />
                                    </>
                                )}
                                <form action={formAction} onSubmit={handleLogoutSubmit}>
                                    <button
                                        type="submit"
                                        disabled={isPending}
                                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-error transition-colors cursor-pointer hover:bg-error/5 active:bg-error/5 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        <LogOut size={17} className="shrink-0" />
                                        {isPending ? "Keluar..." : "Keluar"}
                                    </button>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}