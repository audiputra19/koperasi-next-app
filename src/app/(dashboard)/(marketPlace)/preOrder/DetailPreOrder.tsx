'use client';

import { useBoleh } from "@/src/context/HakAksesContext";
import { formatPeriode, labelStatusPreOrder, warnaStatusPreOrder } from "@/src/components/penjualan/DaftarPreOrderTable";
import DaftarPesananPreOrderTable from "@/src/components/penjualan/DaftarPesananPreOrderTable";
import { Button } from "@/src/components/ui/Button";
import Modal from "@/src/components/ui/Modal";
import { useToast } from "@/src/context/ToastContext";
import { ubahStatusPreOrder } from "@/src/features/penjualan/action";
import { cn } from "@/src/lib/cn";
import { PesananPreOrder, PreOrder } from "@/src/types/belanja";
import { DaftarItem, DaftarPelanggan } from "@/src/types/menu";
import { ArrowLeft, Ban, ClipboardList, LockKeyhole, LockKeyholeOpen, SquarePen, Trash2, UserPlus } from "lucide-react";
import moment from "moment-timezone";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import FormPesananKasir from "./FormPesananKasir";
import FormPesananPreOrder from "./FormPesananPreOrder";

interface DetailPreOrderProps {
    po: PreOrder;
    daftarPesanan: PesananPreOrder[];
    daftarItem: DaftarItem[];
    daftarPelanggan: DaftarPelanggan[];
    onEdit: () => void;
    onHapus: () => void;
    pauseRefresh: boolean;
}

export default function DetailPreOrder({ po, daftarPesanan, daftarItem, daftarPelanggan, onEdit, onHapus, pauseRefresh }: DetailPreOrderProps) {
    const router = useRouter();
    const { showToast, konfirmasi } = useToast();
    const [pesananDipilih, setPesananDipilih] = useState<PesananPreOrder | null>(null);
    // tombol sesuai izin (Pengaturan → Hak Akses)
    const boleh = useBoleh();
    const bolehKelola = boleh("preOrder.kelola");
    const bolehAtasNama = boleh("preOrder.atasNama");
    const [proses, setProses] = useState<string | null>(null);
    const [isTambahOpen, setIsTambahOpen] = useState(false);
    const prosesRef = useRef(false);

    // pesanan baru dari anggota muncul sendiri selama periode berlangsung
    useEffect(() => {
        if (po.status !== "berlangsung" || pesananDipilih || isTambahOpen || pauseRefresh) return;

        const interval = setInterval(() => router.refresh(), 30000);
        return () => clearInterval(interval);
    }, [po.status, pesananDipilih, isTambahOpen, pauseRefresh, router]);

    // rekap per item: berapa yang masih harus disiapkan (pesanan menunggu) dibanding stok sekarang
    const rekap = useMemo(() => po.items.map((item) => {
        const belumDiproses = daftarPesanan
            .filter((p) => p.status === "menunggu")
            .reduce((sum, p) => sum + p.items
                .filter((d) => d.kodeItem === item.kodeItem)
                .reduce((s, d) => s + d.jumlah, 0), 0);
        const stok = Number(daftarItem.find((d) => d.kode === item.kodeItem)?.stok ?? 0);

        return {
            ...item,
            belumDiproses,
            stok,
            kurang: Math.max(0, belumDiproses - stok),
            sisaKuota: item.kuota > 0 ? Math.max(0, item.kuota - item.terpesan) : null,
        };
    }), [po.items, daftarPesanan, daftarItem]);

    // harga jual terbaru per item (dihitung backend dengan cara yang sama seperti saat proses)
    const hargaTerbaru = useMemo(() => new Map(po.items.map((item) => [item.kodeItem, item.harga])), [po.items]);

    const totalKurang = rekap.reduce((sum, item) => sum + item.kurang, 0);

    const ubahStatus = async (aksi: "tutup" | "buka" | "batal") => {
        if (prosesRef.current) return;

        const pesanKonfirmasi = {
            tutup: `Tutup pre order ${po.noPo}? Anggota tidak bisa memesan lagi.`,
            buka: `Buka kembali pre order ${po.noPo}?`,
            batal: `Batalkan pre order ${po.noPo}? Semua pesanan yang belum diproses ikut dibatalkan.`,
        }[aksi];
        const ok = await konfirmasi({
            judul: { tutup: "Tutup Pre Order", buka: "Buka Pre Order", batal: "Batalkan Pre Order" }[aksi],
            pesan: pesanKonfirmasi,
            teksYa: { tutup: "Tutup", buka: "Buka", batal: "Batalkan" }[aksi],
            bahaya: aksi === "batal",
        });
        if (!ok) return;

        prosesRef.current = true;
        setProses(aksi);

        try {
            const result = await ubahStatusPreOrder(po.idPo, aksi);
            if (result.error) {
                showToast(result.error, "error");
                return;
            }
            showToast(result.success || "Berhasil.", "success");
            router.refresh();
        } finally {
            prosesRef.current = false;
            setProses(null);
        }
    };

    return (
        <div className="flex flex-col gap-4 w-full">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <Link href="/preOrder" className="flex items-center gap-2 rounded-lg border border-base-300 bg-base-100 px-3 py-1.5 text-sm font-medium shadow-sm transition-colors hover:border-primary/40 hover:text-primary">
                    <ArrowLeft size={18} /> Daftar Pre Order
                </Link>

                <div className="flex flex-wrap gap-2">
                {bolehKelola && po.status !== "batal" && (
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" size="sm" className="flex gap-2" onClick={onEdit} disabled={!!proses}>
                            <SquarePen size={16} /> Edit
                        </Button>
                        {po.status === "ditutup" ? (
                            <Button variant="outline" size="sm" className="flex gap-2" isLoading={proses === "buka"} disabled={!!proses} onClick={() => ubahStatus("buka")}>
                                <LockKeyholeOpen size={16} /> Buka Kembali
                            </Button>
                        ) : (
                            <Button variant="outline" size="sm" className="flex gap-2" isLoading={proses === "tutup"} disabled={!!proses} onClick={() => ubahStatus("tutup")}>
                                <LockKeyhole size={16} /> Tutup PO
                            </Button>
                        )}
                        <Button variant="ghost" size="sm" className="flex gap-2 text-error" isLoading={proses === "batal"} disabled={!!proses} onClick={() => ubahStatus("batal")}>
                            <Ban size={16} /> Batalkan PO
                        </Button>
                    </div>
                )}
                {bolehKelola && po.pesananSelesai === 0 && (
                    <Button variant="ghost" size="sm" className="flex gap-2 text-error" disabled={!!proses} onClick={onHapus}>
                        <Trash2 size={16} /> Hapus PO
                    </Button>
                )}
                </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
            <div className="h-1.5 bg-linear-to-r from-primary to-blue-400" />
            <div className="p-4 sm:p-5 flex flex-col gap-3 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                        <div className="text-xs text-base-content/60">{po.noPo}</div>
                        <h1 className="text-lg font-bold">{po.judul}</h1>
                    </div>
                    <span className={cn("badge", warnaStatusPreOrder[po.status])}>
                        {labelStatusPreOrder[po.status] ?? po.status}
                    </span>
                </div>
                {po.keterangan && <p className="text-base-content/70 whitespace-pre-line">{po.keterangan}</p>}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="rounded-xl bg-base-200 px-3 py-2.5">
                        <div className="text-xs text-base-content/60">Periode</div>
                        <div className="font-medium">{formatPeriode(po)}</div>
                    </div>
                    <div className="rounded-xl bg-base-200 px-3 py-2.5">
                        <div className="text-xs text-base-content/60">Pesanan</div>
                        <div className="font-medium">{po.pesananMenunggu} menunggu · {po.pesananSelesai} selesai</div>
                    </div>
                    <div className="rounded-xl bg-base-200 px-3 py-2.5">
                        <div className="text-xs text-base-content/60">Total Nilai</div>
                        <div className="font-bold text-primary">Rp {po.totalNilai.toLocaleString("id-ID")}</div>
                    </div>
                </div>
                <div className="text-xs text-base-content/50">
                    Dibuat {po.userBuat ?? "-"}{po.tanggalBuat && ` · ${moment(po.tanggalBuat).tz("Asia/Jakarta").format("YYYY-MM-DD HH:mm")}`}
                    {po.userUbah && ` · Diubah ${po.userUbah}${po.tanggalUbah ? ` · ${moment(po.tanggalUbah).tz("Asia/Jakarta").format("YYYY-MM-DD HH:mm")}` : ""}`}
                </div>
            </div>
            </div>

            <div className="rounded-2xl border border-base-300 bg-base-100 overflow-hidden shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-base-300 px-4 py-3">
                    <span className="font-bold text-sm flex items-center gap-2">
                        <span className="h-5 w-1 rounded-full bg-linear-to-b from-primary to-blue-400" />
                        Rekap Item
                    </span>
                    {totalKurang > 0 && (
                        <span className="text-xs text-warning font-medium">
                            Ada item yang stoknya belum cukup untuk pesanan yang menunggu
                        </span>
                    )}
                </div>
                <div className="overflow-x-auto">
                    <table className="table table-sm">
                        <thead>
                            <tr className="bg-base-200 text-[11px] uppercase tracking-wide text-base-content/60">
                                <th>Barang</th>
                                <th className="text-right">Harga Jual</th>
                                <th className="text-center">Kuota</th>
                                <th className="text-center">Maks/Anggota</th>
                                <th className="text-center">Terpesan</th>
                                <th className="text-center">Sisa Kuota</th>
                                <th className="text-center">Belum Diproses</th>
                                <th className="text-center">Stok</th>
                                <th className="text-center">Kurang</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rekap.map((item) => (
                                <tr key={item.kodeItem}>
                                    <td>
                                        <div className="font-medium">{item.namaItem}</div>
                                        <div className="text-xs text-base-content/50">{item.kodeItem} · {item.satuan}</div>
                                    </td>
                                    <td className="text-right">{item.harga.toLocaleString("id-ID")}</td>
                                    <td className="text-center">{item.kuota > 0 ? item.kuota.toLocaleString("id-ID") : "∞"}</td>
                                    <td className="text-center">{item.maksPerAnggota > 0 ? item.maksPerAnggota.toLocaleString("id-ID") : "∞"}</td>
                                    <td className="text-center font-semibold">{item.terpesan.toLocaleString("id-ID")}</td>
                                    <td className="text-center">{item.sisaKuota === null ? "∞" : item.sisaKuota.toLocaleString("id-ID")}</td>
                                    <td className="text-center">{item.belumDiproses.toLocaleString("id-ID")}</td>
                                    <td className="text-center">{item.stok.toLocaleString("id-ID")}</td>
                                    <td className={cn("text-center", item.kurang > 0 && "text-error font-semibold")}>
                                        {item.kurang.toLocaleString("id-ID")}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-sm flex items-center gap-2">
                        <span className="h-5 w-1 rounded-full bg-linear-to-b from-primary to-blue-400" />
                        Pesanan Anggota
                    </span>
                    {bolehAtasNama && po.status === "berlangsung" && (
                        <Button variant="primary" size="sm" className="flex gap-2" onClick={() => setIsTambahOpen(true)}>
                            <UserPlus size={16} /> Tambah Pesanan Anggota
                        </Button>
                    )}
                </div>
                <DaftarPesananPreOrderTable
                    dataAwal={daftarPesanan}
                    onPilih={setPesananDipilih}
                    filenameExport={`Pesanan_${po.noPo.replaceAll("/", "-")}`}
                    idPo={po.idPo}
                    daftarBarang={po.items}
                />
            </div>

            <Modal
                isOpen={isTambahOpen}
                onClose={() => setIsTambahOpen(false)}
                title="Tambah Pesanan Anggota"
                subtitle={`${po.judul} · ${po.noPo}`}
                icon={<UserPlus size={20} />}
                className="max-w-[650px]"
            >
                {isTambahOpen && (
                    <FormPesananKasir
                        po={po}
                        daftarPesanan={daftarPesanan}
                        daftarPelanggan={daftarPelanggan}
                        onSuccess={() => setIsTambahOpen(false)}
                    />
                )}
            </Modal>

            <Modal
                isOpen={!!pesananDipilih}
                onClose={() => setPesananDipilih(null)}
                title={pesananDipilih ? `Pesanan ${pesananDipilih.noPesanan}` : "Pesanan"}
                subtitle={`${po.judul} · ${po.noPo}`}
                icon={<ClipboardList size={20} />}
                className="max-w-[650px]"
            >
                {pesananDipilih && (
                    <FormPesananPreOrder
                        pesanan={pesananDipilih}
                        hargaTerbaru={hargaTerbaru}
                        onSuccess={() => {
                            setPesananDipilih(null);
                            router.refresh();
                        }}
                    />
                )}
            </Modal>
        </div>
    );
}
