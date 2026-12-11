'use client';

import { Button } from "@/src/components/ui/Button";
import { logout } from "@/src/features/auth/action";
import { cn } from "@/src/lib/cn";
import { AuthState } from "@/src/types/auth";
import { DaftarPelanggan } from "@/src/types/menu";
import { ChevronRight, CreditCard, KeyRound, LogOut } from "lucide-react";
import { useActionState, useRef, useState } from "react";
import { useToast } from "@/src/context/ToastContext";
import { ubahKreditSaya } from "@/src/features/menu/pelanggan/action";
import PilihTema from "@/src/components/common/PilihTema";

interface AkunAnggotaProps {
    pelanggan: DaftarPelanggan | null;
    onEdit: (pelanggan: DaftarPelanggan) => void;
    tanggalResetLimit?: string;
}

// tampilan profil untuk anggota (datanya cuma 1, jadi bukan tabel)
export default function AkunAnggota({ pelanggan, onEdit, tanggalResetLimit }: AkunAnggotaProps) {
    const initialState: AuthState = {};
    const [, formAction, isPending] = useActionState(logout, initialState);
    const { showToast } = useToast();
    const awalKredit = Number(pelanggan?.kredit) === 1;
    const awalLimit = Number(pelanggan?.limitBelanja ?? 0);
    // nilai tersimpan (diperbarui setelah simpan berhasil)
    const [tersimpan, setTersimpan] = useState({ kredit: awalKredit, limit: awalLimit });
    const [kredit, setKredit] = useState(awalKredit);
    const [limitInput, setLimitInput] = useState(awalLimit > 0 ? String(awalLimit) : "");
    const [menyimpan, setMenyimpan] = useState(false);
    const sedangSimpan = useRef(false);

    const simpanKredit = async (kreditBaru: boolean, limitBaru: number) => {
        if (sedangSimpan.current) return;
        sedangSimpan.current = true;
        setMenyimpan(true);
        try {
            const hasil = await ubahKreditSaya(kreditBaru, limitBaru);
            if (hasil.error) {
                showToast(hasil.error, "error");
                setKredit(tersimpan.kredit);
                return;
            }
            setTersimpan({ kredit: kreditBaru, limit: kreditBaru ? limitBaru : tersimpan.limit });
            showToast(hasil.success ?? "Tersimpan.", "success");
        } catch {
            showToast("Gagal terhubung ke server.", "error");
            setKredit(tersimpan.kredit);
        } finally {
            sedangSimpan.current = false;
            setMenyimpan(false);
        }
    };

    const gantiKredit = (nyala: boolean) => {
        setKredit(nyala);
        // dimatikan langsung disimpan; dinyalakan menunggu limit diisi lalu Simpan (kecuali limit lama sudah ada)
        if (!nyala && tersimpan.kredit) simpanKredit(false, 0);
    };

    if (!pelanggan) {
        return (
            <div className="rounded-2xl border border-base-300 bg-base-100 p-6 text-center text-sm text-base-content/60">
                Data akun tidak ditemukan.
            </div>
        );
    }

    const limitAngka = Number(limitInput || 0);
    const limitBerubah = !tersimpan.kredit || limitAngka !== tersimpan.limit;
    // periode limit dari menu Pengaturan (bawaan tgl 21 – 20)
    const tglReset = Number(tanggalResetLimit) || 21;
    const teksPeriode = tglReset === 1 ? "Per bulan (tgl 1 – akhir bulan)" : `Per periode tgl ${tglReset} – ${tglReset - 1}`;
    const isAnggota = Number(pelanggan.idKategori) === 1;

    return (
        // HP: 1 kolom (profil, kredit, tema, password, keluar). Desktop (lg): profil + keluar di kiri (menempel), pengaturan di kanan
        <div className="mx-auto flex w-full max-w-[560px] flex-col gap-4 lg:grid lg:max-w-[1100px] lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start">
            <div className="contents lg:sticky lg:top-[80px] lg:flex lg:flex-col lg:gap-4">
            <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100">
                <div className="bg-gradient-to-br from-primary to-primary/70 px-5 pt-6 pb-12 text-primary-content">
                    <p className="text-xs font-medium opacity-80">Akun Saya</p>
                </div>
                <div className="-mt-10 flex flex-col items-center gap-2 px-5 pb-5 text-center">
                    <div className="relative z-10 flex h-20 w-20 items-center justify-center rounded-full border-4 border-base-100 bg-base-100 text-3xl font-black text-primary ring-2 ring-primary/30">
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
                {/* rincian akun (desktop) */}
                <dl className="hidden divide-y divide-base-200 border-t border-base-300 px-5 text-sm lg:block">
                    <div className="flex items-center justify-between gap-3 py-3">
                        <dt className="text-base-content/60">Pembayaran Kredit</dt>
                        <dd className={cn("font-semibold", !tersimpan.kredit && "text-base-content/60")}>{tersimpan.kredit ? "Aktif" : "Tidak aktif"}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 py-3">
                        <dt className="text-base-content/60">Limit Kredit</dt>
                        <dd className="whitespace-nowrap font-semibold">{tersimpan.kredit && tersimpan.limit > 0 ? `Rp ${tersimpan.limit.toLocaleString("id-ID")}` : "-"}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 py-3">
                        <dt className="text-base-content/60">Periode Limit</dt>
                        <dd className="text-right font-semibold">tgl {tglReset === 1 ? "1 – akhir bulan" : `${tglReset} – ${tglReset - 1}`}</dd>
                    </div>
                </dl>
            </div>

            <form action={formAction} className="order-last lg:order-none">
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

            <div className="contents lg:flex lg:flex-col lg:gap-4">

            <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100">
                <label className="flex cursor-pointer items-center gap-3 px-4 py-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <CreditCard size={20} />
                    </span>
                    <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold">Pembayaran Kredit</span>
                        <span className="block text-xs text-base-content/60">
                            {tersimpan.kredit ? "Aktif · potong gaji" : "Tidak aktif · bayar tunai/QRIS"}
                        </span>
                    </span>
                    <input
                        type="checkbox"
                        className="toggle toggle-primary"
                        checked={kredit}
                        disabled={menyimpan}
                        onChange={(e) => gantiKredit(e.target.checked)}
                    />
                </label>

                {kredit && (
                    <form
                        className="muncul-halus flex flex-col gap-2 border-t border-base-300 px-4 py-3"
                        onSubmit={(e) => {
                            e.preventDefault();
                            if (limitAngka <= 0) { showToast("Limit kredit wajib diisi.", "warning"); return; }
                            simpanKredit(true, limitAngka);
                        }}
                    >
                        <label htmlFor="limit-kredit" className="text-xs text-base-content/60">Limit kredit</label>
                        <div className="flex gap-2">
                            <div className="relative min-w-0 flex-1">
                                <span className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-sm text-base-content/50">Rp</span>
                                <input
                                    id="limit-kredit"
                                    inputMode="numeric"
                                    className="input h-11 w-full rounded-xl pl-10 font-semibold"
                                    placeholder="0"
                                    value={limitInput ? Number(limitInput).toLocaleString("id-ID") : ""}
                                    onChange={(e) => setLimitInput(e.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 9))}
                                />
                            </div>
                            <Button type="submit" className="h-11 shrink-0 rounded-xl px-5" isLoading={menyimpan} disabled={!limitBerubah || menyimpan}>
                                Simpan
                            </Button>
                        </div>
                        <span className="text-[11px] text-base-content/50">{teksPeriode}</span>
                    </form>
                )}
            </div>

            <PilihTema tanpaBayangan />

            <div className="rounded-2xl border border-base-300 bg-base-100 divide-y divide-base-300 overflow-hidden">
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
            </div>
        </div>
    );
}
