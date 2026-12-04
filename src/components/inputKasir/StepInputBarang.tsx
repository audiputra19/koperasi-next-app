"use client";

import { cn } from "@/src/lib/cn";
import { useKasirStore } from "@/src/store/useKasirStore";
import { DaftarItem } from "@/src/types/menu";
import { ArrowLeft, ArrowRight, Keyboard, Minus, Plus, ScanBarcode, ShoppingBag, Trash2, UserRound } from "lucide-react";
import { Button } from "../ui/Button";
import { Autocomplete } from "../ui/AutoComplete";

interface StepInputItemProps {
    dataItem: DaftarItem[];
    isEditMode?: boolean; // saat edit tidak langsung fokus ke pencarian
}

export function StepInputBarang({ dataItem, isEditMode = false }: StepInputItemProps) {
    const { listBarang, listPelanggan, addBarang, updateQtyBarang, removeBarang, nextStep, prevStep } = useKasirStore();

    const handleSelectBarang = (selected: DaftarItem) => {
        addBarang({
            barcode: selected.barcode,
            kodeItem: selected.kode,
            namaItem: selected.nama,
            jenis: selected.jenis,
            satuan: selected.satuan,
            harga: selected.hargaJual,
        });
    };

    // const totalHarga = listBarang.reduce((sum, item) => sum + (item.harga * item.jumlah), 0);
    const totalHarga = useKasirStore((state) => state.total);
    const totalQty = listBarang.reduce((sum, item) => sum + item.jumlah, 0);

    return (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:items-start">
            {/* Kiri: pencarian + daftar barang */}
            <div className="rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm sm:p-5 space-y-4 lg:col-span-2">
                <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <ScanBarcode size={20} />
                    </span>
                    <div className="min-w-0">
                        <h3 className="text-lg font-bold">Input Item Belanja</h3>
                        <p className="text-xs text-base-content/60">Scan barcode atau ketik nama barang. Item yang sama otomatis bertambah jumlahnya.</p>
                    </div>
                </div>

                {/* Bagian Autocomplete pencarian barang */}
                <div className="w-full space-y-1.5">
                    <Autocomplete
                        options={dataItem}
                        placeholder="Scan / ketik nama atau barcode item..."
                        selectedValue=""
                        valueKey="barcode"
                        labelKey="nama"
                        autoFocus={!isEditMode}
                        onSelect={handleSelectBarang}
                    />
                    <p className="flex items-center gap-1.5 text-[11px] text-base-content/50">
                        <Keyboard size={13} /> ↑ ↓ lalu Enter untuk memilih · Esc untuk menutup daftar
                    </p>
                </div>

                <div className="overflow-hidden rounded-xl border border-base-300">
                    <div className="hidden grid-cols-[1fr_110px_130px_120px_44px] items-center gap-3 bg-base-200 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-base-content/60 sm:grid">
                        <span>Barang</span>
                        <span className="text-right">Harga</span>
                        <span className="text-center">Jumlah</span>
                        <span className="text-right">Subtotal</span>
                        <span />
                    </div>

                    {listBarang.length === 0 ? (
                        <div className="flex flex-col items-center gap-3 py-12 text-base-content/50">
                            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-base-200">
                                <ShoppingBag size={26} />
                            </span>
                            <span className="text-sm">Belum ada item belanja.</span>
                        </div>
                    ) : (
                        <div className="divide-y divide-base-200 max-h-[55vh] overflow-y-auto">
                            {listBarang.map((item) => (
                                <div
                                    key={item.kodeItem}
                                    className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 px-4 py-3 transition-colors hover:bg-primary/5 sm:grid-cols-[1fr_110px_130px_120px_44px]"
                                >
                                    <div className="min-w-0">
                                        <div className="truncate text-sm font-medium">{item.namaItem}</div>
                                        <div className="truncate font-mono text-[11px] text-base-content/50">
                                            {item.barcode}
                                            <span className="font-sans sm:hidden"> · Rp {item.harga.toLocaleString("id-ID")}</span>
                                        </div>
                                    </div>
                                    <div className="hidden text-right text-sm text-base-content/70 whitespace-nowrap sm:block">
                                        Rp {item.harga.toLocaleString("id-ID")}
                                    </div>

                                    {/* Edit Kuantitas/Jumlah */}
                                    <div className="col-start-1 row-start-2 flex items-center justify-start sm:col-start-auto sm:row-start-auto sm:justify-center">
                                        <div className="flex items-center gap-0.5 rounded-full bg-base-200 p-0.5">
                                            <button
                                                onClick={() => updateQtyBarang(item.kodeItem, item.jumlah - 1)}
                                                className={cn(
                                                    "flex justify-center items-center",
                                                    "w-7 h-7 rounded-full cursor-pointer",
                                                    "hover:bg-base-100 disabled:opacity-40"
                                                )}
                                                disabled={item.jumlah <= 1}
                                            >
                                                <Minus size={14} />
                                            </button>
                                            <input
                                                type="number"
                                                value={item.jumlah}
                                                onChange={(e) => updateQtyBarang(item.kodeItem, parseInt(e.target.value) || 1)}
                                                onFocus={(e) => e.target.select()}
                                                className={cn(
                                                    "w-12 h-7 text-center rounded-full text-sm",
                                                    "font-semibold bg-base-100 outline-none focus:ring-2 focus:ring-primary/40"
                                                )}
                                                min="1"
                                            />
                                            <button
                                                onClick={() => updateQtyBarang(item.kodeItem, item.jumlah + 1)}
                                                className={cn(
                                                    "flex justify-center items-center",
                                                    "w-7 h-7 rounded-full cursor-pointer",
                                                    "hover:bg-base-100"
                                                )}
                                            >
                                                <Plus size={14} />
                                            </button>
                                        </div>
                                    </div>

                                    <div className="col-start-2 row-start-1 text-right text-sm font-bold whitespace-nowrap sm:col-start-auto sm:row-start-auto">
                                        Rp {(item.harga * item.jumlah).toLocaleString("id-ID")}
                                    </div>
                                    <div className="col-start-2 row-start-2 flex justify-end sm:col-start-auto sm:row-start-auto sm:justify-center">
                                        <div className="tooltip" data-tip="Hapus">
                                            <button
                                                onClick={() => removeBarang(item.kodeItem)}
                                                className={cn(
                                                    "rounded-full p-1.5 cursor-pointer text-base-content/50",
                                                    "hover:bg-base-200 hover:text-error"
                                                )}
                                            >
                                                <Trash2 size={18}/>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Kanan: ringkasan, selalu terlihat */}
            <div className="rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm sm:p-5 space-y-4 lg:sticky lg:top-[80px]">
                <div className="flex items-center gap-3 rounded-xl bg-base-200 p-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-primary to-blue-400 text-sm font-bold text-primary-content">
                        {listPelanggan?.namaPelanggan ? String(listPelanggan.namaPelanggan).charAt(0).toUpperCase() : <UserRound size={16} />}
                    </span>
                    <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-base-content/50">Pelanggan</div>
                        <div className="truncate text-sm font-semibold">{listPelanggan?.namaPelanggan ?? "-"}</div>
                    </div>
                    <button
                        onClick={prevStep}
                        className="shrink-0 rounded-lg px-2 py-1 text-xs font-semibold text-primary hover:bg-base-100 cursor-pointer"
                    >
                        Ganti
                    </button>
                </div>

                <div className="space-y-2 text-sm">
                    <div className="flex justify-between text-base-content/70">
                        <span>Jenis barang</span>
                        <span className="font-semibold text-base-content">{listBarang.length}</span>
                    </div>
                    <div className="flex justify-between text-base-content/70">
                        <span>Total qty</span>
                        <span className="font-semibold text-base-content">{totalQty.toLocaleString("id-ID")}</span>
                    </div>
                </div>

                {/* Navigasi & Total Finansial */}
                <div className="rounded-xl bg-linear-to-br from-primary to-blue-400 p-4 text-primary-content shadow-md shadow-primary/25">
                    <span className="block text-[11px] font-semibold uppercase tracking-wider opacity-80">Total Tagihan</span>
                    <span className="block truncate text-3xl font-black tracking-tight">Rp {totalHarga.toLocaleString("id-ID")}</span>
                </div>

                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        onClick={prevStep}
                        className="rounded-xl h-11"
                        aria-label="Kembali"
                    >
                        <ArrowLeft size={18} />
                    </Button>
                    <Button
                        variant="primary"
                        onClick={nextStep}
                        disabled={listBarang.length === 0}
                        className="flex-1 flex gap-2 rounded-xl h-11 disabled:bg-base-300"
                    >
                        Lanjut ke Pembayaran <ArrowRight size={18} />
                    </Button>
                </div>
            </div>
        </div>
    );
}
