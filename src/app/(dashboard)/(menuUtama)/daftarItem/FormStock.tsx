'use client';

import { Button } from '@/src/components/ui/Button';
import { useToast } from '@/src/context/ToastContext';
import { DaftarItem } from '@/src/types/menu';
import { KartuStokItem } from '@/src/types/item';
import { Search } from 'lucide-react';
import { useState } from 'react';
import { ItemService } from '@/src/features/menu/item/item.service';

interface FormStockProps {
    initialData: DaftarItem | null;
}

const getFirstMonth = () => {
    const d = new Date();
    d.setDate(1);
    return d.toISOString().split('T')[0];
};

const getToday = () => {
    const d = new Date();
    return d.toISOString().split('T')[0];
};

export default function FormStock({ initialData }: FormStockProps) {
    const { showToast } = useToast();
    const [tanggalAwal, setTanggalAwal] = useState(getFirstMonth());
    const [tanggalAkhir, setTanggalAkhir] = useState(getToday());
    const [data, setData] = useState<KartuStokItem[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [hasSearched, setHasSearched] = useState(false);

    const formatAngka = (value: number) => new Intl.NumberFormat('id-ID').format(value);

    const formatTanggal = (value: string) =>
        new Date(value).toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        });

    const handleTampilkan = async () => {
        if (!initialData?.kode) return;

        if (tanggalAwal > tanggalAkhir) {
            showToast('Tanggal awal tidak boleh lebih besar dari tanggal akhir', 'error');
            return;
        }

        setIsLoading(true);
        setHasSearched(true);
        try {
            const res = await ItemService.getStockItem({
                kode: initialData.kode,
                tanggal_awal: tanggalAwal,
                tanggal_akhir: tanggalAkhir,
            });
            setData(res.data ?? []);
        } catch (error) {
            showToast('Gagal mengambil data kartu stok', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex flex-col gap-4">
            {/* filter periode */}
            <div className="flex flex-wrap items-end gap-3 rounded-xl border border-base-300 bg-base-200/40 p-3">
                <div className="min-w-[140px] flex-1 sm:flex-none">
                    <label className="mb-1.5 block text-xs font-medium text-base-content/70">Dari Tanggal</label>
                    <input
                        type="date"
                        className="input h-10 w-full rounded-xl bg-base-100"
                        value={tanggalAwal}
                        onChange={(e) => setTanggalAwal(e.target.value)}
                    />
                </div>
                <div className="min-w-[140px] flex-1 sm:flex-none">
                    <label className="mb-1.5 block text-xs font-medium text-base-content/70">Sampai Tanggal</label>
                    <input
                        type="date"
                        className="input h-10 w-full rounded-xl bg-base-100"
                        value={tanggalAkhir}
                        onChange={(e) => setTanggalAkhir(e.target.value)}
                    />
                </div>
                <Button type="button" variant="primary" onClick={handleTampilkan} isLoading={isLoading} className="h-10 w-full gap-2 rounded-xl sm:w-auto">
                    <Search size={16} /> Tampilkan
                </Button>
            </div>

            <div className="overflow-x-auto rounded-xl border border-base-300">
                <table className="table table-sm w-full">
                    <thead>
                        <tr className="bg-base-200 text-[11px] uppercase tracking-wide text-base-content/60">
                            <th className="whitespace-nowrap">No. Transaksi</th>
                            <th className="whitespace-nowrap">Tanggal</th>
                            <th className="whitespace-nowrap">Keterangan</th>
                            <th className="whitespace-nowrap text-right">Masuk</th>
                            <th className="whitespace-nowrap text-right">Keluar</th>
                            <th className="whitespace-nowrap text-right">Saldo</th>
                            <th className="whitespace-nowrap">Pelanggan</th>
                        </tr>
                    </thead>
                    <tbody>
                        {isLoading ? (
                            <tr>
                                <td colSpan={7} className="py-10 text-center text-sm text-base-content/50">
                                    <span className="loading loading-spinner loading-sm" />
                                </td>
                            </tr>
                        ) : data.length === 0 ? (
                            <tr>
                                <td colSpan={7} className="py-10 text-center text-sm text-base-content/50">
                                    {hasSearched ? 'Tidak ada data pada periode ini' : 'Pilih periode lalu klik Tampilkan'}
                                </td>
                            </tr>
                        ) : (
                            data.map((row, idx) => (
                                <tr key={`${row.no_transaksi}-${idx}`} className="border-base-200 hover:bg-primary/5">
                                    <td className="whitespace-nowrap font-mono text-xs">{row.no_transaksi}</td>
                                    <td className="whitespace-nowrap">{formatTanggal(row.tanggal)}</td>
                                    <td>{row.keterangan}</td>
                                    <td className="text-right font-medium text-primary">
                                        {row.masuk > 0 ? formatAngka(row.masuk) : '-'}
                                    </td>
                                    <td className="text-right font-medium text-error">
                                        {row.keluar > 0 ? formatAngka(row.keluar) : '-'}
                                    </td>
                                    <td className="text-right font-bold">{formatAngka(row.saldo)}</td>
                                    <td>{row.pelanggan}</td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}