'use client';

import { NAMA_JENIS_SIMPANAN } from "@/src/components/simpanan/DaftarSimpananTable";
import { namaBulanRutin } from "@/src/components/simpanan/DaftarSimpananRutinTable";
import { Button } from "@/src/components/ui/Button";
import { useToast } from "@/src/context/ToastContext";
import { ubahSimpanan } from "@/src/features/simpanan/action";
import { cn } from "@/src/lib/cn";
import { Simpanan } from "@/src/types/simpanan";
import { Save } from "lucide-react";
import moment from "moment-timezone";
import { useRef, useState } from "react";

interface FormUbahSimpananProps {
    data: Simpanan;
    onSuccess: () => void;
}

const formatInput = (teks: string) => {
    const n = teks.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 10);
    return n ? Number(n).toLocaleString("id-ID") : "";
};

// ubah tanggal, jumlah & keterangan 1 baris (anggota, jenis & tipe tetap; kalau salah, hapus lalu input ulang)
export default function FormUbahSimpanan({ data, onSuccess }: FormUbahSimpananProps) {
    const { showToast } = useToast();
    const [tanggal, setTanggal] = useState(moment(data.tanggal).tz("Asia/Jakarta").format("YYYY-MM-DD"));
    const [jumlah, setJumlah] = useState(data.jumlah.toLocaleString("id-ID"));
    const [keterangan, setKeterangan] = useState(data.keterangan);
    // setoran rutin: hanya nominal, berlaku untuk bulan itu dan seterusnya
    const rutin = data.idRutin ? namaBulanRutin(moment(data.tanggal).tz("Asia/Jakarta").format("YYYY-MM")) : "";
    const [proses, setProses] = useState(false);
    const prosesRef = useRef(false);

    const simpan = async () => {
        if (prosesRef.current) return;
        prosesRef.current = true;
        setProses(true);
        try {
            const hasil = await ubahSimpanan({
                idSimpanan: data.idSimpanan,
                tanggal,
                jumlah: Number(jumlah.replace(/\D/g, "")) || 0,
                keterangan: keterangan.trim(),
            });
            if (hasil.error) {
                showToast(hasil.error, "error");
                return;
            }
            showToast(hasil.success || "Simpanan diubah.", "success");
            onSuccess();
        } catch {
            showToast("Gagal terhubung ke server, perubahan belum tersimpan.", "error");
        } finally {
            prosesRef.current = false;
            setProses(false);
        }
    };

    return (
        <div className="flex flex-col gap-4 text-sm">
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-base-300 bg-base-200/40 p-3">
                <div className="min-w-0">
                    <p className="text-xs text-base-content/60">Anggota</p>
                    <p className="truncate font-semibold">{data.nama || "-"}</p>
                    <p className="text-xs text-base-content/60">ID {data.kdPelanggan}</p>
                </div>
                <div className="min-w-0">
                    <p className="text-xs text-base-content/60">Transaksi</p>
                    <p className="font-semibold">{data.tipe === "tarik" ? "Tarik" : "Setor"} {NAMA_JENIS_SIMPANAN[data.jenis] ?? data.jenis}</p>
                </div>
            </div>
            <div className={cn("grid grid-cols-1 gap-3", !rutin && "sm:grid-cols-2")}>
                {!rutin && <div>
                    <label className="mb-1.5 block text-sm font-medium">Tanggal</label>
                    <input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} className="input h-11 w-full rounded-xl" />
                </div>}
                <div>
                    <label className="mb-1.5 block text-sm font-medium">{rutin ? "Setoran per bulan" : "Jumlah"}</label>
                    <div className="relative">
                        <span className="pointer-events-none absolute z-10 left-3.5 top-1/2 -translate-y-1/2 text-sm text-base-content/50">Rp</span>
                        <input inputMode="numeric" value={jumlah} onChange={(e) => setJumlah(formatInput(e.target.value))} className="input h-11 w-full rounded-xl pl-10 text-right" />
                    </div>
                </div>
            </div>
            {!rutin && <div>
                <label className="mb-1.5 block text-sm font-medium">Keterangan</label>
                <input maxLength={255} value={keterangan} onChange={(e) => setKeterangan(e.target.value)} className="input h-11 w-full rounded-xl" />
            </div>}
            <p className="text-xs text-base-content/50">
                {rutin ? `Berlaku mulai ${rutin} dan bulan-bulan sesudahnya. Bulan sebelumnya tidak berubah.` : "Anggota, jenis, atau setor/tarik yang salah: hapus transaksinya lalu input ulang."}
            </p>

            <div className="sticky -bottom-5 z-20 -mx-5 -mb-5 flex gap-2 border-t border-base-300 bg-base-100 px-5 py-4">
                <Button type="button" variant="primary" className="h-11 flex-1 gap-2 rounded-xl" isLoading={proses} disabled={proses} onClick={simpan}>
                    <Save size={16} /> Simpan Perubahan
                </Button>
            </div>
        </div>
    );
}
