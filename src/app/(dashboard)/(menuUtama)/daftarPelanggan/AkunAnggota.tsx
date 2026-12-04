'use client';

import { Button } from "@/src/components/ui/Button";
import { logout } from "@/src/features/auth/action";
import { cn } from "@/src/lib/cn";
import { AuthState } from "@/src/types/auth";
import { DaftarPelanggan } from "@/src/types/menu";
import { ChevronRight, ClipboardList, CreditCard, FileText, KeyRound, LogOut, ShoppingCart, Wallet } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";

interface AkunAnggotaProps {
    pelanggan: DaftarPelanggan | null;
    onEdit: (pelanggan: DaftarPelanggan) => void;
}

// tampilan profil untuk anggota (datanya cuma 1, jadi bukan tabel)
export default function AkunAnggota({ pelanggan, onEdit }: AkunAnggotaProps) {
    const initialState: AuthState = {};
    const [, formAction, isPending] = useActionState(logout, initialState);

    if (!pelanggan) {
        return (
            <div className="rounded-2xl border border-base-300 bg-base-100 p-6 text-center text-sm text-base-content/60">
                Data akun tidak ditemukan.
            </div>
        );
    }

    const limit = Number(pelanggan.limitBelanja ?? 0);
    const bolehKredit = Number(pelanggan.kredit) === 1;
    const isAnggota = Number(pelanggan.idKategori) === 1;

    const menuCepat = [
        { nama: "Belanja", keterangan: "Pesan barang koperasi", path: "/belanja", icon: <ShoppingCart size={20} /> },
        { nama: "Pre Order", keterangan: "Pesan barang lebih dulu", path: "/preOrder", icon: <ClipboardList size={20} /> },
        { nama: "Laporan", keterangan: "Riwayat belanja Anda", path: "/laporan", icon: <FileText size={20} /> },
    ];

    return (
        <div className="flex flex-col gap-4 w-full max-w-[560px] mx-auto">
            <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
                <div className="bg-gradient-to-br from-primary to-primary/70 px-5 pt-6 pb-12 text-primary-content">
                    <p className="text-xs font-medium opacity-80">Akun Saya</p>
                </div>
                <div className="-mt-10 flex flex-col items-center gap-2 px-5 pb-5 text-center">
                    <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-base-100 bg-primary/15 text-3xl font-black text-primary shadow">
                        {pelanggan.nama?.charAt(0)?.toUpperCase() || "?"}
                    </div>
                    <div>
                        <h1 className="text-lg font-bold leading-tight">{pelanggan.nama}</h1>
                        <p className="text-sm text-base-content/60">ID {pelanggan.kode}</p>
                    </div>
                    <span className={cn("badge badge-sm", isAnggota ? "badge-primary badge-soft" : "badge-ghost")}>
                        {isAnggota ? "Anggota Koperasi" : "Non Anggota"}
                    </span>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-base-300 bg-base-100 p-4 flex flex-col gap-1">
                    <span className="flex items-center gap-1.5 text-xs text-base-content/60">
                        <Wallet size={14} /> Limit Belanja
                    </span>
                    <span className="text-base font-bold">
                        {limit > 0 ? `Rp ${limit.toLocaleString("id-ID")}` : "Tanpa limit"}
                    </span>
                    <span className="text-[11px] text-base-content/50">Per periode tgl 21 – 20</span>
                </div>
                <div className="rounded-2xl border border-base-300 bg-base-100 p-4 flex flex-col gap-1">
                    <span className="flex items-center gap-1.5 text-xs text-base-content/60">
                        <CreditCard size={14} /> Pembayaran Kredit
                    </span>
                    <span className={cn("text-base font-bold", bolehKredit ? "text-success" : "text-base-content/70")}>
                        {bolehKredit ? "Diizinkan" : "Tidak"}
                    </span>
                    <span className="text-[11px] text-base-content/50">Potong gaji / tagihan</span>
                </div>
            </div>

            <div className="rounded-2xl border border-base-300 bg-base-100 divide-y divide-base-300 overflow-hidden">
                {menuCepat.map((menu) => (
                    <Link
                        key={menu.path}
                        href={menu.path}
                        className="flex items-center gap-3 px-4 py-3 hover:bg-base-200 active:bg-base-200 transition-colors"
                    >
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                            {menu.icon}
                        </span>
                        <span className="flex-1">
                            <span className="block text-sm font-semibold">{menu.nama}</span>
                            <span className="block text-xs text-base-content/60">{menu.keterangan}</span>
                        </span>
                        <ChevronRight size={18} className="text-base-content/40" />
                    </Link>
                ))}
                <button
                    type="button"
                    onClick={() => onEdit(pelanggan)}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-base-200 active:bg-base-200 transition-colors cursor-pointer"
                >
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <KeyRound size={20} />
                    </span>
                    <span className="flex-1">
                        <span className="block text-sm font-semibold">Ubah Password</span>
                        <span className="block text-xs text-base-content/60">
                            {pelanggan.hasPassword ? "Password sudah diatur" : "Belum ada password"}
                        </span>
                    </span>
                    <ChevronRight size={18} className="text-base-content/40" />
                </button>
            </div>

            <form action={formAction}>
                <Button
                    type="submit"
                    variant="outline"
                    className="w-full flex gap-2 text-error"
                    isLoading={isPending}
                >
                    <LogOut size={18} /> Keluar
                </Button>
            </form>
        </div>
    );
}
