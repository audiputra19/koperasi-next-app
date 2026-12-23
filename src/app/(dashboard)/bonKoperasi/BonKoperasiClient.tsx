'use client';

import { Button } from "@/src/components/ui/Button";
import { useBoleh } from "@/src/context/HakAksesContext";
import { useToast } from "@/src/context/ToastContext";
import { hapusBonPayroll, kirimBonPayroll } from "@/src/features/bonKoperasi/action";
import { cn } from "@/src/lib/cn";
import { BarisBonKoperasi } from "@/src/types/bonKoperasi";
import { CalendarClock, ChevronLeft, ChevronRight, CircleCheck, FileSpreadsheet, Info, ReceiptText, RotateCcw, Search, Send, Trash2, TriangleAlert, X } from "lucide-react";
import moment from "moment-timezone";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";

interface BonKoperasiClientProps {
    bulan: string; // YYYY-MM
    bulanBawaan: string;
    belanjaDari: string; // YYYY-MM-DD
    belanjaSampai: string;
    periodeSelesai: boolean;
    baris: BarisBonKoperasi[];
    payrollTerbaca: boolean; // false = backend/payroll tidak bisa dibaca
    gagal: string[]; // data Kopsa yang gagal diambil (angka tidak lengkap, tidak boleh dikirim)
}

type Saring = "semua" | "belum" | "beda";

const NAMA_BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const namaBulan = (b: string) => `${NAMA_BULAN[Number(b.slice(5, 7)) - 1]} ${b.slice(0, 4)}`;
const geserBulan = (b: string, n: number) => moment(`${b}-01`, "YYYY-MM-DD").add(n, "month").format("YYYY-MM");
const tanggal = (t: string) => moment(t, "YYYY-MM-DD").format("DD/MM/YYYY");
const angka = (teks: string) => Number(teks.replace(/\D/g, "")) || 0;
const formatInput = (teks: string) => {
    const n = teks.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 9);
    return n ? Number(n).toLocaleString("id-ID") : "";
};
const rupiah = (n: number) => `Rp ${Math.round(n).toLocaleString("id-ID")}`;

// isian awal: yang sudah ada di payroll, kalau belum ada angka Kopsa. "" = tidak dikirim
const nilaiAwal = (b: BarisBonKoperasi) => b.payroll !== null ? formatInput(String(b.payroll)) : b.kopsa > 0 ? formatInput(String(b.kopsa)) : "";

export default function BonKoperasiClient({ bulan, bulanBawaan, belanjaDari, belanjaSampai, periodeSelesai, baris, payrollTerbaca, gagal }: BonKoperasiClientProps) {
    const router = useRouter();
    const { showToast, konfirmasi } = useToast();
    // izin dari Pengaturan → Hak Akses (Admin selalu boleh)
    const bolehKirim = useBoleh()("bon.kirim");

    const awal = useMemo(() => Object.fromEntries(baris.map((b) => [b.kode, nilaiAwal(b)])), [baris]);
    const [nilai, setNilai] = useState<Record<string, string>>(awal);
    const [namaFile, setNamaFile] = useState("");
    const [cari, setCari] = useState("");
    const [saring, setSaring] = useState<Saring>("semua");
    const [proses, setProses] = useState<"kirim" | "hapus" | "baca" | null>(null);
    const prosesRef = useRef(false);
    const fileRef = useRef<HTMLInputElement>(null);

    const isi = (b: BarisBonKoperasi) => nilai[b.kode] ?? "";
    // perlu dikirim: terisi dan beda dengan payroll (0 untuk yang belum ada di payroll tidak perlu)
    const perluKirim = (b: BarisBonKoperasi) => isi(b) !== "" && angka(isi(b)) !== (b.payroll ?? 0);
    const bedaKopsa = (b: BarisBonKoperasi) => angka(isi(b)) !== b.kopsa;

    const dikirim = baris.filter(perluKirim);
    const beda = baris.filter(bedaKopsa);
    const total = baris.reduce((s, b) => s + (isi(b) === "" ? b.payroll ?? 0 : angka(isi(b))), 0);
    const totalKopsa = baris.reduce((s, b) => s + b.kopsa, 0);
    const totalLalu = baris.reduce((s, b) => s + (b.payrollLalu ?? 0), 0);
    const jumlahDiPayroll = baris.filter((b) => b.payroll !== null).length;
    const berubah = baris.some((b) => isi(b) !== awal[b.kode]);
    // biasanya ada potongan yang belum tercatat di Kopsa (mis. angsuran pinjaman lama)
    const jauhDiBawah = totalLalu > 0 && total < totalLalu * 0.8;
    const bisaKirim = payrollTerbaca && gagal.length === 0;

    const kataCari = cari.trim().toLowerCase();
    const tampil = baris.filter((b) =>
        (saring === "semua" || (saring === "belum" ? perluKirim(b) : bedaKopsa(b)))
        && (!kataCari || `${b.kode} ${b.nama}`.toLowerCase().includes(kataCari))
    );

    const pindahBulan = async (tujuan: string) => {
        if (!/^\d{4}-\d{2}$/.test(tujuan) || tujuan === bulan) return;
        if (berubah && !(await konfirmasi({
            judul: "Pindah bulan?",
            pesan: "Perubahan yang belum dikirim akan hilang.",
            teksYa: "Pindah",
            teksBatal: "Tetap di sini",
        }))) return;
        router.push(`/bonKoperasi?bulan=${tujuan}`);
    };

    const pakaiKopsa = () => {
        // karyawan yang tidak punya tagihan di Kopsa tetap mengikuti payroll
        setNilai(Object.fromEntries(baris.map((b) => [b.kode, b.kopsa > 0 ? formatInput(String(b.kopsa)) : awal[b.kode]])));
        setNamaFile("");
    };

    const batalkan = () => {
        setNilai(awal);
        setNamaFile("");
    };

    const bacaFile = async (file?: File) => {
        if (!file || prosesRef.current) return;
        prosesRef.current = true;
        setProses("baca");
        try {
            const { bacaExcelBon } = await import("@/src/features/bonKoperasi/bacaExcel"); // pustaka Excel dimuat saat dipakai saja
            const hasil = bacaExcelBon(await file.arrayBuffer(), bulan);
            if (hasil.error !== undefined) {
                showToast(hasil.error, "error");
                return;
            }
            const data = hasil.data;
            const dikenal = new Set(baris.map((b) => b.kode));
            // tidak ada di file: ikuti payroll (kosong kalau belum ada), angka Kopsa tidak dicampur
            setNilai(Object.fromEntries(baris.map((b) => {
                const dariFile = data.get(b.kode);
                return [b.kode, dariFile !== undefined ? formatInput(String(dariFile)) : b.payroll !== null ? formatInput(String(b.payroll)) : ""];
            })));
            setNamaFile(file.name);
            setSaring("semua");
            const asing = [...data].filter(([nik, n]) => n > 0 && !dikenal.has(nik)).map(([nik]) => nik);
            const cocok = [...data.keys()].filter((nik) => dikenal.has(nik)).length;
            showToast(
                asing.length > 0
                    ? `${cocok} karyawan terisi dari Excel. Tidak ada di daftar ini, jadi dilewati: NIK ${asing.slice(0, 5).join(", ")}${asing.length > 5 ? ", dll" : ""}.`
                    : `${cocok} karyawan terisi dari Excel. Periksa lalu kirim.`,
                asing.length > 0 ? "warning" : "success"
            );
        } catch {
            showToast("File tidak bisa dibaca.", "error");
        } finally {
            prosesRef.current = false;
            setProses(null);
            if (fileRef.current) fileRef.current.value = ""; // file yang sama bisa dipilih lagi
        }
    };

    const jalankan = async (jenis: "kirim" | "hapus", aksi: () => Promise<{ success?: string; error?: string }>) => {
        prosesRef.current = true;
        setProses(jenis);
        try {
            const hasil = await aksi();
            if (hasil.error) {
                showToast(hasil.error, "error");
                return;
            }
            showToast(hasil.success || "Berhasil.", "success");
            router.refresh();
        } catch {
            showToast("Gagal terhubung ke server, status belum pasti. Muat ulang halaman lalu cek lagi.", "error");
        } finally {
            prosesRef.current = false;
            setProses(null);
        }
    };

    const kirim = async () => {
        if (prosesRef.current || !bisaKirim || dikirim.length === 0) return;
        const diganti = dikirim.filter((b) => b.payroll !== null).length;
        const pesan = [
            `${dikirim.length} karyawan dikirim${diganti > 0 ? ` (${diganti} mengganti angka yang sudah ada)` : ""}.`,
            `Total potongan ${namaBulan(bulan)} menjadi ${rupiah(total)}`,
            totalLalu > 0 ? `, bulan sebelumnya ${rupiah(totalLalu)}.` : ".",
            periodeSelesai ? "" : ` Periode belanja belum selesai (s/d ${tanggal(belanjaSampai)}), angka masih bisa bertambah.`,
            jauhDiBawah ? " Jauh lebih kecil dari bulan sebelumnya, pastikan tidak ada potongan yang belum tercatat." : "",
            " Angka ini langsung dipakai di slip gaji.",
        ];
        if (!(await konfirmasi({
            judul: `Kirim Bon ${namaBulan(bulan)} ke Payroll`,
            pesan: `${pesan[0]} ${pesan.slice(1).join("")}`,
            teksYa: "Kirim",
            teksBatal: "Periksa lagi",
            bahaya: jauhDiBawah,
        }))) return;
        await jalankan("kirim", () => kirimBonPayroll(bulan, dikirim.map((b) => ({ kode: b.kode, jumlah: angka(isi(b)) }))));
    };

    const hapus = async (b: BarisBonKoperasi) => {
        if (prosesRef.current) return;
        if (!(await konfirmasi({
            judul: `Hapus bon ${b.nama}?`,
            pesan: `Potongan ${rupiah(b.payroll ?? 0)} di payroll ${namaBulan(bulan)} dihapus.${berubah ? " Perubahan lain yang belum dikirim ikut hilang." : ""}`,
            teksYa: "Hapus",
            teksBatal: "Batal",
            bahaya: true,
        }))) return;
        await jalankan("hapus", () => hapusBonPayroll(bulan, b.kode));
    };

    const KARTU = [
        { label: "Karyawan di Payroll", isi: payrollTerbaca ? `${jumlahDiPayroll} dari ${baris.length}` : "-" },
        { label: "Hitungan Kopsa", isi: rupiah(totalKopsa) },
        { label: `Payroll ${namaBulan(geserBulan(bulan, -1))}`, isi: payrollTerbaca ? rupiah(totalLalu) : "-" },
    ];
    const SARING: { id: Saring; nama: string; jumlah: number }[] = [
        { id: "semua", nama: "Semua", jumlah: baris.length },
        { id: "belum", nama: "Belum dikirim", jumlah: dikirim.length },
        { id: "beda", nama: "Beda dengan Kopsa", jumlah: beda.length },
    ];
    const GRID = "xl:grid-cols-[36px_minmax(0,1fr)_100px_100px_150px_110px_36px]";

    return (
        <div className="flex flex-col gap-3 w-full max-w-[1440px]">
            {/* KARTU JUDUL + BULAN */}
            <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
                <div className="h-1.5 bg-linear-to-r from-primary to-blue-400" />
                <div className="flex flex-col gap-4 p-4 sm:p-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex items-center gap-4 min-w-0">
                            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-primary to-blue-400 text-primary-content shadow-md shadow-primary/25">
                                <ReceiptText size={24} />
                            </span>
                            <div className="min-w-0">
                                <h1 className="text-xl font-bold">Bon Koperasi</h1>
                                <p className="text-sm text-base-content/60">Potongan gaji per karyawan, dikirim ke payroll</p>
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
                                <button type="button" aria-label="Periode terakhir" onClick={() => pindahBulan(bulanBawaan)} className="flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-primary/10 px-3 text-xs font-semibold text-primary hover:bg-primary/15 cursor-pointer">
                                    <CalendarClock size={16} /> <span className="hidden sm:inline">Periode terakhir</span>
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
                        {KARTU.map((k) => (
                            <div key={k.label} className="min-w-0 rounded-xl bg-base-200/60 px-3 py-2.5">
                                <p className="truncate text-xs text-base-content/60">{k.label}</p>
                                <p className="truncate text-sm font-bold sm:text-base">{k.isi}</p>
                            </div>
                        ))}
                        <div className="min-w-0 rounded-xl bg-primary/10 px-3 py-2.5">
                            <p className="truncate text-xs text-base-content/60">Total Potongan</p>
                            <p className="truncate text-sm font-bold text-primary sm:text-base">{rupiah(total)}</p>
                        </div>
                    </div>

                    {gagal.length > 0 ? (
                        <div className="flex items-start gap-2 rounded-xl bg-error/10 px-3 py-2.5 text-xs text-error">
                            <TriangleAlert size={16} className="shrink-0" />
                            <p className="min-w-0 flex-1"><span className="font-semibold">Angka belum lengkap:</span> {gagal.join(", ")} gagal dimuat. Muat ulang halaman sebelum mengirim.</p>
                        </div>
                    ) : !payrollTerbaca ? (
                        <div className="flex items-start gap-2 rounded-xl bg-error/10 px-3 py-2.5 text-xs text-error">
                            <TriangleAlert size={16} className="shrink-0" />
                            <p className="min-w-0 flex-1"><span className="font-semibold">Data payroll gagal dimuat,</span> bon belum bisa dikirim. Muat ulang halaman; kalau tetap gagal, backend mungkin belum diperbarui.</p>
                        </div>
                    ) : (
                        <div className={cn(
                            "flex items-start gap-2 rounded-xl px-3 py-2.5 text-xs",
                            dikirim.length === 0 && jumlahDiPayroll > 0 ? "bg-base-200/60 text-base-content/70" : "bg-primary/10 text-primary"
                        )}>
                            {dikirim.length === 0 && jumlahDiPayroll > 0 ? <CircleCheck size={16} className="shrink-0" /> : <Info size={16} className="shrink-0" />}
                            <p className="min-w-0 flex-1">
                                <span className="font-semibold">
                                    {dikirim.length > 0
                                        ? `${dikirim.length} karyawan belum dikirim${namaFile ? ` · angka dari ${namaFile}` : ""}`
                                        : jumlahDiPayroll > 0 ? "Sudah terkirim ke payroll" : "Belum ada bon di bulan ini"}
                                </span>
                                <span className="block opacity-80">
                                    Bon belanja {tanggal(belanjaDari)} - {tanggal(belanjaSampai)}{periodeSelesai ? "" : ", periode masih berjalan"}.
                                </span>
                            </p>
                        </div>
                    )}
                    {bisaKirim && jauhDiBawah && dikirim.length > 0 && (
                        <div className="flex items-start gap-2 rounded-xl bg-error/10 px-3 py-2.5 text-xs text-error">
                            <TriangleAlert size={16} className="shrink-0" />
                            <p className="min-w-0 flex-1">
                                <span className="font-semibold">Total {rupiah(totalLalu - total)} lebih kecil dari bulan lalu.</span> Kalau ada potongan yang belum tercatat di Kopsa (mis. angsuran Simpan Pinjam atau BJB), pakai Upload Excel atau ubah angkanya per orang.
                            </p>
                        </div>
                    )}
                </div>
            </div>

            <div className="overflow-clip rounded-2xl border border-base-300 bg-base-100 shadow-sm">
                {/* SUMBER ANGKA */}
                {bolehKirim && (
                    <div className="grid grid-cols-2 gap-2 border-b border-base-300 bg-base-200/40 p-3 sm:flex sm:flex-wrap sm:items-center sm:p-4">
                        <p className="col-span-2 min-w-0 text-xs text-base-content/60 sm:mr-auto">
                            Angka terisi otomatis dari Kopsa, bisa diubah per orang.
                        </p>
                        <button type="button" onClick={pakaiKopsa} disabled={!!proses || gagal.length > 0} className="inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-base-100 px-2 sm:px-3 text-xs font-semibold shadow-sm hover:bg-base-300 disabled:opacity-50 cursor-pointer">
                            <RotateCcw size={14} className="shrink-0" /> Pakai angka Kopsa
                        </button>
                        <button type="button" onClick={() => fileRef.current?.click()} disabled={!!proses} className="inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-primary/10 px-2 sm:px-3 text-xs font-semibold text-primary hover:bg-primary/15 disabled:opacity-50 cursor-pointer">
                            <FileSpreadsheet size={14} /> {proses === "baca" ? "Membaca..." : "Upload Excel"}
                        </button>
                        <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" aria-label="File Excel bon koperasi" onChange={(e) => bacaFile(e.target.files?.[0])} className="hidden" />
                    </div>
                )}

                {/* SARING + CARI + judul kolom: menempel di bawah navbar */}
                <div className="z-20 bg-base-100 sm:sticky sm:top-[68px]">
                    <div className="flex flex-col gap-3 border-b border-base-300 p-3 sm:p-4 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex min-w-0 flex-wrap gap-2">
                            {SARING.map((s) => (
                                <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => setSaring(s.id)}
                                    className={cn(
                                        "flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs transition-colors cursor-pointer",
                                        saring === s.id ? "border-primary/40 bg-primary/10 text-primary" : "border-base-300 hover:bg-base-200/60"
                                    )}
                                >
                                    <span className="font-semibold">{s.nama}</span> {s.jumlah}
                                </button>
                            ))}
                        </div>
                        <label className="relative block w-full shrink-0 lg:w-[260px]">
                            <Search size={16} className="pointer-events-none absolute z-10 left-3 top-1/2 -translate-y-1/2 text-base-content/40" />
                            <input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari NIK / nama" className="input input-sm h-9 w-full rounded-lg pl-9 pr-8" />
                            {cari && (
                                <button type="button" aria-label="Hapus pencarian" onClick={() => setCari("")} className="absolute z-10 right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-base-content/50 hover:bg-base-200 cursor-pointer">
                                    <X size={14} />
                                </button>
                            )}
                        </label>
                    </div>
                    <div className={cn("hidden gap-3 border-b border-base-300 bg-base-200 px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-base-content/60 xl:grid", GRID)}>
                        <span>No</span>
                        <span>Karyawan</span>
                        <span className="text-right">Bulan Lalu</span>
                        <span className="text-right">Kopsa</span>
                        <span className="text-right">Potongan</span>
                        <span className="text-center">Status</span>
                        <span />
                    </div>
                </div>

                {tampil.length === 0 ? (
                    <p className="py-10 text-center text-sm text-base-content/50">
                        {baris.length === 0 ? "Belum ada tagihan di bulan ini." : "Tidak ada yang cocok."}
                    </p>
                ) : (
                    <div className="flex flex-col divide-y divide-base-200">
                        {tampil.map((b, i) => {
                            const belum = perluKirim(b);
                            const status = belum ? (b.payroll === null ? "Belum dikirim" : "Diubah") : b.payroll !== null ? "Terkirim" : "-";
                            return (
                                <div key={b.kode} className={cn("grid grid-cols-[minmax(0,1fr)_150px] items-center gap-x-3 gap-y-1.5 px-3 py-2.5 sm:px-4 xl:gap-y-0", GRID)}>
                                    <span className="hidden text-xs text-base-content/50 xl:row-span-2 xl:block">{i + 1}</span>
                                    <p className="min-w-0 truncate text-sm font-medium xl:self-end">{b.nama}</p>
                                    <span className="hidden whitespace-nowrap text-right text-sm text-base-content/60 xl:row-span-2 xl:block">{b.payrollLalu === null ? "-" : b.payrollLalu.toLocaleString("id-ID")}</span>
                                    <span className={cn("hidden whitespace-nowrap text-right text-sm xl:row-span-2 xl:block", bedaKopsa(b) ? "font-semibold text-primary" : "text-base-content/60")}>{b.kopsa.toLocaleString("id-ID")}</span>
                                    {bolehKirim ? (
                                        <div className="relative min-w-0 xl:row-span-2">
                                            <span className="pointer-events-none absolute z-10 left-3 top-1/2 -translate-y-1/2 text-xs text-base-content/50">Rp</span>
                                            <input
                                                inputMode="numeric"
                                                aria-label={`Potongan ${b.nama}`}
                                                value={isi(b)}
                                                onChange={(e) => setNilai((lama) => ({ ...lama, [b.kode]: formatInput(e.target.value) }))}
                                                placeholder="-"
                                                className="input input-sm h-9 w-full rounded-lg pl-9 text-right font-semibold"
                                            />
                                        </div>
                                    ) : (
                                        <span className="whitespace-nowrap text-right text-sm font-semibold xl:row-span-2">{b.payroll === null ? "-" : rupiah(b.payroll)}</span>
                                    )}
                                    {/* NIK + isi angka Kopsa: di bawah nama; di layar kecil selebar baris */}
                                    <p className="col-span-2 min-w-0 text-xs text-base-content/50 xl:col-span-1 xl:col-start-2 xl:row-start-2 xl:self-start">
                                        {b.kode}
                                        {b.rincian.map((r) => <span key={r.nama}> · <span className="whitespace-nowrap">{r.nama} {Math.round(r.nilai).toLocaleString("id-ID")}</span></span>)}
                                    </p>
                                    <div className="col-span-2 flex items-center gap-1 xl:contents">
                                        <span className="min-w-0 flex-1 text-xs text-base-content/60 xl:hidden">
                                            <span className="whitespace-nowrap">Kopsa {b.kopsa.toLocaleString("id-ID")}</span> · <span className="whitespace-nowrap">Bulan lalu {b.payrollLalu === null ? "-" : b.payrollLalu.toLocaleString("id-ID")}</span>
                                        </span>
                                        <span className={cn(
                                            "shrink-0 whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-semibold xl:col-start-6 xl:row-span-2 xl:row-start-1 xl:justify-self-center",
                                            belum ? "bg-primary/10 text-primary" : "bg-base-200 text-base-content/60"
                                        )}>{status}</span>
                                        {bolehKirim && b.payroll !== null && (
                                            <button type="button" aria-label={`Hapus bon ${b.nama} di payroll`} onClick={() => hapus(b)} disabled={!!proses} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-base-content/50 hover:bg-base-200 disabled:opacity-50 cursor-pointer xl:col-start-7 xl:row-span-2 xl:row-start-1">
                                                <Trash2 size={15} />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* TOTAL + KIRIM (menempel di bawah layar) */}
                <div className="sticky bottom-0 z-20 flex flex-wrap items-center gap-3 border-t border-base-300 bg-base-100 px-3 py-3 sm:px-4">
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-xs text-base-content/60">Total {namaBulan(bulan)}</p>
                        <p className="truncate text-base font-bold text-primary">{rupiah(total)}</p>
                    </div>
                    {bolehKirim && (
                        <div className="flex shrink-0 items-center gap-2">
                            {berubah && (
                                <button type="button" aria-label="Batalkan perubahan" onClick={batalkan} disabled={!!proses} className="flex h-11 w-11 items-center justify-center rounded-xl text-base-content/60 hover:bg-base-200 disabled:opacity-50 cursor-pointer">
                                    <RotateCcw size={18} />
                                </button>
                            )}
                            <Button type="button" onClick={kirim} isLoading={proses === "kirim"} disabled={!!proses || !bisaKirim || dikirim.length === 0} className="h-11 gap-2 whitespace-nowrap rounded-xl px-4">
                                <Send size={16} />
                                <span>Kirim<span className="hidden sm:inline"> ke Payroll</span>{dikirim.length > 0 ? ` (${dikirim.length})` : ""}</span>
                            </Button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
