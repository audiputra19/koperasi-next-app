'use client';

import { Autocomplete } from "@/src/components/ui/AutoComplete";
import { Button } from "@/src/components/ui/Button";
import { useBoleh } from "@/src/context/HakAksesContext";
import { useToast } from "@/src/context/ToastContext";
import { hapusTitipanDana, simpanTitipanDana } from "@/src/features/titipanDana/action";
import { cn } from "@/src/lib/cn";
import { DaftarPelanggan } from "@/src/types/menu";
import { BulanTitipanDana, JenisPotongan } from "@/src/types/titipanDana";
import { CalendarClock, ChevronLeft, ChevronRight, CircleCheck, HandHeart, Info, RotateCcw, Save, Search, Smartphone, Trash2, Users, X } from "lucide-react";
import moment from "moment-timezone";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";

interface TitipanDanaClientProps {
    jenis?: JenisPotongan; // titipan (Titipan Dana) | pulsa (Tagihan Pulsa), tampilan & aturan sama
    bulan: string; // YYYY-MM
    bulanBawaan: string;
    isi: BulanTitipanDana | null; // null = gagal mengambil data
    pelanggan: DaftarPelanggan[];
}

// teks & aturan per jenis. ketWajib false = keterangan boleh kosong (diisi ketBawaan); rekap = ringkasan per keterangan
const INFO = {
    titipan: {
        judul: "Titipan Dana", sub: "Titipan potong gaji per bulan (SPSI, dll)", path: "/titipanDana", izin: "titipan.kelola",
        kata: "titipan", Kata: "Titipan", labelKet: "Titipan", placeholderKet: "Titipan (mis. SPSI)", ketWajib: true, ketBawaan: "",
        labelJumlah: "Jenis Titipan", rekap: true, ikon: <HandHeart size={24} />,
    },
    pulsa: {
        judul: "Tagihan Pulsa", sub: "Tagihan pulsa potong gaji per bulan", path: "/tagihanPulsa", izin: "pulsa.kelola",
        kata: "tagihan pulsa", Kata: "Tagihan", labelKet: "Keterangan", placeholderKet: "No. HP (opsional)", ketWajib: false, ketBawaan: "Pulsa",
        labelJumlah: "Jumlah Tagihan", rekap: false, ikon: <Smartphone size={24} />,
    },
};

type Anggota = { kode: string; nama: string; label: string; kategori: number };
type Baris = { id: number; kode: string; nama: string; keterangan: string; jumlah: string };

const NAMA_BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const namaBulan = (b: string) => `${NAMA_BULAN[Number(b.slice(5, 7)) - 1] ?? ""} ${b.slice(0, 4)}`;
const geserBulan = (b: string, n: number) => moment(`${b}-01`, "YYYY-MM-DD").add(n, "month").format("YYYY-MM");

const angka = (teks: string) => Number(teks.replace(/\D/g, "")) || 0;
const formatInput = (teks: string) => {
    const n = teks.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 10);
    return n ? Number(n).toLocaleString("id-ID") : "";
};
const rupiah = (n: number) => `Rp ${Math.round(n).toLocaleString("id-ID")}`;
const ringkas = (b: Baris[]) => JSON.stringify(b.map((x) => [x.kode, x.keterangan.trim(), angka(x.jumlah)]));

export default function TitipanDanaClient({ jenis = "titipan", bulan, bulanBawaan, isi, pelanggan }: TitipanDanaClientProps) {
    const info = INFO[jenis];
    const ketKosong = (ket: string) => info.ketWajib && !ket.trim();
    const ketAkhir = (ket: string) => ket.trim() || info.ketBawaan;
    const router = useRouter();
    const { showToast, konfirmasi } = useToast();
    // izin dari Pengaturan → Hak Akses (Admin selalu boleh)
    const bolehKelola = useBoleh()(info.izin);

    const barisAwal = useMemo<Baris[]>(
        () => (isi?.data ?? []).map((d, i) => ({ id: i + 1, kode: d.kdPelanggan, nama: d.nama, keterangan: d.keterangan, jumlah: formatInput(String(d.jumlah)) })),
        [isi]
    );
    const [baris, setBaris] = useState<Baris[]>(barisAwal);
    const idBerikut = useRef(barisAwal.length + 1);
    const [cari, setCari] = useState("");
    const [titipanBaru, setTitipanBaru] = useState(() => (info.ketWajib ? isi?.data[0]?.keterangan ?? "" : ""));
    const [jumlahBaru, setJumlahBaru] = useState("");
    const [proses, setProses] = useState<"simpan" | "hapus" | null>(null);
    const prosesRef = useRef(false);

    const tersimpan = !!isi?.tersimpan;
    const dariBulanLain = !!isi && !isi.tersimpan && !!isi.bulanSumber;
    const berubah = ringkas(baris) !== ringkas(barisAwal);
    // bulan yang belum disimpan selalu boleh disimpan (walau isinya sama dengan bulan sebelumnya)
    const bisaSimpan = bolehKelola && !!isi && (berubah || !tersimpan) && (baris.length > 0 || tersimpan);

    const daftarAnggota = useMemo<Anggota[]>(
        () => pelanggan.map((p) => {
            const kode = String(p.kode);
            const nama = String(p.nama ?? "").trim();
            return { kode, nama, label: `${kode} - ${nama}`, kategori: Number(p.idKategori) || 0 };
        }),
        [pelanggan]
    );

    // pilihan nama titipan (SPSI, dll) dari isi yang ada
    const daftarTitipan = useMemo(
        () => [...new Set(baris.map((b) => b.keterangan.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, "id")),
        [baris]
    );

    // rekap per titipan
    const rekap = useMemo(() => {
        const peta = new Map<string, { nama: string; orang: number; total: number }>();
        for (const b of baris) {
            const nama = b.keterangan.trim() || "(belum diisi)";
            const kunci = nama.toLowerCase();
            const r = peta.get(kunci) ?? { nama, orang: 0, total: 0 };
            r.orang += 1;
            r.total += angka(b.jumlah);
            peta.set(kunci, r);
        }
        return [...peta.values()].sort((a, b) => b.total - a.total);
    }, [baris]);
    const total = baris.reduce((s, b) => s + angka(b.jumlah), 0);
    const jumlahAnggota = new Set(baris.map((b) => b.kode)).size;

    const kataCari = cari.trim().toLowerCase();
    // nomor urut tetap sesuai daftar lengkap walau sedang dicari
    const tampil = baris
        .map((b, i) => ({ b, no: i + 1 }))
        .filter(({ b }) => !kataCari || `${b.kode} ${b.nama} ${b.keterangan}`.toLowerCase().includes(kataCari));

    const pindahBulan = async (b: string) => {
        if (!/^\d{4}-\d{2}$/.test(b) || b === bulan) return;
        if (berubah && !(await konfirmasi({
            judul: "Perubahan belum disimpan",
            pesan: `Perubahan ${info.kata} ${namaBulan(bulan)} akan hilang kalau pindah bulan.`,
            teksYa: "Pindah",
            teksBatal: "Tetap di sini",
            bahaya: true,
        }))) return;
        router.push(`${info.path}?bulan=${b}`);
    };

    const tambah = (a: Anggota) => {
        const ket = ketAkhir(titipanBaru);
        if (!ket) {
            showToast("Isi nama titipan dulu (mis. SPSI).", "warning");
            return;
        }
        if (baris.some((b) => b.kode === a.kode && b.keterangan.trim().toLowerCase() === ket.toLowerCase())) {
            showToast(`${info.Kata} ${ket} ${a.nama || a.kode} sudah ada.`, "info");
            return;
        }
        const id = idBerikut.current++;
        setBaris((lama) => [...lama, { id, kode: a.kode, nama: a.nama, keterangan: ket, jumlah: jumlahBaru }]);
        setCari("");
    };

    // semua anggota koperasi (kategori 1, urut nama) dengan titipan & jumlah dari isian di atas; yang sudah ada dilewati
    const tambahSemua = () => {
        const ket = ketAkhir(titipanBaru);
        if (!ket) {
            showToast("Isi nama titipan dulu (mis. SPSI).", "warning");
            return;
        }
        const ada = new Set(baris.filter((b) => ketAkhir(b.keterangan).toLowerCase() === ket.toLowerCase()).map((b) => b.kode));
        const baru = daftarAnggota
            .filter((a) => a.kategori === 1 && !ada.has(a.kode))
            .sort((a, b) => a.nama.localeCompare(b.nama, "id"))
            .map((a) => ({ id: idBerikut.current++, kode: a.kode, nama: a.nama, keterangan: ket, jumlah: jumlahBaru }));
        if (baru.length === 0) {
            showToast(`Semua anggota sudah punya ${info.kata} ${ket}.`, "info");
            return;
        }
        setBaris((lama) => [...lama, ...baru]);
        setCari("");
        showToast(`${baru.length} anggota ditambahkan${jumlahBaru ? "" : ", isi jumlahnya"}.`, "success");
    };

    // isi jumlah dari isian di atas ke semua baris yang tampil (ikut pencarian / pilihan rekap)
    const isiSemuaJumlah = async () => {
        const nilai = angka(jumlahBaru);
        if (!nilai) {
            showToast("Isi jumlahnya dulu di kolom Jumlah.", "warning");
            return;
        }
        const target = new Set(tampil.map(({ b }) => b.id));
        const terisi = tampil.filter(({ b }) => angka(b.jumlah) > 0 && angka(b.jumlah) !== nilai).length;
        if (terisi > 0 && !(await konfirmasi({
            judul: "Isi semua jumlah?",
            pesan: `${target.size} baris diisi ${rupiah(nilai)}. ${terisi} baris yang sudah berisi nilai lain ikut diganti.`,
            teksYa: "Isi semua",
            teksBatal: "Batal",
        }))) return;
        setBaris((lama) => lama.map((b) => (target.has(b.id) ? { ...b, jumlah: formatInput(String(nilai)) } : b)));
    };

    const ubahBaris = (id: number, isiBaru: Partial<Baris>) => setBaris((lama) => lama.map((b) => (b.id === id ? { ...b, ...isiBaru } : b)));

    const simpan = async () => {
        if (prosesRef.current || !bisaSimpan) return;
        const belum = baris.find((b) => ketKosong(b.keterangan) || angka(b.jumlah) <= 0);
        if (belum) {
            setCari("");
            showToast(`${info.labelKet} & jumlah untuk ${belum.nama || belum.kode} belum lengkap.`, "warning");
            return;
        }
        const sudah = new Set<string>();
        for (const b of baris) {
            const kunci = `${b.kode}\n${ketAkhir(b.keterangan).toLowerCase()}`;
            if (sudah.has(kunci)) {
                showToast(`${info.Kata} ${ketAkhir(b.keterangan)} ${b.nama || b.kode} tercantum lebih dari sekali.`, "warning");
                return;
            }
            sudah.add(kunci);
        }
        if (!(await konfirmasi({
            judul: `Simpan ${info.judul} ${namaBulan(bulan)}`,
            pesan: baris.length > 0
                ? `${baris.length} baris (${jumlahAnggota} anggota), total ${rupiah(total)}.`
                : `Semua ${info.kata} ${namaBulan(bulan)} dikosongkan.`,
            teksYa: "Simpan",
            teksBatal: "Periksa lagi",
        }))) return;

        prosesRef.current = true;
        setProses("simpan");
        try {
            const hasil = await simpanTitipanDana(bulan, baris.map((b) => ({
                kdPelanggan: b.kode, nama: b.nama, keterangan: ketAkhir(b.keterangan), jumlah: angka(b.jumlah),
            })), jenis);
            if (hasil.error) {
                showToast(hasil.error, "error");
                return;
            }
            showToast(hasil.success || `${info.judul} tersimpan.`, "success");
            router.refresh();
        } catch {
            showToast("Gagal terhubung ke server, data belum tersimpan.", "error");
        } finally {
            prosesRef.current = false;
            setProses(null);
        }
    };

    const hapusBulan = async () => {
        if (prosesRef.current) return;
        if (!(await konfirmasi({
            judul: `Hapus ${info.judul} ${namaBulan(bulan)}?`,
            pesan: `Semua ${info.kata} bulan ini dihapus. Isian bulan ini akan kembali mengikuti bulan sebelumnya.`,
            teksYa: "Hapus",
            teksBatal: "Batal",
            bahaya: true,
        }))) return;

        prosesRef.current = true;
        setProses("hapus");
        try {
            const hasil = await hapusTitipanDana(bulan, jenis);
            if (hasil.error) {
                showToast(hasil.error, "error");
                return;
            }
            showToast(hasil.success || `${info.judul} dihapus.`, "success");
            router.refresh();
        } catch {
            showToast("Gagal terhubung ke server.", "error");
        } finally {
            prosesRef.current = false;
            setProses(null);
        }
    };

    const teksStatus = !isi
        ? null
        : tersimpan
            ? <>Tersimpan{isi.userUbah ? ` oleh ${isi.userUbah}` : ""}{isi.tanggalUbah ? <span className="whitespace-nowrap"> · {moment(isi.tanggalUbah).tz("Asia/Jakarta").format("DD/MM/YYYY HH:mm")}</span> : null}</>
            : dariBulanLain
                ? <>Belum disimpan · diisi dari <span className="whitespace-nowrap">{namaBulan(isi.bulanSumber as string)}</span></>
                : `Belum ada data ${info.kata}`;

    return (
        <div className="flex flex-col gap-3 w-full max-w-[1440px]">
            {/* KARTU JUDUL + BULAN */}
            <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
                <div className="h-1.5 bg-linear-to-r from-primary to-blue-400" />
                <div className="flex flex-col gap-4 p-4 sm:p-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex items-center gap-4 min-w-0">
                            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-primary to-blue-400 text-primary-content shadow-md shadow-primary/25">
                                {info.ikon}
                            </span>
                            <div className="min-w-0">
                                <h1 className="text-xl font-bold">{info.judul}</h1>
                                <p className="text-sm text-base-content/60">{info.sub}</p>
                            </div>
                        </div>
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                            <div className="flex min-w-0 flex-1 items-center gap-1 rounded-xl bg-base-200 p-1 sm:flex-none">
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
                                <button type="button" aria-label="Bulan berjalan" title="Bulan berjalan" onClick={() => pindahBulan(bulanBawaan)} className="flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-primary/10 px-3 text-xs font-semibold text-primary hover:bg-primary/15 cursor-pointer">
                                    <CalendarClock size={16} /> <span className="hidden sm:inline">Bulan berjalan</span>
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
                        <div className="min-w-0 rounded-xl bg-base-200/60 px-3 py-2.5">
                            <p className="truncate text-xs text-base-content/60">Bulan Potongan</p>
                            <p className="truncate text-sm font-bold sm:text-base">{namaBulan(bulan)}</p>
                        </div>
                        <div className="min-w-0 rounded-xl bg-base-200/60 px-3 py-2.5">
                            <p className="truncate text-xs text-base-content/60">Anggota</p>
                            <p className="truncate text-sm font-bold sm:text-base">{jumlahAnggota} orang</p>
                        </div>
                        <div className="min-w-0 rounded-xl bg-base-200/60 px-3 py-2.5">
                            <p className="truncate text-xs text-base-content/60">{info.labelJumlah}</p>
                            <p className="truncate text-sm font-bold sm:text-base">{info.rekap ? daftarTitipan.length : baris.length}</p>
                        </div>
                        <div className="min-w-0 rounded-xl bg-primary/10 px-3 py-2.5">
                            <p className="truncate text-xs text-base-content/60">Total {info.Kata}</p>
                            <p className="truncate text-sm font-bold text-primary sm:text-base">{rupiah(total)}</p>
                        </div>
                    </div>

                    {teksStatus && (
                        <div className={cn(
                            "flex items-start gap-2 rounded-xl px-3 py-2.5 text-xs",
                            tersimpan ? "bg-base-200/60 text-base-content/70" : "bg-primary/10 text-primary"
                        )}>
                            {tersimpan ? <CircleCheck size={16} className="shrink-0" /> : dariBulanLain ? <CalendarClock size={16} className="shrink-0" /> : <Info size={16} className="shrink-0" />}
                            <p className="min-w-0 flex-1">
                                <span className="font-semibold">{teksStatus}</span>
                                {dariBulanLain && bolehKelola && <span className="block text-primary/80">Periksa & ubah nilainya bila perlu, lalu tekan Simpan.</span>}
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {!isi ? (
                <div className="rounded-2xl border border-base-300 bg-base-100 p-8 text-center text-sm text-base-content/60 shadow-sm">
                    Data {info.kata} gagal dimuat. Muat ulang halaman; kalau tetap gagal, backend mungkin belum diperbarui.
                </div>
            ) : (
                <div className="overflow-clip rounded-2xl border border-base-300 bg-base-100 shadow-sm">
                    {/* TAMBAH ANGGOTA */}
                    {bolehKelola && (
                        <div className="flex flex-col gap-2 border-b border-base-300 bg-base-200/40 p-3 sm:p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-base-content/60">Tambah {info.Kata}</p>
                                <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
                                    <button type="button" onClick={tambahSemua} className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-primary/10 px-2.5 py-1.5 text-xs font-semibold text-primary hover:bg-primary/15 cursor-pointer">
                                        <Users size={14} /> Semua anggota
                                    </button>
                                    {tampil.length > 0 && (
                                        <button type="button" onClick={isiSemuaJumlah} className="whitespace-nowrap rounded-lg bg-base-100 px-2.5 py-1.5 text-xs font-semibold shadow-sm hover:bg-base-300 cursor-pointer">
                                            {tampil.length === baris.length ? "Isi semua jumlah" : `Isi ${tampil.length} jumlah`}
                                        </button>
                                    )}
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-2 md:grid-cols-[minmax(0,1fr)_180px_150px]">
                                <input
                                    list="daftar-titipan"
                                    maxLength={100}
                                    value={titipanBaru}
                                    onChange={(e) => setTitipanBaru(e.target.value)}
                                    aria-label={info.labelKet}
                                    placeholder={info.placeholderKet}
                                    className="input h-11 w-full min-w-0 rounded-xl md:order-2"
                                />
                                <div className="relative min-w-0 md:order-3">
                                    <span className="pointer-events-none absolute z-10 left-3 top-1/2 -translate-y-1/2 text-xs text-base-content/50">Rp</span>
                                    <input
                                        inputMode="numeric"
                                        value={jumlahBaru}
                                        onChange={(e) => setJumlahBaru(formatInput(e.target.value))}
                                        aria-label={`Jumlah ${info.kata}`}
                                        placeholder="Jumlah"
                                        className="input h-11 w-full rounded-xl pl-9 text-right"
                                    />
                                </div>
                                <div className="col-span-2 min-w-0 md:col-span-1 md:order-1">
                                    <Autocomplete<Anggota>
                                        options={daftarAnggota}
                                        placeholder="Cari kode / nama anggota lalu Enter"
                                        onSelect={tambah}
                                        valueKey="kode"
                                        labelKey="label"
                                    />
                                </div>
                            </div>
                        </div>
                    )}
                    <datalist id="daftar-titipan">
                        {daftarTitipan.map((t) => <option key={t} value={t} />)}
                    </datalist>

                    {/* REKAP PER TITIPAN + CARI */}
                    <div className="flex flex-col gap-3 border-b border-base-300 p-3 sm:p-4 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex min-w-0 flex-wrap gap-2">
                            {!info.rekap ? (
                                <span className="text-xs text-base-content/50">{jumlahAnggota} anggota · {rupiah(total)}</span>
                            ) : rekap.length === 0 ? (
                                <span className="text-xs text-base-content/50">Belum ada {info.kata} di bulan ini.</span>
                            ) : rekap.map((r) => (
                                <button
                                    key={r.nama}
                                    type="button"
                                    onClick={() => setCari(cari === r.nama ? "" : r.nama)}
                                    className={cn(
                                        "flex min-w-0 max-w-full items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition-colors cursor-pointer",
                                        cari === r.nama ? "border-primary/40 bg-primary/10 text-primary" : "border-base-300 hover:bg-base-200/60"
                                    )}
                                >
                                    <span className="truncate font-semibold">{r.nama}</span>
                                    <span className="whitespace-nowrap text-base-content/60">{r.orang} org · {rupiah(r.total)}</span>
                                </button>
                            ))}
                        </div>
                        <label className="relative block w-full shrink-0 lg:w-[260px]">
                            <Search size={16} className="pointer-events-none absolute z-10 left-3 top-1/2 -translate-y-1/2 text-base-content/40" />
                            <input value={cari} onChange={(e) => setCari(e.target.value)} placeholder={`Cari anggota / ${info.labelKet.toLowerCase()}`} className="input input-sm h-9 w-full rounded-lg pl-9 pr-8" />
                            {cari && (
                                <button type="button" aria-label="Hapus pencarian" onClick={() => setCari("")} className="absolute z-10 right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-base-content/50 hover:bg-base-200 cursor-pointer">
                                    <X size={14} />
                                </button>
                            )}
                        </label>
                    </div>

                    {/* DAFTAR */}
                    <div className="hidden grid-cols-[44px_minmax(0,1fr)_200px_160px_40px] gap-3 border-b border-base-300 bg-base-200/40 px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-base-content/60 md:grid">
                        <span>No</span>
                        <span>Anggota</span>
                        <span>{info.labelKet}</span>
                        <span className="text-right">Jumlah</span>
                        <span />
                    </div>
                    {tampil.length === 0 ? (
                        <p className="py-10 text-center text-sm text-base-content/50">
                            {baris.length === 0
                                ? bolehKelola ? `Belum ada ${info.kata}. Isi ${info.ketWajib ? "nama titipan & " : ""}jumlah, lalu cari anggota di atas.` : `Belum ada ${info.kata} di bulan ini.`
                                : "Tidak ada yang cocok dengan pencarian."}
                        </p>
                    ) : (
                        <div className="flex flex-col divide-y divide-base-200">
                            {tampil.map(({ b, no }) => {
                                const kurang = bolehKelola && (ketKosong(b.keterangan) || angka(b.jumlah) <= 0);
                                return (
                                    <div
                                        key={b.id}
                                        className={cn(
                                            "grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_36px] items-center gap-x-2 gap-y-2 px-3 py-2.5 sm:px-4 md:grid-cols-[44px_minmax(0,1fr)_200px_160px_40px] md:gap-3",
                                            kurang && "bg-error/5"
                                        )}
                                    >
                                        <span className="hidden text-xs text-base-content/50 md:block">{no}</span>
                                        <div className="col-span-2 min-w-0 md:col-span-1">
                                            <p className="truncate text-sm font-medium"><span className="text-base-content/40 md:hidden">{no}. </span>{b.nama || b.kode}</p>
                                            <p className="truncate text-xs text-base-content/50">{b.kode}</p>
                                        </div>
                                        {bolehKelola ? (
                                            <>
                                                <button
                                                    type="button"
                                                    aria-label={`Hapus ${b.keterangan} ${b.nama}`}
                                                    onClick={() => setBaris((lama) => lama.filter((x) => x.id !== b.id))}
                                                    className="col-start-3 row-start-1 flex h-8 w-8 items-center justify-center justify-self-end rounded-lg text-base-content/50 hover:bg-base-200 cursor-pointer md:col-start-5"
                                                >
                                                    <X size={16} />
                                                </button>
                                                <input
                                                    list="daftar-titipan"
                                                    maxLength={100}
                                                    aria-label={`${info.labelKet} ${b.nama}`}
                                                    value={b.keterangan}
                                                    onChange={(e) => ubahBaris(b.id, { keterangan: e.target.value })}
                                                    placeholder={info.ketWajib ? info.labelKet : info.ketBawaan}
                                                    className={cn("input input-sm h-9 w-full min-w-0 rounded-lg md:col-start-3 md:row-start-1", ketKosong(b.keterangan) && "border-error")}
                                                />
                                                <div className="relative col-span-2 min-w-0 md:col-span-1 md:col-start-4 md:row-start-1">
                                                    <span className="pointer-events-none absolute z-10 left-3 top-1/2 -translate-y-1/2 text-xs text-base-content/50">Rp</span>
                                                    <input
                                                        inputMode="numeric"
                                                        aria-label={`Jumlah ${b.keterangan} ${b.nama}`}
                                                        value={b.jumlah}
                                                        onChange={(e) => ubahBaris(b.id, { jumlah: formatInput(e.target.value) })}
                                                        placeholder="0"
                                                        className={cn("input input-sm h-9 w-full rounded-lg pl-9 text-right", angka(b.jumlah) <= 0 && "border-error")}
                                                    />
                                                </div>
                                            </>
                                        ) : (
                                            <>
                                                <span className="col-start-1 row-start-2 truncate text-sm md:col-start-3 md:row-start-1">{ketAkhir(b.keterangan)}</span>
                                                <span className="col-span-2 row-start-2 whitespace-nowrap text-right text-sm font-semibold md:col-span-1 md:col-start-4 md:row-start-1">{rupiah(angka(b.jumlah))}</span>
                                            </>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* TOTAL + SIMPAN (menempel di bawah layar) */}
                    <div className="sticky bottom-0 z-20 flex flex-wrap items-center gap-3 border-t border-base-300 bg-base-100 px-3 py-3 sm:px-4">
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-xs text-base-content/60">
                                Total {namaBulan(bulan)} · {baris.length} baris{berubah ? " · ada perubahan" : ""}
                            </p>
                            <p className="truncate text-base font-bold text-primary">{rupiah(total)}</p>
                        </div>
                        {bolehKelola && (
                            <div className="flex shrink-0 items-center gap-2">
                                {tersimpan && !berubah && (
                                    <button
                                        type="button"
                                        onClick={hapusBulan}
                                        disabled={!!proses}
                                        aria-label={`Hapus ${info.kata} bulan ini`}
                                        className="flex h-11 w-11 items-center justify-center rounded-xl text-base-content/60 hover:bg-base-200 disabled:opacity-50 cursor-pointer"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                )}
                                {berubah && (
                                    <button
                                        type="button"
                                        onClick={() => setBaris(barisAwal)}
                                        disabled={!!proses}
                                        aria-label="Batalkan perubahan"
                                        className="flex h-11 w-11 items-center justify-center rounded-xl text-base-content/60 hover:bg-base-200 disabled:opacity-50 cursor-pointer"
                                    >
                                        <RotateCcw size={18} />
                                    </button>
                                )}
                                <Button type="button" variant="primary" className="h-11 gap-2 rounded-xl" isLoading={proses === "simpan"} disabled={!bisaSimpan || !!proses} onClick={simpan}>
                                    <Save size={16} /> Simpan
                                </Button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
