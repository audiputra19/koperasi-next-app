'use client';

import { Button } from "@/src/components/ui/Button";
import { useToast } from "@/src/context/ToastContext";
import { simpanPengaturan } from "@/src/features/pengaturan/action";
import { cn } from "@/src/lib/cn";
import { Pengaturan, PengaturanResponse } from "@/src/types/pengaturan";
import { Banknote, CalendarRange, CalendarX, CreditCard, Info, Lock, QrCode, RotateCcw, Save, Store, Wallet } from "lucide-react";
import moment from "moment-timezone";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { InfoTerakhirDiubah } from "./IdentitasKoperasi";

interface AturanTransaksiProps {
    pengaturan: PengaturanResponse;
}

type KunciAturan = "tanggalResetLimit" | "metodeDefault" | "batasEditHari" | "hariKedaluwarsa" | "belanjaBuka" | "pesanTutup" | "jamBuka" | "jamTutup";
const KUNCI: KunciAturan[] = ["tanggalResetLimit", "metodeDefault", "batasEditHari", "hariKedaluwarsa", "belanjaBuka", "pesanTutup", "jamBuka", "jamTutup"];

const METODE = [
    { v: "1", judul: "Tunai", icon: <Banknote size={18} /> },
    { v: "2", judul: "Kredit", icon: <CreditCard size={18} /> },
    { v: "3", judul: "QRIS", icon: <QrCode size={18} /> },
];

const PILIHAN_BATAS_EDIT = [
    { v: "", label: "Tanpa batas" },
    { v: "0", label: "Hanya hari ini" },
    { v: "1", label: "Sampai kemarin (1 hari)" },
    { v: "3", label: "3 hari terakhir" },
    { v: "7", label: "7 hari terakhir" },
    { v: "14", label: "14 hari terakhir" },
    { v: "30", label: "30 hari terakhir" },
];

const PILIHAN_KEDALUWARSA = ["3", "7", "14", "30", "60", "90"];

// sama dengan perhitungan backend: tanggal reset s/d sehari sebelum tanggal reset bulan berikutnya
function hitungPeriode(tglReset: number) {
    const hariIni = moment().tz("Asia/Jakarta");
    const awal = (hariIni.date() >= tglReset ? hariIni.clone() : hariIni.clone().subtract(1, "month")).date(tglReset).startOf("day");
    const akhir = awal.clone().add(1, "month").subtract(1, "day");
    return { awal, akhir };
}

const formatTanggal = (m: moment.Moment) => m.toDate().toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

function Kartu({ icon, judul, ket, children }: { icon: React.ReactNode; judul: string; ket: string; children: React.ReactNode }) {
    return (
        <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
            <div className="flex items-center gap-3 border-b border-base-200 px-5 py-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">{icon}</span>
                <div className="min-w-0">
                    <h2 className="font-bold">{judul}</h2>
                    <p className="text-xs text-base-content/60">{ket}</p>
                </div>
            </div>
            <div className="space-y-4 p-5">{children}</div>
        </div>
    );
}

function Catatan({ children }: { children: React.ReactNode }) {
    return (
        <p className="flex items-start gap-2 text-xs text-base-content/50">
            <Info size={14} className="mt-px shrink-0" />
            <span>{children}</span>
        </p>
    );
}

export default function AturanTransaksi({ pengaturan }: AturanTransaksiProps) {
    const router = useRouter();
    const { showToast } = useToast();
    const awal = pengaturan.data;
    const ambilAwal = () => Object.fromEntries(KUNCI.map((k) => [k, awal[k]])) as Pick<Pengaturan, KunciAturan>;
    const [isi, setIsi] = useState(ambilAwal);
    const [menyimpan, setMenyimpan] = useState(false);
    const sedangSimpan = useRef(false);

    const ubah = (k: KunciAturan, v: string) => setIsi((lama) => ({ ...lama, [k]: v }));
    const adaPerubahan = KUNCI.some((k) => isi[k] !== awal[k]);
    const tgl = Number(isi.tanggalResetLimit) || 21;
    const periode = hitungPeriode(tgl);
    const akhirTanggal = tgl === 1 ? "akhir bulan" : `tanggal ${tgl - 1} bulan berikutnya`;
    const belanjaBuka = isi.belanjaBuka !== "0";

    const handleSimpan = async () => {
        if (sedangSimpan.current) return;
        if (!!isi.jamBuka !== !!isi.jamTutup) return showToast("Isi jam buka dan jam tutup, atau kosongkan keduanya.", "warning");
        if (isi.jamBuka && isi.jamBuka === isi.jamTutup) return showToast("Jam buka dan jam tutup tidak boleh sama.", "warning");

        sedangSimpan.current = true;
        setMenyimpan(true);
        try {
            const hasil = await simpanPengaturan(isi);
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
                <div className="flex min-w-0 flex-col gap-3">
                    <Kartu icon={<Wallet size={18} />} judul="Periode Limit Belanja" ket="Kapan total belanja anggota dihitung ulang dari nol.">
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-base-content/80">Tanggal reset tiap bulan</label>
                            <select value={isi.tanggalResetLimit} onChange={(e) => ubah("tanggalResetLimit", e.target.value)} className="select h-11 w-full rounded-xl">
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
                        <Catatan>Besar limit tiap anggota tetap diatur di Daftar Pelanggan (0 = tanpa limit).</Catatan>
                    </Kartu>

                    <Kartu icon={<Lock size={18} />} judul="Batas Edit & Hapus Transaksi" ket="Untuk Kasir di Daftar Penjualan. Admin selalu bebas.">
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-base-content/80">Selain Admin boleh mengubah transaksi</label>
                            <select value={isi.batasEditHari} onChange={(e) => ubah("batasEditHari", e.target.value)} className="select h-11 w-full rounded-xl">
                                {PILIHAN_BATAS_EDIT.map((p) => (
                                    <option key={p.v} value={p.v}>{p.label}</option>
                                ))}
                            </select>
                        </div>
                        <Catatan>
                            {isi.batasEditHari === ""
                                ? "Kasir bisa mengedit dan menghapus transaksi kapan saja, termasuk yang sudah masuk laporan."
                                : "Transaksi yang lebih lama ditandai gembok di daftar, dan tanggal transaksi saat edit tidak bisa dimundurkan melewati batas ini."}
                        </Catatan>
                    </Kartu>
                </div>

                <div className="flex min-w-0 flex-col gap-3">
                    <Kartu icon={<CreditCard size={18} />} judul="Pembayaran di Kasir" ket="Metode yang langsung terpilih saat Input Kasir.">
                        <div className="grid grid-cols-3 gap-2">
                            {METODE.map((m) => {
                                const dipilih = isi.metodeDefault === m.v;
                                return (
                                    <button
                                        key={m.v}
                                        type="button"
                                        onClick={() => ubah("metodeDefault", m.v)}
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
                        <Catatan>Kasir tetap bisa memilih metode lain. Kredit hanya bisa untuk anggota yang diizinkan kredit.</Catatan>
                    </Kartu>

                    <Kartu icon={<Store size={18} />} judul="Belanja Online Anggota" ket="Order dari menu Belanja di HP anggota.">
                        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-base-300 p-3">
                            <span className="min-w-0">
                                <span className="block text-sm font-semibold">{belanjaBuka ? "Buka" : "Ditutup sementara"}</span>
                                <span className="block text-xs text-base-content/60">{belanjaBuka ? "Anggota bisa mengirim order." : "Anggota masih bisa melihat barang, tapi tidak bisa order."}</span>
                            </span>
                            <input type="checkbox" className="toggle toggle-primary" checked={belanjaBuka} onChange={(e) => ubah("belanjaBuka", e.target.checked ? "1" : "0")} />
                        </label>
                        {!belanjaBuka && (
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-base-content/80">Pesan untuk anggota</label>
                                <input maxLength={255} value={isi.pesanTutup} onChange={(e) => ubah("pesanTutup", e.target.value)} className="input h-11 w-full rounded-xl" placeholder="Belanja online sedang ditutup sementara." />
                            </div>
                        )}
                        <div>
                            <p className="mb-1.5 text-sm font-medium text-base-content/80">Jam order (WIB)</p>
                            <div className="flex items-center gap-2">
                                <input type="time" value={isi.jamBuka} onChange={(e) => ubah("jamBuka", e.target.value)} className="input h-11 min-w-0 flex-1 rounded-xl" aria-label="Jam buka" />
                                <span className="text-sm text-base-content/50">–</span>
                                <input type="time" value={isi.jamTutup} onChange={(e) => ubah("jamTutup", e.target.value)} className="input h-11 min-w-0 flex-1 rounded-xl" aria-label="Jam tutup" />
                                {(isi.jamBuka || isi.jamTutup) && (
                                    <button type="button" onClick={() => setIsi((l) => ({ ...l, jamBuka: "", jamTutup: "" }))} className="btn btn-ghost btn-sm h-11 shrink-0 rounded-xl text-xs">
                                        Hapus
                                    </button>
                                )}
                            </div>
                            <p className="mt-1 text-[11px] text-base-content/50">
                                {isi.jamBuka && isi.jamTutup ? `Order hanya diterima pukul ${isi.jamBuka}–${isi.jamTutup}.` : "Kosongkan untuk menerima order 24 jam."}
                            </p>
                        </div>
                    </Kartu>

                    <Kartu icon={<CalendarX size={18} />} judul="Peringatan Kedaluwarsa" ket="Barang yang tampil di Dashboard sebagai perlu dicek.">
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-base-content/80">Tandai barang yang kedaluwarsa dalam</label>
                            <select value={isi.hariKedaluwarsa} onChange={(e) => ubah("hariKedaluwarsa", e.target.value)} className="select h-11 w-full rounded-xl">
                                {[...new Set([...PILIHAN_KEDALUWARSA, isi.hariKedaluwarsa])].sort((a, b) => Number(a) - Number(b)).map((h) => (
                                    <option key={h} value={h}>{h} hari ke depan</option>
                                ))}
                            </select>
                        </div>
                        <Catatan>Barang yang sudah lewat tanggal kedaluwarsa selalu ikut ditandai.</Catatan>
                    </Kartu>
                </div>
            </div>

            <div className="flex flex-col gap-3 rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm @xl:flex-row @xl:items-center @xl:justify-between">
                <p className="text-xs text-base-content/50"><InfoTerakhirDiubah info={pengaturan.terakhirDiubah} /></p>
                <div className="flex gap-2">
                    {adaPerubahan && (
                        <button type="button" onClick={() => setIsi(ambilAwal())} className="btn btn-ghost h-11 flex-1 gap-2 rounded-xl text-sm @xl:flex-none">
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
