'use client';

import { Button } from '@/src/components/ui/Button';
import { useToast } from '@/src/context/ToastContext';
import { addHargaItem } from '@/src/features/pembelian/action';
import { usePembelianStore } from '@/src/store/usePembelianStore';
import { DaftarItem, MenuState } from '@/src/types/menu';
import { HargaItem } from '@/src/types/pembelian';
import { History, Save, Tag } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useActionState, useEffect, useState } from 'react';

interface FormInputHargaProps {
    onClose: () => void;
    initialData: DaftarItem | null;
    hargaItem: HargaItem[];
}

export default function FormInputHarga({ onClose, initialData, hargaItem }: FormInputHargaProps) {
    const initialState: MenuState = {};
    const [state, formAction, isPending] = useActionState(addHargaItem, initialState);
    const updateHargaBarang = usePembelianStore((state) => state.updateHargaBarang);

    // Set default value dari initialData jika ada
    const [hargaBeli, setHargaBeli] = useState<number | ''>('');
    const [hargaJual, setHargaJual] = useState<number | ''>('');
    const [persenUntung, setPersenUntung] = useState<number | ''>('');
    const { showToast } = useToast();
    const router = useRouter();
    
    useEffect(() => {
        if (state?.success) {
            if (initialData?.kode && hargaJual !== '') {
                updateHargaBarang(initialData.kode, Number(hargaBeli)); 
            }
            showToast(typeof state.success === "string" ? state.success : "Berhasil disimpan.", "success");
            onClose();
            router.refresh(); // harga terbaru dimuat di belakang, popup tidak menunggu
        }
        if (state?.error) {
            showToast(state.error, "error");
        }
    }, [state, onClose, initialData, hargaJual, updateHargaBarang]);

    const handleHargaBeliChange = (raw: string) => {
        if (raw === '') {
            setHargaBeli('');
            return;
        }
        const val = Number(raw);
        setHargaBeli(val);

        if (persenUntung !== '' && persenUntung > 0) {
            const hasilJual = val + (val * persenUntung) / 100;
            setHargaJual(Math.round(hasilJual));
        } else {
            setHargaJual(val);
        }
    };

    const handlePersenChange = (raw: string) => {
        if (raw === '') {
            setPersenUntung('');
            if (hargaBeli !== '') {
                setHargaJual(hargaBeli);
            }
            return;
        }
        const persen = Number(raw);
        setPersenUntung(persen);

        if (hargaBeli !== '' && hargaBeli > 0) {
            const hasilJual = hargaBeli + (hargaBeli * persen) / 100;
            setHargaJual(Math.round(hasilJual));
        }
    };

    const handleHargaJualChange = (raw: string) => {
        if (raw === '') {
            setHargaJual('');
            return;
        }
        const jual = Number(raw);
        setHargaJual(jual);

        if (hargaBeli !== '' && hargaBeli > 0) {
            const hasilPersen = ((jual - hargaBeli) / hargaBeli) * 100;
            setPersenUntung(Math.round(hasilPersen));
        }
    };

    // Helper formatter mata uang Rupiah
    const formatRupiah = (nominal: number) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            maximumFractionDigits: 0
        }).format(nominal);
    };

    return (
        <div className="space-y-5">
            {initialData && (
                <div className="flex items-center gap-3 rounded-xl bg-base-200 p-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-primary to-blue-400 text-primary-content">
                        <Tag size={20} />
                    </span>
                    <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold">{initialData.nama}</div>
                        <div className="truncate font-mono text-[11px] text-base-content/50">{initialData.barcode}</div>
                    </div>
                    <div className="shrink-0 text-right text-[11px] text-base-content/60">
                        <div className="whitespace-nowrap">Beli <b className="text-base-content">{formatRupiah(Number(initialData.hargaBeli || 0))}</b></div>
                        <div className="whitespace-nowrap">Jual <b className="text-base-content">{formatRupiah(Number(initialData.hargaJual || 0))}</b></div>
                    </div>
                </div>
            )}

            {/* FORM INPUT HARGA BARU */}
            <form action={formAction} className="space-y-3 rounded-xl border border-base-300 bg-base-200/40 p-3.5">
                <input type="hidden" name="kdItem" defaultValue={initialData?.kode} />
                <p className="text-[11px] font-semibold uppercase tracking-wider text-base-content/50">Harga Baru</p>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-base-content/80">Harga Beli</label>
                        <label className="input h-11 w-full rounded-xl bg-base-100">
                            <span className="text-xs font-semibold text-base-content/40">Rp</span>
                            <input
                                type="number"
                                name="hargaBeli"
                                className="grow"
                                placeholder="0"
                                value={hargaBeli}
                                onChange={(e) => handleHargaBeliChange(e.target.value)}
                                required
                            />
                        </label>
                    </div>
                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-base-content/80">Keuntungan</label>
                        <label className="input h-11 w-full rounded-xl bg-base-100">
                            <input
                                type="number"
                                name="persenUntung"
                                className="grow font-semibold text-primary"
                                placeholder="0"
                                value={persenUntung}
                                onChange={(e) => handlePersenChange(e.target.value)}
                            />
                            <span className="text-xs font-semibold text-base-content/40">%</span>
                        </label>
                    </div>
                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-base-content/80">Harga Jual</label>
                        <label className="input h-11 w-full rounded-xl bg-base-100">
                            <span className="text-xs font-semibold text-base-content/40">Rp</span>
                            <input
                                type="number"
                                name="hargaJual"
                                className="grow font-bold"
                                placeholder="0"
                                value={hargaJual}
                                onChange={(e) => handleHargaJualChange(e.target.value)}
                                required
                            />
                        </label>
                    </div>
                </div>

                <div className="flex justify-end gap-2 pt-1">
                    <Button type="button" onClick={onClose} variant="outline" className="h-11 rounded-xl">
                        Batal
                    </Button>
                    <Button type="submit" variant="primary" isLoading={isPending} className="h-11 gap-2 rounded-xl">
                        <Save size={16} /> Simpan Harga
                    </Button>
                </div>
            </form>

            {/* TABEL HISTORY HARGA PEMBELIAN SEBELUMNYA */}
            <div className="border-t border-base-300 pt-4">
                <h3 className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-base-content/60">
                    <History size={14} className="text-primary" /> Histori Harga Pembelian Terakhir
                </h3>
                
                <div className="overflow-x-auto max-h-[220px] rounded-xl border border-base-300">
                    <table className="table table-xs table-pin-rows w-full bg-base-100">
                        <thead>
                            <tr className="bg-base-200 text-[11px] uppercase tracking-wide text-base-content/60">
                                <th className="text-center whitespace-nowrap">No. Transaksi</th>
                                <th className="text-center whitespace-nowrap">Tanggal</th>
                                <th className="text-right whitespace-nowrap">Harga Beli</th>
                                <th className="text-right whitespace-nowrap">Harga Jual</th>
                            </tr>
                        </thead>
                        <tbody>
                            {hargaItem && hargaItem.length > 0 ? (
                                hargaItem.map((history, idx) => (
                                    <tr key={idx} className="hover:bg-primary/5">
                                        <td className="text-center font-semibold text-base-content/70 whitespace-nowrap">
                                            {history.kdItem || "-"}
                                        </td>
                                        <td>
                                            <div className="text-center text-[11px] text-base-content/60 whitespace-nowrap">
                                                {history.tanggal ? new Date(history.tanggal).toLocaleDateString('id-ID') : '-'}
                                            </div>
                                        </td>
                                        <td className="text-right font-bold whitespace-nowrap">
                                            {formatRupiah(Number(history.hargaBeli))}
                                        </td>
                                        <td className="text-right font-bold whitespace-nowrap">
                                            {formatRupiah(Number(history.hargaJual))}
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={4} className="text-center py-6 text-base-content/50">
                                        Belum ada history pembelian untuk barang ini.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}