"use client";

import { useKasirStore } from "@/src/store/useKasirStore";
import { addTransaksiKasir, editTransaksiKasir } from "@/src/features/penjualan/action";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { KasirPayload, EditKasirPayload } from "@/src/types/penjualan";
import { StrukData } from "@/src/types/struk";
import { Pengaturan } from "@/src/types/pengaturan";
import { Button } from "../ui/Button";
import { useToast } from "@/src/context/ToastContext";
import { usePengaturanKlien } from "@/src/context/HakAksesContext";
import { cn } from "@/src/lib/cn";
import { ArrowLeft, Banknote, CalendarDays, CreditCard, Printer, QrCode, Save, UserRound, Wallet } from "lucide-react";
import moment from "moment-timezone";

interface StepPembayaranProps {
    initialUser: { nama: string } | null;
    pengaturan: Pengaturan;
}

const KOLOM_METODE: Record<number, string> = { 1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-3" };

const METODE_LABEL: Record<string, string> = {
    "1": "Tunai (Cash)",
    "2": "Kredit",
    "3": "QRIS / E-Wallet",
};

export function StepPembayaran({ initialUser, pengaturan }: StepPembayaranProps) {
    const { 
        listPelanggan, 
        listBarang, 
        metode, 
        setMetode, 
        total, 
        dateKasir, 
        // user, 
        prevStep, 
        resetKasir 
    } = useKasirStore();

    const [isPending, setIsPending] = useState(false);
    // kunci langsung (tanpa menunggu render) agar klik ganda tidak mengirim transaksi dua kali
    const sedangKirim = useRef(false);
    // buat nentuin tombol mana yang lagi loading (Simpan vs Simpan & Cetak)
    const [aksiAktif, setAksiAktif] = useState<"simpan" | "cetak" | null>(null);
    const { showToast } = useToast();
    
    const searchParams = useSearchParams();
    const idTransaksiEdit = searchParams.get("id"); 
    const isEditMode = !!idTransaksiEdit;
    const router = useRouter();

    // metode yang aktif (Pengaturan → Aturan Transaksi); saat edit, metode lama transaksi tetap bisa dipakai
    const { metodeAktif } = usePengaturanKlien();
    const metodeAwal = useRef(metode);
    const metodeBoleh = (kode: string) => metodeAktif.includes(kode) || (isEditMode && kode === metodeAwal.current);

    useEffect(() => {
        if (!metode || !metodeBoleh(metode)) {
            // metode bawaan dari menu Pengaturan
            setMetode(metodeAktif.includes(pengaturan.metodeDefault) ? pengaturan.metodeDefault : (metodeAktif[0] ?? "2"));
        }
    }, [metode, setMetode, pengaturan.metodeDefault, metodeAktif]); // eslint-disable-line react-hooks/exhaustive-deps

    const bukaHalamanStruk = () => {
        const strukData: StrukData = {
            tanggal: dateKasir ? new Date(dateKasir).toISOString() : new Date().toISOString(),
            pelanggan: listPelanggan?.namaPelanggan ?? "-",
            kasir: initialUser?.nama ?? "-",
            metode: METODE_LABEL[metode] ?? "-",
            items: listBarang.map((item) => ({
                namaItem: item.namaItem,
                jumlah: item.jumlah,
                harga: item.harga,
            })),
            total: total ?? 0,
            koperasi: {
                nama: pengaturan.namaKoperasi,
                alamat: pengaturan.alamat,
                telepon: [pengaturan.telepon1, pengaturan.telepon2].filter(Boolean).join(" / "),
            },
            pesan: pengaturan.pesanStruk,
            ukuranKertas: pengaturan.ukuranStruk,
        };

        sessionStorage.setItem("struk-data", JSON.stringify(strukData));

        const jendelaBaru = window.open("/struk", "_blank");
        if (!jendelaBaru) {
            showToast("Popup diblokir browser, izinkan popup untuk mencetak.", "error");
        }
    };

    const handleBayar = async (cetak: boolean) => {
        if (sedangKirim.current) return;

        if (!listPelanggan || !listPelanggan.kodePelanggan || !listPelanggan.namaPelanggan) {
            showToast("Pelanggan belum dipilih", "error");
            return;
        }

        if (!metode) {
            showToast("Metode belum dipilih", "error");
            return;
        }

        const dataKasir = listBarang.map(item => ({
            barcode: item.barcode,
            kodeItem: item.kodeItem,
            namaItem: item.namaItem,
            jenis: item.jenis,
            jumlah: item.jumlah,
            satuan: item.satuan,
            harga: item.harga,
        }));

        const dataPelanggan = {
            kodePelanggan: listPelanggan.kodePelanggan,
            namaPelanggan: listPelanggan.namaPelanggan,
            sumberPelanggan: listPelanggan.sumberPelanggan,
        };

        const basePayload = {
            userBuat: initialUser?.nama || "Kasir System",
            total: total,
            metode: Number(metode),
            startDate: dateKasir,
            dataKasir,
            dataPelanggan,
        };

        sedangKirim.current = true;
        setIsPending(true);
        setAksiAktif(cetak ? "cetak" : "simpan");

        try {
            let result;

            if (isEditMode && idTransaksiEdit) {
                const editPayload: EditKasirPayload = {
                    ...basePayload,
                    idTransaksi: idTransaksiEdit
                };
                result = await editTransaksiKasir(editPayload);
            } else {
                const addPayload: KasirPayload = basePayload;
                result = await addTransaksiKasir(addPayload);
            }

            if (result.error) {
                showToast(result.error, "error");
            } else if (result.success) {
                showToast(typeof result.success === "string" ? result.success : "Transaksi berhasil disimpan.", "success");

                if (cetak) {
                    bukaHalamanStruk();
                }

                resetKasir();

                if (isEditMode) {
                    router.push("/inputKasir");
                } else {
                    // form langsung siap untuk pelanggan berikutnya, data item/pelanggan diperbarui di belakang
                    router.refresh();
                }
            }
        } catch (error) {
            console.error("Simpan transaksi kasir gagal:", error);
            showToast("Koneksi terputus. Data transaksi tidak hilang, silakan periksa koneksi lalu tekan Simpan kembali.", "error");
        } finally {
            sedangKirim.current = false;
            setIsPending(false);
            setAksiAktif(null);
        }
    };

    const pilihanMetode = [
        { kode: "1", label: "Tunai", ket: "Cash", icon: Banknote },
        { kode: "2", label: "Kredit", ket: "Bayar nanti", icon: CreditCard },
        { kode: "3", label: "QRIS", ket: "E-Wallet", icon: QrCode },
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
                            {isEditMode ? "Konfirmasi Perubahan" : "Metode Pembayaran Kasir"}
                        </h3>
                        <p className="text-xs text-base-content/60">Pilih metode, periksa rincian, lalu simpan.</p>
                    </div>
                </div>

                <div className={cn("grid gap-2 sm:gap-3", KOLOM_METODE[pilihanMetode.length] ?? "grid-cols-3")}>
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
                        <span>{listBarang.length} jenis · {totalQty.toLocaleString("id-ID")} qty</span>
                    </div>
                    <div className="divide-y divide-base-200 max-h-[40vh] overflow-y-auto">
                        {listBarang.map((item) => (
                            <div key={item.kodeItem} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                                <div className="min-w-0 flex-1">
                                    <div className="truncate font-medium">{item.namaItem}</div>
                                    <div className="text-xs text-base-content/50 whitespace-nowrap">
                                        {item.jumlah.toLocaleString("id-ID")} × Rp {item.harga.toLocaleString("id-ID")}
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
                        <span className="flex items-center gap-1.5 text-base-content/60"><UserRound size={15} /> Pelanggan</span>
                        <span className="truncate font-semibold">{listPelanggan?.namaPelanggan}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-1.5 text-base-content/60 whitespace-nowrap"><Wallet size={15} /> Petugas Kasir</span>
                        <span className="truncate font-semibold">{initialUser?.nama || "-"}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-1.5 text-base-content/60"><CalendarDays size={15} /> Tanggal</span>
                        <span className="font-semibold whitespace-nowrap">{dateKasir ? moment(dateKasir).format("DD/MM/YYYY HH:mm") : "-"}</span>
                    </div>
                </div>

                <div className="rounded-xl bg-linear-to-br from-primary to-blue-400 p-4 text-primary-content shadow-md shadow-primary/25">
                    <span className="block text-[11px] font-semibold uppercase tracking-wider opacity-80">Total Tagihan</span>
                    <span className="block break-words text-3xl font-black leading-tight tracking-tight">Rp {(total ?? 0).toLocaleString("id-ID")}</span>
                    <span className="mt-1 block text-xs opacity-80">Metode: {METODE_LABEL[metode] ?? "-"}</span>
                </div>

                <div className="flex flex-col gap-2">
                    <Button
                        variant="primary"
                        onClick={() => handleBayar(false)}
                        isLoading={isPending && aksiAktif === "simpan"}
                        disabled={isPending || listBarang.length === 0}
                        className="w-full flex gap-2 rounded-xl h-12 text-base disabled:bg-base-300"
                    >
                        <Save size={18} />
                        {isPending && aksiAktif === "simpan" ? "Menyimpan..." : "Simpan"}
                    </Button>
                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            onClick={prevStep}
                            disabled={isPending}
                            className="rounded-xl h-11"
                            aria-label="Kembali"
                        >
                            <ArrowLeft size={18} />
                        </Button>
                        <Button
                            variant="outline"
                            onClick={() => handleBayar(true)}
                            isLoading={isPending && aksiAktif === "cetak"}
                            disabled={isPending || listBarang.length === 0}
                            className="flex-1 flex gap-2 rounded-xl h-11"
                        >
                            <Printer size={18} />
                            {isPending && aksiAktif === "cetak" ? "Memproses..." : "Simpan & Cetak"}
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
