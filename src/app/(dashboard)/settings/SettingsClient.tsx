'use client';

import { cn } from "@/src/lib/cn";
import { SessionPayload } from "@/src/types/auth";
import { DaftarPelanggan } from "@/src/types/menu";
import { LogAktivitas as DataLog, PengaturanResponse } from "@/src/types/pengaturan";
import { Building2, History, ReceiptText, Settings2, ShieldCheck, UserRound, UsersRound } from "lucide-react";
import Link from "next/link";
import AkunSaya from "./AkunSaya";
import AturanTransaksi from "./AturanTransaksi";
import HakAksesMenu from "./HakAksesMenu";
import IdentitasKoperasi from "./IdentitasKoperasi";
import LogAktivitas from "./LogAktivitas";
import PenggunaPeran from "./PenggunaPeran";

export type BagianPengaturan = "akun" | "pengguna" | "hakAkses" | "koperasi" | "transaksi" | "log";

interface SettingsClientProps {
    session: SessionPayload | null;
    tab: BagianPengaturan;
    akunSaya: DaftarPelanggan | null;
    daftarKaryawan: DaftarPelanggan[];
    pengaturan: PengaturanResponse | null;
    logo: string;
    log: { data: DataLog[]; gagal: boolean; tglDari: string; tglSampai: string };
}

const MENU: { id: BagianPengaturan; judul: string; pendek: string; ket: string; icon: React.ReactNode }[] = [
    { id: "akun", judul: "Akun Saya", pendek: "Akun", ket: "Profil & ganti password", icon: <UserRound size={18} /> },
    { id: "pengguna", judul: "Pengguna & Peran", pendek: "Pengguna", ket: "Admin, kasir & pengawas", icon: <UsersRound size={18} /> },
    { id: "hakAkses", judul: "Hak Akses", pendek: "Hak Akses", ket: "Menu & izin aksi per role", icon: <ShieldCheck size={18} /> },
    { id: "koperasi", judul: "Koperasi & Struk", pendek: "Koperasi", ket: "Kop laporan & struk kasir", icon: <Building2 size={18} /> },
    { id: "transaksi", judul: "Aturan Transaksi", pendek: "Transaksi", ket: "Limit, pembayaran & satuan", icon: <ReceiptText size={18} /> },
    { id: "log", judul: "Log Aktivitas", pendek: "Log", ket: "Siapa mengubah apa & kapan", icon: <History size={18} /> },
];

export default function SettingsClient({ session, tab, akunSaya, daftarKaryawan, pengaturan, logo, log }: SettingsClientProps) {
    const aktif = MENU.find((m) => m.id === tab) ?? MENU[0];
    const isAdmin = session?.role === "Admin";

    // selain Admin: hanya Akun Saya (profil & ganti password), tanpa navigasi bagian
    if (!isAdmin) {
        return (
            <div className="flex flex-col gap-3 w-full max-w-[1440px]">
                <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
                    <div className="h-1.5 bg-linear-to-r from-primary to-blue-400" />
                    <div className="flex items-center gap-4 p-4 sm:p-5">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-primary to-blue-400 text-primary-content shadow-md shadow-primary/25">
                            <UserRound size={24} />
                        </span>
                        <div className="min-w-0">
                            <h1 className="text-xl font-bold">Akun Saya</h1>
                            <p className="text-sm text-base-content/60">Profil dan ganti password.</p>
                        </div>
                    </div>
                </div>
                <div className="@container min-w-0">
                    <AkunSaya session={session} akunSaya={akunSaya} />
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-3 w-full max-w-[1440px]">
            <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
                <div className="h-1.5 bg-linear-to-r from-primary to-blue-400" />
                <div className="flex items-center gap-4 p-4 sm:p-5">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-primary to-blue-400 text-primary-content shadow-md shadow-primary/25">
                        <Settings2 size={24} />
                    </span>
                    <div className="min-w-0">
                        <h1 className="text-xl font-bold">Pengaturan</h1>
                        <p className="text-sm text-base-content/60">Kelola akun, pengguna, hak akses, identitas koperasi, aturan transaksi, dan log aktivitas.</p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-[250px_minmax(0,1fr)] lg:items-start">
                {/* navigasi bagian: HP/tablet = grid 2 kolom (semua terlihat), desktop = daftar di kiri */}
                <nav className="lg:sticky lg:top-[80px]">
                    <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6 lg:flex lg:flex-col lg:gap-1 lg:rounded-2xl lg:border lg:border-base-300 lg:bg-base-100 lg:p-2 lg:shadow-sm">
                        {MENU.map((m) => {
                            const dipilih = m.id === aktif.id;
                            return (
                                <Link
                                    key={m.id}
                                    href={m.id === "akun" ? "/settings" : `/settings?tab=${m.id}`}
                                    className={cn(
                                        "flex min-w-0 flex-col items-center gap-1 whitespace-nowrap rounded-xl border px-1.5 py-2.5 text-xs font-semibold lg:flex-row lg:text-sm transition-colors lg:gap-3 lg:border-0 lg:px-2.5",
                                        dipilih
                                            ? "border-primary/30 bg-primary/10 text-primary lg:bg-primary/10"
                                            : "border-base-300 bg-base-100 text-base-content/70 hover:bg-base-200 hover:text-base-content lg:bg-transparent"
                                    )}
                                >
                                    <span className={cn(
                                        "flex shrink-0 items-center justify-center lg:h-9 lg:w-9 lg:rounded-lg",
                                        dipilih ? "lg:bg-linear-to-br lg:from-primary lg:to-blue-400 lg:text-primary-content lg:shadow-md lg:shadow-primary/25" : "lg:bg-base-200"
                                    )}>
                                        {m.icon}
                                    </span>
                                    <span className="min-w-0 max-w-full text-center lg:text-left">
                                        <span className="block truncate lg:hidden">{m.pendek}</span>
                                        <span className="hidden truncate lg:block">{m.judul}</span>
                                        <span className="hidden truncate text-[11px] font-normal text-base-content/50 lg:block">{m.ket}</span>
                                    </span>
                                </Link>
                            );
                        })}
                    </div>
                </nav>

                <div className="@container min-w-0">
                    {tab === "pengguna" && <PenggunaPeran session={session} daftarKaryawan={daftarKaryawan} />}
                    {tab === "hakAkses" && pengaturan && <HakAksesMenu pengaturan={pengaturan} />}
                    {tab === "koperasi" && pengaturan && <IdentitasKoperasi pengaturan={pengaturan} logo={logo} />}
                    {tab === "transaksi" && pengaturan && <AturanTransaksi pengaturan={pengaturan} />}
                    {tab === "akun" && <AkunSaya session={session} akunSaya={akunSaya} />}
                    {tab === "log" && <LogAktivitas dataLog={log.data} gagal={log.gagal} tglDari={log.tglDari} tglSampai={log.tglSampai} />}
                </div>
            </div>
        </div>
    );
}
