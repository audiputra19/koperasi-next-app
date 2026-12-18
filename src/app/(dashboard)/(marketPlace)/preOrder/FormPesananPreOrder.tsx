'use client';

import { useBoleh } from "@/src/context/HakAksesContext";
import { labelStatusPesanan, warnaStatusPesanan } from "@/src/components/penjualan/DaftarPesananPreOrderTable";
import { Button } from "@/src/components/ui/Button";
import { useToast } from "@/src/context/ToastContext";
import { usePengaturanKlien } from "@/src/context/HakAksesContext";
import { batalPesananPreOrder, prosesPesananPreOrder } from "@/src/features/penjualan/action";
import { PesananPreOrder } from "@/src/types/belanja";
import moment from "moment-timezone";
import { cn } from "@/src/lib/cn";
import { Banknote, CheckCircle2, CreditCard, Info, QrCode } from "lucide-react";
import { useRef, useState } from "react";

interface FormPesananPreOrderProps {
    pesanan: PesananPreOrder;
    hargaTerbaru: Map<string, number>; // harga jual sekarang per kode item (dari data PO)
    onSuccess: () => void;
}

// kasir/admin: proses pesanan pre order jadi penjualan (saat barang sudah datang) atau batalkan
const KOLOM_METODE: Record<number, string> = { 1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-3" };

export default function FormPesananPreOrder({ pesanan, hargaTerbaru, onSuccess }: FormPesananPreOrderProps) {
    // metode yang aktif (Pengaturan → Aturan Transaksi), bawaan Kredit kalau aktif
    const { metodeAktif } = usePengaturanKlien();
    const [metode, setMetode] = useState(() => metodeAktif.includes("2") ? "2" : (metodeAktif[0] ?? "2"));
    const [proses, setProses] = useState<"proses" | "batal" | null>(null);
    const prosesRef = useRef(false);
    const { showToast, konfirmasi } = useToast();
    const bisaDiproses = pesanan.status === "menunggu";
    // proses/batalkan pesanan sesuai izin (Pengaturan → Hak Akses)
    const bolehProses = useBoleh()("preOrder.proses");

    // pesanan menunggu: harga yang akan tersimpan saat diproses = harga jual terbaru (sama dengan backend)
    const itemTampil = pesanan.items.map((item) => {
        const baru = bisaDiproses ? hargaTerbaru.get(item.kodeItem) : undefined;
        return { ...item, hargaPakai: baru && baru > 0 ? baru : item.harga };
    });
    const totalPakai = bisaDiproses ? itemTampil.reduce((s, item) => s + item.hargaPakai * item.jumlah, 0) : pesanan.total;
    const hargaBerubah = bisaDiproses && totalPakai !== pesanan.total;

    const jalankan = async (jenis: "proses" | "batal") => {
        if (prosesRef.current) return;

        if (jenis === "batal" && !(await konfirmasi({ judul: "Batalkan Pesanan", pesan: `Pesanan ${pesanan.noPesanan} atas nama ${pesanan.namaPelanggan} akan dibatalkan.`, teksYa: "Batalkan", teksBatal: "Kembali", bahaya: true }))) {
            return;
        }

        prosesRef.current = true;
        setProses(jenis);

        try {
            const result = jenis === "proses"
                ? await prosesPesananPreOrder(pesanan.idPesanan, Number(metode))
                : await batalPesananPreOrder(pesanan.idPesanan);

            if (result.error) {
                showToast(result.error, "error");
                return;
            }

            showToast(result.success || "Berhasil.", "success");
            onSuccess();
        } finally {
            prosesRef.current = false;
            setProses(null);
        }
    };

    const pilihanMetode = [
        { kode: "1", label: "Tunai", icon: Banknote },
        { kode: "2", label: "Kredit", icon: CreditCard },
        { kode: "3", label: "QRIS", icon: QrCode },
    ].filter((m) => metodeAktif.includes(m.kode));
    const formatWaktu = (t: string) => moment(t).tz("Asia/Jakarta").format("DD/MM/YYYY HH:mm");
    const baris = (label: string, nilai: React.ReactNode) => (
        <div className="flex justify-between gap-3">
            <span className="shrink-0 text-base-content/60">{label}</span>
            <span className="min-w-0 text-right font-semibold">{nilai}</span>
        </div>
    );

    return (
        <div className="flex flex-col gap-4 text-sm">
            {/* anggota + status */}
            <div className="flex items-center gap-3 rounded-xl border border-base-300 bg-base-200/40 p-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                    {String(pesanan.namaPelanggan ?? "?").charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{pesanan.namaPelanggan}</p>
                    <p className="truncate text-xs text-base-content/50">ID {pesanan.kdPelanggan} · {formatWaktu(pesanan.tanggal)}</p>
                </div>
                <span className={cn("badge badge-soft shrink-0 whitespace-nowrap", warnaStatusPesanan[pesanan.status])}>
                    {labelStatusPesanan[pesanan.status] ?? pesanan.status}
                </span>
            </div>

            <div className="space-y-1.5 rounded-xl border border-base-300 p-3 text-xs">
                {baris("Pre Order", <>{pesanan.judulPo} <span className="font-mono font-normal text-base-content/50">({pesanan.noPo})</span></>)}
                {baris("Diinput oleh", pesanan.userInput ?? "Anggota sendiri")}
                {pesanan.tanggalUbah && baris("Diubah", formatWaktu(pesanan.tanggalUbah))}
                {pesanan.catatan && baris("Catatan", pesanan.catatan)}
                {pesanan.idTransaksi && baris("No. Transaksi", <span className="font-mono">{pesanan.idTransaksi}</span>)}
                {!bisaDiproses && pesanan.userProses && baris("Diproses", <>{pesanan.userProses}{pesanan.tanggalProses && ` · ${formatWaktu(pesanan.tanggalProses)}`}</>)}
            </div>

            {/* daftar barang */}
            <div className="overflow-hidden rounded-xl border border-base-300">
                <div className="flex items-center justify-between bg-base-200 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-base-content/60">
                    <span>Barang</span>
                    <span className="whitespace-nowrap">{pesanan.items.length} item</span>
                </div>
                <div className="max-h-[34vh] divide-y divide-base-200 overflow-y-auto">
                    {itemTampil.map((item) => (
                        <div key={item.kodeItem} className="flex items-center gap-3 px-4 py-2.5">
                            <div className="min-w-0 flex-1">
                                <p className="truncate font-medium">{item.namaItem}</p>
                                <p className="text-xs text-base-content/50">
                                    <span className="whitespace-nowrap">{item.jumlah} {item.satuan} × Rp {item.hargaPakai.toLocaleString("id-ID")}</span>
                                    {item.hargaPakai !== item.harga && (
                                        <span className="block whitespace-nowrap sm:ml-1.5 sm:inline">
                                            (saat pesan <span className="line-through">Rp {item.harga.toLocaleString("id-ID")}</span>)
                                        </span>
                                    )}
                                </p>
                            </div>
                            <span className="shrink-0 whitespace-nowrap font-semibold">
                                Rp {(item.hargaPakai * item.jumlah).toLocaleString("id-ID")}
                            </span>
                        </div>
                    ))}
                </div>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl bg-linear-to-br from-primary to-blue-400 p-4 text-primary-content shadow-md shadow-primary/25">
                <div className="min-w-0">
                    <span className="block text-xs font-semibold uppercase tracking-wider opacity-80">{bisaDiproses ? "Total Saat Diproses" : "Total Tagihan"}</span>
                    {hargaBerubah && (
                        <span className="block text-[11px] opacity-80">Saat pesan Rp {pesanan.total.toLocaleString("id-ID")}</span>
                    )}
                </div>
                <span className="shrink-0 whitespace-nowrap text-right text-xl font-black tracking-tight sm:text-2xl">Rp {totalPakai.toLocaleString("id-ID")}</span>
            </div>

            {bisaDiproses && bolehProses && (
                <>
                    <p className="flex gap-2 rounded-xl bg-primary/5 p-3 text-xs text-base-content/70">
                        <Info size={15} className="mt-0.5 shrink-0 text-primary" />
                        <span>Proses saat anggota mengambil barang. Harga di atas adalah harga jual terbaru yang akan tersimpan di penjualan{hargaBerubah ? " (berbeda dengan harga saat anggota memesan)" : ""}; stok, limit belanja dan izin kredit dicek saat diproses.</span>
                    </p>

                    <div className="space-y-1.5">
                        <p className="text-sm font-medium text-base-content/80">Metode Pembayaran</p>
                        <div className={cn("grid gap-2", KOLOM_METODE[pilihanMetode.length] ?? "grid-cols-3")}>
                            {pilihanMetode.map((m) => {
                                const Icon = m.icon;
                                const aktif = metode === m.kode;
                                return (
                                    <button
                                        key={m.kode}
                                        type="button"
                                        disabled={!!proses}
                                        onClick={() => setMetode(m.kode)}
                                        className={cn(
                                            "flex min-w-0 flex-col items-center gap-1 rounded-xl border-2 px-2 py-2.5 text-xs font-semibold transition cursor-pointer disabled:cursor-not-allowed",
                                            aktif
                                                ? "border-primary bg-primary/5 text-primary"
                                                : "border-base-300 text-base-content/70 hover:border-primary/40"
                                        )}
                                    >
                                        <Icon size={18} />
                                        <span className="truncate">{m.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* tombol menempel di bawah popup */}
                    <div className="sticky -bottom-5 -mx-5 -mb-5 flex gap-2 border-t border-base-300 bg-base-100 px-5 py-4">
                        <Button
                            type="button"
                            variant="outline"
                            className="h-11 rounded-xl text-error hover:bg-error/10"
                            isLoading={proses === "batal"}
                            disabled={!!proses}
                            onClick={() => jalankan("batal")}
                        >
                            Batalkan
                        </Button>
                        <Button
                            type="button"
                            variant="primary"
                            className="h-11 flex-1 gap-2 rounded-xl"
                            isLoading={proses === "proses"}
                            disabled={!!proses}
                            onClick={() => jalankan("proses")}
                        >
                            <CheckCircle2 size={16} /> Proses &amp; Simpan Penjualan
                        </Button>
                    </div>
                </>
            )}
        </div>
    );
}
