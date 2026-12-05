'use client';

import { Button } from '@/src/components/ui/Button';
import { useToast } from '@/src/context/ToastContext';
import { usePengaturanKlien } from '@/src/context/HakAksesContext';
import { addItem, editItem } from '@/src/features/menu/item/action';
import { DaftarItem, MenuState } from '@/src/types/menu';
import { Save } from 'lucide-react';
import { useActionState, useEffect, useState } from 'react';

interface FormItemProps {
    onClose: () => void;
    initialData: DaftarItem | null;
}

export default function FormItem({ onClose, initialData }: FormItemProps) {
    const isEditMode = !!initialData;
    const actionToUse = isEditMode ? editItem : addItem;
    const initialState: MenuState = {};
    const [state, formAction, isPending] = useActionState(actionToUse, initialState);
    // pilihan satuan dari Pengaturan → Aturan Transaksi (+ satuan item ini kalau sudah tidak ada di daftar)
    const { daftarSatuan } = usePengaturanKlien();
    const pilihanSatuan = initialData?.satuan && !daftarSatuan.includes(initialData.satuan) ? [...daftarSatuan, initialData.satuan] : daftarSatuan;

    // Ganti number -> number | '' supaya bisa kosong (bukan default 0)
    const [hargaBeli, setHargaBeli] = useState<number | ''>(
        initialData?.hargaBeli ? Number(initialData.hargaBeli) : ''
    );
    const [hargaJual, setHargaJual] = useState<number | ''>(
        initialData?.hargaJual ? Number(initialData.hargaJual) : ''
    );

    const hitungPersenAwal = (): number | '' => {
        const beli = Number(initialData?.hargaBeli) || 0;
        const jual = Number(initialData?.hargaJual) || 0;
        if (beli > 0 && jual > 0) {
            return Math.round(((jual - beli) / beli) * 100);
        }
        return ''; // kosong kalau belum ada data
    };
    const [persenUntung, setPersenUntung] = useState<number | ''>(hitungPersenAwal());
    const { showToast } = useToast();

    useEffect(() => {
        if (state?.success) {
            showToast(typeof state.success === "string" ? state.success : "Berhasil disimpan.", "success");
            onClose();
        }
        if (state?.error) {
            showToast(state.error, "error");
        }
    }, [state]);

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

    return (
        <form action={formAction} className="space-y-5">
            {isEditMode && (
                <input type="hidden" name="id_item" defaultValue={initialData.kode} />
            )}

            {/* Informasi barang */}
            <div className="space-y-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-base-content/50">Informasi Barang</p>
                <div>
                    <label className="mb-1.5 block text-sm font-medium text-base-content/80">Nama Barang</label>
                    <input
                        type="text"
                        name="nama"
                        className="input h-11 w-full rounded-xl"
                        placeholder="Masukan nama barang..."
                        defaultValue={initialData?.nama}
                        required
                    />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-base-content/80">Barcode</label>
                        <input
                            type="text"
                            name="barcode"
                            className="input h-11 w-full rounded-xl font-mono"
                            placeholder="Masukan barcode..."
                            defaultValue={initialData?.barcode}
                        />
                    </div>
                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-base-content/80">Jenis</label>
                        <input
                            type="text"
                            name="jenis"
                            className="input h-11 w-full rounded-xl"
                            placeholder="Kategori/Jenis..."
                            defaultValue={initialData?.jenis}
                            required
                        />
                    </div>
                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-base-content/80">Satuan</label>
                        <select
                            name="satuan"
                            className="select h-11 w-full rounded-xl"
                            defaultValue={initialData?.satuan ?? (pilihanSatuan.includes('pcs') ? 'pcs' : pilihanSatuan[0])}
                            required
                        >
                            {pilihanSatuan.map((satuan) => (
                                <option key={satuan} value={satuan} className="capitalize">{satuan.charAt(0).toUpperCase() + satuan.slice(1)}</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-base-content/80">Rak</label>
                        <input
                            type="text"
                            name="rak"
                            className="input h-11 w-full rounded-xl"
                            placeholder="Lokasi rak..."
                            defaultValue={initialData?.rak}
                            required
                        />
                    </div>
                </div>
            </div>

            {/* Harga: beli, keuntungan (%), jual saling menghitung */}
            <div className="space-y-3 rounded-xl border border-base-300 bg-base-200/40 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-base-content/50">Harga</p>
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
                <p className="text-[11px] text-base-content/50">Isi keuntungan (%) untuk menghitung harga jual otomatis.</p>
            </div>

            {/* Stok & status */}
            <div className="space-y-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-base-content/50">Stok & Status</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-base-content/80">Stok Minimal</label>
                        <input
                            type="number"
                            name="stokMinimal"
                            className="input h-11 w-full rounded-xl"
                            placeholder="0"
                            defaultValue={initialData?.stokMinimal}
                            required
                        />
                    </div>
                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-base-content/80">Status</label>
                        <select
                            name="status"
                            className="select h-11 w-full rounded-xl"
                            defaultValue={initialData?.status ?? 1}
                            required
                        >
                            <option value={1}>Aktif</option>
                            <option value={0}>Non-Aktif</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* tombol menempel di bawah popup */}
            <div className="sticky -bottom-5 -mx-5 -mb-5 flex justify-end gap-2 border-t border-base-300 bg-base-100 px-5 py-4">
                <Button type="button" onClick={onClose} variant="outline" className="h-11 rounded-xl">
                    Batal
                </Button>
                <Button type="submit" variant="primary" isLoading={isPending} className="h-11 gap-2 rounded-xl">
                    <Save size={16} /> {isEditMode ? "Simpan Perubahan" : "Simpan Barang"}
                </Button>
            </div>
        </form>
    );
}
