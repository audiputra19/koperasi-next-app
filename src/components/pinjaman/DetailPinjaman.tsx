'use client';

import { Button } from "@/src/components/ui/Button";
import { useToast } from "@/src/context/ToastContext";
import { ubahStatusPinjaman } from "@/src/features/pinjaman/action";
import { formatRupiah } from "@/src/features/pinjaman/simulasi";
import { cn } from "@/src/lib/cn";
import { Pinjaman } from "@/src/types/pinjaman";
import { CheckCircle2, Printer, SquarePen } from "lucide-react";
import moment from "moment-timezone";
import Link from "next/link";
import { useRef, useState } from "react";
import { labelStatusPinjaman, warnaStatusPinjaman } from "./DaftarPinjamanTable";
import TabelSimulasi from "./TabelSimulasi";
import TandaTangan from "./TandaTangan";

interface DetailPinjamanProps {
    pinjaman: Pinjaman;
    isPetugas: boolean;
    milikSaya: boolean;
    onSuccess: () => void;
    onEdit: (pinjaman: Pinjaman) => void; // pemohon mengubah pengajuannya selama menunggu
}

const formatWaktu = (t: string) => moment(t).tz("Asia/Jakarta").format("DD/MM/YYYY HH:mm");

export default function DetailPinjaman({ pinjaman: p, isPetugas, milikSaya, onSuccess, onEdit }: DetailPinjamanProps) {
    const { showToast, konfirmasi } = useToast();
    const [catatan, setCatatan] = useState("");
    const [proses, setProses] = useState<"setujui" | "tolak" | "batal" | null>(null);
    const prosesRef = useRef(false);
    const [ttdPenyetuju, setTtdPenyetuju] = useState("");
    const menunggu = p.status === "menunggu";

    const jalankan = async (aksi: "setujui" | "tolak" | "batal") => {
        if (prosesRef.current) return;
        if (aksi === "setujui" && !ttdPenyetuju) {
            showToast("Tanda tangan penyetuju wajib diisi.", "error");
            return;
        }

        const teks = {
            setujui: { judul: "Setujui Pengajuan", pesan: `Pengajuan ${p.noPinjaman} atas nama ${p.nama} sebesar ${formatRupiah(p.jumlah)} akan disetujui.`, ya: "Setujui", bahaya: false },
            tolak: { judul: "Tolak Pengajuan", pesan: `Pengajuan ${p.noPinjaman} atas nama ${p.nama} akan ditolak.`, ya: "Tolak", bahaya: true },
            batal: { judul: "Batalkan Pengajuan", pesan: `Pengajuan ${p.noPinjaman} akan dibatalkan.`, ya: "Batalkan", bahaya: true },
        }[aksi];
        if (!(await konfirmasi({ judul: teks.judul, pesan: teks.pesan, teksYa: teks.ya, teksBatal: "Kembali", bahaya: teks.bahaya }))) return;

        prosesRef.current = true;
        setProses(aksi);
        try {
            const result = await ubahStatusPinjaman(p.idPinjaman, aksi, catatan, ttdPenyetuju);
            if (result.error) {
                showToast(result.error, "error");
                return;
            }
            showToast(result.success || "Berhasil.", "success");
            onSuccess();
        } catch {
            showToast("Gagal terhubung ke server, status belum berubah.", "error");
        } finally {
            prosesRef.current = false;
            setProses(null);
        }
    };

    const baris = (label: string, isi: React.ReactNode) => (
        <div className="flex justify-between gap-3">
            <span className="shrink-0 text-base-content/60">{label}</span>
            <span className="min-w-0 text-right font-semibold break-words">{isi}</span>
        </div>
    );

    return (
        <div className="flex flex-col gap-4 text-sm">
            {/* pemohon + status */}
            <div className="flex items-center gap-3 rounded-xl border border-base-300 bg-base-200/40 p-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                    {String(p.nama ?? "?").charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{p.nama}</p>
                    <p className="truncate text-xs text-base-content/50">ID {p.kdPelanggan} · {formatWaktu(p.tanggal)}</p>
                </div>
                <span className={cn("badge badge-sm shrink-0 whitespace-nowrap", warnaStatusPinjaman[p.status])}>
                    {labelStatusPinjaman[p.status] ?? p.status}
                </span>
            </div>

            <div className="space-y-1.5 rounded-xl border border-base-300 p-3 text-xs">
                {baris("Status Karyawan", p.statusKaryawan || "-")}
                {baris("Divisi", p.divisi || "-")}
                {baris("Tahun Masuk Kerja", p.tahunMasuk || "-")}
                {p.keterangan && baris("Keterangan", p.keterangan)}
                {!menunggu && p.userProses && baris(p.status === "batal" ? "Dibatalkan" : "Diproses", `${p.userProses}${p.tanggalProses ? ` · ${formatWaktu(p.tanggalProses)}` : ""}`)}
                {p.catatanProses && baris("Catatan", p.catatanProses)}
                {p.tanggalUbah && baris("Terakhir diubah", formatWaktu(p.tanggalUbah))}
            </div>

            <TabelSimulasi jenis={p.jenis} jumlah={p.jumlah} lamaAngsuran={p.lamaAngsuran} bungaPersen={p.bungaPersen} />

            {menunggu && isPetugas && (
                <TandaTangan label="Tanda Tangan Penyetuju (untuk Setujui)" onChange={setTtdPenyetuju} disabled={!!proses} />
            )}

            {menunggu && isPetugas && (
                <div>
                    <label className="mb-1.5 block text-sm font-medium text-base-content/80">Catatan <span className="font-normal text-base-content/50">(opsional)</span></label>
                    <input
                        className="input h-11 w-full rounded-xl"
                        value={catatan}
                        onChange={(e) => setCatatan(e.target.value)}
                        placeholder="Mis. alasan ditolak"
                        maxLength={255}
                        disabled={!!proses}
                    />
                </div>
            )}

            {/* tombol menempel di bawah popup */}
            <div className="sticky -bottom-5 -mx-5 -mb-5 flex flex-wrap gap-2 border-t border-base-300 bg-base-100 px-5 py-4">
                <Link
                    href={`/cetakPinjaman?id=${p.idPinjaman}`}
                    className={cn("btn h-11 flex-1 gap-2 rounded-xl border-base-300 bg-transparent font-bold shadow-none", menunggu && (isPetugas || milikSaya) && "max-sm:basis-full", menunggu && isPetugas && milikSaya && "sm:basis-full")}
                >
                    <Printer size={16} /> Cetak Formulir
                </Link>
                {menunggu && milikSaya && (
                    <Button
                        type="button"
                        variant="outline"
                        className="h-11 flex-1 gap-2 rounded-xl"
                        disabled={!!proses}
                        onClick={() => onEdit(p)}
                    >
                        <SquarePen size={16} /> Edit
                    </Button>
                )}
                {menunggu && isPetugas && (
                    <>
                        <Button
                            type="button"
                            variant="outline"
                            className="h-11 flex-1 rounded-xl text-error hover:bg-error/10"
                            isLoading={proses === "tolak"}
                            disabled={!!proses}
                            onClick={() => jalankan("tolak")}
                        >
                            Tolak
                        </Button>
                        <Button
                            type="button"
                            variant="primary"
                            className="h-11 flex-1 gap-2 rounded-xl"
                            isLoading={proses === "setujui"}
                            disabled={!!proses}
                            onClick={() => jalankan("setujui")}
                        >
                            <CheckCircle2 size={16} /> Setujui
                        </Button>
                    </>
                )}
                {menunggu && !isPetugas && milikSaya && (
                    <Button
                        type="button"
                        variant="outline"
                        className="h-11 flex-1 rounded-xl text-error hover:bg-error/10"
                        isLoading={proses === "batal"}
                        disabled={!!proses}
                        onClick={() => jalankan("batal")}
                    >
                        Batalkan
                    </Button>
                )}
            </div>
        </div>
    );
}
