'use client';

import { Autocomplete } from "@/src/components/ui/AutoComplete";
import { Button } from "@/src/components/ui/Button";
import { useToast } from "@/src/context/ToastContext";
import { simpanSimpanan } from "@/src/features/simpanan/action";
import { namaBulanRutin } from "@/src/components/simpanan/DaftarSimpananRutinTable";
import { bulanPertamaAngsuran } from "@/src/features/pinjaman/simulasi";
import { cn } from "@/src/lib/cn";
import { DaftarPelanggan } from "@/src/types/menu";
import { JenisSimpanan, SaldoSimpanan, TipeSimpanan } from "@/src/types/simpanan";
import { ArrowDownToLine, ArrowUpFromLine, CalendarClock, Save, Users, X } from "lucide-react";
import moment from "moment-timezone";
import { useMemo, useRef, useState } from "react";

interface FormSimpananProps {
    pelanggan: DaftarPelanggan[];
    saldo: SaldoSimpanan[];
    wajibBulanan: number;
    rutinAktif: { kdPelanggan: string; jenis: JenisSimpanan }[];
    onSuccess: (bulanRutin?: string) => void;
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

export default function FormSimpanan({ pelanggan, saldo, wajibBulanan, rutinAktif, onSuccess }: FormSimpananProps) {
    const { showToast, konfirmasi } = useToast();
    const hariIni = moment().tz("Asia/Jakarta");
    const [tanggal, setTanggal] = useState(hariIni.format("YYYY-MM-DD"));
    const [jenis, setJenis] = useState<JenisSimpanan>("wajib");
    const [tipe, setTipe] = useState<TipeSimpanan>("setor");
    // setoran rutin tiap bulan (wajib & sukarela), berlanjut sampai dihapus. Bulan mulai bawaan: tgl 21 ke atas = bulan depan
    const [cara, setCara] = useState<"sekali" | "rutin">("sekali");
    const [mulaiBulan, setMulaiBulan] = useState(bulanPertamaAngsuran(hariIni.toDate()).format("YYYY-MM"));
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

    const rutin = tipe === "setor" && jenis !== "pokok" && cara === "rutin";
    const sudahRutin = useMemo(() => new Set(rutinAktif.filter((r) => r.jenis === jenis).map((r) => r.kdPelanggan)), [rutinAktif, jenis]);
    const pilihanBulan = [0, 1].map((n) => hariIni.clone().startOf("month").add(n, "month").format("YYYY-MM"));

    const jumlahBawaan = () => (jenis === "wajib" && tipe === "setor" && wajibBulanan ? wajibBulanan.toLocaleString("id-ID") : "");

    const tambah = (a: Anggota) => {
        if (baris.some((b) => b.kode === a.kode)) {
            showToast(`${a.nama || a.kode} sudah ada di daftar.`, "info");
            return;
        }
        if (rutin && sudahRutin.has(a.kode)) {
            showToast(`${a.nama || a.kode} sudah punya setoran rutin. Ubah nominalnya di tab Setoran Rutin.`, "info");
            return;
        }
        setBaris((lama) => [...lama, { kode: a.kode, nama: a.nama, jumlah: jumlahBawaan() }]);
    };

    // semua anggota koperasi + yang sudah punya simpanan (urut nama)
    const tambahSemua = () => {
        const ada = new Set(baris.map((b) => b.kode));
        const baru = daftarAnggota
            .filter((a) => (a.kategori === 1 || punyaSimpanan.has(a.kode)) && !ada.has(a.kode) && !(rutin && sudahRutin.has(a.kode)))
            .sort((a, b) => a.nama.localeCompare(b.nama, "id"))
            .map((a) => ({ kode: a.kode, nama: a.nama, jumlah: jumlahBawaan() }));
        if (baru.length === 0) {
            showToast(rutin ? "Semua anggota sudah ada di daftar atau sudah punya setoran rutin." : "Semua anggota sudah ada di daftar.", "info");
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
    const placeholderKet = rutin ? "Keterangan (opsional)" : jenis === "wajib" && tipe === "setor"
        ? `Potongan simpanan wajib ${BULAN[moment(tanggal).month()] ?? ""} ${moment(tanggal).year() || ""}`.trim()
        : tipe === "tarik" ? "Alasan penarikan" : "Keterangan (opsional)";

    const simpan = async () => {
        if (prosesRef.current) return;
        if (baris.length === 0) {
            showToast("Tambahkan minimal 1 anggota.", "warning");
            return;
        }
        const dobel = rutin ? baris.find((b) => sudahRutin.has(b.kode)) : undefined;
        if (dobel) {
            showToast(`${dobel.nama || dobel.kode} sudah punya setoran rutin. Hapus dari daftar ini atau ubah nominalnya di tab Setoran Rutin.`, "warning");
            return;
        }
        const kosong = baris.find((b) => angka(b.jumlah) <= 0);
        if (kosong) {
            showToast(`Jumlah untuk ${kosong.nama || kosong.kode} belum diisi.`, "warning");
            return;
        }
        if ((rutin || baris.length > 1) && !(await konfirmasi({
            judul: `${tipe === "tarik" ? "Tarik" : rutin ? "Setoran Rutin" : "Setor"} Simpanan ${namaJenis}`,
            pesan: rutin ? `${baris.length} anggota, ${rupiah(total)} per bulan mulai ${namaBulanRutin(mulaiBulan)}, berlanjut otomatis sampai dihapus.` : `${baris.length} anggota, total ${rupiah(total)}, tanggal ${moment(tanggal).format("DD/MM/YYYY")}.`,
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
                keterangan: keterangan.trim() || (jenis === "wajib" && tipe === "setor" && !rutin ? placeholderKet : ""),
                items: baris.map((b) => ({ kdPelanggan: b.kode, nama: b.nama, jumlah: angka(b.jumlah) })),
                ...(rutin ? { rutin: { mulaiBulan } } : {}),
            });
            if (hasil.error) {
                showToast(hasil.error, "error");
                return;
            }
            showToast(hasil.success || "Simpanan tersimpan.", "success");
            onSuccess(rutin ? mulaiBulan : undefined);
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
                {tipe === "setor" && jenis !== "pokok" && (
                    <div className="sm:col-span-2">
                        <p className="mb-1.5 text-sm font-medium">Cara setor</p>
                        <div className="grid grid-cols-2 gap-2">
                            <button type="button" className={tombolPilihan(!rutin)} onClick={() => setCara("sekali")}>Sekali saja</button>
                            <button type="button" className={tombolPilihan(rutin)} onClick={() => setCara("rutin")}>
                                <CalendarClock size={16} className="max-sm:hidden" /> Rutin tiap bulan
                            </button>
                        </div>
                    </div>
                )}
                {rutin ? (
                    <div>
                        <label className="mb-1.5 block text-sm font-medium">Mulai bulan</label>
                        <select value={mulaiBulan} onChange={(e) => setMulaiBulan(e.target.value)} className="select h-11 w-full rounded-xl">
                            {pilihanBulan.map((b) => <option key={b} value={b}>{namaBulanRutin(b)}</option>)}
                        </select>
                    </div>
                ) : (
                    <div>
                        <label className="mb-1.5 block text-sm font-medium">Tanggal</label>
                        <input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} className="input h-11 w-full rounded-xl" />
                    </div>
                )}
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
                                    <div className="relative w-[130px] shrink-0 max-[350px]:w-[112px] sm:w-[150px]">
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

            {rutin && (
                <p className="rounded-xl bg-primary/5 px-3 py-2.5 text-xs leading-relaxed text-base-content/70">
                    Mulai <b>{namaBulanRutin(mulaiBulan)}</b>, bulan berikutnya terisi otomatis sampai anggota dihapus dari daftar Setoran Rutin. Masuk ke saldo setiap tanggal 21.{" "}
                    {jenis === "sukarela" ? "Otomatis ikut potongan gaji." : "Potongan gaji simpanan wajib tetap memakai nominal di Pengaturan."}
                </p>
            )}

            {/* tombol menempel di bawah popup */}
            <div className="sticky -bottom-5 z-20 -mx-5 -mb-5 flex items-center gap-3 border-t border-base-300 bg-base-100 px-5 py-4">
                <div className="min-w-0 flex-1">
                    <p className="text-xs text-base-content/60">{tipe === "tarik" ? "Total penarikan" : rutin ? "Per bulan" : "Total setoran"} · {baris.length} anggota</p>
                    <p className="truncate text-base font-bold text-primary">{rupiah(total)}</p>
                </div>
                <Button type="button" variant="primary" className="h-11 gap-2 rounded-xl" isLoading={proses} disabled={proses} onClick={simpan}>
                    <Save size={16} /> Simpan
                </Button>
            </div>
        </div>
    );
}
