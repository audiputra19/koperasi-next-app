'use client';

import { Autocomplete } from "@/src/components/ui/AutoComplete";
import { Button } from "@/src/components/ui/Button";
import DataTable, { TableColumn } from "@/src/components/ui/DataTable";
import { useBoleh } from "@/src/context/HakAksesContext";
import { useToast } from "@/src/context/ToastContext";
import { exportTagihanPulsaExcel } from "@/src/features/laporan/excel/tagihanPulsaExcel";
import { hapusTransaksiPulsa, simpanTransaksiPulsa } from "@/src/features/titipanDana/action";
import { cn } from "@/src/lib/cn";
import { DaftarPelanggan } from "@/src/types/menu";
import { BulanTagihanPulsa, TransaksiPulsa } from "@/src/types/titipanDana";
import { CalendarClock, ChevronLeft, ChevronRight, FileSpreadsheet, Plus, Save, Smartphone, SquarePen, Trash2, X } from "lucide-react";
import moment from "moment-timezone";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";

interface TagihanPulsaClientProps {
    bulan: string; // YYYY-MM (bulan potongan gaji)
    bulanBawaan: string;
    tglReset: number; // tanggal reset limit (Pengaturan), awal periode bulan potongan
    isi: BulanTagihanPulsa | null; // null = gagal mengambil data
    pelanggan: DaftarPelanggan[];
    jenisPulsa: string[]; // Pengaturan → Aturan Transaksi → Jenis Tagihan Pulsa
}

type Anggota = { kode: string; nama: string; label: string };
type BarisTabel = TransaksiPulsa & Record<string, unknown>;
type Form = { tanggal: string; anggota: Anggota | null; nomor: string; jenis: string; harga: string; hargaJual: string; keterangan: string };

const NAMA_BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const namaBulan = (b: string) => `${NAMA_BULAN[Number(b.slice(5, 7)) - 1] ?? ""} ${b.slice(0, 4)}`;
const geserBulan = (b: string, n: number) => moment(`${b}-01`, "YYYY-MM-DD").add(n, "month").format("YYYY-MM");
const tglPendek = (t: string) => moment(t, "YYYY-MM-DD").format("DD/MM/YYYY");
const tglSingkat = (t: string) => `${Number(t.slice(8, 10))} ${NAMA_BULAN[Number(t.slice(5, 7)) - 1]?.slice(0, 3) ?? ""}`;

const angka = (teks: string) => Number(teks.replace(/\D/g, "")) || 0;
const formatInput = (teks: string) => {
    const n = teks.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 9);
    return n ? Number(n).toLocaleString("id-ID") : "";
};
const rupiah = (n: number) => `Rp ${Math.round(n).toLocaleString("id-ID")}`;

export default function TagihanPulsaClient({ bulan, bulanBawaan, tglReset, isi, pelanggan, jenisPulsa }: TagihanPulsaClientProps) {
    const router = useRouter();
    const { showToast, konfirmasi } = useToast();
    // izin dari Pengaturan → Hak Akses (Admin selalu boleh)
    const bolehKelola = useBoleh()("pulsa.kelola");
    const data = useMemo(() => isi?.data ?? [], [isi]);

    // tanggal bawaan form: hari ini kalau masuk periode bulan ini, kalau tidak tanggal akhir periode
    const tanggalBawaan = () => {
        const hariIni = moment().tz("Asia/Jakarta").format("YYYY-MM-DD");
        if (!isi || (hariIni >= isi.dari && hariIni <= isi.sampai)) return hariIni;
        return hariIni > isi.sampai ? isi.sampai : isi.dari;
    };
    const formKosong = (dulu?: Form): Form => ({
        tanggal: dulu?.tanggal ?? tanggalBawaan(),
        anggota: null,
        nomor: "",
        jenis: dulu?.jenis ?? jenisPulsa[0] ?? "",
        harga: "",
        hargaJual: "",
        keterangan: "",
    });

    const [form, setForm] = useState<Form>(() => formKosong());
    const [idEdit, setIdEdit] = useState<number | null>(null);
    // harga jual diketik sendiri → tidak diisi otomatis lagi dari harga + laba terakhir
    const [jualManual, setJualManual] = useState(false);
    const [menyimpan, setMenyimpan] = useState(false);
    const prosesRef = useRef(false);
    const [idDihapus, setIdDihapus] = useState<number[]>([]);
    const formRef = useRef<HTMLDivElement>(null);

    const daftarAnggota = useMemo<Anggota[]>(
        () => pelanggan.map((p) => {
            const kode = String(p.kode);
            const nama = String(p.nama ?? "").trim();
            return { kode, nama, label: `${kode} - ${nama}` };
        }),
        [pelanggan]
    );

    const tampil = useMemo(() => data.filter((d) => !idDihapus.includes(d.idPulsa)), [data, idDihapus]);
    const totalHarga = tampil.reduce((s, d) => s + d.harga, 0);
    const totalJual = tampil.reduce((s, d) => s + d.hargaJual, 0);
    const jumlahAnggota = new Set(tampil.map((d) => d.kdPelanggan)).size;

    // pilihan jenis: dari Pengaturan + jenis lama transaksi yang sedang diubah
    const pilihanJenis = form.jenis && !jenisPulsa.includes(form.jenis) ? [...jenisPulsa, form.jenis] : jenisPulsa;
    // saran nomor tujuan: nomor yang pernah dipakai anggota terpilih bulan ini
    const saranNomor = useMemo(
        () => form.anggota ? [...new Set(data.filter((d) => d.kdPelanggan === form.anggota?.kode && d.nomor).map((d) => d.nomor))] : [],
        [data, form.anggota]
    );
    // laba transaksi terakhir dengan jenis yang sama (untuk isi otomatis harga jual)
    const labaTerakhir = (jenis: string) => {
        const sama = data.filter((d) => d.jenis === jenis);
        return sama.length ? sama[sama.length - 1].hargaJual - sama[sama.length - 1].harga : null;
    };
    const isiJualOtomatis = (harga: string, jenis: string, manual = jualManual) => {
        if (manual) return {};
        const laba = labaTerakhir(jenis);
        return { hargaJual: angka(harga) > 0 && laba !== null ? formatInput(String(angka(harga) + laba)) : "" };
    };

    const laba = angka(form.hargaJual) - angka(form.harga);
    const ubahForm = (isiBaru: Partial<Form>) => setForm((lama) => ({ ...lama, ...isiBaru }));

    const pindahBulan = async (b: string) => {
        if (!/^\d{4}-\d{2}$/.test(b) || b === bulan) return;
        const adaIsian = !!(form.anggota || angka(form.harga) || angka(form.hargaJual) || form.nomor.trim());
        if (adaIsian && !(await konfirmasi({
            judul: "Isian belum disimpan",
            pesan: "Transaksi yang sedang diisi akan hilang kalau pindah bulan.",
            teksYa: "Pindah",
            teksBatal: "Tetap di sini",
            bahaya: true,
        }))) return;
        router.push(`/tagihanPulsa?bulan=${b}`);
    };

    const batalEdit = () => {
        setIdEdit(null);
        setJualManual(false);
        setForm((lama) => formKosong(lama));
    };

    const mulaiEdit = (d: TransaksiPulsa) => {
        setIdEdit(d.idPulsa);
        setJualManual(true);
        setForm({
            tanggal: d.tanggal,
            anggota: daftarAnggota.find((a) => a.kode === d.kdPelanggan) ?? { kode: d.kdPelanggan, nama: d.nama, label: `${d.kdPelanggan} - ${d.nama}` },
            nomor: d.nomor,
            jenis: d.jenis,
            harga: formatInput(String(d.harga)),
            hargaJual: formatInput(String(d.hargaJual)),
            keterangan: d.keterangan,
        });
        formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    const simpan = async (e: React.FormEvent) => {
        e.preventDefault();
        if (prosesRef.current) return;
        if (!form.anggota) return showToast("Pilih anggota dulu.", "warning");
        if (!form.jenis) return showToast("Pilih jenis dulu.", "warning");
        if (angka(form.hargaJual) <= 0) return showToast("Harga jual wajib diisi.", "warning");
        if (laba < 0 && !(await konfirmasi({
            judul: "Harga jual lebih kecil dari harga",
            pesan: `Transaksi ini rugi ${rupiah(-laba)}. Tetap simpan?`,
            teksYa: "Tetap simpan",
            teksBatal: "Periksa lagi",
        }))) return;

        prosesRef.current = true;
        setMenyimpan(true);
        try {
            const hasil = await simpanTransaksiPulsa({
                ...(idEdit ? { idPulsa: idEdit } : {}),
                tanggal: form.tanggal,
                kdPelanggan: form.anggota.kode,
                nama: form.anggota.nama,
                nomor: form.nomor,
                jenis: form.jenis,
                harga: angka(form.harga),
                hargaJual: angka(form.hargaJual),
                keterangan: form.keterangan,
            });
            if (hasil.error) {
                showToast(hasil.error, "error");
                return;
            }
            showToast(hasil.success || "Tagihan pulsa tersimpan.", "success");
            // tanggal & jenis dipertahankan untuk transaksi berikutnya
            setIdEdit(null);
            setJualManual(false);
            setForm((lama) => formKosong(lama));
            router.refresh();
        } catch {
            showToast("Gagal terhubung ke server, data belum tersimpan.", "error");
        } finally {
            prosesRef.current = false;
            setMenyimpan(false);
        }
    };

    const hapus = async (d: TransaksiPulsa) => {
        if (!(await konfirmasi({
            judul: "Hapus transaksi pulsa?",
            pesan: `${d.nama || d.kdPelanggan} · ${d.jenis} ${rupiah(d.hargaJual)} (${tglPendek(d.tanggal)}).`,
            teksYa: "Hapus",
            bahaya: true,
        }))) return;
        const hasil = await hapusTransaksiPulsa(d.idPulsa).catch(() => ({ error: "Gagal terhubung ke server." }) as { error?: string; success?: string });
        if (hasil.error) {
            showToast(hasil.error, "error");
            return;
        }
        setIdDihapus((lama) => [...lama, d.idPulsa]);
        if (idEdit === d.idPulsa) batalEdit();
        showToast(hasil.success || "Transaksi pulsa dihapus.", "success");
        router.refresh();
    };

    const unduhExcel = () => {
        const hasil = exportTagihanPulsaExcel(namaBulan(bulan), bulan, tampil);
        if (!hasil.success) showToast(hasil.message ?? "Gagal membuat Excel.", "warning");
    };

    const kolomAksi: TableColumn<BarisTabel> = {
        header: "ACTION",
        className: "text-center",
        renderCell: (d) => (
            <div className="flex items-center gap-1">
                <div className="tooltip" data-tip="Ubah">
                    <button type="button" className={cn("rounded p-1.5 cursor-pointer hover:bg-base-300", idEdit === d.idPulsa && "bg-primary/10 text-primary")} onClick={() => mulaiEdit(d)}>
                        <SquarePen size={20} />
                    </button>
                </div>
                <div className="tooltip" data-tip="Hapus">
                    <button type="button" className="rounded p-1.5 cursor-pointer hover:bg-base-300" onClick={() => hapus(d)}>
                        <Trash2 size={20} />
                    </button>
                </div>
            </div>
        ),
    };
    const kolomData: TableColumn<BarisTabel>[] = [
        { header: "TGL", sortKey: "tanggal", className: "text-center whitespace-nowrap", renderCell: (d) => tglPendek(d.tanggal) },
        { header: "NAMA", sortKey: "nama", className: "text-start min-w-[180px]", renderCell: (d) => d.nama || d.kdPelanggan },
        { header: "ACC", sortKey: "nomor", className: "text-start whitespace-nowrap", renderCell: (d) => d.nomor || "-" },
        { header: "JENIS", sortKey: "jenis", className: "text-start whitespace-nowrap", renderCell: (d) => d.jenis },
        { header: "HARGA", sortKey: "harga", className: "text-right whitespace-nowrap", renderCell: (d) => d.harga.toLocaleString("id-ID") },
        { header: "HARGA JUAL", sortKey: "hargaJual", className: "text-right whitespace-nowrap", renderCell: (d) => <span className="font-semibold">{d.hargaJual.toLocaleString("id-ID")}</span> },
        { header: "LABA", className: "text-right whitespace-nowrap", renderCell: (d) => (d.hargaJual - d.harga).toLocaleString("id-ID") },
        { header: "KETERANGAN", sortKey: "keterangan", className: "text-start min-w-[160px]", renderCell: (d) => d.keterangan || "-" },
        { header: "USER", sortKey: "userBuat", className: "text-center whitespace-nowrap", renderCell: (d) => d.userUbah || d.userBuat || "-" },
    ];

    const awalPeriode = isi?.dari ?? moment(`${bulan}-01`).subtract(1, "month").date(tglReset).format("YYYY-MM-DD");
    const akhirPeriode = isi?.sampai ?? moment(`${bulan}-01`).date(Math.max(tglReset - 1, 1)).format("YYYY-MM-DD");

    return (
        <div className="flex flex-col gap-3 w-full max-w-[1440px]">
            {/* KARTU JUDUL + BULAN */}
            <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
                <div className="h-1.5 bg-linear-to-r from-primary to-blue-400" />
                <div className="flex flex-col gap-4 p-4 sm:p-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex items-center gap-4 min-w-0">
                            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-primary to-blue-400 text-primary-content shadow-md shadow-primary/25">
                                <Smartphone size={24} />
                            </span>
                            <div className="min-w-0">
                                <h1 className="text-xl font-bold">Tagihan Pulsa</h1>
                                <p className="text-sm text-base-content/60">Pulsa, token & tagihan anggota, dipotong dari gaji</p>
                            </div>
                        </div>
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                            <div className="flex min-w-0 basis-full items-center gap-1 rounded-xl bg-base-200 p-1 sm:basis-auto">
                                <button type="button" aria-label="Bulan sebelumnya" onClick={() => pindahBulan(geserBulan(bulan, -1))} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg hover:bg-base-100 cursor-pointer">
                                    <ChevronLeft size={18} />
                                </button>
                                <input
                                    type="month"
                                    aria-label="Bulan potongan"
                                    value={bulan}
                                    onChange={(e) => pindahBulan(e.target.value)}
                                    className="input input-sm h-9 min-w-0 flex-1 rounded-lg border-0 bg-base-100 text-center font-semibold sm:w-[170px] sm:flex-none"
                                />
                                <button type="button" aria-label="Bulan berikutnya" onClick={() => pindahBulan(geserBulan(bulan, 1))} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg hover:bg-base-100 cursor-pointer">
                                    <ChevronRight size={18} />
                                </button>
                            </div>
                            {bulan !== bulanBawaan && (
                                <button type="button" aria-label="Bulan berjalan" title="Bulan berjalan" onClick={() => pindahBulan(bulanBawaan)} className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary/10 px-3 text-xs font-semibold text-primary hover:bg-primary/15 cursor-pointer sm:flex-none">
                                    <CalendarClock size={16} /> Bulan berjalan
                                </button>
                            )}
                            <button type="button" onClick={unduhExcel} disabled={!isi} title="Unduh laporan Excel (format Tagihan Pulsa + rekap per anggota)" className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-base-200 px-3 text-xs font-semibold hover:bg-base-300 disabled:opacity-50 cursor-pointer sm:flex-none">
                                <FileSpreadsheet size={16} /> Laporan Excel
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
                        <div className="min-w-0 rounded-xl bg-base-200/60 px-3 py-2.5">
                            <p className="truncate text-xs text-base-content/60">Periode</p>
                            <p className="truncate text-sm font-bold sm:text-base">{tglSingkat(awalPeriode)} – {tglSingkat(akhirPeriode)}<span className="hidden sm:inline"> {akhirPeriode.slice(0, 4)}</span></p>
                        </div>
                        <div className="min-w-0 rounded-xl bg-base-200/60 px-3 py-2.5">
                            <p className="truncate text-xs text-base-content/60">Transaksi</p>
                            <p className="truncate text-sm font-bold sm:text-base">{tampil.length} <span className="font-normal text-base-content/60">· {jumlahAnggota} anggota</span></p>
                        </div>
                        <div className="min-w-0 rounded-xl bg-primary/10 px-3 py-2.5">
                            <p className="truncate text-xs text-base-content/60">Total Potong Gaji</p>
                            <p className="truncate text-sm font-bold text-primary sm:text-base">{rupiah(totalJual)}</p>
                        </div>
                        <div className="min-w-0 rounded-xl bg-base-200/60 px-3 py-2.5">
                            <p className="truncate text-xs text-base-content/60">Laba <span className="hidden whitespace-nowrap sm:inline">(modal {rupiah(totalHarga)})</span></p>
                            <p className="truncate text-sm font-bold sm:text-base">{rupiah(totalJual - totalHarga)}</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* FORM CATAT TRANSAKSI */}
            {bolehKelola && isi && (
                <div ref={formRef} className="relative z-30 scroll-mt-20 rounded-2xl border border-base-300 bg-base-100 shadow-sm">
                    {/* tanpa overflow-hidden: dropdown Autocomplete anggota tidak boleh terpotong kartu */}
                    <div className={cn("flex items-center justify-between gap-2 rounded-t-2xl border-b border-base-300 px-4 py-3", idEdit ? "bg-primary/5" : "bg-base-200/40")}>
                        <p className="flex items-center gap-2 text-sm font-semibold">
                            {idEdit ? <SquarePen size={16} className="text-primary" /> : <Plus size={16} className="text-primary" />}
                            {idEdit ? "Ubah Transaksi" : "Catat Transaksi"}
                        </p>
                        {idEdit && (
                            <button type="button" onClick={batalEdit} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-base-content/70 hover:bg-base-200 cursor-pointer">
                                <X size={14} /> Batal ubah
                            </button>
                        )}
                    </div>
                    <form onSubmit={simpan} className="grid grid-cols-2 gap-3 p-4 md:grid-cols-4 xl:grid-cols-[150px_minmax(0,1.3fr)_minmax(0,1fr)_250px]">
                        <div className="order-2 min-w-0 md:order-none">
                            <label className="mb-1.5 block text-sm font-medium">Tanggal</label>
                            <input type="date" required value={form.tanggal} onChange={(e) => ubahForm({ tanggal: e.target.value })} className="input h-11 w-full rounded-xl" />
                        </div>
                        <div className="order-1 col-span-2 min-w-0 md:order-none md:col-span-3 xl:col-span-1">
                            <label className="mb-1.5 block text-sm font-medium">Anggota</label>
                            <Autocomplete<Anggota>
                                key={`${idEdit ?? "baru"}-${form.anggota ? "ada" : "kosong"}`}
                                options={daftarAnggota}
                                placeholder="Cari kode / nama anggota"
                                onSelect={(a) => ubahForm({ anggota: a })}
                                onClear={() => ubahForm({ anggota: null })}
                                valueKey="kode"
                                labelKey="label"
                                keepSelected
                                selectedValue={form.anggota?.label ?? ""}
                            />
                        </div>
                        <div className="order-4 col-span-2 min-w-0 md:order-none md:col-span-1">
                            <label className="mb-1.5 block text-sm font-medium">ACC <span className="font-normal text-base-content/50">(no. tujuan)</span></label>
                            <input
                                list="saran-nomor-pulsa"
                                maxLength={50}
                                value={form.nomor}
                                onChange={(e) => ubahForm({ nomor: e.target.value })}
                                placeholder="No. HP / ID pelanggan"
                                className="input h-11 w-full rounded-xl"
                            />
                            <datalist id="saran-nomor-pulsa">
                                {saranNomor.map((n) => <option key={n} value={n} />)}
                            </datalist>
                        </div>
                        <div className="order-3 min-w-0 md:order-none">
                            <label className="mb-1.5 block text-sm font-medium">Jenis</label>
                            <select
                                value={form.jenis}
                                onChange={(e) => setForm((lama) => ({ ...lama, jenis: e.target.value, ...isiJualOtomatis(lama.harga, e.target.value) }))}
                                className="select h-11 w-full rounded-xl"
                            >
                                {pilihanJenis.map((j) => <option key={j} value={j}>{j}</option>)}
                            </select>
                        </div>

                        <div className="order-5 min-w-0 md:order-none">
                            <label className="mb-1.5 block text-sm font-medium">Harga</label>
                            <div className="relative">
                                <span className="pointer-events-none absolute z-10 left-3 top-1/2 -translate-y-1/2 text-xs text-base-content/50">Rp</span>
                                <input
                                    inputMode="numeric"
                                    value={form.harga}
                                    onChange={(e) => {
                                        const harga = formatInput(e.target.value);
                                        setForm((lama) => ({ ...lama, harga, ...isiJualOtomatis(harga, lama.jenis) }));
                                    }}
                                    placeholder="Modal"
                                    className="input h-11 w-full rounded-xl pl-9 text-right"
                                />
                            </div>
                        </div>
                        <div className="order-6 min-w-0 md:order-none">
                            <label className="mb-1.5 block text-sm font-medium">Harga Jual</label>
                            <div className="relative">
                                <span className="pointer-events-none absolute z-10 left-3 top-1/2 -translate-y-1/2 text-xs text-base-content/50">Rp</span>
                                <input
                                    inputMode="numeric"
                                    value={form.hargaJual}
                                    onChange={(e) => {
                                        const nilai = formatInput(e.target.value);
                                        setJualManual(nilai !== "");
                                        ubahForm({ hargaJual: nilai });
                                    }}
                                    placeholder="Potong gaji"
                                    className="input h-11 w-full rounded-xl pl-9 text-right font-semibold"
                                />
                            </div>
                        </div>
                        <div className="order-7 col-span-2 min-w-0 md:order-none md:col-span-1">
                            <label className="mb-1.5 block text-sm font-medium">Keterangan</label>
                            <input maxLength={255} value={form.keterangan} onChange={(e) => ubahForm({ keterangan: e.target.value })} placeholder="Opsional" className="input h-11 w-full rounded-xl" />
                        </div>
                        <div className="order-8 col-span-2 flex min-w-0 items-end gap-2 md:order-none md:col-span-1">
                            <div className={cn("flex h-11 min-w-0 flex-1 flex-col justify-center rounded-xl px-3", laba < 0 ? "bg-error/10 text-error" : "bg-base-200/60")}>
                                <span className="text-[10px] uppercase tracking-wider opacity-60">Laba</span>
                                <span className="truncate text-sm font-bold leading-tight">{rupiah(laba)}</span>
                            </div>
                            <Button type="submit" variant="primary" className="h-11 shrink-0 gap-2 rounded-xl" isLoading={menyimpan} disabled={menyimpan}>
                                <Save size={16} /> Simpan
                            </Button>
                        </div>
                    </form>
                </div>
            )}

            {!isi ? (
                <div className="rounded-2xl border border-base-300 bg-base-100 p-8 text-center text-sm text-base-content/60 shadow-sm">
                    Data tagihan pulsa gagal dimuat. Muat ulang halaman; kalau tetap gagal, backend mungkin belum diperbarui.
                </div>
            ) : (
                <DataTable<BarisTabel>
                    dataAwal={tampil as BarisTabel[]}
                    columns={bolehKelola ? [kolomAksi, ...kolomData] : kolomData}
                    searchKeys={["nama", "kdPelanggan", "nomor", "jenis", "keterangan"]}
                    filenameExport={`Tagihan_Pulsa_${bulan}`}
                    stickyHalaman
                    excelMapping={(d) => ({
                        TGL: tglPendek(d.tanggal),
                        NAMA: d.nama || d.kdPelanggan,
                        ACC: d.nomor,
                        Jenis: d.jenis,
                        HARGA: d.harga,
                        "HARGA JUAL": d.hargaJual,
                        LABA: d.hargaJual - d.harga,
                        Keterangan: d.keterangan,
                    })}
                    pdfMapping={(d, idx) => [
                        idx + 1,
                        tglPendek(d.tanggal),
                        d.nama || d.kdPelanggan,
                        d.nomor,
                        d.jenis,
                        d.harga,
                        d.hargaJual,
                        d.hargaJual - d.harga,
                        d.keterangan,
                        d.userUbah || d.userBuat,
                    ]}
                />
            )}
        </div>
    );
}
