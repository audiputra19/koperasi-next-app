'use client';

import { Autocomplete } from "@/src/components/ui/AutoComplete";
import { PesananPreOrder, PreOrder } from "@/src/types/belanja";
import { DaftarPelanggan } from "@/src/types/menu";
import { UserSearch } from "lucide-react";
import { useMemo, useState } from "react";
import KartuPreOrder from "./KartuPreOrder";

interface FormPesananKasirProps {
    po: PreOrder;
    daftarPesanan: PesananPreOrder[];
    daftarPelanggan: DaftarPelanggan[];
    onSuccess: () => void;
}

// kasir/admin menginput pesanan atas nama anggota (mis. anggota tidak membawa HP)
export default function FormPesananKasir({ po, daftarPesanan, daftarPelanggan, onSuccess }: FormPesananKasirProps) {
    const [pelanggan, setPelanggan] = useState<DaftarPelanggan | null>(null);

    const opsiPelanggan = useMemo(
        () => daftarPelanggan.map((p) => ({ ...p, label: `${p.nama}${p.sumber === "umum" ? " (umum)" : ""}` })),
        [daftarPelanggan]
    );

    // pesanan anggota ini yang sudah ada: diubah, bukan dibuat dobel
    const milikPelanggan = pelanggan
        ? daftarPesanan.filter((p) => String(p.kdPelanggan) === String(pelanggan.kode) && p.sumber === pelanggan.sumber)
        : [];
    const pesananAktif = milikPelanggan.find((p) => p.status === "menunggu") ?? null;
    const sudahDiambil: Record<string, number> = {};
    milikPelanggan
        .filter((p) => p.status === "selesai")
        .forEach((p) => p.items.forEach((d) => {
            sudahDiambil[d.kodeItem] = (sudahDiambil[d.kodeItem] ?? 0) + d.jumlah;
        }));

    return (
        <div className="flex flex-col gap-4 text-sm">
            <div>
                <label className="mb-1.5 block text-sm font-medium text-base-content/80">Anggota</label>
                <Autocomplete
                    options={opsiPelanggan}
                    placeholder="Cari nama / kode anggota..."
                    selectedValue={pelanggan ? `${pelanggan.nama}` : ""}
                    keepSelected
                    valueKey="kode"
                    labelKey="label"
                    onSelect={(p) => setPelanggan(p)}
                    onClear={() => setPelanggan(null)}
                />
            </div>

            {pelanggan ? (
                <KartuPreOrder
                    key={`${pelanggan.sumber}-${pelanggan.kode}`}
                    po={po}
                    pesananAktif={pesananAktif}
                    sudahDiambil={sudahDiambil}
                    pelanggan={{ kode: String(pelanggan.kode), nama: pelanggan.nama, sumber: pelanggan.sumber }}
                    onSuccess={onSuccess}
                />
            ) : (
                <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-base-300 px-4 py-8 text-center text-base-content/50">
                    <UserSearch size={30} />
                    <p className="text-xs">Pilih anggota terlebih dahulu. Kalau anggota sudah punya pesanan di pre order ini, isinya akan tampil untuk diubah.</p>
                </div>
            )}
        </div>
    );
}
