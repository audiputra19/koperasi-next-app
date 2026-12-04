'use client';

import { Autocomplete } from "@/src/components/ui/AutoComplete";
import { Button } from "@/src/components/ui/Button";
import { useToast } from "@/src/context/ToastContext";
import { simpanPreOrder } from "@/src/features/penjualan/action";
import { PreOrder } from "@/src/types/belanja";
import { DaftarItem } from "@/src/types/menu";
import { Info, PackageSearch, Save, Trash2 } from "lucide-react";
import moment from "moment-timezone";
import { useMemo, useRef, useState } from "react";

interface FormPreOrderProps {
    initialData: PreOrder | null;
    daftarItem: DaftarItem[];
    onSuccess: () => void;
}

interface BarisItem {
    kodeItem: string;
    namaItem: string;
    satuan: string;
    stok: number;
    hargaJual: number;
    kuota: number | '';
    maksPerAnggota: number | '';
    terpesan: number;
}

const FORMAT_INPUT = "YYYY-MM-DDTHH:mm";

const angka = (raw: string): number | '' => raw === '' ? '' : Math.max(0, Number(raw));

export default function FormPreOrder({ initialData, daftarItem, onSuccess }: FormPreOrderProps) {
    const sekarang = moment().tz("Asia/Jakarta");
    const [judul, setJudul] = useState(initialData?.judul ?? "");
    const [keterangan, setKeterangan] = useState(initialData?.keterangan ?? "");
    const [mulai, setMulai] = useState(
        initialData ? moment(initialData.tanggalMulai).tz("Asia/Jakarta").format(FORMAT_INPUT) : sekarang.format(FORMAT_INPUT)
    );
    const [selesai, setSelesai] = useState(
        initialData
            ? moment(initialData.tanggalSelesai).tz("Asia/Jakarta").format(FORMAT_INPUT)
            : sekarang.clone().add(7, "days").endOf("day").format(FORMAT_INPUT)
    );
    const [items, setItems] = useState<BarisItem[]>(
        () => (initialData?.items ?? []).map((item) => ({
            kodeItem: item.kodeItem,
            namaItem: item.namaItem,
            satuan: item.satuan,
            stok: Number(daftarItem.find((d) => d.kode === item.kodeItem)?.stok ?? 0),
            hargaJual: Number(daftarItem.find((d) => d.kode === item.kodeItem)?.hargaJual ?? item.harga ?? 0),
            kuota: item.kuota,
            maksPerAnggota: item.maksPerAnggota,
            terpesan: item.terpesan,
        }))
    );
    const [isPending, setIsPending] = useState(false);
    const prosesRef = useRef(false);
    const { showToast } = useToast();

    const pilihanItem = useMemo(
        () => daftarItem.filter((d) => !items.some((item) => item.kodeItem === d.kode)),
        [daftarItem, items]
    );

    const tambahItem = (d: DaftarItem) => {
        setItems((prev) => [...prev, {
            kodeItem: d.kode,
            namaItem: d.nama,
            satuan: d.satuan,
            stok: Number(d.stok ?? 0),
            hargaJual: Number(d.hargaJual ?? 0),
            kuota: 0,
            maksPerAnggota: 0,
            terpesan: 0,
        }]);
    };

    const ubahItem = (kodeItem: string, data: Partial<BarisItem>) => {
        setItems((prev) => prev.map((item) => item.kodeItem === kodeItem ? { ...item, ...data } : item));
    };

    const handleSimpan = async (e: React.FormEvent) => {
        e.preventDefault();
        if (prosesRef.current) return;

        if (items.length === 0) {
            showToast("Pilih minimal 1 item untuk pre order.", "error");
            return;
        }
        if (!moment(selesai).isAfter(moment(mulai))) {
            showToast("Tanggal selesai harus setelah tanggal mulai.", "error");
            return;
        }
        const tanpaHarga = items.find((item) => !(item.hargaJual > 0));
        if (tanpaHarga) {
            showToast(`"${tanpaHarga.namaItem}" belum punya harga jual. Atur dulu di Daftar Item.`, "error");
            return;
        }

        prosesRef.current = true;
        setIsPending(true);

        try {
            const result = await simpanPreOrder({
                idPo: initialData?.idPo,
                judul,
                keterangan,
                tanggalMulai: mulai,
                tanggalSelesai: selesai,
                items: items.map((item) => ({
                    kodeItem: item.kodeItem,
                    kuota: Number(item.kuota || 0),
                    maksPerAnggota: Number(item.maksPerAnggota || 0),
                })),
            });

            if (result.error) {
                showToast(result.error, "error");
                return;
            }

            showToast(result.success || "Pre order tersimpan.", "success");
            onSuccess();
        } finally {
            prosesRef.current = false;
            setIsPending(false);
        }
    };

    const inputClass = "input h-11 w-full rounded-xl";

    return (
        <form onSubmit={handleSimpan} className="space-y-5 text-sm">
            {/* informasi pre order */}
            <div className="space-y-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-base-content/50">Informasi Pre Order</p>
                <div>
                    <label className="mb-1.5 block text-sm font-medium text-base-content/80">Judul Pre Order</label>
                    <input
                        type="text"
                        className={inputClass}
                        placeholder="Contoh: Pre Order Beras Akhir Bulan"
                        value={judul}
                        onChange={(e) => setJudul(e.target.value)}
                        maxLength={255}
                        required
                    />
                </div>
                <div>
                    <label className="mb-1.5 block text-sm font-medium text-base-content/80">Keterangan <span className="font-normal text-base-content/50">(opsional)</span></label>
                    <textarea
                        className="textarea w-full rounded-xl"
                        placeholder="Info untuk anggota, mis. syarat pengambilan, pembayaran, dll."
                        rows={2}
                        value={keterangan}
                        onChange={(e) => setKeterangan(e.target.value)}
                    />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-base-content/80">Mulai</label>
                        <input
                            type="datetime-local"
                            className={inputClass}
                            value={mulai}
                            onChange={(e) => setMulai(e.target.value)}
                            required
                        />
                    </div>
                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-base-content/80">Selesai</label>
                        <input
                            type="datetime-local"
                            className={inputClass}
                            value={selesai}
                            min={mulai || undefined}
                            onChange={(e) => setSelesai(e.target.value)}
                            required
                        />
                    </div>
                </div>
            </div>

            {/* item pre order */}
            <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-base-content/50">Item Pre Order</p>
                    <span className="whitespace-nowrap text-xs text-base-content/50">{items.length} item</span>
                </div>
                <Autocomplete
                    options={pilihanItem}
                    placeholder="Cari nama / kode item untuk ditambahkan..."
                    valueKey="kode"
                    labelKey="nama"
                    onSelect={tambahItem}
                />
                <p className="flex gap-2 rounded-xl bg-primary/5 p-3 text-xs text-base-content/70">
                    <Info size={15} className="mt-0.5 shrink-0 text-primary" />
                    <span>Harga mengikuti harga jual di Daftar Item. <b>Kuota</b> = total maksimal untuk semua anggota, <b>Maks/Anggota</b> = batas per anggota. Isi 0 untuk tanpa batas.</span>
                </p>

                {items.length === 0 ? (
                    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-base-300 py-8 text-base-content/50">
                        <PackageSearch size={30} />
                        <p className="text-xs">Belum ada item dipilih</p>
                    </div>
                ) : (
                    <div className="divide-y divide-base-200 overflow-hidden rounded-xl border border-base-300">
                        {items.map((item) => (
                            <div key={item.kodeItem} className="flex flex-wrap items-center gap-x-3 gap-y-2.5 px-4 py-3 md:flex-nowrap">
                                <div className="min-w-0 flex-1 basis-full md:basis-auto">
                                    <div className="flex items-start gap-2">
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate font-medium">{item.namaItem}</p>
                                            <p className="truncate text-xs text-base-content/50">
                                                {item.kodeItem} · {item.satuan} · Stok {item.stok.toLocaleString("id-ID")}
                                                {item.terpesan > 0 && <> · Terpesan <b className="text-base-content">{item.terpesan.toLocaleString("id-ID")}</b></>}
                                            </p>
                                            <p className="text-xs font-semibold">
                                                {item.hargaJual > 0 ? `Rp ${item.hargaJual.toLocaleString("id-ID")}` : <span className="text-error">Harga jual belum ada</span>}
                                            </p>
                                        </div>
                                        <div className="tooltip tooltip-left md:hidden" data-tip={item.terpesan > 0 ? "Sudah dipesan, tidak bisa dihapus" : "Hapus"}>
                                            <button
                                                type="button"
                                                aria-label="Hapus"
                                                className="cursor-pointer rounded-full p-1.5 text-base-content/50 hover:bg-base-200 hover:text-error disabled:cursor-not-allowed disabled:opacity-40"
                                                disabled={item.terpesan > 0}
                                                onClick={() => setItems((prev) => prev.filter((i) => i.kodeItem !== item.kodeItem))}
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                                <label className="flex w-[calc(50%-6px)] flex-col gap-1 md:w-28">
                                    <span className="text-[11px] font-medium text-base-content/60">Kuota</span>
                                    <input
                                        type="number"
                                        min={0}
                                        step={1}
                                        className="input input-sm h-9 w-full rounded-lg text-center"
                                        value={item.kuota}
                                        onChange={(e) => ubahItem(item.kodeItem, { kuota: angka(e.target.value) })}
                                    />
                                </label>
                                <label className="flex w-[calc(50%-6px)] flex-col gap-1 md:w-28">
                                    <span className="text-[11px] font-medium text-base-content/60">Maks/Anggota</span>
                                    <input
                                        type="number"
                                        min={0}
                                        step={1}
                                        className="input input-sm h-9 w-full rounded-lg text-center"
                                        value={item.maksPerAnggota}
                                        onChange={(e) => ubahItem(item.kodeItem, { maksPerAnggota: angka(e.target.value) })}
                                    />
                                </label>
                                <div className="tooltip tooltip-left hidden md:block" data-tip={item.terpesan > 0 ? "Sudah dipesan, tidak bisa dihapus" : "Hapus"}>
                                    <button
                                        type="button"
                                        aria-label="Hapus"
                                        className="cursor-pointer rounded-full p-1.5 text-base-content/50 hover:bg-base-200 hover:text-error disabled:cursor-not-allowed disabled:opacity-40"
                                        disabled={item.terpesan > 0}
                                        onClick={() => setItems((prev) => prev.filter((i) => i.kodeItem !== item.kodeItem))}
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* tombol menempel di bawah popup */}
            <div className="sticky -bottom-5 -mx-5 -mb-5 flex justify-end gap-2 border-t border-base-300 bg-base-100 px-5 py-4">
                <Button type="submit" variant="primary" className="h-11 w-full gap-2 rounded-xl sm:w-auto" isLoading={isPending}>
                    <Save size={16} /> {initialData ? "Simpan Perubahan" : "Buat Pre Order"}
                </Button>
            </div>
        </form>
    );
}
