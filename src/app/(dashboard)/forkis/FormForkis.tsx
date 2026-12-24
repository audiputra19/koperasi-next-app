'use client';

import { Autocomplete } from "@/src/components/ui/AutoComplete";
import { Button } from "@/src/components/ui/Button";
import { useToast } from "@/src/context/ToastContext";
import { simpanForkis } from "@/src/features/forkis/action";
import { Forkis } from "@/src/types/forkis";
import { Save } from "lucide-react";
import { useRef, useState } from "react";

interface FormForkisProps {
    data: Forkis | null; // null = tambah
    karyawan: { kode: string; nama: string }[]; // yang belum terdaftar
    onSuccess: () => void;
}

const formatInput = (teks: string) => {
    const n = teks.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 9);
    return n ? Number(n).toLocaleString("id-ID") : "";
};

export default function FormForkis({ data, karyawan, onSuccess }: FormForkisProps) {
    const { showToast } = useToast();
    const [dipilih, setDipilih] = useState<{ kode: string; nama: string } | null>(data);
    const [jumlah, setJumlah] = useState(data ? data.jumlah.toLocaleString("id-ID") : "");
    const [proses, setProses] = useState(false);
    const prosesRef = useRef(false);

    const simpan = async () => {
        if (prosesRef.current) return;
        const nilai = Number(jumlah.replace(/\D/g, "")) || 0;
        if (!dipilih) return showToast("Pilih karyawan dulu.", "warning");
        if (nilai <= 0) return showToast("Isi jumlah potongan.", "warning");
        prosesRef.current = true;
        setProses(true);
        try {
            const hasil = await simpanForkis(dipilih.kode, nilai, !data);
            if (hasil.error) {
                showToast(hasil.error, "error");
                return;
            }
            showToast(hasil.success || "Potongan Forkis tersimpan.", "success");
            onSuccess();
        } catch {
            showToast("Gagal terhubung ke server, data belum tersimpan.", "error");
        } finally {
            prosesRef.current = false;
            setProses(false);
        }
    };

    return (
        <div className="flex flex-col gap-4 text-sm">
            <div>
                <label className="mb-1.5 block text-sm font-medium">Karyawan</label>
                {data ? (
                    <input className="input h-11 w-full rounded-xl bg-base-200" value={`${data.nama || "-"} (${data.kode})`} readOnly tabIndex={-1} />
                ) : (
                    <Autocomplete
                        options={karyawan}
                        placeholder="Cari nama / NIK karyawan..."
                        selectedValue={dipilih ? `${dipilih.nama} (${dipilih.kode})` : ""}
                        keepSelected
                        valueKey="kode"
                        labelKey="nama"
                        onSelect={(k) => setDipilih(k)}
                        onClear={() => setDipilih(null)}
                    />
                )}
            </div>
            <div>
                <label className="mb-1.5 block text-sm font-medium">Potongan per bulan</label>
                <div className="relative">
                    <span className="pointer-events-none absolute z-10 left-3.5 top-1/2 -translate-y-1/2 text-sm text-base-content/50">Rp</span>
                    <input
                        inputMode="numeric"
                        value={jumlah}
                        onChange={(e) => setJumlah(formatInput(e.target.value))}
                        onKeyDown={(e) => e.key === "Enter" && simpan()}
                        className="input h-11 w-full rounded-xl pl-10 text-right"
                        placeholder="0"
                    />
                </div>
            </div>
            <div className="sticky -bottom-5 z-20 -mx-5 -mb-5 flex gap-2 border-t border-base-300 bg-base-100 px-5 py-4">
                <Button type="button" variant="primary" className="h-11 flex-1 gap-2 rounded-xl" isLoading={proses} disabled={proses} onClick={simpan}>
                    <Save size={16} /> Simpan
                </Button>
            </div>
        </div>
    );
}
