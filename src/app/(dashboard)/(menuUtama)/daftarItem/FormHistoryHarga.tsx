'use client';

import { useToast } from '@/src/context/ToastContext';
import { DaftarItem } from '@/src/types/menu';
import { HistoryHargaItem } from '@/src/types/item';
import { useEffect, useState } from 'react';
import { ItemService } from '@/src/features/menu/item/item.service';

interface FormHistoryHargaProps {
    initialData: DaftarItem | null;
}

export default function FormHistoryHarga({ initialData }: FormHistoryHargaProps) {
    const { showToast } = useToast();
    const [data, setData] = useState<HistoryHargaItem[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    const formatAngka = (value: number) => new Intl.NumberFormat('id-ID').format(value);

    const formatTanggal = (value: string) =>
        new Date(value).toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        });

    useEffect(() => {
        if (!initialData?.kode) return;

        const loadHistory = async () => {
            setIsLoading(true);
            try {
                const res = await ItemService.getHistoryHargaItem(initialData.kode);
                setData(res.data ?? []);
            } catch (error) {
                showToast('Gagal mengambil data history harga', 'error');
            } finally {
                setIsLoading(false);
            }
        };

        loadHistory();
    }, [initialData?.kode]);

    return (
        <div className="flex flex-col gap-4">
            <div className="overflow-x-auto border border-base-300 rounded-lg max-h-[60vh]">
                <table className="table table-sm table-pin-rows w-full">
                    <thead className="bg-base-200">
                        <tr>
                            <th>No. Transaksi</th>
                            <th>Tanggal</th>
                            <th className="text-right">Harga Beli</th>
                            <th className="text-right">Harga Jual</th>
                            <th>Supplier</th>
                        </tr>
                    </thead>
                    <tbody>
                        {isLoading ? (
                            <tr>
                                <td colSpan={5} className="text-center py-6 text-gray-400">
                                    Memuat data...
                                </td>
                            </tr>
                        ) : data.length === 0 ? (
                            <tr>
                                <td colSpan={5} className="text-center py-6 text-gray-400">
                                    Belum ada history harga
                                </td>
                            </tr>
                        ) : (
                            data.map((row, idx) => (
                                <tr key={`${row.no_transaksi}-${idx}`}>
                                    <td>{row.no_transaksi}</td>
                                    <td>{formatTanggal(row.tanggal)}</td>
                                    <td className="text-right">{formatAngka(row.harga_beli)}</td>
                                    <td className="text-right">
                                        {row.harga_jual !== null ? formatAngka(row.harga_jual) : '-'}
                                    </td>
                                    <td>{row.supplier}</td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
