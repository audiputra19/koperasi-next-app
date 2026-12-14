"use client";

import { useBoleh, usePengaturanKlien } from "@/src/context/HakAksesContext";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import moment from "moment-timezone";
import { useLaporanStore } from "@/src/store/useLaporanStore";
import { DaftarPelanggan } from "@/src/types/menu";
import { CalendarRange, ChevronRight, ClipboardList, FileBarChart, FileText, HandCoins, Loader2, Scissors, LucideIcon, Printer, Receipt, SheetIcon, TrendingUp } from "lucide-react";
import { Autocomplete } from "@/src/components/ui/AutoComplete";
// import { exportRugiLabaExcel } from "@/src/features/laporan/excel/rugiLabaExcel";
import { exportRekapExcel } from "@/src/features/laporan/excel/rekapExcel";
import { SessionPayload } from "@/src/types/auth";
import { cn } from "@/src/lib/cn";
import { useToast } from "@/src/context/ToastContext";

interface DaftarLaporanClientProps {
    dataPelanggan: DaftarPelanggan[];
    session: SessionPayload | null;
}

interface KartuLaporan {
    path: string;
    judul: string;
    keterangan: string;
    icon: LucideIcon;
    tampil: boolean;
    excel?: boolean;
}

const formatTgl = (tgl: string) => tgl ? moment(tgl).format("DD MMM YYYY") : "-";

const NAMA_BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const formatBulan = (tgl: string) => tgl ? `${NAMA_BULAN[moment(tgl).month()]} ${moment(tgl).year()}` : "-";

// per bulan mengikuti periode potong gaji: tanggal reset bulan lalu s/d sehari sebelum tanggal reset bulan itu
// (bawaan 21 s/d 20; tanggal reset 1 = tgl 1 s/d akhir bulan)
const periodeBulan = (bulan: string, tglReset: number) => {
    const awalBulan = moment(`${bulan}-01`, "YYYY-MM-DD");
    if (tglReset <= 1) return { awal: awalBulan, akhir: awalBulan.clone().endOf("month") };
    return { awal: awalBulan.clone().subtract(1, "month").date(tglReset), akhir: awalBulan.clone().date(tglReset - 1) };
};
// bulan potongan dari 1 tanggal (tgl ≥ tanggal reset masuk bulan berikutnya)
const bulanDariTanggal = (tgl: string, tglReset: number) => {
    const m = moment(tgl, "YYYY-MM-DD");
    return (tglReset > 1 && m.date() >= tglReset ? m.add(1, "month") : m).format("YYYY-MM");
};

export default function DaftarLaporanClient({ dataPelanggan, session }: DaftarLaporanClientProps) {
    const router = useRouter();
    const { showToast } = useToast();
    // const [exportingRugiLaba, setExportingRugiLaba] = useState(false);
    const [exportingRekap, setExportingRekap] = useState(false);
    // cara memilih periode: rentang tanggal bebas, atau 1 bulan penuh (tgl 1 s/d akhir bulan)
    const [modeFilter, setModeFilter] = useState<"periode" | "bulan">("periode");
    const { 
        startDate, 
        endDate, 
        listPelanggan, 
        setStartDate, 
        setEndDate, 
        setListPelanggan,
    } = useLaporanStore();

    // izin laporan (Pengaturan → Hak Akses)
    const boleh = useBoleh();
    const semuaPelanggan = boleh("laporan.semuaPelanggan");
    const { tanggalResetLimit } = usePengaturanKlien();

    useEffect(() => {
        if (!startDate) {
            const tgl1 = moment().tz("Asia/Jakarta").startOf("month").format("YYYY-MM-DD");
            setStartDate(tgl1);
        }
        if (!endDate) {
            const tglHariIni = moment().tz("Asia/Jakarta").format("YYYY-MM-DD");
            setEndDate(tglHariIni);
        }
    }, [startDate, endDate, setStartDate, setEndDate]);

    useEffect(() => {
        if(!semuaPelanggan && session?.userId) {
            setListPelanggan({
                kodePelanggan: session.userId,
                namaPelanggan: session.nama
            })
        }
    }, []);

    const handleNavigasi = (path: string, autoPrint: boolean) => {
        if (!startDate || !endDate) {
            showToast("Silakan pilih periode tanggal terlebih dahulu.", "warning");
            return;
        }

        const query = new URLSearchParams();
        query.set("startDate", startDate);
        query.set("endDate", endDate);
        
        const pathButuhPelanggan = ["/laporanPenjualanDetail", "/laporanPenjualanRekap", "/laporanPinjaman", "/laporanRekapTagihan"];
        if (pathButuhPelanggan.includes(path) && listPelanggan?.kodePelanggan) {
            query.set("kdPelanggan", listPelanggan.kodePelanggan);
        }

        if (autoPrint) {
            query.set("autoPrint", "true");
        }

        router.push(`${path}?${query.toString()}`);
    };

    // const handleExportRugiLabaExcel = async () => {
    //     if (!startDate || !endDate) {
    //         alert("Silakan pilih periode tanggal terlebih dahulu!");
    //         return;
    //     }
    //     try {
    //         setExportingRugiLaba(true);
    //         const result = await exportRugiLabaExcel(startDate, endDate, listPelanggan?.kodePelanggan);
    //         if (!result.success) alert(result.message);
    //     } catch (error) {
    //         console.error(error);
    //         alert("Gagal membuat file Excel. Silakan coba lagi.");
    //     } finally {
    //         setExportingRugiLaba(false);
    //     }
    // };

    const handleExportRekapExcel = async () => {
        if (!startDate || !endDate) {
            showToast("Silakan pilih periode tanggal terlebih dahulu.", "warning");
            return;
        }
        try {
            setExportingRekap(true);
            const result = await exportRekapExcel(startDate, endDate, listPelanggan?.kodePelanggan);
            if (!result.success) showToast(result.message ?? "Gagal membuat file Excel.", "error");
        } catch (error) {
            console.error(error);
            showToast("Gagal membuat file Excel. Silakan coba lagi.", "error");
        } finally {
            setExportingRekap(false);
        }
    };

    // pilihan cepat periode (hanya mengisi tanggal awal & akhir)
    const hariIni = moment().tz("Asia/Jakarta");
    const pilihanPeriode = [
        { label: "Hari Ini", awal: hariIni.format("YYYY-MM-DD"), akhir: hariIni.format("YYYY-MM-DD") },
        { label: "7 Hari", awal: hariIni.clone().subtract(6, "days").format("YYYY-MM-DD"), akhir: hariIni.format("YYYY-MM-DD") },
        { label: "Bulan Ini", awal: hariIni.clone().startOf("month").format("YYYY-MM-DD"), akhir: hariIni.format("YYYY-MM-DD") },
        { label: "Bulan Lalu", awal: hariIni.clone().subtract(1, "month").startOf("month").format("YYYY-MM-DD"), akhir: hariIni.clone().subtract(1, "month").endOf("month").format("YYYY-MM-DD") },
    ];

    const pilihBulan = (bulan: string) => {
        if (!bulan) return;
        const { awal, akhir } = periodeBulan(bulan, tanggalResetLimit);
        setStartDate(awal.format("YYYY-MM-DD"));
        setEndDate(akhir.format("YYYY-MM-DD"));
    };

    const gantiMode = (mode: "periode" | "bulan") => {
        setModeFilter(mode);
        // per bulan: langsung periode bulan dari tanggal periode akhir (mis. 14/12 → Desember: 21/11 s/d 20/12)
        if (mode === "bulan") pilihBulan(bulanDariTanggal(endDate || hariIni.format("YYYY-MM-DD"), tanggalResetLimit));
    };

    const daftarLaporan: KartuLaporan[] = [
        {
            path: "/laporanPenjualanDetail",
            judul: "Penjualan Detail",
            keterangan: "Rincian setiap transaksi beserta item yang dibeli.",
            icon: FileText,
            tampil: true,
        },
        {
            path: "/laporanPenjualanRekap",
            judul: "Penjualan Rekap",
            keterangan: "Ringkasan total per transaksi & metode bayar.",
            icon: ClipboardList,
            tampil: true,
            excel: true,
        },
        {
            path: "/laporanRugiLaba",
            judul: "Rugi Laba",
            keterangan: "Total beli, total jual & profit per transaksi.",
            icon: TrendingUp,
            tampil: boleh("laporan.rugiLaba"),
        },
        {
            path: "/laporanKasir",
            judul: "Laporan Kasir",
            keterangan: "Penerimaan kasir per transaksi & metode bayar.",
            icon: Receipt,
            tampil: boleh("laporan.kasir"),
        },
        {
            path: "/laporanPinjaman",
            judul: "Laporan Pinjaman",
            keterangan: "Pinjaman disetujui semua jenis: angsuran, terbayar & sisa pokok.",
            icon: HandCoins,
            tampil: boleh("laporan.pinjaman"),
        },
        {
            path: "/laporanRekapTagihan",
            judul: "Rekap Tagihan Koperasi",
            keterangan: "Potong gaji per anggota bulan periode akhir: bon, pulsa, kasbon, kredit barang, titipan & simpanan wajib.",
            icon: Scissors,
            tampil: boleh("laporan.rekapTagihan"),
        },
    ];
     
    return (
        <div className="flex w-full max-w-[1440px] flex-col gap-3">
            <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
                <div className="h-1.5 bg-linear-to-r from-primary to-blue-400" />
                <div className="flex items-center gap-4 p-4 sm:p-5">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-primary to-blue-400 text-primary-content shadow-md shadow-primary/25">
                        <FileBarChart size={24} />
                    </span>
                    <div className="min-w-0">
                        <h1 className="text-xl font-bold">Laporan</h1>
                        <p className="text-sm text-base-content/60">Pilih periode, lalu lihat atau cetak laporan.</p>
                    </div>
                </div>
            </div>

            <div className="rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm sm:p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <CalendarRange size={16} />
                        </span>
                        <p className="font-semibold">Filter Laporan</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
                        {modeFilter === "periode" && pilihanPeriode.map((p, i) => {
                            const aktif = startDate === p.awal && endDate === p.akhir;
                            return (
                                <button
                                    key={p.label}
                                    style={{ animationDelay: `${i * 30}ms` }}
                                    type="button"
                                    onClick={() => { setStartDate(p.awal); setEndDate(p.akhir); }}
                                    className={cn(
                                        "muncul-halus whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                                        aktif
                                            ? "border-transparent bg-linear-to-r from-primary to-blue-400 text-primary-content shadow-sm shadow-primary/25"
                                            : "border-base-300 text-base-content/60 hover:border-primary/40 hover:text-primary"
                                    )}
                                >
                                    {p.label}
                                </button>
                            );
                        })}
                        {/* toggle paling kanan (HP: paling depan) agar tidak melompat saat chip tanggal hilang/muncul */}
                        {/* pil biru meluncur di belakang tombol (hanya transform, ringan) */}
                        <div className="relative order-first grid grid-cols-2 rounded-full border border-base-300 p-0.5 sm:order-none">
                            <span
                                aria-hidden
                                className={cn(
                                    "absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-full bg-linear-to-r from-primary to-blue-400 shadow-sm shadow-primary/25 transition-transform duration-300 ease-out",
                                    modeFilter === "bulan" && "translate-x-full"
                                )}
                            />
                            {([["periode", "Periode"], ["bulan", "Per Bulan"]] as const).map(([mode, label]) => (
                                <button
                                    key={mode}
                                    type="button"
                                    onClick={() => gantiMode(mode)}
                                    className={cn(
                                        "relative whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold transition-colors duration-300",
                                        modeFilter === mode
                                            ? "text-primary-content"
                                            : "text-base-content/60 hover:text-primary"
                                    )}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* key: isian dibuat ulang saat ganti mode sehingga muncul dengan fade halus */}
                <div key={modeFilter} className={cn("muncul-halus grid grid-cols-1 gap-3 sm:grid-cols-2", semuaPelanggan && modeFilter === "periode" && "lg:grid-cols-[1fr_1fr_1.4fr]")}>
                    {modeFilter === "bulan" ? (
                        <div className="flex min-w-0 flex-col gap-1.5">
                            <label className="text-xs font-semibold uppercase tracking-wider text-base-content/50">
                                Bulan
                            </label>
                            <input
                                type="month"
                                className="input h-11 w-full border border-base-300 focus:input-primary"
                                value={endDate ? bulanDariTanggal(endDate, tanggalResetLimit) : ""}
                                onChange={(e) => pilihBulan(e.target.value)}
                            />
                        </div>
                    ) : (<>
                    <div className="flex min-w-0 flex-col gap-1.5">
                        <label className="text-xs font-semibold uppercase tracking-wider text-base-content/50">
                            Periode Awal
                        </label>
                        <input 
                            type="date" 
                            className="input h-11 w-full border border-base-300 focus:input-primary" 
                            value={startDate || ""} 
                            onChange={(e) => setStartDate(e.target.value)} 
                        />
                    </div>
                    <div className="flex min-w-0 flex-col gap-1.5">
                        <label className="text-xs font-semibold uppercase tracking-wider text-base-content/50">
                            Periode Akhir
                        </label>
                        <input 
                            type="date" 
                            className="input h-11 w-full border border-base-300 focus:input-primary" 
                            value={endDate || ""} 
                            onChange={(e) => setEndDate(e.target.value)}
                        />
                    </div>
                    </>)}
                    {semuaPelanggan && (
                        <div className={cn("flex min-w-0 flex-col gap-1.5", modeFilter === "periode" && "sm:col-span-2 lg:col-span-1")}>
                            <label className="text-xs font-semibold uppercase tracking-wider text-base-content/50">
                                Filter Pelanggan
                            </label>
                            <Autocomplete 
                                options={dataPelanggan}
                                placeholder="Semua Pelanggan"
                                selectedValue={listPelanggan?.namaPelanggan || ""}
                                valueKey="kode"
                                labelKey="nama"
                                keepSelected
                                onSelect={(pelanggan) => {
                                    setListPelanggan({
                                        kodePelanggan: pelanggan.kode,
                                        namaPelanggan: pelanggan.nama
                                    });
                                }}
                                onClear={() => setListPelanggan({ kodePelanggan: "", namaPelanggan: "" })}
                            />
                        </div>
                    )}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-base-200/60 px-3 py-2 text-xs text-base-content/60">
                    <span className="whitespace-nowrap">{modeFilter === "bulan" ? "Bulan:" : "Periode:"}</span>
                    <span className="whitespace-nowrap font-semibold text-base-content">
                        {modeFilter === "bulan" ? `${formatBulan(endDate)} (${formatTgl(startDate)} – ${formatTgl(endDate)})` : `${formatTgl(startDate)} – ${formatTgl(endDate)}`}
                    </span>
                    {listPelanggan?.namaPelanggan && (
                        <>
                            <span className="text-base-content/30">•</span>
                            <span className="min-w-0 truncate font-semibold text-base-content">{listPelanggan.namaPelanggan}</span>
                        </>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {daftarLaporan.filter((l) => l.tampil).map((laporan) => {
                    const Icon = laporan.icon;
                    return (
                        <div key={laporan.path} className="group flex flex-col overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm transition-shadow hover:shadow-md">
                            <button
                                type="button"
                                onClick={() => handleNavigasi(laporan.path, false)}
                                className="flex flex-1 items-center gap-3 p-4 text-left"
                            >
                                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-linear-to-br group-hover:from-primary group-hover:to-blue-400 group-hover:text-primary-content">
                                    <Icon size={20} />
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block font-semibold">{laporan.judul}</span>
                                    <span className="block text-xs text-base-content/60">{laporan.keterangan}</span>
                                </span>
                                <ChevronRight size={18} className="shrink-0 text-base-content/30 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                            </button>
                            <div className="flex flex-wrap gap-2 border-t border-base-300 bg-base-200/40 px-4 py-2.5">
                                <button
                                    type="button"
                                    onClick={() => handleNavigasi(laporan.path, false)}
                                    className="btn btn-sm h-9 flex-1 border-none bg-linear-to-r from-primary to-blue-400 text-primary-content shadow-sm shadow-primary/25 hover:opacity-90"
                                >
                                    <FileText size={15} /> Lihat
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleNavigasi(laporan.path, true)}
                                    className="btn btn-sm h-9 flex-1 border-base-300 bg-base-100 text-primary hover:border-primary/40 hover:bg-primary/10"
                                    title={`Cetak Laporan ${laporan.judul}`}
                                >
                                    <Printer size={15} /> Cetak
                                </button>
                                {laporan.excel && (
                                    <button
                                        type="button"
                                        onClick={handleExportRekapExcel}
                                        disabled={exportingRekap}
                                        className="btn btn-sm h-9 flex-1 border-base-300 bg-base-100 text-base-content/70 hover:bg-base-200"
                                        title={`Excel Laporan ${laporan.judul}`}
                                    >
                                        {exportingRekap ? <Loader2 size={15} className="animate-spin" /> : <SheetIcon size={15} />} Excel
                                    </button>
                                )}
                                {/* Excel rugi laba dinonaktifkan (lihat handleExportRugiLabaExcel) */}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
