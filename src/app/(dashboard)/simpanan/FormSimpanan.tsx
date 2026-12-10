'use client';

import { Autocomplete } from "@/src/components/ui/AutoComplete";
import { Button } from "@/src/components/ui/Button";
import { useToast } from "@/src/context/ToastContext";
import { simpanSimpanan } from "@/src/features/simpanan/action";
import { cn } from "@/src/lib/cn";
import { DaftarPelanggan } from "@/src/types/menu";
import { JenisSimpanan, SaldoSimpanan, TipeSimpanan } from "@/src/types/simpanan";
import { ArrowDownToLine, ArrowUpFromLine, Save, Users, X } from "lucide-react";
import moment from "moment-timezone";
import { useMemo, useRef, useState } from "react";

interface FormSimpananProps {
    pelanggan: DaftarPelanggan[];
    saldo: SaldoSimpanan[];
    wajibBulanan: number;
    onSuccess: () => void;
}

type Anggota = { kode: string; nama: string; label: string; kategori: number };
type Baris = { kode: string; nama: string; jumlah: string };

const JENIS: { v: JenisSimpanan; judul: string }[] = [
    { v: "pokok", judul: "Pokok" },
    { v: "wajib", judul: "Wajib" },
    { v: "sukarela", judul: "Sukarela" },
];
const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

const angka = (teks: string) => Number(teks.replace(/\D/g, "")) || 0;
const formatInput = (teks: string) => {
    const n = teks.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 10);
    return n ? Number(n).toLocaleString("id-ID") : "";
};
const rupiah = (n: number) => `Rp ${Math.round(n).toLocaleString("id-ID")}`;

export default function FormSimpanan({ pelanggan, saldo, wajibBulanan, onSuccess }: FormSimpananProps) {
    const { showToast, konfirmasi } = useToast();
    const hariIni = moment().tz("Asia/Jakarta");
    const [tanggal, setTanggal] = useState(hariIni.format("YYYY-MM-DD"));
    const [jenis, setJenis] = useState<JenisSimpanan>("wajib");
    const [tipe, setTipe] = useState<TipeSimpanan>("setor");
    const [keterangan, setKeterangan] = useState("");
    const [baris, setBaris] = useState<Baris[]>([]);
    const [isiSemua, setIsiSemua] = useState(wajibBulanan ? wajibBulanan.toLocaleString("id-ID") : "");
    const [proses, setProses] = useState(false);
    const prosesRef = useRef(false);

    // pilihan anggota: data pelanggan + yang sudah punya simpanan tapi tidak ada di data pelanggan
    const daftarAnggota = useMemo<Anggota[]>(() => {
        const peta = new Map<string, Anggota>();
        for (const p of pelanggan) {
            const kode = String(p.kode);
            const nama = String(p.nama ?? "").trim();
            peta.set(kode, { kode, nama, label: `${kode} - ${nama}`, kategori: Number(p.idKategori) || 0 });
        }
        for (const s of saldo) {
            if (!peta.has(s.kdPelanggan)) peta.set(s.kdPelanggan, { kode: s.kdPelanggan, nama: s.nama, label: `${s.kdPelanggan} - ${s.nama}`, kategori: 1 });
        }
        return [...peta.values()];
    }, [pelanggan, saldo]);

    // saldo jenis terpilih per anggota (petunjuk, terutama untuk penarikan)
    const saldoJenis = useMemo(() => new Map(saldo.map((s) => [s.kdPelanggan, s[jenis]])), [saldo, jenis]);
    const punyaSimpanan = useMemo(() => new Set(saldo.map((s) => s.kdPelanggan)), [saldo]);

    const jumlahBawaan = () => (jenis === "wajib" && tipe === "setor" && wajibBulanan ? wajibBulanan.toLocaleString("id-ID") : "");

    const tambah = (a: Anggota) => {
        if (baris.some((b) => b.kode === a.kode)) {
            showToast(`${a.nama || a.kode} sudah ada di daftar.`, "info");
            return;
        }
        setBaris((lama) => [...lama, { kode: a.kode, nama: a.nama, jumlah: jumlahBawaan() }]);
    };

    // semua anggota koperasi + yang sudah punya simpanan (urut nama)
    const tambahSemua = () => {
        const ada = new Set(baris.map((b) => b.kode));
        const baru = daftarAnggota
            .filter((a) => (a.kategori === 1 || punyaSimpanan.has(a.kode)) && !ada.has(a.kode))
            .sort((a, b) => a.nama.localeCompare(b.nama, "id"))
            .map((a) => ({ kode: a.kode, nama: a.nama, jumlah: jumlahBawaan() }));
        if (baru.length === 0) {
            showToast("Semua anggota sudah ada di daftar.", "info");
            return;
        }
        setBaris((lama) => [...lama, ...baru]);
    };

    const terapkanSemua = () => {
        if (!angka(isiSemua)) {
            showToast("Isi jumlahnya dulu.", "warning");
            return;
        }
        setBaris((lama) => lama.map((b) => ({ ...b, jumlah: formatInput(isiSemua) })));
    };

    const total = baris.reduce((s, b) => s + angka(b.jumlah), 0);
    const namaJenis = JENIS.find((j) => j.v === jenis)?.judul ?? jenis;
    const placeholderKet = jenis === "wajib" && tipe === "setor"
        ? `Potongan simpanan wajib ${BULAN[moment(tanggal).month()] ?? ""} ${moment(tanggal).year() || ""}`.trim()
        : tipe === "tarik" ? "Alasan penarikan" : "Keterangan (opsional)";

    const simpan = async () => {
        if (prosesRef.current) return;
        if (baris.length === 0) {
            showToast("Tambahkan minimal 1 anggota.", "warning");
            return;
        }
        const kosong = baris.find((b) => angka(b.jumlah) <= 0);
        if (kosong) {
            showToast(`Jumlah untuk ${kosong.nama || kosong.kode} belum diisi.`, "warning");
            return;
        }
        if (baris.length > 1 && !(await konfirmasi({
            judul: `${tipe === "tarik" ? "Tarik" : "Setor"} Simpanan ${namaJenis}`,
            pesan: `${baris.length} anggota, total ${rupiah(total)}, tanggal ${moment(tanggal).format("DD/MM/YYYY")}.`,
            teksYa: "Simpan",
            teksBatal: "Periksa lagi",
        }))) return;

        prosesRef.current = true;
        setProses(true);
        try {
            const hasil = await simpanSimpanan({
                tanggal,
                jenis,
                tipe,
                keterangan: keterangan.trim() || (jenis === "wajib" && tipe === "setor" ? placeholderKet : ""),
                items: baris.map((b) => ({ kdPelanggan: b.kode, nama: b.nama, jumlah: angka(b.jumlah) })),
            });
            if (hasil.error) {
                showToast(hasil.error, "error");
                return;
            }
            showToast(hasil.success || "Simpanan tersimpan.", "success");
            onSuccess();
        } catch {
            showToast("Gagal terhubung ke server, data belum tersimpan.", "error");
        } finally {
            prosesRef.current = false;
            setProses(false);
        }
    };

    const tombolPilihan = (aktif: boolean) => cn(
        "flex items-center justify-center gap-2 rounded-xl border px-2 py-2.5 text-sm font-semibold transition-colors cursor-pointer",
        aktif ? "border-primary/40 bg-primary/5 text-primary" : "border-base-300 text-base-content/60 hover:bg-base-200/60"
    );

    return (
        <div className="flex flex-col gap-4 text-sm">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                    <p className="mb-1.5 text-sm font-medium">Jenis simpanan</p>
                    <div className="grid grid-cols-3 gap-2">
                        {JENIS.map((j) => (
                            <button key={j.v} type="button" className={tombolPilihan(jenis === j.v)} onClick={() => setJenis(j.v)}>
                                {j.judul}
                            </button>
                        ))}
                    </div>
                </div>
                <div>
                    <p className="mb-1.5 text-sm font-medium">Transaksi</p>
                    <div className="grid grid-cols-2 gap-2">
                        <button type="button" className={tombolPilihan(tipe === "setor")} onClick={() => setTipe("setor")}>
                            <ArrowDownToLine size={16} /> Setor
                        </button>
                        <button type="button" className={tombolPilihan(tipe === "tarik")} onClick={() => setTipe("tarik")}>
                            <ArrowUpFromLine size={16} /> Tarik
                        </button>
                    </div>
                </div>
                <div>
                    <label className="mb-1.5 block text-sm font-medium">Tanggal</label>
                    <input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} className="input h-11 w-full rounded-xl" />
                </div>
                <div>
                    <label className="mb-1.5 block text-sm font-medium">Keterangan</label>
                    <input maxLength={255} value={keterangan} onChange={(e) => setKeterangan(e.target.value)} className="input h-11 w-full rounded-xl" placeholder={placeholderKet} />
                </div>
            </div>

            <div className="flex flex-col gap-3 rounded-xl border border-base-300 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-base-content/60">Anggota ({baris.length})</p>
                    <div className="flex gap-2">
                        <button type="button" onClick={tambahSemua} className="inline-flex items-center gap-1.5 rounded-lg bg-primary/10 px-2.5 py-1.5 text-xs font-semibold text-primary hover:bg-primary/15 cursor-pointer">
                            <Users size={14} /> Semua anggota
                        </button>
                        {baris.length > 0 && (
                            <button type="button" onClick={() => setBaris([])} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-base-content/60 hover:bg-base-200 cursor-pointer">
                                Kosongkan
                            </button>
                        )}
                    </div>
                </div>
                <Autocomplete<Anggota>
                    options={daftarAnggota}
                    placeholder="Cari kode / nama anggota lalu Enter"
                    onSelect={tambah}
                    valueKey="kode"
                    labelKey="label"
                />
                {baris.length > 1 && (
                    <div className="flex flex-wrap items-center gap-2 rounded-lg bg-base-200/60 p-2">
                        <span className="text-xs text-base-content/60">Isi semua jumlah</span>
                        <div className="relative min-w-0 flex-1 basis-[120px]">
                            <span className="pointer-events-none absolute z-10 left-3 top-1/2 -translate-y-1/2 text-xs text-base-content/50">Rp</span>
                            <input inputMode="numeric" value={isiSemua} onChange={(e) => setIsiSemua(formatInput(e.target.value))} className="input input-sm w-full rounded-lg pl-9" placeholder="0" />
                        </div>
                        <button type="button" onClick={terapkanSemua} className="shrink-0 rounded-lg bg-base-100 px-3 py-1.5 text-xs font-semibold shadow-sm hover:bg-base-300 cursor-pointer">
                            Terapkan
                        </button>
                    </div>
                )}

                {baris.length === 0 ? (
                    <p className="py-6 text-center text-xs text-base-content/50">Belum ada anggota. Cari satu per satu atau pilih Semua anggota.</p>
                ) : (
                    <div className="flex flex-col divide-y divide-base-200">
                        {baris.map((b, i) => {
                            const s = saldoJenis.get(b.kode) ?? 0;
                            const lebih = tipe === "tarik" && angka(b.jumlah) > s;
                            return (
                                <div key={b.kode} className="flex items-center gap-2 py-2">
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate font-medium">{b.nama || b.kode}</p>
                                        <p className={cn("text-xs", lebih ? "text-error" : "text-base-content/50")}>
                                            {b.kode} · <span className="whitespace-nowrap">saldo {rupiah(s)}</span>
                                        </p>
                                    </div>
                                    <div className="relative w-[130px] shrink-0 sm:w-[150px]">
                                        <span className="pointer-events-none absolute z-10 left-3 top-1/2 -translate-y-1/2 text-xs text-base-content/50">Rp</span>
                                        <input
                                            inputMode="numeric"
                                            aria-label={`Jumlah ${b.nama}`}
                                            value={b.jumlah}
                                            onChange={(e) => {
                                                const v = formatInput(e.target.value);
                                                setBaris((lama) => lama.map((x, j) => (j === i ? { ...x, jumlah: v } : x)));
                                            }}
                                            className={cn("input input-sm h-9 w-full rounded-lg pl-9 text-right", lebih && "border-error")}
                                            placeholder="0"
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        aria-label={`Hapus ${b.nama}`}
                                        onClick={() => setBaris((lama) => lama.filter((_, j) => j !== i))}
                                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-base-content/50 hover:bg-base-200 cursor-pointer"
                                    >
                                        <X size={16} />
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* tombol menempel di bawah popup */}
            <div className="sticky -bottom-5 z-20 -mx-5 -mb-5 flex items-center gap-3 border-t border-base-300 bg-base-100 px-5 py-4">
                <div className="min-w-0 flex-1">
                    <p className="text-xs text-base-content/60">{tipe === "tarik" ? "Total penarikan" : "Total setoran"} · {baris.length} anggota</p>
                    <p className="truncate text-base font-bold text-primary">{rupiah(total)}</p>
                </div>
                <Button type="button" variant="primary" className="h-11 gap-2 rounded-xl" isLoading={proses} disabled={proses} onClick={simpan}>
                    <Save size={16} /> Simpan
                </Button>
            </div>
        </div>
    );
}
