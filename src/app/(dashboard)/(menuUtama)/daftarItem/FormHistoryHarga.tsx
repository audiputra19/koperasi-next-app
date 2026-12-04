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
            <div className="max-h-[60vh] overflow-x-auto rounded-xl border border-base-300">
                <table className="table table-sm table-pin-rows w-full">
                    <thead>
                        <tr className="bg-base-200 text-[11px] uppercase tracking-wide text-base-content/60">
                            <th className="whitespace-nowrap bg-base-200">Tanggal</th>
                            <th className="whitespace-nowrap bg-base-200 text-right">Harga Beli</th>
                            <th className="whitespace-nowrap bg-base-200 text-right">Harga Jual</th>
                            <th className="whitespace-nowrap bg-base-200">Supplier</th>
                        </tr>
                    </thead>
                    <tbody>
                        {isLoading ? (
<tr>
                                <td colSpan={4} className="py-10 text-center text-sm text-base-content/50">
                                    <span className="loading loading-spinner loading-sm" />
                                </td>
                            </tr>
                        ) : data.length === 0 ? (
<tr>
                                <td colSpan={4} className="py-10 text-center text-sm text-base-content/50">
                                    Belum ada history harga
                                </td>
                            </tr>
                        ) : (
                            data.map((row, idx) => (
                                <tr key={idx} className="border-base-200 hover:bg-primary/5">
                                    <td className="whitespace-nowrap">{formatTanggal(row.tanggal)}</td>
                                    <td className="text-right">Rp {formatAngka(row.harga_beli)}</td>
                                    <td className="text-right font-semibold">
                                        {row.harga_jual !== null ? `Rp ${formatAngka(row.harga_jual)}` : '-'}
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
