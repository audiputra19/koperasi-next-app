"use client";

import { useBoleh } from "@/src/context/HakAksesContext";
import FormItem from "@/src/app/(dashboard)/(menuUtama)/daftarItem/FormItem";
import { cn } from "@/src/lib/cn";
import { usePembelianStore } from "@/src/store/usePembelianStore";
import { DaftarItem } from "@/src/types/menu";
import { ArrowLeft, ArrowRight, CalendarClock, Keyboard, Minus, PackagePlus, PencilLine, Plus, ScanBarcode, ShoppingBag, Trash2, Truck } from "lucide-react";
import moment from "moment-timezone";
import { useState } from "react";
import { Autocomplete } from "../ui/AutoComplete";
import { Button } from "../ui/Button";
import Modal from "../ui/Modal";

interface StepInputItemProps {
    dataItem: DaftarItem[];
    onEditHarga: (item: string) => void;
    isEditMode?: boolean; // saat edit tidak langsung fokus ke pencarian
}

export function StepInputBarang({ dataItem, onEditHarga, isEditMode = false }: StepInputItemProps) {
    // tombol Tambah Item Baru sesuai izin (Pengaturan → Hak Akses)
    const bolehTambahItem = useBoleh()("item.tambah");
    const {
        listBarang,
        listSupplier,
        addBarang,
        prevStep,
        nextStep,
        removeBarang,
        updateExpireDateBarang,
        updateQtyBarang
    } = usePembelianStore();

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState<DaftarItem | null>(null);

    const handleOpenModal = () => {
        setSelectedItem(null);
        setIsModalOpen(true);
    }

    const handleCloseModal = () => {
        setSelectedItem(null);
        setIsModalOpen(false);
    };

    const handleSelectBarang = (selected: DaftarItem) => {
        addBarang({
            barcode: selected.barcode,
            kodeItem: selected.kode,
            namaItem: selected.nama,
            jenis: selected.jenis,
            satuan: selected.satuan,
            harga: selected.hargaBeli,
            expireDate: ""
        });
    };

    const totalHarga = usePembelianStore((state) => state.total);
    const totalQty = listBarang.reduce((sum, item) => sum + item.jumlah, 0);

    return (
        <>
            <div className="space-y-4">
                {/* Atas: pencarian + daftar barang (lebar penuh) */}
                <div className="rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                <ScanBarcode size={20} />
                            </span>
                            <div className="min-w-0">
                                <h3 className="text-lg font-bold">Input Item Pembelian</h3>
                                <p className="text-xs text-base-content/60">Scan barcode atau ketik nama barang. Item yang sama otomatis bertambah jumlahnya.</p>
                            </div>
                        </div>
                        {bolehTambahItem && (
                            <Button
                                className="flex shrink-0 gap-2 rounded-xl"
                                variant="outline"
                                size="sm"
                                onClick={handleOpenModal}
                            >
                                <Plus size={16} />
                                Tambah Item Baru
                            </Button>
                        )}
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
                        <div className="flex items-center justify-between bg-base-200 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-base-content/60">
                            <span>Daftar Barang</span>
                            <span className="whitespace-nowrap">{listBarang.length} jenis · {totalQty.toLocaleString("id-ID")} qty</span>
                        </div>

                        {listBarang.length === 0 ? (
                            <div className="flex flex-col items-center gap-3 py-12 text-base-content/50">
                                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-base-200">
                                    <ShoppingBag size={26} />
                                </span>
                                <span className="text-sm">Belum ada item pembelian.</span>
                            </div>
                        ) : (
                            <div className="divide-y divide-base-200 max-h-[55vh] overflow-y-auto">
                                {listBarang.map((item) => (
                                    <div key={item.kodeItem} className="flex flex-wrap items-center gap-x-3 gap-y-2.5 px-4 py-3 transition-colors hover:bg-primary/5 xl:flex-nowrap xl:gap-4">
                                        {/* HP: nama + subtotal + hapus di baris 1, harga/qty/exp di baris 2. Layar besar: satu baris */}
                                        <div className="contents">
                                            <div className="order-1 min-w-0 flex-1 xl:min-w-[160px]">
                                                <div className="truncate text-sm font-medium">{item.namaItem}</div>
                                                <div className="truncate font-mono text-[11px] text-base-content/50">{item.barcode}</div>
                                            </div>
                                            <div className="order-2 shrink-0 text-right xl:order-3 xl:min-w-[120px]">
                                                <div className="text-[10px] font-semibold uppercase tracking-wide text-base-content/50">Subtotal</div>
                                                <div className="text-sm font-bold whitespace-nowrap">Rp {(item.harga * item.jumlah).toLocaleString("id-ID")}</div>
                                            </div>
                                            <div className="tooltip tooltip-left order-3 xl:order-4" data-tip="Hapus">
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

                                        <div className="order-4 flex w-full flex-wrap items-center gap-2 xl:order-2 xl:w-auto xl:shrink-0 xl:flex-nowrap">
                                            {/* Harga beli + edit harga */}
                                            <button
                                                type="button"
                                                onClick={() => onEditHarga(item.kodeItem)}
                                                className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full border border-base-300 px-3 text-xs font-semibold hover:border-primary/40 hover:bg-primary/5 cursor-pointer"
                                                title="Edit Harga"
                                            >
                                                Rp {item.harga.toLocaleString("id-ID")}
                                                <PencilLine size={13} className="text-primary" />
                                            </button>

                                            {/* Edit Kuantitas/Jumlah */}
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

                                            {/* Tanggal expired */}
                                            <label className="inline-flex h-8 items-center gap-1.5 rounded-full border border-base-300 pl-3 pr-1 text-xs text-base-content/60 focus-within:border-primary/50">
                                                <CalendarClock size={13} className="shrink-0" />
                                                <span className="whitespace-nowrap">Exp</span>
                                                <input
                                                    type="date"
                                                    value={moment(item.expireDate).format("YYYY-MM-DD") || ""}
                                                    onChange={(e) => updateExpireDateBarang(item.kodeItem, e.target.value)}
                                                    className="h-7 bg-transparent px-1 text-xs font-medium text-base-content outline-none"
                                                />
                                            </label>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Bawah: ringkasan + lanjut pembayaran */}
                <div className="grid grid-cols-1 gap-4 rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm sm:p-5 md:grid-cols-2 xl:flex xl:items-center">
                    <div className="flex items-center gap-3 rounded-xl bg-base-200 p-3 xl:min-w-0 xl:flex-1">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-primary to-blue-400 text-sm font-bold text-primary-content">
                            {listSupplier?.namaSupplier ? String(listSupplier.namaSupplier).charAt(0).toUpperCase() : <Truck size={16} />}
                        </span>
                        <div className="min-w-0 flex-1">
                            <div className="text-[11px] font-semibold uppercase tracking-wide text-base-content/50">Supplier</div>
                            <div className="truncate text-sm font-semibold">{listSupplier?.namaSupplier ?? "-"}</div>
                        </div>
                        <button
                            onClick={prevStep}
                            className="shrink-0 rounded-lg px-2 py-1 text-xs font-semibold text-primary hover:bg-base-100 cursor-pointer"
                        >
                            Ganti
                        </button>
                    </div>

                    <div className="space-y-2 text-sm xl:w-[150px] xl:shrink-0">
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
                    <div className="min-w-0 rounded-xl bg-linear-to-br from-primary to-blue-400 p-4 text-primary-content shadow-md shadow-primary/25 xl:w-auto xl:min-w-[240px] xl:shrink-0">
                        <span className="block text-[11px] font-semibold uppercase tracking-wider opacity-80">Total Pembelian</span>
                        <span className="block break-words text-3xl font-black leading-tight tracking-tight xl:whitespace-nowrap">Rp {totalHarga.toLocaleString("id-ID")}</span>
                    </div>

                    <div className="flex gap-2 xl:w-[280px] xl:shrink-0">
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
            <Modal
                isOpen={isModalOpen}
                onClose={handleCloseModal}
                title={selectedItem ? "Edit Data Harga" : "Tambah Item Baru"}
                subtitle="Lengkapi data barang lalu simpan"
                icon={<PackagePlus size={20} />}
            >
                <FormItem
                    onClose={handleCloseModal}
                    initialData={selectedItem}
                />
            </Modal>
        </>
    );
}
