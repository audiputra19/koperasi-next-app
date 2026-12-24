'use client';

import DataTable, { TableColumn } from "@/src/components/ui/DataTable";
import { useBoleh } from "@/src/context/HakAksesContext";
import { useToast } from "@/src/context/ToastContext";
import { hapusForkis } from "@/src/features/forkis/action";
import { Forkis } from "@/src/types/forkis";
import { SquarePen, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

type TableForkis = Forkis & Record<string, unknown>;

interface DaftarForkisTableProps {
    dataAwal: Forkis[];
    onUbah: (data: Forkis) => void;
    tombolAtas?: React.ReactNode;
}

const angka = (n: number) => n.toLocaleString("id-ID");

export default function DaftarForkisTable({ dataAwal, onUbah, tombolAtas }: DaftarForkisTableProps) {
    const router = useRouter();
    const { showToast, konfirmasi } = useToast();
    const bolehKelola = useBoleh()("forkis.kelola");
    // objek (bukan kode): karyawan yang dihapus lalu ditambahkan lagi tetap tampil setelah data dimuat ulang
    const [dihapus, setDihapus] = useState<Forkis[]>([]);

    const hapus = async (f: Forkis) => {
        const ya = await konfirmasi({
            judul: "Hapus Potongan Forkis",
            pesan: `Potongan Forkis ${f.nama || f.kode} sebesar Rp ${angka(f.jumlah)} per bulan akan dihapus. Slip gaji berikutnya tidak dipotong lagi.`,
            teksYa: "Hapus",
            teksBatal: "Batal",
            bahaya: true,
        });
        if (!ya) return;
        const hasil = await hapusForkis(f.kode);
        if (hasil.error) {
            showToast(hasil.error, "error");
            return;
        }
        setDihapus((lama) => [...lama, f]);
        showToast(hasil.success || "Potongan Forkis dihapus.", "success");
        router.refresh();
    };

    const kolomAksi: TableColumn<TableForkis>[] = bolehKelola ? [{
        header: 'ACTION',
        className: 'text-center',
        renderCell: (f) => (
            <div className="flex justify-center gap-1">
                <div className="tooltip" data-tip="Ubah">
                    <button className="p-1.5 rounded cursor-pointer hover:bg-base-300" onClick={() => onUbah(f)} aria-label={`Ubah ${f.nama}`}>
                        <SquarePen size={20} />
                    </button>
                </div>
                <div className="tooltip" data-tip="Hapus">
                    <button className="p-1.5 rounded cursor-pointer hover:bg-base-300" onClick={() => hapus(f)} aria-label={`Hapus ${f.nama}`}>
                        <Trash2 size={20} />
                    </button>
                </div>
            </div>
        )
    }] : [];

    const columns: TableColumn<TableForkis>[] = [
        ...kolomAksi,
        { header: 'NIK', sortKey: 'kode', className: 'text-center', renderCell: (f) => f.kode },
        {
            header: 'NAMA',
            sortKey: 'nama',
            className: 'text-start min-w-[160px]',
            renderCell: (f) => (
                <>
                    {f.nama || "-"}
                    {f.keluar && <span className="ml-1.5 whitespace-nowrap rounded-full bg-base-200 px-1.5 py-0.5 text-[10px] font-semibold text-base-content/60">Sudah keluar</span>}
                </>
            )
        },
        { header: 'INFAQ/BLN', sortKey: 'jumlah', className: 'text-right font-semibold whitespace-nowrap', renderCell: (f) => angka(f.jumlah) },
    ];

    return (
        <DataTable<TableForkis>
            dataAwal={dataAwal.filter((f) => !dihapus.includes(f)) as TableForkis[]}
            columns={columns}
            searchKeys={['kode', 'nama']}
            filenameExport="Potongan_Forkis"
            stickyHalaman
            tombolAtas={tombolAtas}
            excelMapping={(f, idx) => ({ No: idx + 1, NIK: f.kode, Nama: f.nama, Infaq: f.jumlah, Keterangan: f.keluar ? "Sudah keluar" : "" })}
            pdfMapping={(f, idx) => [idx + 1, ...(bolehKelola ? [""] : []), f.kode, f.nama, angka(f.jumlah)]}
        />
    );
}
