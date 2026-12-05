"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "../ui/Button";
import { cn } from "@/src/lib/cn";
import { ArrowLeft, Banknote, CalendarDays, Landmark, Save, Truck, UserRound, Wallet } from "lucide-react";
import moment from "moment-timezone";
import { useToast } from "@/src/context/ToastContext";
import { usePengaturanKlien } from "@/src/context/HakAksesContext";
import { usePembelianStore } from "@/src/store/usePembelianStore";
import { addTransaksiPembelian, editTransaksiPembelian } from "@/src/features/pembelian/action";
import { EditPembelianPayload, PembelianPayload } from "@/src/types/pembelian";

interface StepPembayaranProps {
    initialUser: { nama: string } | null;
}

export function StepPembayaran({ initialUser }: StepPembayaranProps) {
    const { 
        listSupplier, 
        listBarang, 
        metode,
        setMetode,
        total, 
        datePembelian, 
        // user, 
        prevStep, 
        resetPembelian
    } = usePembelianStore(); 

    const [isPending, setIsPending] = useState(false);
    // kunci langsung (tanpa menunggu render) agar klik ganda tidak mengirim pembelian dua kali
    const sedangKirim = useRef(false);
    const { showToast } = useToast();
    
    const searchParams = useSearchParams();
    const idTransaksiEdit = searchParams.get("id"); 
    const isEditMode = !!idTransaksiEdit;
    const router = useRouter();

    // metode yang aktif (Pengaturan → Aturan Transaksi); saat edit, metode lama transaksi tetap bisa dipakai
    const { metodePembelianAktif } = usePengaturanKlien();
    const metodeAwal = useRef(metode);
    const metodeBoleh = (kode: string) => metodePembelianAktif.includes(kode) || (isEditMode && kode === metodeAwal.current);

    useEffect(() => {
        if (!metode || !metodeBoleh(metode)) {
            setMetode(metodePembelianAktif.includes("2") ? "2" : (metodePembelianAktif[0] ?? "2"));
        }
    }, [metode, setMetode, metodePembelianAktif]); // eslint-disable-line react-hooks/exhaustive-deps

    const handleBeli = async () => {
        if (sedangKirim.current) return;

        if (!listSupplier || !listSupplier.kodeSupplier || !listSupplier.namaSupplier) {
            showToast("Supplier belum dipilih", "error");
            return;
        }

        const dataPembelian = listBarang.map(item => ({
            barcode: item.barcode,
            kodeItem: item.kodeItem,
            namaItem: item.namaItem,
            jenis: item.jenis,
            jumlah: item.jumlah,
            satuan: item.satuan,
            harga: item.harga,
            expiredDate: item.expireDate
        }));

        const dataSupplier = {
            kodeSupplier: listSupplier.kodeSupplier,
            namaSupplier: listSupplier.namaSupplier,
        };

        const basePayload = {
            userBuat: initialUser?.nama || "Kasir System",
            total: total,
            metode: Number(metode),
            startDate: datePembelian,
            dataPembelian,
            dataSupplier,
        };

        sedangKirim.current = true;
        setIsPending(true);

        // error jaringan ditangkap di sini agar halaman tidak diganti layar error
        // (kalau halaman diganti, data input ikut direset)
        try {
            let result;

            if (isEditMode && idTransaksiEdit) {
                const editPayload: EditPembelianPayload = {
                    ...basePayload,
                    idTransaksi: idTransaksiEdit
                };
                result = await editTransaksiPembelian(editPayload);
            } else {
                const addPayload: PembelianPayload = basePayload;
                result = await addTransaksiPembelian(addPayload);
            }

            if (result.error) {
                showToast(result.error, "error");
            } else if (result.success) {
                showToast(typeof result.success === "string" ? result.success : "Transaksi berhasil disimpan.", "success");
                resetPembelian();
                router.push("/daftarPembelian");
            }
        } catch (error) {
            console.error("Simpan transaksi pembelian gagal:", error);
            showToast("Koneksi terputus. Data pembelian tidak hilang, silakan periksa koneksi lalu tekan Simpan kembali.", "error");
        } finally {
            sedangKirim.current = false;
            setIsPending(false);
        }
    };

    const pilihanMetode = [
        { kode: "1", label: "Tunai", ket: "Cash", icon: Banknote },
        { kode: "2", label: "Transfer", ket: "Bank", icon: Landmark },
    ].filter((m) => metodeBoleh(m.kode));
    const totalQty = listBarang.reduce((sum, item) => sum + item.jumlah, 0);

    return (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-5 lg:items-start">
            {/* Kiri: metode bayar + rincian barang */}
            <div className="rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm sm:p-5 space-y-5 lg:col-span-3">
                <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <Wallet size={20} />
                    </span>
                    <div className="min-w-0">
                        <h3 className="text-lg font-bold">
                            {isEditMode ? "Konfirmasi Perubahan" : "Metode Pembayaran"}
                        </h3>
                        <p className="text-xs text-base-content/60">Pilih metode, periksa rincian, lalu simpan.</p>
                    </div>
                </div>

                <div className={cn("grid gap-2 sm:gap-3", pilihanMetode.length === 1 ? "grid-cols-1" : "grid-cols-2")}>
                    {pilihanMetode.map((m) => {
                        const Icon = m.icon;
                        const aktif = metode === m.kode;
                        return (
                            <button
                                key={m.kode}
                                type="button"
                                disabled={isPending}
                                onClick={() => setMetode(m.kode)}
                                className={cn(
                                    "flex min-w-0 flex-col items-center gap-1.5 rounded-xl border-2 px-2 py-3 text-center transition cursor-pointer disabled:cursor-not-allowed",
                                    aktif
                                        ? "border-primary bg-primary/5 text-primary shadow-sm"
                                        : "border-base-300 text-base-content/70 hover:border-primary/40 hover:bg-base-200"
                                )}
                            >
                                <span className={cn(
                                    "flex h-10 w-10 items-center justify-center rounded-full",
                                    aktif ? "bg-linear-to-br from-primary to-blue-400 text-primary-content shadow-md shadow-primary/25" : "bg-base-200"
                                )}>
                                    <Icon size={20} />
                                </span>
                                <span className="w-full truncate text-sm font-bold">{m.label}</span>
                                <span className="hidden w-full truncate text-[11px] text-base-content/50 sm:block">{m.ket}</span>
                            </button>
                        );
                    })}
                </div>

                <div className="overflow-hidden rounded-xl border border-base-300">
                    <div className="flex items-center justify-between bg-base-200 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-base-content/60">
                        <span>Rincian Barang</span>
                        <span className="whitespace-nowrap">{listBarang.length} jenis · {totalQty.toLocaleString("id-ID")} qty</span>
                    </div>
                    <div className="divide-y divide-base-200 max-h-[40vh] overflow-y-auto">
                        {listBarang.map((item) => (
                            <div key={item.kodeItem} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                                <div className="min-w-0 flex-1">
                                    <div className="truncate font-medium">{item.namaItem}</div>
                                    <div className="text-xs text-base-content/50 whitespace-nowrap">
                                        {item.jumlah.toLocaleString("id-ID")} × Rp {item.harga.toLocaleString("id-ID")}
                                        {item.expireDate && moment(item.expireDate).isValid() && (
                                            <> · Exp {moment(item.expireDate).format("DD/MM/YYYY")}</>
                                        )}
                                    </div>
                                </div>
                                <span className="shrink-0 font-semibold whitespace-nowrap">
                                    Rp {(item.harga * item.jumlah).toLocaleString("id-ID")}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Kanan: ringkasan & tombol simpan */}
            <div className="rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm sm:p-5 space-y-4 lg:col-span-2 lg:sticky lg:top-[80px]">
                <div className="space-y-2.5 rounded-xl bg-base-200 p-3 text-sm">
                    <div className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-1.5 text-base-content/60"><Truck size={15} /> Supplier</span>
                        <span className="truncate font-semibold">{listSupplier?.namaSupplier}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-1.5 text-base-content/60 whitespace-nowrap"><UserRound size={15} /> Petugas</span>
                        <span className="truncate font-semibold">{initialUser?.nama || "-"}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-1.5 text-base-content/60"><CalendarDays size={15} /> Tanggal</span>
                        <span className="font-semibold whitespace-nowrap">{datePembelian ? moment(datePembelian).format("DD/MM/YYYY HH:mm") : "-"}</span>
                    </div>
                </div>

                <div className="rounded-xl bg-linear-to-br from-primary to-blue-400 p-4 text-primary-content shadow-md shadow-primary/25">
                    <span className="block text-[11px] font-semibold uppercase tracking-wider opacity-80">Total Pembelian</span>
                    <span className="block break-words text-3xl font-black leading-tight tracking-tight">Rp {(total ?? 0).toLocaleString("id-ID")}</span>
                    <span className="mt-1 block text-xs opacity-80">Metode: {pilihanMetode.find((m) => m.kode === metode)?.label ?? "-"}</span>
                </div>

                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        onClick={prevStep}
                        disabled={isPending}
                        className="rounded-xl h-12"
                        aria-label="Kembali"
                    >
                        <ArrowLeft size={18} />
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleBeli}
                        isLoading={isPending}
                        disabled={isPending || listBarang.length === 0}
                        className="flex-1 flex gap-2 rounded-xl h-12 text-base disabled:bg-base-300"
                    >
                        <Save size={18} />
                        {isPending ? "Menyimpan..." : isEditMode ? "Simpan Perubahan" : "Simpan Pembelian"}
                    </Button>
                </div>
            </div>
        </div>
    );
}
