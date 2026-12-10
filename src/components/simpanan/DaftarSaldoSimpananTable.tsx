'use client';

import DataTable, { TableColumn } from "@/src/components/ui/DataTable";
import { SaldoSimpanan } from "@/src/types/simpanan";
import { History } from "lucide-react";
import moment from "moment-timezone";

type TableSaldo = SaldoSimpanan & Record<string, unknown>;

interface DaftarSaldoSimpananTableProps {
    dataAwal: SaldoSimpanan[];
    onLihat: (saldo: SaldoSimpanan) => void;
    tombolAtas?: React.ReactNode;
}

const angka = (n: number) => Math.round(n).toLocaleString("id-ID");
const tgl = (t: string | null) => (t ? moment(t).tz("Asia/Jakarta").format("DD/MM/YYYY") : "-");

export default function DaftarSaldoSimpananTable({ dataAwal, onLihat, tombolAtas }: DaftarSaldoSimpananTableProps) {
    const columns: TableColumn<TableSaldo>[] = [
        {
            header: 'ACTION',
            className: 'text-center',
            renderCell: (s) => (
                <div className="tooltip" data-tip="Riwayat">
                    <button className="p-1.5 rounded cursor-pointer hover:bg-base-300" onClick={() => onLihat(s)}>
                        <History size={20} />
                    </button>
                </div>
            )
        },
        { header: 'KODE', sortKey: 'kdPelanggan', className: 'text-center', renderCell: (s) => s.kdPelanggan },
        { header: 'NAMA ANGGOTA', sortKey: 'nama', className: 'text-start min-w-[180px]', renderCell: (s) => s.nama || "-" },
        { header: 'POKOK', sortKey: 'pokok', className: 'text-right', renderCell: (s) => angka(s.pokok) },
        { header: 'WAJIB', sortKey: 'wajib', className: 'text-right', renderCell: (s) => angka(s.wajib) },
        { header: 'SUKARELA', sortKey: 'sukarela', className: 'text-right', renderCell: (s) => angka(s.sukarela) },
        { header: 'TOTAL', sortKey: 'total', className: 'text-right font-semibold', renderCell: (s) => angka(s.total) },
        { header: 'TRANSAKSI TERAKHIR', sortKey: 'terakhir', className: 'text-center whitespace-nowrap', renderCell: (s) => tgl(s.terakhir) },
    ];

    return (
        <DataTable<TableSaldo>
            dataAwal={dataAwal as TableSaldo[]}
            columns={columns}
            searchKeys={['kdPelanggan', 'nama']}
            filenameExport="Saldo_Simpanan_Anggota"
            stickyHalaman
            tombolAtas={tombolAtas}
            excelMapping={(s, idx) => ({
                No: idx + 1,
                Kode: s.kdPelanggan,
                Nama: s.nama,
                SimpananPokok: s.pokok,
                SimpananWajib: s.wajib,
                SimpananSukarela: s.sukarela,
                Total: s.total,
                TransaksiTerakhir: tgl(s.terakhir),
            })}
            pdfMapping={(s, idx) => [idx + 1, "", s.kdPelanggan, s.nama, angka(s.pokok), angka(s.wajib), angka(s.sukarela), angka(s.total), tgl(s.terakhir)]}
        />
    );
}
