'use client';

import DataTable, { TableColumn } from "@/src/components/ui/DataTable";
import { useBoleh } from "@/src/context/HakAksesContext";
import { useToast } from "@/src/context/ToastContext";
import { hapusSimpanan } from "@/src/features/simpanan/action";
import { cn } from "@/src/lib/cn";
import { JenisSimpanan, Simpanan } from "@/src/types/simpanan";
import { SquarePen, Trash2 } from "lucide-react";
import moment from "moment-timezone";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

type TableSimpanan = Simpanan & Record<string, unknown>;

export const NAMA_JENIS_SIMPANAN: Record<JenisSimpanan, string> = { pokok: "Pokok", wajib: "Wajib", sukarela: "Sukarela" };

interface DaftarSimpananTableProps {
    dataAwal: Simpanan[];
    tglDari: string;
    tglSampai: string;
    onUbah: (data: Simpanan) => void;
    tombolAtas?: React.ReactNode;
}

const waktu = (t: string) => moment(t).tz("Asia/Jakarta").format("DD/MM/YYYY HH:mm");

export default function DaftarSimpananTable({ dataAwal, tglDari, tglSampai, onUbah, tombolAtas }: DaftarSimpananTableProps) {
    const router = useRouter();
    const pathname = usePathname();
    const { showToast, konfirmasi } = useToast();
    const bolehKelola = useBoleh()("simpanan.kelola");
    const [idDihapus, setIdDihapus] = useState<number[]>([]);
    const [inputDari, setInputDari] = useState(tglDari);
    const [inputSampai, setInputSampai] = useState(tglSampai);

    const terapkanFilter = (dari: string, sampai: string) => {
        if (!dari || !sampai) return;
        router.push(`${pathname}?tab=riwayat&dari=${dari}&sampai=${sampai}`);
    };

    const hapus = async (s: Simpanan) => {
        const ya = await konfirmasi({
            judul: "Hapus Simpanan",
            pesan: s.idRutin ? `Setoran rutin ${NAMA_JENIS_SIMPANAN[s.jenis]} ${s.nama || s.kdPelanggan} dihapus mulai bulan ${moment(s.tanggal).tz("Asia/Jakarta").format("MM/YYYY")} dan bulan-bulan sesudahnya.` : `${s.tipe === "tarik" ? "Penarikan" : "Setoran"} ${NAMA_JENIS_SIMPANAN[s.jenis]} ${s.nama || s.kdPelanggan} sebesar Rp ${s.jumlah.toLocaleString("id-ID")} (${s.noSimpanan}) akan dihapus.`,
            teksYa: "Hapus",
            teksBatal: "Batal",
            bahaya: true,
        });
        if (!ya) return;
        const hasil = await hapusSimpanan(s.idSimpanan);
        if (hasil.error) {
            showToast(hasil.error, "error");
            return;
        }
        setIdDihapus((lama) => [...lama, s.idSimpanan]);
        showToast(hasil.success || "Simpanan dihapus.", "success");
        router.refresh();
    };

    const kolomAksi: TableColumn<TableSimpanan>[] = bolehKelola ? [{
        header: 'ACTION',
        className: 'text-center',
        renderCell: (s) => (
            <div className="flex justify-center gap-1">
                <div className="tooltip" data-tip="Ubah">
                    <button className="p-1.5 rounded cursor-pointer hover:bg-base-300" onClick={() => onUbah(s)}>
                        <SquarePen size={20} />
                    </button>
                </div>
                <div className="tooltip" data-tip="Hapus">
                    <button className="p-1.5 rounded cursor-pointer hover:bg-base-300" onClick={() => hapus(s)}>
                        <Trash2 size={20} />
                    </button>
                </div>
            </div>
        )
    }] : [];

    const columns: TableColumn<TableSimpanan>[] = [
        ...kolomAksi,
        { header: 'NO. SIMPANAN', sortKey: 'noSimpanan', className: 'text-center whitespace-nowrap', renderCell: (s) => s.noSimpanan },
        { header: 'TANGGAL', sortKey: 'tanggal', className: 'text-center whitespace-nowrap', renderCell: (s) => waktu(s.tanggal) },
        { header: 'KODE', sortKey: 'kdPelanggan', className: 'text-center', renderCell: (s) => s.kdPelanggan },
        { header: 'NAMA ANGGOTA', sortKey: 'nama', className: 'text-start min-w-[160px]', renderCell: (s) => s.nama || "-" },
        { header: 'JENIS', sortKey: 'jenis', className: 'text-center', renderCell: (s) => NAMA_JENIS_SIMPANAN[s.jenis] ?? s.jenis },
        {
            header: 'TIPE',
            sortKey: 'tipe',
            className: 'text-center',
            renderCell: (s) => (
                <span className={cn("badge badge-sm badge-soft", s.tipe === "tarik" ? "badge-error" : "badge-primary")}>
                    {s.tipe === "tarik" ? "Tarik" : "Setor"}
                </span>
            )
        },
        {
            header: 'JUMLAH',
            sortKey: 'jumlah',
            className: 'text-right whitespace-nowrap',
            renderCell: (s) => (s.tipe === "tarik" ? "-" : "") + s.jumlah.toLocaleString("id-ID")
        },
        { header: 'KETERANGAN', sortKey: 'keterangan', className: 'text-start min-w-[180px]', renderCell: (s) => s.keterangan || "-" },
        { header: 'USER', sortKey: 'userBuat', className: 'text-center min-w-[120px]', renderCell: (s) => s.userUbah ?? s.userBuat ?? "-" },
    ];

    const data = dataAwal.filter((s) => !idDihapus.includes(s.idSimpanan));

    return (
        <DataTable<TableSimpanan>
            dataAwal={data as TableSimpanan[]}
            columns={columns}
            searchKeys={['noSimpanan', 'kdPelanggan', 'nama', 'keterangan']}
            filenameExport="Riwayat_Simpanan"
            stickyHalaman
            tombolAtas={tombolAtas}
            toolbarExtra={
                <div className="flex flex-wrap items-center gap-2 text-xs max-sm:w-full">
                    <span className="max-sm:w-full">Periode</span>
                    <input
                        type="date"
                        className="input input-sm bg-base-200 border-0 sm:flex-1 md:min-w-[130px]"
                        value={inputDari}
                        max={inputSampai || undefined}
                        onChange={(e) => {
                            setInputDari(e.target.value);
                            terapkanFilter(e.target.value, inputSampai);
                        }}
                    />
                    <span>s/d</span>
                    <input
                        type="date"
                        className="input input-sm bg-base-200 border-0 sm:flex-1 md:min-w-[130px]"
                        value={inputSampai}
                        min={inputDari || undefined}
                        onChange={(e) => {
                            setInputSampai(e.target.value);
                            terapkanFilter(inputDari, e.target.value);
                        }}
                    />
                </div>
            }
            excelMapping={(s, idx) => ({
                No: idx + 1,
                NoSimpanan: s.noSimpanan,
                Tanggal: waktu(s.tanggal),
                Kode: s.kdPelanggan,
                Nama: s.nama,
                Jenis: NAMA_JENIS_SIMPANAN[s.jenis] ?? s.jenis,
                Tipe: s.tipe === "tarik" ? "Tarik" : "Setor",
                Jumlah: s.tipe === "tarik" ? -s.jumlah : s.jumlah,
                Keterangan: s.keterangan,
                User: s.userUbah ?? s.userBuat ?? "",
            })}
            pdfMapping={(s, idx) => [
                idx + 1,
                ...(bolehKelola ? [""] : []),
                s.noSimpanan,
                waktu(s.tanggal),
                s.kdPelanggan,
                s.nama,
                NAMA_JENIS_SIMPANAN[s.jenis] ?? s.jenis,
                s.tipe === "tarik" ? "Tarik" : "Setor",
                (s.tipe === "tarik" ? "-" : "") + s.jumlah.toLocaleString("id-ID"),
                s.keterangan || "-",
                s.userUbah ?? s.userBuat ?? "-",
            ]}
        />
    );
}
