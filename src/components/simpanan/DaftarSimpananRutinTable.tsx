'use client';

import DataTable, { TableColumn } from "@/src/components/ui/DataTable";
import { NAMA_JENIS_SIMPANAN } from "@/src/components/simpanan/DaftarSimpananTable";
import { useBoleh } from "@/src/context/HakAksesContext";
import { useToast } from "@/src/context/ToastContext";
import { namaBulanAngsuran } from "@/src/features/pinjaman/simulasi";
import { hapusSimpanan } from "@/src/features/simpanan/action";
import { cn } from "@/src/lib/cn";
import { Simpanan, SimpananRutin } from "@/src/types/simpanan";
import { ChevronLeft, ChevronRight, SquarePen, Trash2 } from "lucide-react";
import moment from "moment-timezone";
import { useRouter } from "next/navigation";
import { useState } from "react";

type TableRutin = SimpananRutin & Record<string, unknown>;

interface DaftarSimpananRutinTableProps {
    dataAwal: SimpananRutin[];
    bulan: string; // YYYY-MM
    onUbah: (data: Simpanan) => void;
    tombolAtas?: React.ReactNode;
}

const angka = (n: number) => Math.round(n).toLocaleString("id-ID");
export const namaBulanRutin = (bulan: string) => namaBulanAngsuran(moment.tz(bulan, "YYYY-MM", "Asia/Jakarta"), 1);

// daftar setoran rutin 1 bulan; bulan depan terisi otomatis dari bulan ini
export default function DaftarSimpananRutinTable({ dataAwal, bulan, onUbah, tombolAtas }: DaftarSimpananRutinTableProps) {
    const router = useRouter();
    const { showToast, konfirmasi } = useToast();
    const bolehKelola = useBoleh()("simpanan.kelola");
    const [idDihapus, setIdDihapus] = useState<number[]>([]);

    const kini = moment().tz("Asia/Jakarta");
    const geser = (n: number) => moment.tz(bulan, "YYYY-MM", "Asia/Jakarta").add(n, "month").format("YYYY-MM");
    const bulanTerakhir = kini.clone().startOf("month").add(1, "month").format("YYYY-MM");
    const pindah = (tujuan: string) => router.push(`/simpanan?tab=rutin&bulan=${tujuan}`);
    const status = (s: SimpananRutin) => (moment(s.tanggal).isAfter(kini.clone().endOf("day")) ? "Belum masuk" : "Sudah masuk");

    const hapus = async (s: SimpananRutin) => {
        const ya = await konfirmasi({
            judul: "Hapus Setoran Rutin",
            pesan: `Setoran rutin ${NAMA_JENIS_SIMPANAN[s.jenis]} ${s.nama || s.kdPelanggan} dihapus mulai ${namaBulanRutin(bulan)} dan bulan-bulan sesudahnya. Bulan sebelumnya tetap ada.`,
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
        showToast(hasil.success || "Setoran rutin dihapus.", "success");
        router.refresh();
    };

    const kolomAksi: TableColumn<TableRutin>[] = bolehKelola ? [{
        header: 'ACTION',
        className: 'text-center',
        renderCell: (s) => (
            <div className="flex justify-center gap-1">
                <div className="tooltip" data-tip="Ubah nominal">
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

    const columns: TableColumn<TableRutin>[] = [
        ...kolomAksi,
        { header: 'KODE', sortKey: 'kdPelanggan', className: 'text-center', renderCell: (s) => s.kdPelanggan },
        { header: 'NAMA ANGGOTA', sortKey: 'nama', className: 'text-start min-w-[160px]', renderCell: (s) => s.nama || "-" },
        { header: 'JENIS', sortKey: 'jenis', className: 'text-center', renderCell: (s) => NAMA_JENIS_SIMPANAN[s.jenis] ?? s.jenis },
        { header: 'SETORAN BULAN INI', sortKey: 'jumlah', className: 'text-right font-semibold whitespace-nowrap', renderCell: (s) => angka(s.jumlah) },
        { header: 'RUTIN SEJAK', sortKey: 'rutinMulai', className: 'text-center whitespace-nowrap', renderCell: (s) => namaBulanRutin(s.rutinMulai) },
        {
            header: 'STATUS',
            className: 'text-center',
            renderCell: (s) => (
                <span className={cn("badge badge-sm badge-soft whitespace-nowrap", status(s) === "Sudah masuk" && "badge-primary")}>{status(s)}</span>
            )
        },
    ];

    const data = dataAwal.filter((s) => !idDihapus.includes(s.idSimpanan));
    const total = data.reduce((n, s) => n + s.jumlah, 0);

    return (
        <DataTable<TableRutin>
            dataAwal={data as TableRutin[]}
            columns={columns}
            searchKeys={['kdPelanggan', 'nama']}
            filenameExport={`Setoran_Rutin_${bulan}`}
            stickyHalaman
            tombolAtas={tombolAtas}
            toolbarExtra={
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 max-sm:w-full max-sm:justify-between">
                    <span className="whitespace-nowrap text-xs text-base-content/60">Total <b className="text-base-content">Rp {angka(total)}</b></span>
                    <div className="flex h-8 items-center rounded-lg bg-base-200 text-xs font-semibold">
                        <button type="button" aria-label="Bulan sebelumnya" className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg hover:bg-base-300" onClick={() => pindah(geser(-1))}>
                            <ChevronLeft size={16} />
                        </button>
                        <span className="min-w-[104px] whitespace-nowrap text-center">{namaBulanRutin(bulan)}</span>
                        <button type="button" aria-label="Bulan berikutnya" disabled={bulan >= bulanTerakhir} className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg hover:bg-base-300 disabled:pointer-events-none disabled:opacity-30" onClick={() => pindah(geser(1))}>
                            <ChevronRight size={16} />
                        </button>
                    </div>
                </div>
            }
            excelMapping={(s, idx) => ({
                No: idx + 1,
                Bulan: namaBulanRutin(bulan),
                Kode: s.kdPelanggan,
                Nama: s.nama,
                Jenis: NAMA_JENIS_SIMPANAN[s.jenis] ?? s.jenis,
                Setoran: s.jumlah,
                RutinSejak: namaBulanRutin(s.rutinMulai),
                Status: status(s),
            })}
            pdfMapping={(s, idx) => [
                idx + 1, ...(bolehKelola ? [""] : []), s.kdPelanggan, s.nama, NAMA_JENIS_SIMPANAN[s.jenis] ?? s.jenis,
                angka(s.jumlah), namaBulanRutin(s.rutinMulai), status(s),
            ]}
        />
    );
}
