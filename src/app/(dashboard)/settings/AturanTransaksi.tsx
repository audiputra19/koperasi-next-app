'use client';

import { Button } from "@/src/components/ui/Button";
import { useToast } from "@/src/context/ToastContext";
import { simpanPengaturan } from "@/src/features/pengaturan/action";
import { cn } from "@/src/lib/cn";
import { PengaturanResponse } from "@/src/types/pengaturan";
import { Banknote, CalendarRange, CreditCard, Info, QrCode, RotateCcw, Save, Wallet } from "lucide-react";
import moment from "moment-timezone";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { InfoTerakhirDiubah } from "./IdentitasKoperasi";

interface AturanTransaksiProps {
    pengaturan: PengaturanResponse;
}

const METODE = [
    { v: "1", judul: "Tunai", icon: <Banknote size={18} /> },
    { v: "2", judul: "Kredit", icon: <CreditCard size={18} /> },
    { v: "3", judul: "QRIS", icon: <QrCode size={18} /> },
];

// sama dengan perhitungan backend: tanggal reset s/d sehari sebelum tanggal reset bulan berikutnya
function hitungPeriode(tglReset: number) {
    const hariIni = moment().tz("Asia/Jakarta");
    const awal = (hariIni.date() >= tglReset ? hariIni.clone() : hariIni.clone().subtract(1, "month")).date(tglReset).startOf("day");
    const akhir = awal.clone().add(1, "month").subtract(1, "day");
    return { awal, akhir };
}

const formatTanggal = (m: moment.Moment) => m.toDate().toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

export default function AturanTransaksi({ pengaturan }: AturanTransaksiProps) {
    const router = useRouter();
    const { showToast } = useToast();
    const awal = pengaturan.data;
    const [tanggalReset, setTanggalReset] = useState(awal.tanggalResetLimit);
    const [metodeDefault, setMetodeDefault] = useState(awal.metodeDefault);
    const [menyimpan, setMenyimpan] = useState(false);
    const sedangSimpan = useRef(false);

    const adaPerubahan = tanggalReset !== awal.tanggalResetLimit || metodeDefault !== awal.metodeDefault;
    const tgl = Number(tanggalReset) || 21;
    const periode = hitungPeriode(tgl);
    const akhirTanggal = tgl === 1 ? "akhir bulan" : `tanggal ${tgl - 1} bulan berikutnya`;

    const handleSimpan = async () => {
        if (sedangSimpan.current) return;
        sedangSimpan.current = true;
        setMenyimpan(true);
        try {
            const hasil = await simpanPengaturan({ tanggalResetLimit: tanggalReset, metodeDefault });
            if (hasil.error) {
                showToast(hasil.error, "error");
                return;
            }
            showToast("Aturan transaksi tersimpan.", "success");
            router.refresh();
        } catch {
            showToast("Gagal terhubung ke server. Periksa koneksi lalu coba lagi.", "error");
        } finally {
            sedangSimpan.current = false;
            setMenyimpan(false);
        }
    };

    return (
        <div className="flex flex-col gap-3">
            <div className="grid grid-cols-1 gap-3 @4xl:grid-cols-2 @4xl:items-start">
                {/* limit belanja */}
                <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
                    <div className="flex items-center gap-3 border-b border-base-200 px-5 py-4">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <Wallet size={18} />
                        </span>
                        <div className="min-w-0">
                            <h2 className="font-bold">Periode Limit Belanja</h2>
                            <p className="text-xs text-base-content/60">Kapan total belanja anggota dihitung ulang dari nol.</p>
                        </div>
                    </div>
                    <div className="space-y-4 p-5">
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-base-content/80">Tanggal reset tiap bulan</label>
                            <select value={tanggalReset} onChange={(e) => setTanggalReset(e.target.value)} className="select h-11 w-full rounded-xl">
                                {Array.from({ length: 28 }, (_, i) => String(i + 1)).map((t) => (
                                    <option key={t} value={t}>Tanggal {t}</option>
                                ))}
                            </select>
                            <p className="mt-1 text-[11px] text-base-content/50">Maksimal tanggal 28 agar berlaku di semua bulan.</p>
                        </div>
                        <div className="flex items-start gap-3 rounded-xl bg-primary/5 p-3.5">
                            <CalendarRange size={18} className="mt-0.5 shrink-0 text-primary" />
                            <div className="min-w-0 text-sm">
                                <p className="text-xs text-base-content/60">Periode berjalan</p>
                                <p className="font-bold whitespace-nowrap">{formatTanggal(periode.awal)} – {formatTanggal(periode.akhir)}</p>
                                <p className="mt-1 text-xs text-base-content/60">Belanja dihitung dari tanggal {tgl} sampai {akhirTanggal}.</p>
                            </div>
                        </div>
                        <p className="flex items-start gap-2 text-xs text-base-content/50">
                            <Info size={14} className="mt-px shrink-0" />
                            Besar limit tiap anggota tetap diatur di Daftar Pelanggan (0 = tanpa limit).
                        </p>
                    </div>
                </div>

                {/* pembayaran */}
                <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
                    <div className="flex items-center gap-3 border-b border-base-200 px-5 py-4">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <CreditCard size={18} />
                        </span>
                        <div className="min-w-0">
                            <h2 className="font-bold">Pembayaran di Kasir</h2>
                            <p className="text-xs text-base-content/60">Metode yang langsung terpilih saat Input Kasir.</p>
                        </div>
                    </div>
                    <div className="space-y-4 p-5">
                        <div className="grid grid-cols-3 gap-2">
                            {METODE.map((m) => {
                                const dipilih = metodeDefault === m.v;
                                return (
                                    <button
                                        key={m.v}
                                        type="button"
                                        onClick={() => setMetodeDefault(m.v)}
                                        className={cn(
                                            "flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-sm font-semibold transition-colors cursor-pointer",
                                            dipilih ? "border-primary bg-primary/5 text-primary" : "border-base-300 text-base-content/70 hover:bg-base-200/60"
                                        )}
                                    >
                                        {m.icon}
                                        {m.judul}
                                    </button>
                                );
                            })}
                        </div>
                        <p className="flex items-start gap-2 text-xs text-base-content/50">
                            <Info size={14} className="mt-px shrink-0" />
                            Kasir tetap bisa memilih metode lain. Kredit hanya bisa untuk anggota yang diizinkan kredit.
                        </p>
                    </div>
                </div>
            </div>

            <div className="flex flex-col gap-3 rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm @xl:flex-row @xl:items-center @xl:justify-between">
                <p className="text-xs text-base-content/50"><InfoTerakhirDiubah info={pengaturan.terakhirDiubah} /></p>
                <div className="flex gap-2">
                    {adaPerubahan && (
                        <button
                            type="button"
                            onClick={() => { setTanggalReset(awal.tanggalResetLimit); setMetodeDefault(awal.metodeDefault); }}
                            className="btn btn-ghost h-11 flex-1 gap-2 rounded-xl text-sm @xl:flex-none"
                        >
                            <RotateCcw size={15} /> Batalkan
                        </button>
                    )}
                    <Button type="button" onClick={handleSimpan} variant="primary" isLoading={menyimpan} disabled={!adaPerubahan} className="h-11 flex-1 gap-2 rounded-xl @xl:flex-none">
                        <Save size={16} /> Simpan Perubahan
                    </Button>
                </div>
            </div>
        </div>
    );
}
