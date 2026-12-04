'use client';

import { Autocomplete } from "@/src/components/ui/AutoComplete";
import { Button } from "@/src/components/ui/Button";
import { useToast } from "@/src/context/ToastContext";
import { simpanPreOrder } from "@/src/features/penjualan/action";
import { PreOrder } from "@/src/types/belanja";
import { DaftarItem } from "@/src/types/menu";
import { PackageSearch, Trash2 } from "lucide-react";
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

    const inputClass = "input input-bordered w-full bg-base-100 input-md";

    return (
        <form onSubmit={handleSimpan} className="flex flex-col gap-3 text-sm">
            <div className="form-control w-full">
                <label className="label py-1"><span className="label-text font-medium text-sm">Judul Pre Order</span></label>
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

            <div className="form-control w-full">
                <label className="label py-1"><span className="label-text font-medium text-sm">Keterangan (opsional)</span></label>
                <textarea
                    className="textarea textarea-bordered w-full bg-base-100"
                    placeholder="Info untuk anggota, mis. syarat pengambilan, pembayaran, dll."
                    rows={2}
                    value={keterangan}
                    onChange={(e) => setKeterangan(e.target.value)}
                />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="form-control w-full">
                    <label className="label py-1"><span className="label-text font-medium text-sm">Mulai</span></label>
                    <input
                        type="datetime-local"
                        className={inputClass}
                        value={mulai}
                        onChange={(e) => setMulai(e.target.value)}
                        required
                    />
                </div>
                <div className="form-control w-full">
                    <label className="label py-1"><span className="label-text font-medium text-sm">Selesai</span></label>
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

            <div className="flex flex-col gap-2 mt-1">
                <span className="font-medium">Item Pre Order</span>
                <Autocomplete
                    options={pilihanItem}
                    placeholder="Cari nama / kode item untuk ditambahkan..."
                    valueKey="kode"
                    labelKey="nama"
                    onSelect={tambahItem}
                />
                <p className="text-xs text-base-content/60">
                    Harga mengikuti harga jual di Daftar Item. Kuota = total maksimal yang bisa dipesan semua anggota. Maks/Anggota = batas per anggota. Isi 0 untuk tanpa batas.
                </p>
            </div>

            {items.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-6 text-base-content/50 border border-dashed border-base-300 rounded-lg">
                    <PackageSearch size={32} />
                    <p className="text-xs">Belum ada item dipilih</p>
                </div>
            ) : (
                <div className="overflow-x-auto border border-base-300 rounded-lg">
                    <table className="table table-sm">
                        <thead>
                            <tr>
                                <th>Barang</th>
                                <th className="text-center">Stok</th>
                                <th className="text-right">Harga Jual</th>
                                <th className="text-center min-w-[90px]">Kuota</th>
                                <th className="text-center min-w-[90px]">Maks/Anggota</th>
                                <th className="text-center">Terpesan</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((item) => (
                                <tr key={item.kodeItem}>
                                    <td>
                                        <div className="font-medium">{item.namaItem}</div>
                                        <div className="text-xs text-base-content/50">{item.kodeItem} · {item.satuan}</div>
                                    </td>
                                    <td className="text-center">{item.stok.toLocaleString("id-ID")}</td>
                                    <td className="text-right">{item.hargaJual > 0 ? item.hargaJual.toLocaleString("id-ID") : <span className="text-error">Belum ada</span>}</td>
                                    <td>
                                        <input
                                            type="number"
                                            min={0}
                                            step={1}
                                            className="input input-bordered input-sm w-full text-center bg-base-100"
                                            value={item.kuota}
                                            onChange={(e) => ubahItem(item.kodeItem, { kuota: angka(e.target.value) })}
                                        />
                                    </td>
                                    <td>
                                        <input
                                            type="number"
                                            min={0}
                                            step={1}
                                            className="input input-bordered input-sm w-full text-center bg-base-100"
                                            value={item.maksPerAnggota}
                                            onChange={(e) => ubahItem(item.kodeItem, { maksPerAnggota: angka(e.target.value) })}
                                        />
                                    </td>
                                    <td className="text-center">{item.terpesan.toLocaleString("id-ID")}</td>
                                    <td>
                                        <div className="tooltip tooltip-left" data-tip={item.terpesan > 0 ? "Sudah dipesan, tidak bisa dihapus" : "Hapus"}>
                                            <button
                                                type="button"
                                                className="p-1.5 rounded cursor-pointer hover:bg-base-300 disabled:opacity-40 disabled:cursor-not-allowed"
                                                disabled={item.terpesan > 0}
                                                onClick={() => setItems((prev) => prev.filter((i) => i.kodeItem !== item.kodeItem))}
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <div className="flex justify-end gap-3 mt-2">
                <Button type="submit" variant="primary" className="w-full sm:w-auto" isLoading={isPending}>
                    {initialData ? "Simpan Perubahan" : "Buat Pre Order"}
                </Button>
            </div>
        </form>
    );
}
