"use client";

import { addSon } from "@/src/features/persediaan/action";
import { useToast } from "@/src/context/ToastContext";
import { DaftarItem } from "@/src/types/menu";
import { Info, PackageCheck, Save } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "../ui/Button";

interface FormEditStokProps {
    item: DaftarItem;
    jumlahDiKeranjang: number;
    namaUser?: string;
    onClose: () => void;
    onSaved: () => void;
}

// Edit stok langsung dari Input Kasir. Disimpan sebagai Stock Opname (SON) 1 item,
// karena stok item selalu disesuaikan dengan kartu stok (SON + pembelian - penjualan).
export function FormEditStok({ item, jumlahDiKeranjang, namaUser, onClose, onSaved }: FormEditStokProps) {
    const { showToast } = useToast();
    const stokSistem = Number(item.stok || 0);
    const [stokFisik, setStokFisik] = useState<string>(String(Math.max(stokSistem, 0)));
    const [isSaving, setIsSaving] = useState(false);
    const sedangSimpan = useRef(false);

    const nilaiFisik = Number(stokFisik);
    const valid = stokFisik !== "" && Number.isFinite(nilaiFisik) && nilaiFisik >= 0;
    const selisih = valid ? nilaiFisik - stokSistem : 0;
    const masihKurang = valid && nilaiFisik < jumlahDiKeranjang;

    const handleSimpan = async () => {
        if (!valid || sedangSimpan.current) return;
        sedangSimpan.current = true;
        setIsSaving(true);

        try {
            const result = await addSon({
                date: new Date().toISOString(),
                createdBy: namaUser,
                items: [{
                    barcode: item.barcode,
                    itemCode: item.kode,
                    itemName: item.nama,
                    unit: item.satuan,
                    category: item.jenis,
                    systemStock: stokSistem,
                    physicalStock: nilaiFisik,
                }],
            });

            if (result.error) {
                showToast(result.error, "error");
                return;
            }

            showToast(`Stok ${item.nama} jadi ${nilaiFisik.toLocaleString("id-ID")} ${item.satuan}`, "success");
            onSaved();
        } catch (error) {
            console.error("Gagal menyimpan stok:", error);
            showToast("Gagal terhubung ke server.", "error");
        } finally {
            sedangSimpan.current = false;
            setIsSaving(false);
        }
    };

    return (
        <form
            className="space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                handleSimpan();
            }}
        >
            <div className="flex items-center gap-3 rounded-xl bg-base-200 p-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-primary to-blue-400 text-primary-content">
                    <PackageCheck size={20} />
                </span>
                <div className="min-w-0">
                    <div className="truncate text-sm font-semibold">{item.nama}</div>
                    <div className="truncate font-mono text-[11px] text-base-content/50">{item.barcode}</div>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-base-300 p-3">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-base-content/50">Stok Sistem</div>
                    <div className="truncate text-lg font-bold">
                        {stokSistem.toLocaleString("id-ID")} <span className="text-xs font-normal text-base-content/60">{item.satuan}</span>
                    </div>
                </div>
                <div className="rounded-xl border border-base-300 p-3">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-base-content/50">Di Keranjang</div>
                    <div className="truncate text-lg font-bold">
                        {jumlahDiKeranjang.toLocaleString("id-ID")} <span className="text-xs font-normal text-base-content/60">{item.satuan}</span>
                    </div>
                </div>
            </div>

            <div className="space-y-1.5">
                <label htmlFor="stokFisik" className="text-sm font-semibold">Stok Fisik (hasil hitung)</label>
                <input
                    id="stokFisik"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    autoFocus
                    value={stokFisik}
                    onChange={(e) => setStokFisik(e.target.value)}
                    onFocus={(e) => e.target.select()}
                    className="input input-bordered w-full rounded-xl text-lg font-semibold"
                />
                <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs">
                    <span className="text-base-content/60">
                        Selisih:{" "}
                        <b className="text-base-content">{selisih > 0 ? "+" : ""}{selisih.toLocaleString("id-ID")}</b>
                    </span>
                    {masihKurang && (
                        <span className="font-semibold text-error">Masih kurang dari jumlah di keranjang</span>
                    )}
                </div>
            </div>

            <p className="flex gap-2 rounded-xl bg-primary/5 p-3 text-xs text-base-content/70">
                <Info size={15} className="mt-0.5 shrink-0 text-primary" />
                <span>Perubahan disimpan sebagai <b>Stock Opname (SON)</b> untuk item ini, sehingga kartu stok tetap sesuai. Datanya bisa dilihat di Daftar SON.</span>
            </p>

            <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={onClose} disabled={isSaving} className="rounded-xl h-11">
                    Batal
                </Button>
                <Button
                    type="submit"
                    variant="primary"
                    disabled={!valid || isSaving}
                    className="flex-1 flex gap-2 rounded-xl h-11 disabled:bg-base-300"
                >
                    <Save size={18} /> {isSaving ? "Menyimpan..." : "Simpan Stok"}
                </Button>
            </div>
        </form>
    );
}
