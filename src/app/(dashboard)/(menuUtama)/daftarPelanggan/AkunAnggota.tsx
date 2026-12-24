'use client';

import { Button } from "@/src/components/ui/Button";
import { logout } from "@/src/features/auth/action";
import { cn } from "@/src/lib/cn";
import { AuthState } from "@/src/types/auth";
import { DaftarPelanggan } from "@/src/types/menu";
import { CalendarRange, ChevronRight, CreditCard, KeyRound, LogOut, Wallet } from "lucide-react";
import { useActionState, useRef, useState } from "react";
import { useToast } from "@/src/context/ToastContext";
import { ubahKreditSaya } from "@/src/features/menu/pelanggan/action";
import PilihTema from "@/src/components/common/PilihTema";
import moment from "moment-timezone";

const NAMA_BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const rupiah = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;

interface AkunAnggotaProps {
    pelanggan: DaftarPelanggan | null;
    onEdit: (pelanggan: DaftarPelanggan) => void;
    tanggalResetLimit?: string;
}

// tampilan profil untuk anggota (datanya cuma 1, jadi bukan tabel)
export default function AkunAnggota({ pelanggan, onEdit, tanggalResetLimit }: AkunAnggotaProps) {
    const initialState: AuthState = {};
    const [, formAction, isPending] = useActionState(logout, initialState);
    const { showToast, konfirmasi } = useToast();
    const awalKredit = Number(pelanggan?.kredit) === 1;
    const awalLimit = Number(pelanggan?.limitBelanja ?? 0);
    // nilai tersimpan (diperbarui setelah simpan berhasil)
    const [tersimpan, setTersimpan] = useState({ kredit: awalKredit, limit: awalLimit });
    // formulir batas belanja terbuka (saat mengaktifkan atau mengubah batas)
    const [formTerbuka, setFormTerbuka] = useState(false);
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
                return;
            }
            setTersimpan({ kredit: kreditBaru, limit: kreditBaru ? limitBaru : tersimpan.limit });
            setFormTerbuka(false);
            showToast(hasil.success ?? "Tersimpan.", "success");
        } catch {
            showToast("Gagal terhubung ke server.", "error");
        } finally {
            sedangSimpan.current = false;
            setMenyimpan(false);
        }
    };

    const bukaForm = () => {
        setLimitInput(tersimpan.limit > 0 ? String(tersimpan.limit) : "");
        setFormTerbuka(true);
    };

    const matikanKredit = async () => {
        const ya = await konfirmasi({
            judul: "Matikan pembayaran kredit?",
            pesan: "Belanja berikutnya harus dibayar tunai atau QRIS. Belanja kredit yang sudah ada tetap dipotong dari gaji.",
            teksYa: "Ya, Matikan",
            teksBatal: "Tidak Jadi",
        });
        if (ya) simpanKredit(false, 0);
    };

    if (!pelanggan) {
        return (
            <div className="rounded-2xl border border-base-300 bg-base-100 p-6 text-center shadow-sm text-sm text-base-content/60">
                Data akun tidak ditemukan.
            </div>
        );
    }

    const limitAngka = Number(limitInput || 0);
    const limitBerubah = !tersimpan.kredit || limitAngka !== tersimpan.limit;
    // periode limit dari menu Pengaturan (bawaan tgl 21 – 20)
    const tglReset = Number(tanggalResetLimit) || 21;
    // contoh nyata periode berjalan: belanja 21 Des – 20 Jan → dipotong gaji Januari (sama dengan Ringkasan)
    const sekarang = moment().tz("Asia/Jakarta");
    const awalPeriode = tglReset === 1
        ? sekarang.clone().startOf("month")
        : (sekarang.date() >= tglReset ? sekarang.clone() : sekarang.clone().subtract(1, "month")).startOf("month").date(tglReset);
    const akhirPeriode = awalPeriode.clone().add(1, "month").subtract(1, "day");
    const tglBulan = (m: moment.Moment) => `${m.date()} ${NAMA_BULAN[m.month()]}`;
    const teksPeriode = `${tglBulan(awalPeriode)} – ${tglBulan(akhirPeriode)}`;
    const bulanGaji = NAMA_BULAN[akhirPeriode.month()];
    // pelanggan umum tidak bisa mengatur kredit sendiri (lihat ubahKreditSaya)
    const bisaAtur = !pelanggan.sumber || pelanggan.sumber === "karyawan";
    const isAnggota = Number(pelanggan.idKategori) === 1;

    const kartu = "min-w-0 overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm";

    return (
        // HP: 1 kolom (profil, kredit, tema, password, keluar). Desktop (lg): profil + keluar di kiri (menempel), pengaturan di kanan
        <div className="mx-auto flex w-full max-w-[560px] flex-col gap-4 lg:grid lg:max-w-[1100px] lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start">
            <div className="contents lg:sticky lg:top-[80px] lg:flex lg:flex-col lg:gap-4">
            <div className={kartu}>
                <div className="h-1.5 bg-linear-to-r from-primary to-blue-400" />
                <div className="flex min-w-0 items-center gap-4 p-5">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-primary to-blue-400 text-2xl font-bold text-primary-content shadow-md shadow-primary/25">
                        {pelanggan.nama?.charAt(0)?.toUpperCase() || "?"}
                    </div>
                    <div className="min-w-0">
                        <p className="text-xs font-medium text-base-content/50">Akun Saya</p>
                        <h1 className="break-words text-lg font-bold leading-tight">{pelanggan.nama}</h1>
                        <p className="truncate font-mono text-xs text-base-content/50">ID {pelanggan.kode}</p>
                        <span className={cn("badge badge-sm mt-1.5", isAnggota ? "badge-primary badge-soft" : "badge-ghost")}>
                            {isAnggota ? "Anggota Koperasi" : "Non Anggota"}
                        </span>
                    </div>
                </div>
                {/* rincian akun (desktop) */}
                <dl className="hidden divide-y divide-base-200 border-t border-base-200 text-sm lg:block">
                    <div className="flex items-center gap-3 px-5 py-3">
                        <CreditCard size={16} className="shrink-0 text-base-content/40" />
                        <dt className="flex-1 text-base-content/60">Pembayaran kredit</dt>
                        <dd className={cn("font-medium", tersimpan.kredit ? "text-primary" : "text-base-content/60")}>{tersimpan.kredit ? "Aktif" : "Tidak aktif"}</dd>
                    </div>
                    <div className="flex items-center gap-3 px-5 py-3">
                        <Wallet size={16} className="shrink-0 text-base-content/40" />
                        <dt className="flex-1 text-base-content/60">Batas belanja</dt>
                        <dd className="whitespace-nowrap font-medium">{!tersimpan.kredit ? "-" : tersimpan.limit > 0 ? rupiah(tersimpan.limit) : "Tanpa batas"}</dd>
                    </div>
                    <div className="flex items-center gap-3 px-5 py-3">
                        <CalendarRange size={16} className="shrink-0 text-base-content/40" />
                        <dt className="flex-1 text-base-content/60">Periode belanja</dt>
                        <dd className="whitespace-nowrap text-right font-medium">tgl {tglReset === 1 ? "1 – akhir bulan" : `${tglReset} – ${tglReset - 1}`}</dd>
                    </div>
                </dl>
            </div>

            <form action={formAction} className="order-last lg:order-none">
                <Button
                    type="submit"
                    variant="outline"
                    className="w-full flex gap-2 rounded-xl bg-base-100 text-error shadow-sm"
                    isLoading={isPending}
                >
                    <LogOut size={18} /> Keluar
                </Button>
            </form>
            </div>

            <div className="contents lg:flex lg:flex-col lg:gap-4">

            <div className={kartu}>
                <div className="flex items-center gap-3 px-5 py-4">
                    <span className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                        tersimpan.kredit ? "bg-linear-to-br from-primary to-blue-400 text-primary-content" : "bg-primary/10 text-primary"
                    )}>
                        <CreditCard size={18} />
                    </span>
                    <div className="min-w-0 flex-1">
                        <h2 className="text-[15px] font-bold min-[380px]:text-base">Pembayaran Kredit</h2>
                        <p className="text-xs text-base-content/60">
                            {bisaAtur || tersimpan.kredit ? "Dipotong dari gaji" : "Hubungi petugas untuk mengaktifkan"}
                        </p>
                    </div>
                    {formTerbuka ? (
                        <Button type="button" size="sm" variant="outline" className="shrink-0 rounded-lg" disabled={menyimpan} onClick={() => setFormTerbuka(false)}>
                            Batal
                        </Button>
                    ) : tersimpan.kredit ? (
                        <span className="badge badge-primary shrink-0 text-xs font-semibold">Aktif</span>
                    ) : bisaAtur && (
                        <Button type="button" size="sm" className="shrink-0 rounded-lg px-2.5" onClick={bukaForm}>
                            Aktifkan
                        </Button>
                    )}
                </div>

                {tersimpan.kredit && !formTerbuka && (
                    <div className="mx-5 mb-5 flex items-center gap-3 rounded-xl bg-primary/10 px-4 py-3">
                        <div className="min-w-0 flex-1">
                            <p className="text-xs text-base-content/60">Batas belanja per bulan</p>
                            <p className="whitespace-nowrap text-xl font-bold">{tersimpan.limit > 0 ? rupiah(tersimpan.limit) : "Tanpa batas"}</p>
                        </div>
                        {bisaAtur && (
                            <Button type="button" size="sm" variant="outline" className="shrink-0 rounded-lg bg-base-100" disabled={menyimpan} onClick={bukaForm}>
                                Ubah
                            </Button>
                        )}
                    </div>
                )}

                {formTerbuka && (
                    <form
                        className="muncul-halus flex flex-col gap-3 border-t border-base-200 p-5"
                        onSubmit={(e) => {
                            e.preventDefault();
                            if (limitAngka <= 0) { showToast("Isi batas belanja dulu.", "warning"); return; }
                            simpanKredit(true, limitAngka);
                        }}
                    >
                        <label htmlFor="limit-kredit" className="text-sm font-medium">Batas belanja per bulan</label>
                        <div className="relative">
                            <span className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-sm text-base-content/50">Rp</span>
                            <input
                                id="limit-kredit"
                                inputMode="numeric"
                                autoComplete="off"
                                className="input h-11 w-full rounded-xl pl-10 font-semibold"
                                placeholder="Contoh: 500.000"
                                disabled={menyimpan}
                                value={limitInput ? Number(limitInput).toLocaleString("id-ID") : ""}
                                onChange={(e) => setLimitInput(e.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 9))}
                            />
                        </div>
                        <p className="text-xs text-base-content/60">
                            Termasuk belanja tunai dan QRIS. Belanja kredit {teksPeriode} dipotong dari gaji {bulanGaji}.
                        </p>
                        <Button type="submit" className="h-11 w-full rounded-xl" isLoading={menyimpan} disabled={limitAngka <= 0 || !limitBerubah || menyimpan}>
                            {tersimpan.kredit ? "Simpan" : "Aktifkan Kredit"}
                        </Button>
                        {tersimpan.kredit && (
                            <button type="button" className="cursor-pointer py-1 text-sm text-base-content/60 hover:underline" disabled={menyimpan} onClick={matikanKredit}>
                                Matikan kredit
                            </button>
                        )}
                    </form>
                )}
            </div>

            <PilihTema />

            <div className={kartu}>
                <button
                    type="button"
                    onClick={() => onEdit(pelanggan)}
                    className="flex w-full items-center gap-3 px-5 py-4 text-left transition-colors cursor-pointer hover:bg-base-200/60 active:bg-base-200/60"
                >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <KeyRound size={18} />
                    </span>
                    <span className="min-w-0 flex-1">
                        <span className="block font-bold">Ubah Password</span>
                        <span className="block text-xs text-base-content/60">
                            {pelanggan.hasPassword ? "Password sudah diatur" : "Belum ada password"}
                        </span>
                    </span>
                    <ChevronRight size={18} className="shrink-0 text-base-content/40" />
                </button>
            </div>
            </div>
        </div>
    );
}
