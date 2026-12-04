"use client";

import { StepInputBarang } from "@/src/components/inputKasir/StepInputBarang";
import { StepInputPelanggan } from "@/src/components/inputKasir/StepInputPelanggan";
import { StepPembayaran } from "@/src/components/inputKasir/StepPembayaran";
import { Pengaturan } from "@/src/types/pengaturan";
import { Button } from "@/src/components/ui/Button";
import { cn } from "@/src/lib/cn";
import { DaftarItem, DaftarPelanggan } from "@/src/types/menu";
import { Check, CreditCard, ShoppingBag, SquarePen, Store, User } from "lucide-react"; // Install lucide-react jika belum
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useKasirStore } from "../../../../store/useKasirStore";
import { PenjualanService } from "@/src/features/penjualan/penjualan.service";
import { SessionPayload } from "@/src/types/auth";

interface InputKasirClientProps {
    dataPelanggan: DaftarPelanggan[];
    dataItem: DaftarItem[];
    initialUser: { nama: string } | null;
    pengaturan: Pengaturan;
    session: SessionPayload | null;
}

export function InputKasirClient({ dataPelanggan, dataItem, initialUser, session, pengaturan }: InputKasirClientProps) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const idTransaksi = searchParams.get("id");
    const isEditMode = !!idTransaksi;
    const { step, resetKasir, setStep, listPelanggan, listBarang } = useKasirStore((state) => state);
    // mode edit: jumlah lama di transaksi ini (stoknya sudah terpotong, jadi ikut dihitung sebagai stok tersedia)
    const [jumlahAwalEdit, setJumlahAwalEdit] = useState<{ id: string; data: Record<string, number> } | null>(null);
    const jumlahAwal = useMemo(
        () => (jumlahAwalEdit && jumlahAwalEdit.id === idTransaksi ? jumlahAwalEdit.data : {}),
        [jumlahAwalEdit, idTransaksi]
    );

    // stok yang bisa dipakai per item di keranjang
    const stokTersedia = useMemo(() => {
        const hasil: Record<string, number> = {};
        listBarang.forEach((barang) => {
            const item = dataItem.find((i) => i.kode === barang.kodeItem);
            hasil[barang.kodeItem] = Number(item?.stok ?? 0) + (jumlahAwal[barang.kodeItem] ?? 0);
        });
        return hasil;
    }, [listBarang, dataItem, jumlahAwal]);

    const adaStokKurang = listBarang.some((barang) => barang.jumlah > (stokTersedia[barang.kodeItem] ?? 0));

    // stok tidak cukup: tidak boleh di langkah pembayaran
    useEffect(() => {
        if (step === 3 && adaStokKurang) setStep(2);
    }, [step, adaStokKurang, setStep]);

    // Data input tetap ada saat halaman di-refresh (sessionStorage), dikosongkan saat pindah halaman.
    // setTimeout + ref: di mode dev (StrictMode) efek dijalankan 2x, jangan sampai ikut mereset.
    const masihDiHalaman = useRef(false);
    useEffect(() => {
        masihDiHalaman.current = true;
        return () => {
            masihDiHalaman.current = false;
            setTimeout(() => {
                if (!masihDiHalaman.current) resetKasir();
            }, 0);
        };
    }, [resetKasir]);

    useEffect(() => {
        if (!idTransaksi) return;

        const loadDetail = async () => {
            try {
                const responseDetail = await PenjualanService.getDaftarPenjualanDetail(idTransaksi);
                const dataBarang = responseDetail.map((detail) => ({
                    barcode: detail.barcode,
                    kodeItem: detail.kodeItem,
                    namaItem: detail.namaItem,
                    jenis: detail.jenis || "",
                    jumlah: Number(detail.jumlah || 0),
                    satuan: detail.satuan || "",
                    harga: Number(detail.harga || 0),
                }));
                const awal: Record<string, number> = {};
                dataBarang.forEach((b) => { awal[b.kodeItem] = (awal[b.kodeItem] ?? 0) + b.jumlah; });
                setJumlahAwalEdit({ id: idTransaksi, data: awal });
                // barang masih ada di store = halaman di-refresh, perubahan yang belum disimpan dipertahankan
                if (useKasirStore.getState().listBarang.length === 0) {
                    useKasirStore.getState().setBarangFromEdit(dataBarang);
                }
            } catch (error) {
                console.error("Gagal mengambil detail transaksi:", error);
            }
        };

        loadDetail();
    }, [idTransaksi]);

    const handleBatalEdit = () => {
        resetKasir();
        router.push("/daftarPenjualan");
    };

    // Konfigurasi untuk tampilan Stepper
    const stepsConfig = [
        { id: 1, label: "Pelanggan", icon: User },
        { id: 2, label: "Pilih Barang", icon: ShoppingBag },
        { id: 3, label: "Pembayaran", icon: CreditCard },
    ];

    // langkah bisa diklik langsung selama syaratnya sudah terpenuhi
    const bisaKeLangkah = (id: number) => {
        if (id === 1) return true;
        if (id === 2) return !!listPelanggan?.kodePelanggan;
        return !!listPelanggan?.kodePelanggan && listBarang.length > 0 && !adaStokKurang;
    };

    const renderStepContent = () => {
        switch(step) {
            case 1:
                return <StepInputPelanggan dataPelanggan={dataPelanggan} session={session} isEditMode={isEditMode} />;
            case 2:
                return <StepInputBarang
                    dataItem={dataItem}
                    isEditMode={isEditMode}
                    stokTersedia={stokTersedia}
                    namaUser={initialUser?.nama}
                />;
            case 3:
                return <StepPembayaran initialUser={initialUser} pengaturan={pengaturan} />;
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
                            {isEditMode ? <SquarePen size={24} /> : <Store size={24} />}
                        </span>
                        <div className="min-w-0">
                            <h1 className="truncate text-xl font-bold">{isEditMode ? "Edit Penjualan" : "Input Kasir"}</h1>
                            <p className="truncate text-sm text-base-content/60">
                                {isEditMode
                                    ? <>No. Transaksi <b className="text-base-content">{idTransaksi}</b></>
                                    : "Pilih pelanggan, scan/cari barang, lalu simpan."}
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
        </div>
    );
}
