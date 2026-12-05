"use client";

import { Autocomplete } from "@/src/components/ui/AutoComplete";
import { Button } from "@/src/components/ui/Button";
import { addSon, editSon } from "@/src/features/persediaan/action";
import { SonService } from "@/src/features/persediaan/persediaan.service";
import { cn } from "@/src/lib/cn";
import { useToast } from "@/src/context/ToastContext";
import { useSonStore } from "@/src/store/useSonStore";
import { SessionPayload } from "@/src/types/auth";
import { DaftarItem } from "@/src/types/menu";
import { ClipboardCheck, ClipboardList, Keyboard, Minus, Plus, RotateCcw, Save, SquarePen, Trash2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

interface InputSonClientProps {
    itemData: DaftarItem[];
    session: SessionPayload | null;
}

export function InputSonClient({ itemData, session }: InputSonClientProps) {
    const router = useRouter();
    const { showToast, konfirmasi } = useToast();
    const searchParams = useSearchParams();
    const editId = searchParams.get("id"); // ada = mode edit
    const isEditMode = !!editId;

    const { itemList, addItem, updatePhysicalStock, removeItem, resetSon } = useSonStore();
    const [isSaving, setIsSaving] = useState(false);
    const [isLoading, setIsLoading] = useState(isEditMode);

    // Data input tetap ada saat halaman di-refresh (sessionStorage), dikosongkan saat pindah halaman.
    // setTimeout + ref: di mode dev (StrictMode) efek dijalankan 2x, jangan sampai ikut mereset.
    const masihDiHalaman = useRef(false);
    useEffect(() => {
        masihDiHalaman.current = true;
        return () => {
            masihDiHalaman.current = false;
            setTimeout(() => {
                if (!masihDiHalaman.current) resetSon();
            }, 0);
        };
    }, [resetSon]);

    // Mode edit: ambil detail SON lalu isi ke store
    useEffect(() => {
        if (!editId) return;

        let cancelled = false;

        const loadSon = async () => {
            try {
                // item masih ada di store = halaman di-refresh, perubahan yang belum disimpan dipertahankan
                if (useSonStore.getState().itemList.length > 0) return;

                setIsLoading(true);
                const detail = await SonService.getDaftarSonDetail(editId);

                if (cancelled) return;

                resetSon();

                (detail ?? []).forEach((d: {
                    itemCode: string;
                    itemName: string;
                    systemStock: number;
                    physicalStock: number;
                }) => {
                    // Lengkapi barcode/satuan/jenis dari daftar item
                    const master = itemData.find((i) => i.kode === d.itemCode);

                    addItem({
                        barcode: master?.barcode ?? "",
                        itemCode: d.itemCode,
                        itemName: d.itemName,
                        unit: master?.satuan ?? "",
                        category: master?.jenis,
                        systemStock: Number(d.systemStock),
                        physicalStock: Number(d.physicalStock),
                    });
                });
            } catch (error) {
                console.error("Gagal memuat data SON:", error);
                showToast("Gagal memuat data SON.", "error");
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        };

        loadSon();

        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [editId]);

    const handleSelectItem = (selectedItem: DaftarItem) => {
        addItem({
            barcode: selectedItem.barcode,
            itemCode: selectedItem.kode,
            itemName: selectedItem.nama,
            unit: selectedItem.satuan,
            category: selectedItem.jenis,
            systemStock: selectedItem.stok,
            physicalStock: selectedItem.stok,
        });
    };

    const handleBatalEdit = () => {
        resetSon();
        router.push("/daftarSon");
    };

    // ringkasan selisih untuk panel kanan
    const jumlahLebih = itemList.filter((i) => i.physicalStock > i.systemStock).length;
    const jumlahKurang = itemList.filter((i) => i.physicalStock < i.systemStock).length;
    const jumlahSesuai = itemList.length - jumlahLebih - jumlahKurang;
    const totalSelisih = itemList.reduce((sum, i) => sum + (i.physicalStock - i.systemStock), 0);

    const handleSave = async () => {
        if (itemList.length === 0) {
            showToast("Belum ada item yang diinput.", "warning");
            return;
        }

        const confirmed = await konfirmasi({
            judul: isEditMode ? "Simpan Perubahan SON" : "Simpan Stock Opname",
            pesan: isEditMode
                ? `Perubahan SON ${editId} akan disimpan untuk ${itemList.length} item.`
                : `Stock opname akan diterapkan untuk ${itemList.length} item yang diinput.`,
            teksYa: "Simpan",
        });
        if (!confirmed) return;

        try {
            setIsSaving(true);

            const result = isEditMode
                ? await editSon({
                    sonNumber: editId!,
                    updatedBy: session?.nama,
                    items: itemList,
                })
                : await addSon({
                    date: new Date().toISOString(),
                    createdBy: session?.nama,
                    items: itemList,
                });

            if (result.error) {
                showToast(result.error, "error");
                return;
            }

            showToast(result.success || "Data SON berhasil disimpan.", "success");
            resetSon();
            router.push("/daftarSon");
        } catch (error) {
            console.error("Gagal menyimpan data SON:", error);
            showToast("Terjadi kesalahan saat menyimpan data SON.", "error");
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className={cn("w-full max-w-[1440px] mx-auto space-y-4 md:px-0")}>
            {/* Kartu judul */}
            <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
                <div className="h-1.5 bg-linear-to-r from-primary to-blue-400" />
                <div className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
                    <div className="flex min-w-0 items-center gap-4">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-primary to-blue-400 text-primary-content shadow-md shadow-primary/25">
                            {isEditMode ? <SquarePen size={24} /> : <ClipboardCheck size={24} />}
                        </span>
                        <div className="min-w-0">
                            <h1 className="truncate text-xl font-bold">
                                {isEditMode ? "Edit Stock Opname" : "Input Stock Opname"}
                            </h1>
                            <p className="truncate text-sm text-base-content/60">
                                {isEditMode
                                    ? <>No. SON <b className="text-base-content">{editId}</b></>
                                    : "Scan/cari barang, isi stok fisik, lalu simpan."}
                            </p>
                        </div>
                    </div>

                    {isEditMode && (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleBatalEdit}
                            disabled={isSaving}
                            className="shrink-0 rounded-xl"
                        >
                            Batal Edit
                        </Button>
                    )}
                </div>
            </div>

            <div className="space-y-4">
                {/* Atas: pencarian + daftar item (lebar penuh) */}
                <div className="rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm sm:p-5 space-y-4">
                    <div className="w-full space-y-1.5">
                        <label className="text-sm font-medium text-base-content/60 block">Cari Item</label>
                        <Autocomplete
                            options={itemData}
                            placeholder="Scan / ketik nama atau barcode item..."
                            selectedValue=""
                            valueKey="barcode"
                            labelKey="nama"
                            autoFocus={!isEditMode}
                            onSelect={handleSelectItem}
                        />
                        <p className="flex items-center gap-1.5 text-[11px] text-base-content/50">
                            <Keyboard size={13} /> ↑ ↓ lalu Enter untuk memilih · Esc untuk menutup daftar
                        </p>
                    </div>

                    <div className="overflow-hidden rounded-xl border border-base-300">
                        <div className="flex items-center justify-between bg-base-200 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-base-content/60">
                            <span>Daftar Item</span>
                            <span className="whitespace-nowrap">{itemList.length} item</span>
                        </div>

                        {isLoading ? (
                            <div className="flex justify-center py-12 text-base-content/50">
                                <span className="loading loading-spinner loading-sm" />
                            </div>
                        ) : itemList.length === 0 ? (
                            <div className="flex flex-col items-center gap-3 py-12 text-base-content/50">
                                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-base-200">
                                    <ClipboardList size={26} />
                                </span>
                                <span className="text-sm">Belum ada item yang diinput.</span>
                            </div>
                        ) : (
                            <div className="divide-y divide-base-200 max-h-[55vh] overflow-y-auto">
                                {itemList.map((item) => {
                                    const difference = item.physicalStock - item.systemStock;
                                    return (
                                        <div key={item.itemCode} className="[content-visibility:auto] [contain-intrinsic-size:auto_64px] flex flex-wrap items-center gap-x-3 gap-y-2.5 px-4 py-3 transition-colors hover:bg-primary/5 xl:flex-nowrap xl:gap-4">
                                            {/* HP: nama + selisih + hapus di baris 1, sistem/fisik di baris 2. Layar besar: satu baris */}
                                            <div className="contents">
                                                <div className="order-1 min-w-0 flex-1 xl:min-w-[160px]">
                                                    <div className="truncate text-sm font-medium">{item.itemName}</div>
                                                    <div className="truncate font-mono text-[11px] text-base-content/50">
                                                        {item.barcode}{item.unit ? ` · ${item.unit}` : ""}
                                                    </div>
                                                </div>

                                                {/* Selisih */}
                                                <div className="order-2 shrink-0 text-right xl:order-3 xl:min-w-[110px]">
                                                    <span className={cn(
                                                        "inline-flex h-7 items-center whitespace-nowrap rounded-full px-3 text-xs font-bold",
                                                        difference > 0 && "bg-primary/10 text-primary",
                                                        difference < 0 && "bg-error/10 text-error",
                                                        difference === 0 && "bg-base-200 text-base-content/50"
                                                    )}>
                                                        {difference === 0 ? "Sesuai" : `Selisih ${difference > 0 ? `+${difference}` : difference}`}
                                                    </span>
                                                </div>

                                                <div className="tooltip tooltip-left order-3 xl:order-4" data-tip="Hapus">
                                                    <button
                                                        onClick={() => removeItem(item.itemCode)}
                                                        className={cn(
                                                            "rounded-full p-1.5 cursor-pointer text-base-content/50",
                                                            "hover:bg-base-200 hover:text-error"
                                                        )}
                                                    >
                                                        <Trash2 size={18} />
                                                    </button>
                                                </div>
                                            </div>

                                            <div className="order-4 flex w-full flex-wrap items-center gap-2 xl:order-2 xl:w-auto xl:shrink-0 xl:flex-nowrap">
                                                {/* Stok sistem */}
                                                <span className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full border border-base-300 px-3 text-xs text-base-content/60">
                                                    Sistem <b className="text-base-content">{item.systemStock}</b>
                                                </span>

                                                {/* Edit Stok Fisik */}
                                                <div className="flex items-center gap-1.5">
                                                    <span className="text-xs text-base-content/60">Fisik</span>
                                                    <div className="flex items-center gap-0.5 rounded-full bg-base-200 p-0.5">
                                                        <button
                                                            onClick={() => updatePhysicalStock(item.itemCode, item.physicalStock - 1)}
                                                            className={cn(
                                                                "flex justify-center items-center",
                                                                "w-7 h-7 rounded-full cursor-pointer",
                                                                "hover:bg-base-100 disabled:opacity-40"
                                                            )}
                                                            disabled={item.physicalStock <= 0}
                                                        >
                                                            <Minus size={14} />
                                                        </button>
                                                        <input
                                                            type="number"
                                                            value={item.physicalStock}
                                                            onChange={(e) =>
                                                                updatePhysicalStock(item.itemCode, parseInt(e.target.value) || 0)
                                                            }
                                                            onFocus={(e) => e.target.select()}
                                                            className={cn(
                                                                "w-14 h-7 text-center rounded-full text-sm",
                                                                "font-semibold bg-base-100 outline-none focus:ring-2 focus:ring-primary/40"
                                                            )}
                                                            min="0"
                                                        />
                                                        <button
                                                            onClick={() => updatePhysicalStock(item.itemCode, item.physicalStock + 1)}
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
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>

                {/* Bawah: ringkasan + simpan */}
                <div className="grid grid-cols-1 gap-4 rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm sm:p-5 md:grid-cols-2 xl:flex xl:items-center">
                    <div className="grid grid-cols-3 gap-2 xl:min-w-0 xl:flex-1">
                        {[
                            { label: "Sesuai", nilai: jumlahSesuai },
                            { label: "Lebih", nilai: jumlahLebih },
                            { label: "Kurang", nilai: jumlahKurang },
                        ].map((s) => (
                            <div key={s.label} className="min-w-0 rounded-xl bg-base-200 px-3 py-2">
                                <div className="truncate text-[11px] font-semibold uppercase tracking-wide text-base-content/50">{s.label}</div>
                                <div className="text-lg font-bold">{s.nilai}</div>
                            </div>
                        ))}
                    </div>

                    <div className="flex items-center justify-between gap-2 text-sm text-base-content/70 xl:w-[150px] xl:shrink-0 xl:flex-col xl:items-start xl:gap-0.5">
                        <span>Total selisih qty</span>
                        <span className="text-lg font-bold text-base-content">
                            {totalSelisih > 0 ? `+${totalSelisih}` : totalSelisih}
                        </span>
                    </div>

                    <div className="min-w-0 rounded-xl bg-linear-to-br from-primary to-blue-400 p-4 text-primary-content shadow-md shadow-primary/25 xl:w-auto xl:min-w-[200px] xl:shrink-0">
                        <span className="block text-[11px] font-semibold uppercase tracking-wider opacity-80">Total Item</span>
                        <span className="block break-words text-3xl font-black leading-tight tracking-tight xl:whitespace-nowrap">{itemList.length}</span>
                    </div>

                    <div className="flex gap-2 xl:w-[260px] xl:shrink-0">
                        <Button
                            variant="outline"
                            onClick={resetSon}
                            disabled={isSaving || isLoading || itemList.length === 0}
                            className="rounded-xl h-11"
                            aria-label="Reset"
                            title="Reset"
                        >
                            <RotateCcw size={18} />
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleSave}
                            disabled={isSaving || isLoading || itemList.length === 0}
                            className="flex-1 flex gap-2 rounded-xl h-11 disabled:bg-base-300"
                        >
                            <Save size={18} />
                            {isSaving ? "Menyimpan..." : isEditMode ? "Simpan Perubahan" : "Simpan SON"}
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
