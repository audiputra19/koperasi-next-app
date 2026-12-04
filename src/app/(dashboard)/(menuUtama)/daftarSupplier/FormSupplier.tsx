'use client';

import { Button } from '@/src/components/ui/Button';
import { useToast } from '@/src/context/ToastContext';
import { addSupplier, editSupplier } from '@/src/features/menu/supplier/action';
import { DaftarSupplier, MenuState } from '@/src/types/menu';
import { Save } from 'lucide-react';
import { useActionState, useEffect } from 'react';

interface FormSupplierProps {
    onClose: () => void;
    initialData: DaftarSupplier | null;
}

export default function FormSupplier({ onClose, initialData }: FormSupplierProps) {
    const isEditMode = !!initialData;
    const actionToUse = isEditMode ? editSupplier : addSupplier;
    const initialState: MenuState = {};
    const [state, formAction, isPending] = useActionState(actionToUse, initialState);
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

    return (
        <form action={formAction} className="space-y-4">
            {isEditMode && (
                <input type="hidden" name="id_supplier" value={initialData.kode} />
            )}

            <div>
                <label className="mb-1.5 block text-sm font-medium text-base-content/80">Nama Supplier</label>
                <input
                    type="text"
                    name="nama_supplier"
                    className="input h-11 w-full rounded-xl"
                    placeholder="Masukan nama supplier..."
                    defaultValue={initialData?.nama}
                    required
                />
            </div>
            <div>
                <label className="mb-1.5 block text-sm font-medium text-base-content/80">Alamat</label>
                <textarea
                    name="alamat"
                    className="textarea min-h-24 w-full rounded-xl"
                    placeholder="Masukan alamat..."
                    defaultValue={initialData?.alamat}
                    required
                ></textarea>
            </div>

            {/* tombol menempel di bawah popup */}
            <div className="sticky -bottom-5 -mx-5 -mb-5 flex justify-end gap-2 border-t border-base-300 bg-base-100 px-5 py-4">
                <Button type="button" onClick={onClose} variant="outline" className="h-11 rounded-xl">
                    Batal
                </Button>
                <Button type="submit" variant="primary" isLoading={isPending} className="h-11 gap-2 rounded-xl">
                    <Save size={16} /> {isEditMode ? "Simpan Perubahan" : "Simpan Supplier"}
                </Button>
            </div>
        </form>
    );
}
