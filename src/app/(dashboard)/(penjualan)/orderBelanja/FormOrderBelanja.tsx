'use client';

import { useBoleh } from "@/src/context/HakAksesContext";
import { Button } from "@/src/components/ui/Button";
import { useToast } from "@/src/context/ToastContext";
import { usePengaturanKlien } from "@/src/context/HakAksesContext";
import { accOrderBelanja, batalOrderBelanja } from "@/src/features/penjualan/action";
import { OrderBelanja } from "@/src/types/belanja";
import moment from "moment-timezone";
import { cn } from "@/src/lib/cn";
import { Banknote, CheckCircle2, CreditCard, QrCode } from "lucide-react";
import { useRef, useState } from "react";

interface FormOrderBelanjaProps {
    order: OrderBelanja;
    onSuccess: () => void;
}

const labelStatus: Record<string, string> = {
    menunggu: "Menunggu",
    selesai: "Selesai",
    batal: "Dibatalkan",
};

const KOLOM_METODE: Record<number, string> = { 1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-3" };

export default function FormOrderBelanja({ order, onSuccess }: FormOrderBelanjaProps) {
    // metode yang aktif (Pengaturan → Aturan Transaksi), bawaan Kredit kalau aktif
    const { metodeAktif } = usePengaturanKlien();
    const [metode, setMetode] = useState(() => metodeAktif.includes("2") ? "2" : (metodeAktif[0] ?? "2"));
    const [proses, setProses] = useState<"acc" | "batal" | null>(null);
    const prosesRef = useRef(false);
    const { showToast, konfirmasi } = useToast();
    const bisaDiproses = order.status === "menunggu";
    // acc/batal order sesuai izin (Pengaturan → Hak Akses)
    const bolehProses = useBoleh()("order.proses");

    const jalankan = async (jenis: "acc" | "batal") => {
        if (prosesRef.current) return;

        if (jenis === "batal" && !(await konfirmasi({ judul: "Batalkan Order", pesan: `Order ${order.noOrder} atas nama ${order.namaPelanggan} akan dibatalkan.`, teksYa: "Batalkan", teksBatal: "Kembali", bahaya: true }))) {
            return;
        }

        prosesRef.current = true;
        setProses(jenis);

        try {
            const result = jenis === "acc"
                ? await accOrderBelanja(order.idOrder, Number(metode))
                : await batalOrderBelanja(order.idOrder);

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

    return (
        <div className="flex flex-col gap-4 text-sm">
            {/* pelanggan + status */}
            <div className="flex items-center gap-3 rounded-xl border border-base-300 bg-base-200/40 p-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                    {String(order.namaPelanggan ?? "?").charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{order.namaPelanggan}</p>
                    <p className="truncate text-xs text-base-content/50">ID {order.kdPelanggan} · {formatWaktu(order.tanggal)}</p>
                </div>
                <span className={cn(
                    "shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold",
                    order.status === "menunggu" && "bg-primary/10 text-primary",
                    order.status === "selesai" && "bg-base-200 text-base-content/70",
                    order.status === "batal" && "bg-error/10 text-error"
                )}>
                    {labelStatus[order.status] ?? order.status}
                </span>
            </div>

            {(order.idTransaksi || (!bisaDiproses && order.userProses)) && (
                <div className="space-y-1.5 rounded-xl border border-base-300 p-3 text-xs">
                    {order.idTransaksi && (
                        <div className="flex justify-between gap-3">
                            <span className="text-base-content/60">No. Transaksi</span>
                            <span className="truncate font-mono font-semibold">{order.idTransaksi}</span>
                        </div>
                    )}
                    {!bisaDiproses && order.userProses && (
                        <div className="flex justify-between gap-3">
                            <span className="text-base-content/60">Diproses</span>
                            <span className="truncate text-right font-semibold">
                                {order.userProses}{order.tanggalProses && ` · ${formatWaktu(order.tanggalProses)}`}
                            </span>
                        </div>
                    )}
                </div>
            )}

            {/* daftar barang */}
            <div className="overflow-hidden rounded-xl border border-base-300">
                <div className="flex items-center justify-between bg-base-200 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-base-content/60">
                    <span>Barang</span>
                    <span className="whitespace-nowrap">{order.items.length} item</span>
                </div>
                <div className="max-h-[38vh] divide-y divide-base-200 overflow-y-auto">
                    {order.items.map((item) => (
                        <div key={item.kodeItem} className="flex items-center gap-3 px-4 py-2.5">
                            <div className="min-w-0 flex-1">
                                <p className="truncate font-medium">{item.namaItem}</p>
                                <p className="text-xs text-base-content/50">
                                    {item.jumlah} {item.satuan} × Rp {item.harga.toLocaleString("id-ID")}
                                </p>
                            </div>
                            <span className="shrink-0 whitespace-nowrap font-semibold">
                                Rp {(item.harga * item.jumlah).toLocaleString("id-ID")}
                            </span>
                        </div>
                    ))}
                </div>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl bg-linear-to-br from-primary to-blue-400 p-4 text-primary-content shadow-md shadow-primary/25">
                <span className="text-xs font-semibold uppercase tracking-wider opacity-80">Total Tagihan</span>
                <span className="break-words text-right text-2xl font-black tracking-tight">Rp {order.total.toLocaleString("id-ID")}</span>
            </div>

            {bisaDiproses && bolehProses && (
                <>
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
                            isLoading={proses === "acc"}
                            disabled={!!proses}
                            onClick={() => jalankan("acc")}
                        >
                            <CheckCircle2 size={16} /> Acc &amp; Simpan Penjualan
                        </Button>
                    </div>
                </>
            )}
        </div>
    );
}
