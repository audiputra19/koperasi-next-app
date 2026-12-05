'use client';

import { Button } from "@/src/components/ui/Button";
import { cn } from "@/src/lib/cn";
import { DaftarItem } from "@/src/types/menu";
import { Package, PackageSearch, ShoppingCart, Store, Clock } from "lucide-react";
import { Autocomplete } from "@/src/components/ui/AutoComplete";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { DataPelanggan } from "@/src/types/belanja";
import { useBelanjaStore } from "@/src/store/useBelanjaStore";
import { SessionPayload } from "@/src/types/auth";
import Modal from "@/src/components/ui/Modal";
import { useToast } from "@/src/context/ToastContext";
import FormKeranjang from "./FormKeranjang";
import { createPortal } from "react-dom";

// kartu dirender bertahap (ditambah saat scroll mendekati bawah), agar halaman & animasi sidebar ringan
const KARTU_PER_TAHAP = 60;

interface DaftarItemClientProps {
    dataAwal: DaftarItem[];
    session: SessionPayload | null;
    pesanTutup?: string | null; // diisi = order belanja sedang ditutup
}

export default function BelanjaClient({ dataAwal, session, pesanTutup }: DaftarItemClientProps) {
    const [keyword, setKeyword] = useState<string>("");
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isSticky, setIsSticky] = useState(false);
    const sentinelRef = useRef<HTMLDivElement>(null);
    const { listBarang, total } = useBelanjaStore();
    const { showToast } = useToast();

    // keranjang disimpan di localStorage, tampilkan setelah di client saja
    const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);

    // tandai search sedang menempel: sentinel di atasnya sudah lewat ke bawah navbar
    useEffect(() => {
        const sentinel = sentinelRef.current;
        if (!sentinel) return;

        const observer = new IntersectionObserver(
            ([entry]) => setIsSticky(!entry.isIntersecting),
            { rootMargin: "-62px 0px 0px 0px" }
        );
        observer.observe(sentinel);

        return () => observer.disconnect();
    }, []);

    const jumlahKeranjang = listBarang.reduce((sum, item) => sum + item.jumlah, 0);

    const filteredItems = useMemo(() => {
        const q = keyword.trim().toLowerCase();
        if (!q) return dataAwal;
        return dataAwal.filter((item) =>
            (item.nama ?? "").toLowerCase().includes(q) ||
            (item.barcode ?? "").toLowerCase().includes(q) ||
            (item.kode ?? "").toLowerCase().includes(q)
        );
    }, [dataAwal, keyword]);

    // render bertahap: mulai dari awal lagi tiap hasil search berubah
    const [jumlahTampil, setJumlahTampil] = useState(KARTU_PER_TAHAP);
    const [itemsSebelum, setItemsSebelum] = useState(filteredItems);
    if (itemsSebelum !== filteredItems) {
        setItemsSebelum(filteredItems);
        setJumlahTampil(KARTU_PER_TAHAP);
    }
    const penandaBawahRef = useRef<HTMLDivElement>(null);
    const masihAdaKartu = jumlahTampil < filteredItems.length;
    useEffect(() => {
        const penanda = penandaBawahRef.current;
        if (!masihAdaKartu || !penanda) return;
        const pengamat = new IntersectionObserver((entri) => {
            if (entri[0]?.isIntersecting) setJumlahTampil((n) => n + KARTU_PER_TAHAP);
        }, { rootMargin: "800px 0px" });
        pengamat.observe(penanda);
        return () => pengamat.disconnect();
    }, [masihAdaKartu, jumlahTampil]);

    const handleCart = (p: DaftarItem) => {
        const diKeranjang = listBarang.find((b) => b.kodeItem === p.kode)?.jumlah ?? 0;
        if (diKeranjang >= Number(p.stok)) {
            showToast(`Stok "${p.nama}" tidak mencukupi!`, "error");
            return;
        }

        const dataPelanggan: DataPelanggan = {
            kodePelanggan: String(session?.userId),
            namaPelanggan: String(session?.nama),
        };

        const dataBelanja = {
            barcode: p.barcode,
            kodeItem: p.kode,
            namaItem: p.nama,
            jenis: p.jenis,
            jumlah: 1,
            satuan: p.satuan,
            harga: p.hargaJual,
        };

        useBelanjaStore.getState().setListPelanggan(dataPelanggan);
        useBelanjaStore.getState().addBarang(dataBelanja);
    };

    return (
        // animasi sidebar cara biasa: kartu ikut melebar perlahan (kartu di luar layar dilewati, jadi tetap ringan)
        <div className="w-full max-w-[1440px]" data-animasi-sidebar="ikut">
            <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
                <div className="h-1.5 bg-linear-to-r from-primary to-blue-400" />
                <div className="flex items-center gap-4 p-4 sm:p-5">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-primary to-blue-400 text-primary-content shadow-md shadow-primary/25">
                        <Store size={24} />
                    </span>
                    <div className="min-w-0">
                        <h1 className="text-xl font-bold">Belanja</h1>
                        <p className="truncate text-sm text-base-content/60">
                            Halo, {session?.nama?.split(" ").slice(0, 2).join(" ")} · {filteredItems.length} barang tersedia
                        </p>
                    </div>
                </div>
            </div>

            {pesanTutup && (
                <div className="mt-3 flex items-start gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-4">
                    <Clock size={20} className="mt-0.5 shrink-0 text-primary" />
                    <div className="min-w-0">
                        <p className="text-sm font-bold">Order belum bisa dikirim</p>
                        <p className="text-sm text-base-content/70">{pesanTutup}</p>
                    </div>
                </div>
            )}

            {/* search menempel di bawah navbar (navbar ±57px, sm ke atas ±61px) saat di-scroll */}
            <div ref={sentinelRef} className="h-px mt-[3px]" />
            <div
                className={cn(
                    "sticky top-[56px] sm:top-[60px] z-30 -mx-5 px-5 py-3 border-b",
                    "transition-[background-color,box-shadow,border-color] duration-300 ease-out",
                    isSticky
                        ? "bg-base-100 shadow-md border-base-300"
                        : "bg-base-200 shadow-none border-transparent"
                )}
            >
                <div className="w-full max-w-md">
                    <Autocomplete
                        options={dataAwal}
                        placeholder="Ketik nama atau barcode item..."
                        selectedValue={keyword}
                        keepSelected
                        valueKey="barcode"
                        labelKey="nama"
                        onSelect={(selected) => setKeyword(selected.nama)}
                        onQueryChange={setKeyword}
                    />
                </div>
            </div>

            {filteredItems.length === 0 ? (
                <div className="mt-16 flex flex-col items-center gap-3 text-base-content/50">
                    <span className="flex h-16 w-16 items-center justify-center rounded-full bg-base-100 shadow-sm">
                        <PackageSearch size={30} className="text-primary/70" />
                    </span>
                    <p className="text-sm">Barang tidak ditemukan</p>
                </div>
            ) : (
                <div className={cn(
                    "grid grid-cols-2 gap-3 mt-2 pb-24",
                    "md:grid-cols-3",
                    "lg:grid-cols-4 lg:gap-5",
                    "xl:grid-cols-5"
                )}>
                    {filteredItems.slice(0, jumlahTampil).map((item) => {
                        const stok = Number(item.stok);
                        const harga = Number(item.hargaJual ?? 0);
                        const stokRendah = stok <= Number(item.stokMinimal ?? 0);

                        return (
                            <div
                                key={item.kode}
                                className={cn(
                                    // kartu di luar layar tidak disusun/digambar (ringan saat scroll & animasi sidebar)
                                    "[content-visibility:auto] [contain-intrinsic-size:auto_250px]",
                                    "flex flex-col overflow-hidden rounded-2xl",
                                    "border border-base-300 bg-base-100 shadow-sm",
                                    "transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg"
                                )}
                            >
                                <div className="relative flex h-24 items-center justify-center bg-linear-to-br from-primary/10 to-blue-400/5">
                                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-base-100 shadow-sm">
                                        <Package size={26} className="text-primary" />
                                    </span>
                                    <span
                                        className={cn(
                                            "absolute right-2 top-2 rounded-full bg-base-100/90 px-2 py-0.5 text-[11px] font-semibold shadow-sm",
                                            stokRendah
                                                ? "text-error"
                                                : "text-base-content/70"
                                        )}
                                    >
                                        Stok {stok.toLocaleString("id-ID")}
                                    </span>
                                </div>

                                <div className="flex flex-1 flex-col gap-1 p-3 text-sm">
                                    <span className="text-[11px] font-semibold uppercase tracking-wide text-base-content/50">
                                        {item.jenis}
                                    </span>
                                    <div className="line-clamp-2 min-h-[2.5em] font-medium">
                                        {item.nama}
                                    </div>
                                    <div className="mt-1 flex flex-wrap items-baseline gap-x-1">
                                        <span className="text-lg font-bold text-primary">
                                            Rp {harga.toLocaleString("id-ID")}
                                        </span>
                                        <span className="text-xs text-base-content/50">
                                            / {item.satuan}
                                        </span>
                                    </div>

                                    <Button
                                        variant="primary"
                                        className="mt-auto w-full flex gap-2 rounded-xl"
                                        disabled={harga <= 0}
                                        onClick={() => handleCart(item)}
                                    >
                                        <ShoppingCart size={18} /> Keranjang
                                    </Button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
            {masihAdaKartu && <div ref={penandaBawahRef} className="h-px" />}

            {/* dirender ke body: saat animasi sidebar isi halaman diberi lapisan sendiri (transform),
                elemen fixed di dalamnya akan ikut bergeser */}
            {mounted && jumlahKeranjang > 0 && createPortal(
                <button
                    className={cn(
                        "fixed bottom-[78px] right-4 z-30 flex items-center gap-2 rounded-full p-3.5",
                        "bg-success text-success-content font-bold cursor-pointer hover:opacity-90",
                        "border-2 border-white shadow-[0_6px_20px_rgba(0,0,0,0.35)]",
                        "sm:bottom-6 sm:right-6 sm:px-5 sm:py-3"
                    )}
                    onClick={() => setIsModalOpen(true)}
                >
                    <span className="relative">
                        <ShoppingCart size={22} />
                        <span className="absolute -right-2.5 -top-2.5 min-w-5 h-5 px-1 rounded-full bg-error text-error-content text-[11px] leading-5 text-center sm:hidden">
                            {jumlahKeranjang}
                        </span>
                    </span>
                    <span className="hidden sm:inline">{jumlahKeranjang}</span>
                    <span className="hidden sm:inline text-sm">· Rp {total.toLocaleString("id-ID")}</span>
                </button>,
                document.body
            )}

            <Modal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title="Keranjang"
                subtitle="Periksa jumlah barang sebelum order"
                icon={<ShoppingCart size={20} />}
            >
                <FormKeranjang dataItem={dataAwal} onClose={() => setIsModalOpen(false)} pesanTutup={pesanTutup} />
            </Modal>
        </div>
    );
}