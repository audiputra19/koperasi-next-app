'use client';

import { formatPeriode } from "@/src/components/penjualan/DaftarPreOrderTable";
import { Button } from "@/src/components/ui/Button";
import { useToast } from "@/src/context/ToastContext";
import { batalPesananPreOrder, kirimPesananPreOrder } from "@/src/features/penjualan/action";
import { cn } from "@/src/lib/cn";
import { PesananPreOrder, PreOrder } from "@/src/types/belanja";
import { CalendarClock, Clock, Minus, Plus } from "lucide-react";
import moment from "moment-timezone";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

interface KartuPreOrderProps {
    po: PreOrder;
    pesananAktif: PesananPreOrder | null; // pesanan anggota ini yang masih menunggu
    sudahDiambil: Record<string, number>; // qty pesanan anggota ini yang sudah diproses (dihitung ke batas per anggota)
    pelanggan?: { kode: string; nama: string; sumber: string }; // diisi kalau kasir/admin menginput atas nama anggota
    onSuccess?: () => void;
}

function sisaWaktu(tanggalSelesai: string) {
    const menit = moment(tanggalSelesai).diff(moment(), "minutes");
    if (menit <= 0) return "Berakhir";
    const hari = Math.floor(menit / 1440);
    const jam = Math.floor((menit % 1440) / 60);
    if (hari > 0) return `Berakhir dalam ${hari} hari ${jam} jam`;
    if (jam > 0) return `Berakhir dalam ${jam} jam ${menit % 60} menit`;
    return `Berakhir dalam ${menit} menit`;
}

export default function KartuPreOrder({ po, pesananAktif, sudahDiambil, pelanggan, onSuccess }: KartuPreOrderProps) {
    const router = useRouter();
    const { showToast, konfirmasi } = useToast();
    const [qty, setQty] = useState<Record<string, number>>(() =>
        Object.fromEntries((pesananAktif?.items ?? []).map((item) => [item.kodeItem, item.jumlah]))
    );
    const [catatan, setCatatan] = useState(pesananAktif?.catatan ?? "");
    const [proses, setProses] = useState<"kirim" | "batal" | null>(null);
    const prosesRef = useRef(false);

    // batas qty per item untuk anggota ini: maks per anggota & sisa kuota (pesanan sendiri yang menunggu tidak dihitung)
    const batasItem = (kodeItem: string) => {
        const item = po.items.find((i) => i.kodeItem === kodeItem)!;
        const milikSendiri = pesananAktif?.items.find((d) => d.kodeItem === kodeItem)?.jumlah ?? 0;
        const batasAnggota = item.maksPerAnggota > 0 ? item.maksPerAnggota - (sudahDiambil[kodeItem] ?? 0) : Infinity;
        const sisaKuota = item.kuota > 0 ? item.kuota - item.terpesan + milikSendiri : Infinity;
        return Math.max(0, Math.min(batasAnggota, sisaKuota));
    };

    const ubahQty = (kodeItem: string, nilai: number) => {
        const batas = batasItem(kodeItem);
        const bersih = Math.max(0, Math.min(Number.isFinite(nilai) ? Math.floor(nilai) : 0, batas));
        setQty((prev) => ({ ...prev, [kodeItem]: bersih }));
    };

    const total = po.items.reduce((sum, item) => sum + item.harga * (qty[item.kodeItem] ?? 0), 0);
    const jumlahDipilih = po.items.filter((item) => (qty[item.kodeItem] ?? 0) > 0).length;

    const jalankan = async (jenis: "kirim" | "batal") => {
        if (prosesRef.current) return;

        if (jenis === "batal" && (!pesananAktif || !(await konfirmasi({ judul: "Batalkan Pesanan", pesan: `Pesanan ${pesananAktif.noPesanan} akan dibatalkan.`, teksYa: "Batalkan", teksBatal: "Kembali", bahaya: true })))) {
            return;
        }
        if (jenis === "kirim" && jumlahDipilih === 0) {
            showToast("Isi jumlah minimal 1 item.", "error");
            return;
        }

        prosesRef.current = true;
        setProses(jenis);

        try {
            const result = jenis === "kirim"
                ? await kirimPesananPreOrder(
                    po.idPo,
                    po.items.map((item) => ({ kodeItem: item.kodeItem, jumlah: qty[item.kodeItem] ?? 0 })),
                    catatan,
                    pelanggan ? { kode: pelanggan.kode, sumber: pelanggan.sumber } : undefined
                )
                : await batalPesananPreOrder(pesananAktif!.idPesanan);

            if (result.error) {
                showToast(result.error, "error");
                return;
            }

            showToast(result.success || "Berhasil.", "success");
            router.refresh();
            onSuccess?.();
        } finally {
            prosesRef.current = false;
            setProses(null);
        }
    };

    return (
        <div className="flex flex-col overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
            <div className="h-1.5 bg-linear-to-r from-primary to-blue-400" />
            <div className="bg-linear-to-br from-primary/10 to-blue-400/5 p-4 flex flex-col gap-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-base-content/50">{po.noPo}</div>
                        <h2 className="text-lg font-bold">{po.judul}</h2>
                    </div>
                    <span className="flex items-center gap-1 whitespace-nowrap rounded-full bg-base-100 px-2.5 py-1 text-[11px] font-semibold text-primary shadow-sm">
                        <Clock size={12} /> {sisaWaktu(po.tanggalSelesai)}
                    </span>
                </div>
                {po.keterangan && <p className="text-sm text-base-content/70 whitespace-pre-line">{po.keterangan}</p>}
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-base-content/70">
                    <span className="flex items-center gap-1"><CalendarClock size={14} /> {formatPeriode(po)}</span>
                </div>
                {pesananAktif && (
                    <div className="text-xs rounded-xl border border-primary/20 bg-base-100/80 px-3 py-2">
                        {pelanggan ? `Pesanan ${pelanggan.nama}` : "Pesanan Anda"} <span className="font-semibold">{pesananAktif.noPesanan}</span> sudah tercatat. Ubah jumlah lalu tekan Simpan Perubahan bila perlu.
                    </div>
                )}
            </div>

            <div className="flex flex-col divide-y divide-base-300">
                {po.items.map((item) => {
                    const batas = batasItem(item.kodeItem);
                    const nilai = qty[item.kodeItem] ?? 0;
                    const habis = batas <= 0 && nilai <= 0;

                    return (
                        <div key={item.kodeItem} className={cn("flex items-center gap-3 px-4 py-3 text-sm", habis && "opacity-60")}>
                            <div className="flex-1 min-w-0">
                                <div className="font-medium line-clamp-2">{item.namaItem}</div>
                                <div className="text-xs text-base-content/60">
                                    <span className="font-semibold text-primary">Rp {item.harga.toLocaleString("id-ID")}</span> / {item.satuan}
                                </div>
                                <div className="flex flex-wrap gap-1 mt-1">
                                    {item.maksPerAnggota > 0 && (
                                        <span className="badge badge-ghost badge-xs">Maks {item.maksPerAnggota}/anggota</span>
                                    )}
                                    {item.kuota > 0 && (
                                        <span className={cn("badge badge-xs", item.kuota - item.terpesan > 0 ? "badge-ghost" : "badge-error")}>
                                            {item.kuota - item.terpesan > 0 ? `Sisa kuota ${item.kuota - item.terpesan}` : "Kuota habis"}
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="flex items-center gap-1 rounded-full bg-base-200 p-0.5">
                                <button
                                    className="p-1.5 rounded-full cursor-pointer hover:bg-base-100 disabled:opacity-40"
                                    disabled={nilai <= 0 || !!proses}
                                    onClick={() => ubahQty(item.kodeItem, nilai - 1)}
                                >
                                    <Minus size={16} />
                                </button>
                                <input
                                    type="number"
                                    min={0}
                                    max={batas}
                                    inputMode="numeric"
                                    className="input input-sm w-14 text-center px-1 bg-base-100 border-0 rounded-full"
                                    value={nilai}
                                    disabled={!!proses || habis}
                                    onChange={(e) => ubahQty(item.kodeItem, Number(e.target.value))}
                                />
                                <button
                                    className="p-1.5 rounded-full cursor-pointer hover:bg-base-100 disabled:opacity-40"
                                    disabled={nilai >= batas || !!proses}
                                    onClick={() => ubahQty(item.kodeItem, nilai + 1)}
                                >
                                    <Plus size={16} />
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="flex flex-col gap-3 border-t border-base-300 p-4">
                <input
                    type="text"
                    className="input input-sm w-full rounded-xl border-0 bg-base-200"
                    placeholder="Catatan untuk kasir (opsional)"
                    maxLength={255}
                    value={catatan}
                    disabled={!!proses}
                    onChange={(e) => setCatatan(e.target.value)}
                />
                <div className="flex items-center justify-between rounded-xl bg-base-200 px-4 py-3 text-sm font-bold">
                    <span>Perkiraan Total ({jumlahDipilih} item):</span>
                    <span className="text-primary text-base">Rp {total.toLocaleString("id-ID")}</span>
                </div>
                <div className="flex gap-3">
                    {pesananAktif && (
                        <Button
                            variant="ghost"
                            className="w-full text-error"
                            isLoading={proses === "batal"}
                            disabled={!!proses}
                            onClick={() => jalankan("batal")}
                        >
                            Batalkan Pesanan
                        </Button>
                    )}
                    <Button
                        variant="primary"
                        className="w-full"
                        isLoading={proses === "kirim"}
                        disabled={!!proses}
                        onClick={() => jalankan("kirim")}
                    >
                        {pesananAktif ? "Simpan Perubahan" : "Kirim Pre Order"}
                    </Button>
                </div>
                <p className="text-[11px] text-base-content/50">
                    Harga mengikuti harga jual koperasi saat barang diambil & dibayar di kasir. Pesanan bisa diubah/dibatalkan selama periode pre order berlangsung.
                </p>
            </div>
        </div>
    );
}
