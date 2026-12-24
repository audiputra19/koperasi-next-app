'use client';

import Modal from "@/src/components/ui/Modal";
import { Autocomplete } from "@/src/components/ui/AutoComplete";
import { Button } from "@/src/components/ui/Button";
import { useToast } from "@/src/context/ToastContext";
import { ajukanPinjaman, editPinjaman, prosesKasbonMassal } from "@/src/features/pinjaman/action";
import { ikutDicetak, INFO_JENIS, formatRupiah, hariKasbonTerakhir, hitungSimulasi, pinjamanBerjalan, progresPinjaman, statusTampil } from "@/src/features/pinjaman/simulasi";
import { DataKaryawan, JenisPinjaman, Pinjaman } from "@/src/types/pinjaman";
import { Calculator, CalendarCheck, CalendarClock, CheckCircle2, CircleAlert, FileText, HeartHandshake, Layers, Lock, Wallet, HandCoins, Printer, Save, Send, ShoppingBag, SquarePen, X } from "lucide-react";
import moment from "moment-timezone";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/src/lib/cn";
import { useMemo, useRef, useState } from "react";
import DaftarPinjamanBerjalanTable from "./DaftarPinjamanBerjalanTable";
import DaftarPinjamanTable from "./DaftarPinjamanTable";
import DetailPinjaman from "./DetailPinjaman";
import TabelSimulasi from "./TabelSimulasi";
import TandaTangan from "./TandaTangan";

interface PinjamanClientProps {
    jenis: JenisPinjaman;
    nama: string;
    kode: string;
    isPetugas: boolean;
    daftarPinjaman: Pinjaman[];
    // status karyawan/divisi/tahun masuk dari payroll (terkunci); yang kosong diisi pemohon (awal: pengajuan terakhir)
    dataPayroll: DataKaryawan;
    dataTerakhir: DataKaryawan;
    pinjamanSaya: Pinjaman[]; // pinjaman milik pengguna untuk jenis ini (aturan maks. berjalan & top up)
    role: string;
    pesanTutup: string | null; // diisi = pengajuan jenis ini ditutup sementara (edit pengajuan menunggu tetap boleh)
    // kasbon, izin kasbon.kelola: input atas nama anggota & edit kasbon anggota
    bolehKelola: boolean;
    daftarAnggota: { kode: string; nama: string }[];
    batasKasbon: number; // kasbon di atas ini harus lewat petugas (0 = tanpa batas)
}

const SYARAT = [
    "Tercatat sebagai anggota koperasi",
    "Angsuran tidak dapat ditangguhkan",
    "Melalui checking terlebih dahulu agar sesuai dengan kemampuan bayar",
];

export default function PinjamanClient({ jenis, nama, kode, isPetugas, daftarPinjaman, dataPayroll, dataTerakhir, pinjamanSaya, role, pesanTutup, bolehKelola, daftarAnggota, batasKasbon }: PinjamanClientProps) {
    const router = useRouter();
    const { showToast, konfirmasi } = useToast();
    const info = INFO_JENIS[jenis];
    const tahunIni = new Date().getFullYear();

    const [statusKaryawan, setStatusKaryawan] = useState(dataPayroll.statusKaryawan || dataTerakhir.statusKaryawan);
    const [divisi, setDivisi] = useState(dataPayroll.divisi || dataTerakhir.divisi);
    const [tahunMasuk, setTahunMasuk] = useState(dataPayroll.tahunMasuk || dataTerakhir.tahunMasuk);
    const [jumlah, setJumlah] = useState(0);
    // kredit barang & sukarela: tampilan pinjaman yang masih diangsur
    const [tab, setTab] = useState<"pengajuan" | "berjalan">("pengajuan");
    const daftarBerjalan = useMemo(() => daftarPinjaman.filter((p) => statusTampil(p).kunci === "disetujui"), [daftarPinjaman]);
    // kasbon selalu 1x angsuran
    const lamaTetap = info.maksLama === 1 ? 1 : 0;
    const [lamaAngsuran, setLamaAngsuran] = useState(lamaTetap);
    const [keterangan, setKeterangan] = useState("");
    const [setuju, setSetuju] = useState(false);
    const [mengirim, setMengirim] = useState(false);
    const mengirimRef = useRef(false);
    const [dipilih, setDipilih] = useState<Pinjaman | null>(null);
    const [ttdPengaju, setTtdPengaju] = useState("");
    // kanvas tanda tangan dikosongkan dengan key baru (setelah kirim / mulai & batal edit)
    const [kunciTtd, setKunciTtd] = useState(0);
    const [sedangEdit, setSedangEdit] = useState<Pinjaman | null>(null);
    const [idTopup, setIdTopup] = useState(0);
    // kasbon petugas: pemohon dipilih dulu (sengaja kosong agar tidak salah nama); selain itu selalu diri sendiri
    const [anggota, setAnggota] = useState<{ kode: string; nama: string } | null>(null);
    const pemohon = sedangEdit ? { kode: String(sedangEdit.kdPelanggan), nama: sedangEdit.nama } : bolehKelola ? anggota : { kode, nama };
    const sendiri = pemohon?.kode === kode;
    const kodePemohon = pemohon?.kode;
    // edit kasbon oleh petugas: nominal bebas (pengajuan baru tetap maksimal sesuai jenis)
    const nominalBebas = bolehKelola && !!sedangEdit;
    // batas yang bisa diajukan sendiri tanpa petugas (nominal dari petugas boleh dipertahankan saat diedit)
    const batasSendiri = info.mingguan && !bolehKelola && batasKasbon > 0 && batasKasbon < info.maksJumlah ? batasKasbon : 0;
    const lewatBatas = batasSendiri > 0 && jumlah > Math.max(batasSendiri, sedangEdit?.jumlah ?? 0);
    // kasbon (Admin): pilih banyak pengajuan → setujui sekaligus dengan satu tanggal acc, cetak daftar sesuai filter tabel
    const accMassal = info.mingguan && isPetugas;
    // filter periode tanggal pengajuan untuk tabel daftar ("" = tanpa batas). Aturan berjalan/top up tetap memakai semua data.
    // kasbon (Admin): bawaan tgl 1 bulan berjalan s/d hari ini
    const [periode, setPeriode] = useState(() => {
        if (!accMassal) return { dari: "", sampai: "" };
        const hariIni = moment().tz("Asia/Jakarta");
        return { dari: hariIni.format("YYYY-MM-01"), sampai: hariIni.format("YYYY-MM-DD") };
    });
    const daftarTampil = useMemo(() => (!periode.dari && !periode.sampai) ? daftarPinjaman : daftarPinjaman.filter((p) => {
        const tgl = moment(p.tanggal).tz("Asia/Jakarta").format("YYYY-MM-DD");
        return (!periode.dari || tgl >= periode.dari) && (!periode.sampai || tgl <= periode.sampai);
    }), [daftarPinjaman, periode]);
    const [terpilih, setTerpilih] = useState<Set<number>>(() => new Set());
    const [tanggalAccMassal, setTanggalAccMassal] = useState(() => moment().tz("Asia/Jakarta").format("YYYY-MM-DD"));
    const [menyetujui, setMenyetujui] = useState<"setujui" | "tolak" | null>(null);
    const menyetujuiRef = useRef(false);
    const idMenunggu = useMemo(
        () => (accMassal ? daftarTampil.filter((p) => p.status === "menunggu").map((p) => p.idPinjaman) : []),
        [accMassal, daftarTampil]
    );
    // yang sudah tidak menunggu (diproses / dihapus) tidak ikut terpilih
    const pilihanAktif = idMenunggu.filter((id) => terpilih.has(id));
    const semuaTerpilih = idMenunggu.length > 0 && pilihanAktif.length === idMenunggu.length;
    const togglePilih = (id: number) => setTerpilih((lama) => {
        const baru = new Set(lama);
        if (baru.has(id)) baru.delete(id); else baru.add(id);
        return baru;
    });
    // cetak mengikuti semua filter tabel: periode, status, pencarian
    const tombolCetak = (filterTabel: { status: string; cari: string }) => {
        const filter = { ...periode, ...filterTabel };
        const jumlah = daftarPinjaman.filter((p) => ikutDicetak(p, filter)).length;
        return (
            <Link
                href={`/cetakKasbon?${new URLSearchParams(filter)}`}
                aria-disabled={jumlah === 0}
                title="Cetak daftar sesuai filter"
                className={cn(
                    "btn btn-primary btn-sm h-8 shrink-0 gap-1.5 rounded-lg text-xs whitespace-nowrap shadow-none",
                    jumlah === 0 && "pointer-events-none opacity-50"
                )}
            >
                <Printer size={14} /> Cetak ({jumlah})
            </Link>
        );
    };

    const prosesTerpilih = async (aksi: "setujui" | "tolak") => {
        if (menyetujuiRef.current) return;
        if (aksi === "setujui" && !tanggalAccMassal) {
            showToast("Pilih tanggal acc terlebih dahulu.", "error");
            return;
        }
        if (pilihanAktif.length === 0) {
            showToast(`Centang pengajuan kasbon yang akan ${aksi === "setujui" ? "disetujui" : "ditolak"}.`, "error");
            return;
        }
        const total = daftarPinjaman.filter((p) => pilihanAktif.includes(p.idPinjaman)).reduce((a, p) => a + p.jumlah, 0);
        const ok = await konfirmasi(aksi === "setujui" ? {
            judul: "Setujui Kasbon",
            pesan: `${pilihanAktif.length} pengajuan kasbon (total ${formatRupiah(total)}) disetujui dengan tanggal acc ${moment(tanggalAccMassal).format("DD/MM/YYYY")}.`,
            teksYa: "Setujui",
            teksBatal: "Kembali",
        } : {
            judul: "Tolak Kasbon",
            pesan: `${pilihanAktif.length} pengajuan kasbon (total ${formatRupiah(total)}) akan ditolak.`,
            teksYa: "Tolak",
            teksBatal: "Kembali",
            bahaya: true,
        });
        if (!ok) return;

        menyetujuiRef.current = true;
        setMenyetujui(aksi);
        try {
            const result = await prosesKasbonMassal(pilihanAktif, aksi, tanggalAccMassal);
            if (result.success) showToast(result.error ? `${result.success} ${result.error}` : result.success, result.error ? "warning" : "success");
            else showToast(result.error || "Gagal memproses pengajuan.", "error");
            if (result.berhasil?.length) {
                setTerpilih((lama) => new Set([...lama].filter((id) => !result.berhasil!.includes(id))));
                router.refresh();
            }
        } catch {
            showToast("Gagal terhubung ke server, cek lagi daftar pengajuan.", "error");
        } finally {
            menyetujuiRef.current = false;
            setMenyetujui(null);
        }
    };

    // batas pinjaman berjalan per jenis (Kredit Barang 2, Sukarela 1); kalau penuh:
    // Kredit Barang wajib top up pinjaman yang angsurannya ≥ 50%, Sukarela tunggu lunas.
    // Kasbon: sekali per minggu, diajukan Senin–Kamis (Admin s/d Jumat).
    const { berjalan, bisaTopup, kasbonMingguIni } = useMemo(() => {
        const milikPemohon = kodePemohon === kode ? pinjamanSaya : daftarPinjaman.filter((p) => String(p.kdPelanggan) === kodePemohon);
        const lain = milikPemohon.filter((p) => p.idPinjaman !== sedangEdit?.idPinjaman);
        const berjalan = lain.filter(pinjamanBerjalan);
        const awalMinggu = moment().tz("Asia/Jakarta").startOf("isoWeek");
        // edit kasbon lama tidak terhalang kasbon minggu ini
        const kasbonMingguIni = info.mingguan && !sedangEdit
            ? lain.find((p) => p.status !== "ditolak" && p.status !== "batal" && !moment(p.tanggal).isBefore(awalMinggu)) ?? null
            : null;
        const bisaTopup = !info.topup ? [] : lain
            .filter((p) => p.status === "disetujui")
            .map((p) => ({ p, progres: progresPinjaman(p) }))
            .filter(({ p, progres }) => !progres.lunas && progres.terbayar * 2 >= p.lamaAngsuran
                && !lain.some((x) => x.status === "menunggu" && x.idTopup === p.idPinjaman));
        return { berjalan, bisaTopup, kasbonMingguIni };
    }, [pinjamanSaya, daftarPinjaman, kodePemohon, kode, sedangEdit, info]);
    const penuh = berjalan.length >= info.maksBerjalan;
    const wajibTopup = penuh && info.topup;
    const hariTerakhir = hariKasbonTerakhir(role);
    const lewatHariKasbon = info.mingguan && !sedangEdit && moment().tz("Asia/Jakarta").isoWeekday() > hariTerakhir;
    const ditutup = !!pesanTutup && !sedangEdit;
    const alasanBlokir = ditutup ? pesanTutup : penuh && !info.topup
        ? `Masih ada ${info.nama} yang berjalan (${berjalan[0].noPinjaman}). Pengajuan baru bisa setelah lunas.`
        : wajibTopup && bisaTopup.length === 0
            ? `Sudah ada ${berjalan.length} ${info.nama} berjalan dan belum ada yang angsurannya mencapai 50%.`
            : kasbonMingguIni
                ? `Kasbon ${sendiri ? "" : `${pemohon?.nama} `}minggu ini sudah diajukan (${kasbonMingguIni.noPinjaman}). Kasbon hanya bisa sekali seminggu.`
                : lewatHariKasbon
                    ? `Kasbon hanya bisa diajukan Senin – ${hariTerakhir === 5 ? "Jumat" : "Kamis"}.`
                    : null;
    const tidakBisaAjukan = !!alasanBlokir;
    const topupDipilih = wajibTopup ? bisaTopup.find((t) => t.p.idPinjaman === idTopup) ?? null : null;

    const kosongkanIsian = () => {
        setAnggota(null);
        setJumlah(0);
        setLamaAngsuran(lamaTetap);
        setIdTopup(0);
        setKeterangan("");
        setSetuju(false);
        setTtdPengaju("");
        setKunciTtd((k) => k + 1);
    };

    const mulaiEdit = (p: Pinjaman) => {
        setDipilih(null);
        setSedangEdit(p);
        setJumlah(p.jumlah);
        setLamaAngsuran(p.lamaAngsuran);
        setIdTopup(p.idTopup ?? 0);
        setKeterangan(p.keterangan ?? "");
        if (String(p.kdPelanggan) === kode) {
            if (!dataPayroll.statusKaryawan) setStatusKaryawan(p.statusKaryawan);
            if (!dataPayroll.divisi) setDivisi(p.divisi);
            if (!dataPayroll.tahunMasuk) setTahunMasuk(p.tahunMasuk);
        }
        setSetuju(true);
        setTtdPengaju("");
        setKunciTtd((k) => k + 1);
        document.getElementById("konten-utama")?.scrollTo({ top: 0, behavior: "smooth" });
    };

    const batalEdit = () => {
        setSedangEdit(null);
        kosongkanIsian();
    };

    const adaSimulasi = jumlah > 0 && lamaAngsuran > 0;

    const kirim = async (e: React.FormEvent) => {
        e.preventDefault();
        if (mengirimRef.current) return;
        if (!pemohon) {
            showToast("Pilih anggota terlebih dahulu.", "error");
            return;
        }
        if (!adaSimulasi) {
            showToast("Isi jumlah pinjaman dan lama angsuran untuk melihat simulasi.", "error");
            return;
        }
        if (!nominalBebas && jumlah > Math.max(info.maksJumlah, info.mingguan ? sedangEdit?.jumlah ?? 0 : 0)) {
            showToast(`Maksimal ${info.nama} ${formatRupiah(info.maksJumlah)}.`, "error");
            return;
        }
        if (lewatBatas) {
            showToast(`Kasbon di atas ${formatRupiah(batasSendiri)} silakan hubungi petugas koperasi.`, "error");
            return;
        }
        if (!setuju && !info.sederhana) {
            showToast("Centang persetujuan ketentuan terlebih dahulu.", "error");
            return;
        }
        if (alasanBlokir) {
            showToast(alasanBlokir, "error");
            return;
        }
        if (wajibTopup && !topupDipilih) {
            showToast("Pilih pinjaman lama yang akan di-top up.", "error");
            return;
        }
        if (topupDipilih && jumlah <= topupDipilih.progres.sisaPokok) {
            showToast(`Jumlah pinjaman harus lebih besar dari sisa pokok ${topupDipilih.p.noPinjaman} (${formatRupiah(topupDipilih.progres.sisaPokok)}).`, "error");
            return;
        }
        if (!ttdPengaju && info.ttdPemohon) {
            showToast("Tanda tangan pemohon wajib diisi.", "error");
            return;
        }

        const sim = hitungSimulasi(jenis, jumlah, lamaAngsuran);
        const ok = await konfirmasi({
            judul: sedangEdit ? `Simpan Perubahan ${sedangEdit.noPinjaman}` : `Ajukan ${info.nama}`,
            pesan: `Pinjaman ${sendiri ? "" : `atas nama ${pemohon.nama} `}${formatRupiah(jumlah)} selama ${lamaAngsuran} bulan, angsuran ${formatRupiah(sim.angsuranPerBulan)} per bulan (total bayar ${formatRupiah(sim.totalBayar)}).${topupDipilih ? ` Top up ${topupDipilih.p.noPinjaman}: sisa pokok ${formatRupiah(topupDipilih.progres.sisaPokok)} dipotong, dana diterima ${formatRupiah(jumlah - topupDipilih.progres.sisaPokok)}.` : ""}`,
            teksYa: sedangEdit ? "Simpan" : "Ajukan",
            teksBatal: "Periksa lagi",
        });
        if (!ok) return;

        mengirimRef.current = true;
        setMengirim(true);
        try {
            // atas nama orang lain: data karyawan dari payroll (backend) / pengajuan yang diedit, bukan milik petugas
            const karyawan = sendiri ? { statusKaryawan, divisi, tahunMasuk } : {
                statusKaryawan: sedangEdit?.statusKaryawan ?? "", divisi: sedangEdit?.divisi ?? "", tahunMasuk: sedangEdit?.tahunMasuk ?? "",
            };
            const payload = { jenis, ...karyawan, jumlah, lamaAngsuran, keterangan, ttdPengaju, idTopup: topupDipilih?.p.idPinjaman ?? null };
            const result = sedangEdit ? await editPinjaman(sedangEdit.idPinjaman, payload) : await ajukanPinjaman(payload, sendiri ? undefined : pemohon);
            if (result.error) {
                showToast(result.error, "error");
                return;
            }
            showToast(result.success || "Pengajuan terkirim.", "success");
            // data pemohon tetap, isi pengajuan dikosongkan
            setSedangEdit(null);
            kosongkanIsian();
            router.refresh();
        } catch {
            showToast("Gagal terhubung ke server, pengajuan belum terkirim.", "error");
        } finally {
            mengirimRef.current = false;
            setMengirim(false);
        }
    };

    const inputClass = "input h-11 w-full rounded-xl";
    // data dari akun / payroll, tidak bisa diubah
    const kelasTerkunci = "bg-base-200 text-base-content/80 cursor-default focus:outline-none";
    const labelClass = "mb-1.5 block text-sm font-medium text-base-content/80";
    const judulSeksi = "text-[11px] font-semibold uppercase tracking-wider text-base-content/50";

    return (
        <div className="w-full max-w-[1440px] flex flex-col gap-6 pb-24">
            {/* judul */}
            <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
                <div className="h-1.5 bg-linear-to-r from-primary to-blue-400" />
                <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <div className="flex min-w-0 items-center gap-4">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-primary to-blue-400 text-primary-content shadow-md shadow-primary/25">
                        {jenis === "kredit_barang" ? <ShoppingBag size={24} />
                            : jenis === "kasbon" ? <Wallet size={24} />
                                : jenis === "sukarela" ? <HeartHandshake size={24} />
                                    : <HandCoins size={24} />}
                    </span>
                    <div className="min-w-0">
                        <h1 className="text-xl font-bold">{info.nama}</h1>
                        <p className="text-sm text-base-content/60">{info.keteranganBunga}</p>
                    </div>
                </div>
                {!info.mingguan && (
                    <div role="tablist" className="flex w-full min-w-0 gap-1 rounded-xl bg-base-200 p-1 sm:w-fit sm:shrink-0">
                        {([["pengajuan", "Pengajuan"], ["berjalan", `Berjalan (${daftarBerjalan.length})`]] as const).map(([v, judul]) => (
                            <button
                                key={v}
                                type="button"
                                role="tab"
                                aria-selected={tab === v}
                                onClick={() => setTab(v)}
                                className={cn(
                                    "flex-1 cursor-pointer whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition-colors sm:flex-none",
                                    tab === v
                                        ? "bg-linear-to-r from-primary to-blue-400 text-primary-content shadow-md shadow-primary/25"
                                        : "text-base-content/60 hover:bg-base-100 hover:text-base-content"
                                )}
                            >
                                {judul}
                            </button>
                        ))}
                    </div>
                )}
                </div>
            </div>

            {tab === "berjalan" && (
                <DaftarPinjamanBerjalanTable jenis={jenis} dataAwal={daftarBerjalan} isPetugas={isPetugas} onPilih={setDipilih} />
            )}

            {/* disembunyikan (bukan dilepas) supaya isian formulir tidak hilang saat pindah tab */}
            <div className={tab === "berjalan" ? "hidden" : "contents"}>
            <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
                {/* formulir (format sama dengan formulir pinjaman dana kertas) */}
                <form
                    id="form-pinjaman"
                    onSubmit={kirim}
                    className="flex flex-col gap-5 rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm sm:p-5"
                >
                    <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <FileText size={18} />
                        </span>
                        <div className="min-w-0">
                            <h2 className="font-bold">Formulir Pinjaman Dana</h2>
                            <p className="text-xs text-base-content/60">Isi data lalu periksa simulasi pembayaran sebelum mengajukan.</p>
                        </div>
                    </div>

                    {sedangEdit && (
                        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-primary/30 bg-primary/5 p-3 text-sm">
                            <SquarePen size={16} className="shrink-0 text-primary" />
                            <span className="min-w-0 flex-1">
                                Mengubah {sedangEdit.status === "disetujui" ? "kasbon yang sudah disetujui" : "pengajuan"} <b className="whitespace-nowrap">{sedangEdit.noPinjaman}</b>
                            </span>
                            <button
                                type="button"
                                onClick={batalEdit}
                                className="inline-flex items-center gap-1 rounded-lg border border-base-300 bg-base-100 px-2.5 py-1 text-xs font-semibold hover:bg-base-200 cursor-pointer"
                            >
                                <X size={14} /> Batal Edit
                            </button>
                        </div>
                    )}

                    <div className="flex flex-col gap-3">
                        <p className={judulSeksi}>Yang bertanda tangan di bawah ini</p>
                        <div>
                            <label className={labelClass}>{bolehKelola ? "Atas Nama Anggota" : "Nama"}</label>
                            {bolehKelola && !sedangEdit ? (
                                <Autocomplete
                                    options={daftarAnggota}
                                    placeholder="Cari nama / ID anggota..."
                                    selectedValue={anggota ? `${anggota.nama} (${anggota.kode})` : ""}
                                    keepSelected
                                    valueKey="kode"
                                    labelKey="nama"
                                    onSelect={(p) => setAnggota(p)}
                                    onClear={() => setAnggota(null)}
                                />
                            ) : (
                                <input className={cn(inputClass, kelasTerkunci)} value={`${pemohon?.nama} (${pemohon?.kode})`} readOnly tabIndex={-1} />
                            )}
                        </div>
                        {!info.sederhana && <>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                                <label className={labelClass}>Status Karyawan</label>
                                <input
                                    className={cn(inputClass, dataPayroll.statusKaryawan && kelasTerkunci)}
                                    readOnly={!!dataPayroll.statusKaryawan}
                                    tabIndex={dataPayroll.statusKaryawan ? -1 : undefined}
                                    list={dataPayroll.statusKaryawan ? undefined : "pilihan-status-karyawan"}
                                    value={statusKaryawan}
                                    onChange={(e) => setStatusKaryawan(e.target.value)}
                                    placeholder="Tetap / Kontrak"
                                    maxLength={100}
                                    required
                                />
                                <datalist id="pilihan-status-karyawan">
                                    <option value="Tetap" />
                                    <option value="Kontrak" />
                                </datalist>
                            </div>
                            <div>
                                <label className={labelClass}>Tahun Masuk Kerja</label>
                                <input
                                    className={cn(inputClass, dataPayroll.tahunMasuk && kelasTerkunci)}
                                    readOnly={!!dataPayroll.tahunMasuk}
                                    tabIndex={dataPayroll.tahunMasuk ? -1 : undefined}
                                    inputMode="numeric"
                                    pattern="(19|20)[0-9]{2}"
                                    title="Tahun 4 angka, mis. 2018"
                                    value={tahunMasuk}
                                    onChange={(e) => setTahunMasuk(e.target.value.replace(/\D/g, "").slice(0, 4))}
                                    placeholder={String(tahunIni)}
                                    required
                                />
                            </div>
                        </div>
                        <div>
                            <label className={labelClass}>Divisi</label>
                            <input
                                className={cn(inputClass, dataPayroll.divisi && kelasTerkunci)}
                                readOnly={!!dataPayroll.divisi}
                                tabIndex={dataPayroll.divisi ? -1 : undefined}
                                value={divisi}
                                onChange={(e) => setDivisi(e.target.value)}
                                placeholder="Nama divisi"
                                maxLength={100}
                                required
                            />
                        </div>
                        </>}
                    </div>

                    <div className="flex flex-col gap-3">
                        <p className={judulSeksi}>Dengan ini mengajukan pinjaman dana sbb</p>
                        {(alasanBlokir || (berjalan.length > 0 && info.topup)) && (
                            <div className={cn(
                                "flex items-start gap-2.5 rounded-xl border p-3 text-sm",
                                tidakBisaAjukan && !ditutup ? "border-error/30 bg-error/5" : "border-primary/30 bg-primary/5"
                            )}>
                                {ditutup
                                    ? <Lock size={18} className="mt-0.5 shrink-0 text-primary" />
                                    : tidakBisaAjukan
                                    ? <CircleAlert size={18} className="mt-0.5 shrink-0 text-error" />
                                    : <Layers size={18} className="mt-0.5 shrink-0 text-primary" />}
                                <div className="min-w-0">
                                    <p className="font-semibold">
                                        {ditutup
                                            ? "Pengajuan ditutup sementara"
                                            : info.topup
                                            ? `${info.nama} berjalan: ${berjalan.length} dari ${info.maksBerjalan}`
                                            : "Belum bisa mengajukan"}
                                    </p>
                                    <p className="text-xs text-base-content/70">
                                        {alasanBlokir && (ditutup || !info.topup)
                                            ? alasanBlokir
                                            : tidakBisaAjukan
                                                ? "Belum bisa mengajukan lagi. Pengajuan baru harus top up pinjaman lama yang angsurannya sudah minimal 50%."
                                                : wajibTopup
                                                    ? "Sudah mencapai batas. Pengajuan baru harus top up salah satu pinjaman lama: sisa pokoknya dipotong dari dana yang diterima."
                                                    : `Masih bisa mengajukan ${info.maksBerjalan - berjalan.length} pinjaman lagi.`}
                                    </p>
                                </div>
                            </div>
                        )}
                        {wajibTopup && bisaTopup.length > 0 && (
                            <div>
                                <label className={labelClass}>Top Up Pinjaman</label>
                                <select
                                    className="select h-11 w-full rounded-xl"
                                    value={topupDipilih ? idTopup : ""}
                                    onChange={(e) => setIdTopup(Number(e.target.value))}
                                    required
                                >
                                    <option value="" disabled>Pilih pinjaman lama</option>
                                    {bisaTopup.map(({ p, progres }) => (
                                        <option key={p.idPinjaman} value={p.idPinjaman}>
                                            {p.noPinjaman} · terbayar {progres.terbayar}/{p.lamaAngsuran} · sisa pokok {formatRupiah(progres.sisaPokok)}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}
                        {info.mingguan && !alasanBlokir && pemohon && !sedangEdit && (
                            <div className="flex items-start gap-2.5 rounded-xl border border-primary/30 bg-primary/5 p-3 text-sm">
                                <CalendarClock size={18} className="mt-0.5 shrink-0 text-primary" />
                                <p className="min-w-0 text-xs text-base-content/70">
                                    Kasbon {sendiri ? "" : <><b>{pemohon.nama}</b> </>}minggu ini belum diajukan. Bisa diajukan sampai hari <b>{hariTerakhir === 5 ? "Jumat" : "Kamis"}</b>, sekali per minggu.
                                </p>
                            </div>
                        )}
                        <div className={cn("grid grid-cols-1 gap-3", !lamaTetap && "sm:grid-cols-2")}>
                            <div>
                                <label className={labelClass}>Sebesar <span className="font-normal text-base-content/50">{nominalBebas ? "(bebas)" : `(maks. ${formatRupiah(batasSendiri || info.maksJumlah)})`}</span></label>
                                <div className="relative">
                                    <span className="pointer-events-none absolute top-1/2 left-3.5 z-10 -translate-y-1/2 text-sm text-base-content/50">Rp</span>
                                    <input
                                        className={`${inputClass} pl-10 font-semibold`}
                                        inputMode="numeric"
                                        value={jumlah ? jumlah.toLocaleString("id-ID") : ""}
                                        onChange={(e) => setJumlah(Math.min(Number(e.target.value.replace(/\D/g, "")) || 0, 999_999_999_999))}
                                        placeholder="0"
                                        required
                                    />
                                </div>
                                {nominalBebas && jumlah > info.maksJumlah && (
                                    <p className="mt-1.5 text-xs font-semibold text-primary">Melebihi maksimal kasbon {formatRupiah(info.maksJumlah)}, pastikan nominalnya benar.</p>
                                )}
                                {batasSendiri > 0 && (
                                    <p className={cn("mt-1.5 text-xs", lewatBatas ? "font-semibold text-error" : "text-base-content/60")}>
                                        Kasbon di atas {formatRupiah(batasSendiri)} silakan hubungi petugas koperasi.
                                    </p>
                                )}
                            </div>
                            {!lamaTetap && <div>
                                <label className={labelClass}>Lama Angsuran</label>
                                <select
                                    className="select h-11 w-full rounded-xl"
                                    value={lamaAngsuran || ""}
                                    onChange={(e) => setLamaAngsuran(Number(e.target.value))}
                                    required
                                >
                                    <option value="" disabled>Pilih</option>
                                    {Array.from({ length: info.maksLama }, (_, i) => i + 1).map((n) => (
                                        <option key={n} value={n}>{n} bulan</option>
                                    ))}
                                </select>
                            </div>}
                        </div>
                        <div>
                            <label className={labelClass}>Keterangan <span className="font-normal text-base-content/50">(opsional)</span></label>
                            <textarea
                                className="textarea w-full rounded-xl"
                                rows={2}
                                value={keterangan}
                                onChange={(e) => setKeterangan(e.target.value)}
                                placeholder={jenis === "kredit_barang" ? "Mis. barang yang dikredit" : jenis === "kasbon" ? "Mis. keperluan kasbon" : "Mis. keperluan pinjaman"}
                                maxLength={1000}
                            />
                        </div>
                    </div>

                    {!info.sederhana && <div className="flex flex-col gap-2 rounded-xl border border-base-300 bg-base-200/40 p-3 text-sm">
                        <p className={judulSeksi}>Dan menyetujui ketentuan/syarat-syarat di bawah ini</p>
                        <ol className="list-decimal space-y-1 pl-5 text-base-content/80">
                            {SYARAT.map((s) => <li key={s}>{s}</li>)}
                        </ol>
                        <label className="mt-1 flex cursor-pointer items-start gap-2.5 font-medium">
                            <input
                                type="checkbox"
                                className="checkbox checkbox-primary checkbox-sm mt-0.5"
                                checked={setuju}
                                onChange={(e) => setSetuju(e.target.checked)}
                            />
                            <span>Saya menyetujui ketentuan di atas</span>
                        </label>
                    </div>}
                </form>

                {/* simulasi pembayaran sampai lunas, tombol ajukan ada di bawahnya */}
                <div className="flex flex-col gap-4 rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm sm:p-5 xl:sticky xl:top-[80px]">
                    <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <Calculator size={18} />
                        </span>
                        <div className="min-w-0">
                            <h2 className="font-bold">Simulasi Pembayaran</h2>
                            <p className="text-xs text-base-content/60">Angsuran setiap bulan sampai lunas.</p>
                        </div>
                    </div>

                    {adaSimulasi ? (
                        <TabelSimulasi
                            jenis={jenis}
                            jumlah={jumlah}
                            lamaAngsuran={lamaAngsuran}
                            tanggalAcuan={sedangEdit?.status === "disetujui" && sedangEdit.tanggalProses ? sedangEdit.tanggalProses : new Date()}
                            perkiraan={sedangEdit?.status !== "disetujui"}
                            potongan={topupDipilih ? { noPinjaman: topupDipilih.p.noPinjaman, sisaPokok: topupDipilih.progres.sisaPokok } : null}
                        />
                    ) : (
                        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-base-300 py-12 text-center text-sm text-base-content/50">
                            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-base-200">
                                <Calculator size={26} className="text-primary/70" />
                            </span>
                            <p className="px-4">Isi <b>Sebesar</b>{lamaTetap ? "" : <> dan <b>Lama Angsuran</b></>} untuk melihat simulasi.</p>
                        </div>
                    )}

                    {adaSimulasi && info.ttdPemohon && (
                        <TandaTangan key={kunciTtd} label="Tanda Tangan Pemohon" onChange={setTtdPengaju} disabled={mengirim} />
                    )}

                    <Button
                        type="submit"
                        form="form-pinjaman"
                        variant="primary"
                        className="h-11 w-full gap-2 rounded-xl"
                        isLoading={mengirim}
                        disabled={mengirim || !adaSimulasi || tidakBisaAjukan || lewatBatas || !pemohon}
                    >
                        {sedangEdit
                            ? <><Save size={16} /> Simpan Perubahan</>
                            : <><Send size={16} /> Ajukan {info.nama}</>}
                    </Button>
                </div>
            </div>

            <div className="flex flex-col gap-3">
                <h2 className="text-base font-bold flex items-center gap-2">
                    <span className="h-5 w-1 rounded-full bg-linear-to-b from-primary to-blue-400" />
                    {isPetugas ? `Daftar Pengajuan ${info.nama}` : "Pengajuan Saya"}
                </h2>
                {accMassal && (
                    <div className="flex flex-col gap-3 rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm xl:flex-row xl:items-end">
                        <div className="flex min-w-0 items-center gap-3 xl:flex-1">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <CalendarCheck size={18} />
                            </span>
                            <div className="min-w-0">
                                <h3 className="font-bold">Acc Kasbon</h3>
                                <p className="text-xs text-base-content/60">Pilih tanggal acc, centang pengajuan di tabel, lalu setujui atau tolak sekaligus.</p>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-end">
                            <div className="min-w-0">
                                <label className="mb-1.5 block text-sm font-medium text-base-content/80">Tanggal Acc</label>
                                <input
                                    type="date"
                                    className="input h-11 w-full rounded-xl sm:w-[170px]"
                                    value={tanggalAccMassal}
                                    onChange={(e) => setTanggalAccMassal(e.target.value)}
                                        disabled={!!menyetujui}
                                />
                            </div>
                            <Button
                                type="button"
                                variant="outline"
                                className="h-11 rounded-xl whitespace-nowrap text-error hover:bg-error/10"
                                isLoading={menyetujui === "tolak"}
                                disabled={!!menyetujui || pilihanAktif.length === 0}
                                onClick={() => prosesTerpilih("tolak")}
                            >
                                Tolak ({pilihanAktif.length})
                            </Button>
                            <Button
                                type="button"
                                variant="primary"
                                className="h-11 gap-2 rounded-xl whitespace-nowrap"
                                isLoading={menyetujui === "setujui"}
                                disabled={!!menyetujui || pilihanAktif.length === 0 || !tanggalAccMassal}
                                onClick={() => prosesTerpilih("setujui")}
                            >
                                <CheckCircle2 size={16} /> Setujui ({pilihanAktif.length})
                            </Button>
                        </div>
                    </div>
                )}
                {accMassal && idMenunggu.length > 0 && (
                    <label className="flex cursor-pointer items-center gap-2 self-start rounded-xl px-1 text-sm font-medium">
                        <input
                            type="checkbox"
                            className="checkbox checkbox-primary checkbox-sm"
                            checked={semuaTerpilih}
                            onChange={() => setTerpilih(semuaTerpilih ? new Set() : new Set(idMenunggu))}
                            disabled={!!menyetujui}
                        />
                        Pilih semua yang menunggu ({idMenunggu.length})
                    </label>
                )}
                <DaftarPinjamanTable
                    dataAwal={daftarTampil}
                    isPetugas={isPetugas}
                    onPilih={setDipilih}
                    namaFile={info.nama}
                    terpilih={accMassal ? terpilih : undefined}
                    onTogglePilih={accMassal ? togglePilih : undefined}
                    onEdit={bolehKelola ? mulaiEdit : undefined}
                    periode={periode}
                    onPeriode={setPeriode}
                    tombolCetak={accMassal ? tombolCetak : undefined}
                />
            </div>
            </div>

            <Modal
                isOpen={!!dipilih}
                onClose={() => setDipilih(null)}
                title={dipilih ? `Pengajuan ${dipilih.noPinjaman}` : ""}
                subtitle={info.nama}
                icon={<HandCoins size={20} />}
                className="max-w-[640px]"
            >
                {dipilih && (
                    <DetailPinjaman
                        pinjaman={dipilih}
                        isPetugas={isPetugas}
                        milikSaya={String(dipilih.kdPelanggan) === String(kode)}
                        bolehEdit={dipilih.status === "menunggu"
                            ? bolehKelola || String(dipilih.kdPelanggan) === String(kode)
                            : bolehKelola && dipilih.status === "disetujui"}
                        onEdit={mulaiEdit}
                        onSuccess={() => {
                            setDipilih(null);
                            router.refresh();
                        }}
                    />
                )}
            </Modal>
        </div>
    );
}
