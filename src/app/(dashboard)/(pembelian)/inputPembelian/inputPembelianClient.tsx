"use client";

import { StepInputBarang } from "@/src/components/inputPembelian/StepInputBarang";
import { StepInputSupplier } from "@/src/components/inputPembelian/StepInputSupplier";
import { Button } from "@/src/components/ui/Button";
import Modal from "@/src/components/ui/Modal";
import { cn } from "@/src/lib/cn";
import { usePembelianStore } from "@/src/store/usePembelianStore";
import { DaftarItem, DaftarSupplier } from "@/src/types/menu";
import { Check, CreditCard, PackagePlus, ShoppingBag, SquarePen, Tag, Truck } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import FormInputHarga from "./FormInputHarga";
import { DataPembelian, HargaItem } from "@/src/types/pembelian";
import { PembelianService } from "@/src/features/pembelian/pembelian.service";
import { StepPembayaran } from "@/src/components/inputPembelian/StepPembayaran";
import moment from "moment-timezone";
import { SessionPayload } from "@/src/types/auth";

interface InputPembelianClientProps {
    dataSupplier: DaftarSupplier[];
    dataItem: DaftarItem[];
    initialUser: { nama: string } | null;
    session: SessionPayload | null;
}

export function InputPembelianClient({ dataSupplier, dataItem, initialUser, session }: InputPembelianClientProps) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const idTransaksi = searchParams.get("id");
    const isEditMode = !!idTransaksi;
    const { step, resetPembelian, setStep, listSupplier, listBarang } = usePembelianStore((state) => state);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState<DaftarItem | null>(null);
    const [hargaItem, setHargaItem] = useState<HargaItem[]>([]);
    // console.log(selectedItem)

    // Data input tetap ada saat halaman di-refresh (sessionStorage), dikosongkan saat pindah halaman.
    // setTimeout + ref: di mode dev (StrictMode) efek dijalankan 2x, jangan sampai ikut mereset.
    const masihDiHalaman = useRef(false);
    useEffect(() => {
        masihDiHalaman.current = true;
        return () => {
            masihDiHalaman.current = false;
            setTimeout(() => {
                if (!masihDiHalaman.current) resetPembelian();
            }, 0);
        };
    }, [resetPembelian]);

    useEffect(() => {
        if (!idTransaksi) return;
        // barang masih ada di store = halaman di-refresh, perubahan yang belum disimpan dipertahankan
        if (usePembelianStore.getState().listBarang.length > 0) return;

        const loadDetail = async () => {
            try {
                const responseDetail = await PembelianService.getDaftarPembelianDetail(idTransaksi);
                const dataBarang: DataPembelian[] = responseDetail.map((detail) => ({
                    barcode: detail.barcode,
                    kodeItem: detail.kodeItem,
                    namaItem: detail.namaItem,
                    jenis: detail.jenis || "",
                    jumlah: Number(detail.jumlah || 0),
                    satuan: detail.satuan || "",
                    harga: Number(detail.harga || 0),
                    expireDate: moment(detail.expiredDate).format("YYYY-MM-DD"),
                }));
                usePembelianStore.getState().setBarangFromEdit(dataBarang);
            } catch (error) {
                console.error("Gagal mengambil detail transaksi:", error);
            }
        };

        loadDetail();
    }, [idTransaksi]);

    const handleBatalEdit = () => {
        resetPembelian();
        router.push("/daftarPembelian");
    };

    const handleOpenEditModal = async (item: string) => {
        const foundHargaItem = await PembelianService.getHargaItem(item);
        const foundItem = dataItem.find((i) => i.kode === item) ?? null;
        setSelectedItem(foundItem);
        setHargaItem(foundHargaItem);
        setIsModalOpen(true);
    }

    const handleCloseModal = () => {
        setSelectedItem(null);
        setIsModalOpen(false);
    };

    const stepsConfig = [
        { id: 1, label: "Supplier", icon: Truck },
        { id: 2, label: "Pilih Barang", icon: ShoppingBag },
        { id: 3, label: "Pembayaran", icon: CreditCard },
    ];

    // langkah bisa diklik langsung selama syaratnya sudah terpenuhi
    const bisaKeLangkah = (id: number) => {
        if (id === 1) return true;
        if (id === 2) return !!listSupplier?.kodeSupplier;
        return !!listSupplier?.kodeSupplier && listBarang.length > 0;
    };

    const renderStepContent = () => {
        switch(step) {
            case 1:
                return <StepInputSupplier dataSupplier={dataSupplier} session={session} isEditMode={isEditMode} />;
            case 2:    
                return <StepInputBarang dataItem={dataItem} onEditHarga={handleOpenEditModal} isEditMode={isEditMode} />;
            case 3:
                return <StepPembayaran initialUser={initialUser} />;    
            default:
                return <div className="p-8 text-center text-gray-500">Langkah tidak ditemukan</div>;        
        }
    };

    return (
        <div className={cn("w-full max-w-[1440px] mx-auto space-y-4 md:px-0")}>
            <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
                <div className="h-1.5 bg-linear-to-r from-primary to-blue-400" />
                <div className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex min-w-0 items-center gap-4">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-primary to-blue-400 text-primary-content shadow-md shadow-primary/25">
                            {isEditMode ? <SquarePen size={24} /> : <PackagePlus size={24} />}
                        </span>
                        <div className="min-w-0">
                            <h1 className="truncate text-xl font-bold">{isEditMode ? "Edit Pembelian" : "Input Pembelian"}</h1>
                            <p className="truncate text-sm text-base-content/60">
                                {isEditMode
                                    ? <>No. Transaksi <b className="text-base-content">{idTransaksi}</b></>
                                    : "Pilih supplier, scan/cari barang, lalu simpan."}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        {/* Stepper: langkah yang sudah bisa dibuka dapat diklik */}
                        <div className="flex min-w-0 flex-1 items-center gap-1 rounded-xl bg-base-200 p-1 lg:flex-none">
                            {stepsConfig.map((s) => {
                                const IconComponent = s.icon;
                                const isCompleted = step > s.id;
                                const isActive = step === s.id;
                                const bisa = bisaKeLangkah(s.id);

                                return (
                                    <button
                                        key={s.id}
                                        type="button"
                                        disabled={!bisa || isActive}
                                        onClick={() => setStep(s.id)}
                                        className={cn(
                                            "flex min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-2 text-xs font-semibold transition-colors sm:px-3 sm:text-sm lg:flex-none",
                                            isActive && "bg-linear-to-r from-primary to-blue-400 text-primary-content shadow-md shadow-primary/25",
                                            !isActive && isCompleted && "text-primary hover:bg-base-100 cursor-pointer",
                                            !isActive && !isCompleted && bisa && "text-base-content/70 hover:bg-base-100 cursor-pointer",
                                            !isActive && !bisa && "text-base-content/35 cursor-not-allowed"
                                        )}
                                    >
                                        <span className={cn(
                                            "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px]",
                                            isActive ? "bg-primary-content/20" : isCompleted ? "bg-primary/15" : "bg-base-300/70"
                                        )}>
                                            {isCompleted ? <Check size={12} strokeWidth={3} /> : <IconComponent size={12} />}
                                        </span>
                                        <span className="truncate">{s.label}</span>
                                    </button>
                                );
                            })}
                        </div>

                        {isEditMode && (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleBatalEdit}
                                className="shrink-0 rounded-xl"
                            >
                                Batal Edit
                            </Button>
                        )}
                    </div>
                </div>
            </div>

            <div className="transition-all duration-300 animate-in fade-in-50 slide-in-from-bottom-2">
                {renderStepContent()}
            </div>

            <Modal 
                isOpen={isModalOpen} 
                onClose={handleCloseModal} 
                title={selectedItem ? "Edit Harga Item" : ""}
                subtitle="Harga baru berlaku untuk pembelian ini dan seterusnya"
                icon={<Tag size={20} />}
                className="max-w-[640px]"
            >
                <FormInputHarga 
                    onClose={handleCloseModal} 
                    initialData={selectedItem}
                    hargaItem={hargaItem}
                />
            </Modal>
        </div>
    );
}