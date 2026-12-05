"use client";

import { useBoleh } from "@/src/context/HakAksesContext";
import { cn } from "@/src/lib/cn";
import { useKasirStore } from "@/src/store/useKasirStore";
import { DaftarItem } from "@/src/types/menu";
import { ArrowLeft, ArrowRight, Keyboard, Minus, PackageCheck, PackageX, PencilLine, Plus, ScanBarcode, ShoppingBag, Trash2, TriangleAlert, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "../ui/Button";
import { Autocomplete } from "../ui/AutoComplete";
import Modal from "../ui/Modal";
import { FormEditStok } from "./FormEditStok";

interface StepInputItemProps {
    dataItem: DaftarItem[];
    isEditMode?: boolean; // saat edit tidak langsung fokus ke pencarian
    stokTersedia: Record<string, number>; // stok yang bisa dipakai per kode item
    namaUser?: string;
}

export function StepInputBarang({ dataItem, isEditMode = false, stokTersedia, namaUser }: StepInputItemProps) {
    const router = useRouter();
    const { listBarang, listPelanggan, addBarang, updateQtyBarang, removeBarang, nextStep, prevStep } = useKasirStore();
    const [kodeEditStok, setKodeEditStok] = useState<string | null>(null);
    // tombol Edit stok sesuai izin (Pengaturan → Hak Akses)
    const bolehEditStok = useBoleh()("kasir.editStok");
    const itemEditStok = kodeEditStok ? dataItem.find((i) => i.kode === kodeEditStok) : undefined;
    const barangEditStok = listBarang.find((b) => b.kodeItem === kodeEditStok);

    const stokKurang = (kodeItem: string, jumlah: number) => jumlah > (stokTersedia[kodeItem] ?? 0);
    const jumlahStokKurang = listBarang.filter((b) => stokKurang(b.kodeItem, b.jumlah)).length;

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
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start 2xl:grid-cols-[minmax(0,1fr)_360px]">
            {/* kartu kanan lebar tetap: 300px di laptop (≤1535px, agar daftar barang tetap 1 baris), 360px di layar besar (≥1536px) */}
            {/* Kiri: pencarian + daftar barang */}
            <div className="rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm sm:p-5 space-y-4">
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

                {/* @container: tata letak baris mengikuti lebar kartu (bukan layar), agar tidak terjepit di laptop kecil */}
                <div className="@container overflow-hidden rounded-xl border border-base-300">
                    <div className="hidden grid-cols-[minmax(0,1fr)_100px_120px_110px_40px] items-center gap-3 bg-base-200 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-base-content/60 @[600px]:grid">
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
                            {listBarang.map((item) => {
                                const stok = stokTersedia[item.kodeItem] ?? 0;
                                const kurang = stokKurang(item.kodeItem, item.jumlah);
                                return (
                                <div
                                    key={item.kodeItem}
                                    className={cn(
                                        "grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 px-4 py-3 transition-colors @[600px]:grid-cols-[minmax(0,1fr)_100px_120px_110px_40px]",
                                        "hover:bg-primary/5",
                                        // aksen tipis di tepi kiri sebagai penanda stok kurang (tanpa latar merah)
                                        kurang && "shadow-[inset_2px_0_0_var(--color-error)]"
                                    )}
                                >
                                    <div className="min-w-0">
                                        <div className="truncate text-sm font-medium">{item.namaItem}</div>
                                        <div className="truncate font-mono text-[11px] text-base-content/50">
                                            {item.barcode}
                                            <span className="font-sans @[600px]:hidden"> · Rp {item.harga.toLocaleString("id-ID")}</span>
                                        </div>
                                        {kurang ? (
                                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                                <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-error/10 px-1.5 py-0.5 text-[11px] font-semibold text-error">
                                                    <PackageX size={12} />
                                                    {stok <= 0 ? "Stok habis" : `Sisa ${stok.toLocaleString("id-ID")} ${item.satuan}`}
                                                </span>
                                                {!isEditMode && bolehEditStok && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setKodeEditStok(item.kodeItem)}
                                                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-primary/10 px-1.5 py-0.5 text-[11px] font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-content cursor-pointer"
                                                    >
                                                        <PencilLine size={12} /> Edit stok
                                                    </button>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="text-[11px] text-base-content/50">
                                                Stok {stok.toLocaleString("id-ID")} {item.satuan}
                                            </div>
                                        )}
                                    </div>
                                    <div className="hidden text-right text-sm text-base-content/70 whitespace-nowrap @[600px]:block">
                                        Rp {item.harga.toLocaleString("id-ID")}
                                    </div>

                                    {/* Edit Kuantitas/Jumlah */}
                                    <div className="col-start-1 row-start-2 flex items-center justify-start @[600px]:col-start-auto @[600px]:row-start-auto @[600px]:justify-center">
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

                                    <div className="col-start-2 row-start-1 text-right text-sm font-bold whitespace-nowrap @[600px]:col-start-auto @[600px]:row-start-auto">
                                        Rp {(item.harga * item.jumlah).toLocaleString("id-ID")}
                                    </div>
                                    <div className="col-start-2 row-start-2 flex justify-end @[600px]:col-start-auto @[600px]:row-start-auto @[600px]:justify-center">
                                        <div className="tooltip tooltip-left" data-tip="Hapus">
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
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* Kanan: ringkasan, selalu terlihat */}
            <div className="rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm space-y-3 lg:sticky lg:top-[80px] 2xl:space-y-4 2xl:p-5">
                <div className="flex items-center gap-2.5 rounded-xl bg-base-200 p-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-primary to-blue-400 text-sm font-bold text-primary-content">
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

                <div className="space-y-1.5 px-1 text-sm">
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
                <div className="rounded-xl bg-linear-to-br from-primary to-blue-400 px-4 py-3 text-primary-content shadow-md shadow-primary/25 2xl:py-4">
                    <span className="block text-[11px] font-semibold uppercase tracking-wider opacity-80">Total Tagihan</span>
                    <span className="block break-words text-2xl font-black leading-tight tracking-tight 2xl:text-3xl">Rp {totalHarga.toLocaleString("id-ID")}</span>
                </div>

                {jumlahStokKurang > 0 && (
                    <div className="flex items-center gap-2.5 rounded-xl bg-error/5 px-3 py-2.5 text-xs ring-1 ring-inset ring-error/15">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-error/10 text-error">
                            <TriangleAlert size={15} />
                        </span>
                        <span className="min-w-0">
                            <b className="text-error">{jumlahStokKurang} barang</b>
                            <span className="text-base-content/70"> stoknya tidak cukup</span>
                        </span>
                    </div>
                )}

                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        onClick={prevStep}
                        className="rounded-xl h-10 2xl:h-11"
                        aria-label="Kembali"
                    >
                        <ArrowLeft size={18} />
                    </Button>
                    <Button
                        variant="primary"
                        onClick={nextStep}
                        disabled={listBarang.length === 0 || jumlahStokKurang > 0}
                        className="flex-1 flex gap-1.5 rounded-xl h-10 px-3 text-sm whitespace-nowrap disabled:bg-base-300 2xl:h-11"
                    >
                        Lanjut ke Pembayaran <ArrowRight size={18} />
                    </Button>
                </div>
            </div>

            <Modal
                isOpen={!!itemEditStok}
                onClose={() => setKodeEditStok(null)}
                title="Edit Stok Barang"
                subtitle="Sesuaikan stok dengan hasil hitung fisik"
                icon={<PackageCheck size={20} />}
            >
                {itemEditStok && (
                    <FormEditStok
                        key={itemEditStok.kode}
                        item={itemEditStok}
                        jumlahDiKeranjang={barangEditStok?.jumlah ?? 0}
                        namaUser={namaUser}
                        onClose={() => setKodeEditStok(null)}
                        onSaved={() => {
                            setKodeEditStok(null);
                            router.refresh(); // ambil stok terbaru, tanda merah hilang kalau sudah cukup
                        }}
                    />
                )}
            </Modal>
        </div>
    );
}
