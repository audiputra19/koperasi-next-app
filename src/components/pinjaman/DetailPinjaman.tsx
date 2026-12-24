'use client';

import { Button } from "@/src/components/ui/Button";
import { useToast } from "@/src/context/ToastContext";
import { ubahStatusPinjaman, ubahTanggalAcc } from "@/src/features/pinjaman/action";
import { INFO_JENIS, bulanPertamaAngsuran, formatRupiah, namaBulanAngsuran, progresPinjaman, statusTampil } from "@/src/features/pinjaman/simulasi";
import { cn } from "@/src/lib/cn";
import { Pinjaman } from "@/src/types/pinjaman";
import { CalendarCheck, CheckCircle2, Printer, SquarePen } from "lucide-react";
import moment from "moment-timezone";
import Link from "next/link";
import { useRef, useState } from "react";
import { warnaStatusPinjaman } from "./DaftarPinjamanTable";
import TabelSimulasi from "./TabelSimulasi";
import TandaTangan from "./TandaTangan";

interface DetailPinjamanProps {
    pinjaman: Pinjaman;
    isPetugas: boolean;
    milikSaya: boolean;
    bolehEdit: boolean; // pemohon sendiri (menunggu), atau kasbon dengan izin kasbon.kelola (menunggu / disetujui)
    onSuccess: () => void;
    onEdit: (pinjaman: Pinjaman) => void; // pemohon mengubah pengajuannya selama menunggu
}

const formatWaktu = (t: string) => moment(t).tz("Asia/Jakarta").format("DD/MM/YYYY HH:mm");
const hariIni = () => moment().tz("Asia/Jakarta").format("YYYY-MM-DD");
// "YYYY-MM-DD" → tengah hari WIB (agar bulan angsuran tidak bergeser karena zona waktu)
const tanggalWib = (t: string) => moment.tz(`${t} 12:00`, "YYYY-MM-DD HH:mm", "Asia/Jakarta").toDate();

export default function DetailPinjaman({ pinjaman: p, isPetugas, milikSaya, bolehEdit, onSuccess, onEdit }: DetailPinjamanProps) {
    const { showToast, konfirmasi } = useToast();
    const [catatan, setCatatan] = useState("");
    const [proses, setProses] = useState<"setujui" | "tolak" | "batal" | null>(null);
    const prosesRef = useRef(false);
    const [ttdPenyetuju, setTtdPenyetuju] = useState("");
    const menunggu = p.status === "menunggu";
    const disetujui = p.status === "disetujui";
    // kasbon: disetujui sekaligus dari kartu Acc Kasbon (tanpa tanda tangan), dicetak sebagai daftar per tanggal acc
    const kasbon = !!INFO_JENIS[p.jenis]?.mingguan;
    const st = statusTampil(p);
    const progres = progresPinjaman(p);
    // tanggal acc: dipilih saat menyetujui, atau diubah Admin setelah disetujui
    const [tanggalAcc, setTanggalAcc] = useState(() =>
        disetujui && p.tanggalProses ? moment(p.tanggalProses).tz("Asia/Jakarta").format("YYYY-MM-DD") : hariIni()
    );
    const [simpanTanggal, setSimpanTanggal] = useState(false);
    // Admin boleh mengubah jumlah & lama angsuran saat menyetujui (bawaan: sesuai pengajuan)
    const info = INFO_JENIS[p.jenis];
    const bisaUbah = menunggu && isPetugas && !kasbon;
    const [jumlahAcc, setJumlahAcc] = useState(p.jumlah);
    const [lamaAcc, setLamaAcc] = useState(p.lamaAngsuran);
    const diubah = bisaUbah && (jumlahAcc !== p.jumlah || lamaAcc !== p.lamaAngsuran);
    const salahJumlah = !bisaUbah ? ""
        : jumlahAcc <= 0 ? "Jumlah pinjaman wajib diisi."
            : jumlahAcc > info.maksJumlah ? `Maksimal ${formatRupiah(info.maksJumlah)}.`
                : p.noTopup && jumlahAcc <= p.sisaPokokTopup ? `Harus lebih besar dari sisa pokok pinjaman lama (${formatRupiah(p.sisaPokokTopup)}).`
                    : "";
    // angka yang dipakai rincian & simulasi di popup
    const jumlahTampil = bisaUbah && !salahJumlah ? jumlahAcc : p.jumlah;
    const lamaTampil = bisaUbah ? lamaAcc : p.lamaAngsuran;
    const bulanMulaiAcc = tanggalAcc ? namaBulanAngsuran(bulanPertamaAngsuran(tanggalWib(tanggalAcc)), 1) : "-";
    const tanggalAccTersimpan = disetujui && p.tanggalProses ? moment(p.tanggalProses).tz("Asia/Jakarta").format("YYYY-MM-DD") : "";

    const simpanTanggalAcc = async () => {
        if (!tanggalAcc || simpanTanggal) return;
        const ok = await konfirmasi({
            judul: "Ubah Tanggal Acc",
            pesan: `Tanggal acc ${p.noPinjaman} diubah ke ${moment(tanggalAcc).format("DD/MM/YYYY")}. Angsuran pertama menjadi ${bulanMulaiAcc}.`,
            teksYa: "Simpan",
            teksBatal: "Kembali",
        });
        if (!ok) return;
        setSimpanTanggal(true);
        try {
            const result = await ubahTanggalAcc(p.idPinjaman, tanggalAcc);
            if (result.error) {
                showToast(result.error, "error");
                return;
            }
            showToast(result.success || "Tanggal acc diubah.", "success");
            onSuccess();
        } catch {
            showToast("Gagal terhubung ke server, tanggal acc belum berubah.", "error");
        } finally {
            setSimpanTanggal(false);
        }
    };

    const jalankan = async (aksi: "setujui" | "tolak" | "batal") => {
        if (prosesRef.current) return;
        if (aksi === "setujui" && salahJumlah) {
            showToast(salahJumlah, "error");
            return;
        }
        // kasbon & sukarela: tanda tangan penyetuju opsional
        if (aksi === "setujui" && !ttdPenyetuju && !INFO_JENIS[p.jenis]?.sederhana) {
            showToast("Tanda tangan penyetuju wajib diisi.", "error");
            return;
        }

        const teks = {
            setujui: { judul: "Setujui Pengajuan", pesan: `Pengajuan ${p.noPinjaman} atas nama ${p.nama} sebesar ${formatRupiah(jumlahAcc)} selama ${lamaAcc} bulan${diubah ? ` (diajukan ${formatRupiah(p.jumlah)}, ${p.lamaAngsuran} bulan)` : ""} disetujui tanggal ${moment(tanggalAcc).format("DD/MM/YYYY")}, angsuran pertama ${bulanMulaiAcc}.${p.noTopup ? ` Pinjaman ${p.noTopup} akan dilunasi dengan top up.` : ""}`, ya: "Setujui", bahaya: false },
            tolak: { judul: "Tolak Pengajuan", pesan: `Pengajuan ${p.noPinjaman} atas nama ${p.nama} akan ditolak.`, ya: "Tolak", bahaya: true },
            batal: { judul: "Batalkan Pengajuan", pesan: `Pengajuan ${p.noPinjaman} akan dibatalkan.`, ya: "Batalkan", bahaya: true },
        }[aksi];
        if (!(await konfirmasi({ judul: teks.judul, pesan: teks.pesan, teksYa: teks.ya, teksBatal: "Kembali", bahaya: teks.bahaya }))) return;

        prosesRef.current = true;
        setProses(aksi);
        try {
            const result = await ubahStatusPinjaman(p.idPinjaman, aksi, catatan, ttdPenyetuju, tanggalAcc, diubah ? { jumlah: jumlahAcc, lamaAngsuran: lamaAcc } : undefined);
            if (result.error) {
                showToast(result.error, "error");
                return;
            }
            showToast(result.success || "Berhasil.", "success");
            onSuccess();
        } catch {
            showToast("Gagal terhubung ke server, status belum berubah.", "error");
        } finally {
            prosesRef.current = false;
            setProses(null);
        }
    };

    const baris = (label: string, isi: React.ReactNode) => (
        <div className="flex justify-between gap-3">
            <span className="shrink-0 text-base-content/60">{label}</span>
            <span className="min-w-0 text-right font-semibold break-words">{isi}</span>
        </div>
    );

    return (
        <div className="flex flex-col gap-4 text-sm">
            {/* pemohon + status */}
            <div className="flex items-center gap-3 rounded-xl border border-base-300 bg-base-200/40 p-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                    {String(p.nama ?? "?").charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{p.nama}</p>
                    <p className="truncate text-xs text-base-content/50">ID {p.kdPelanggan} · {formatWaktu(p.tanggal)}</p>
                </div>
                <span className={cn("badge badge-sm shrink-0 whitespace-nowrap", warnaStatusPinjaman[st.kunci])}>
                    {st.label}
                </span>
            </div>

            <div className="space-y-1.5 rounded-xl border border-base-300 p-3 text-xs">
                {baris("Status Karyawan", p.statusKaryawan || "-")}
                {baris("Divisi", p.divisi || "-")}
                {baris("Tahun Masuk Kerja", p.tahunMasuk || "-")}
                {p.keterangan && baris("Keterangan", p.keterangan)}
                {kasbon && p.userBuat && p.userBuat !== p.nama && baris("Diinput oleh", p.userBuat)}
                {!menunggu && p.userProses && baris(
                    p.status === "batal" ? "Dibatalkan" : p.status === "ditolak" ? "Ditolak" : "Disetujui (tanggal acc)",
                    `${p.userProses}${p.tanggalProses ? ` · ${formatWaktu(p.tanggalProses)}` : ""}`
                )}
                {(disetujui || p.status === "lunas") && baris("Angsuran terbayar", `${progres.terbayar} dari ${p.lamaAngsuran} bulan · sisa pokok ${formatRupiah(progres.sisaPokok)}`)}
                {p.lunasOleh && baris("Dilunasi top up", `${p.lunasOleh}${p.tanggalLunas ? ` · ${formatWaktu(p.tanggalLunas)}` : ""}`)}
                {p.noTopup && baris("Top up pinjaman", `${p.noTopup} · sisa pokok ${formatRupiah(p.sisaPokokTopup)}`)}
                {p.noTopup && baris("Dana diterima", formatRupiah(bisaUbah ? jumlahTampil - p.sisaPokokTopup : p.diterima))}
                {p.catatanProses && baris("Catatan", p.catatanProses)}
                {p.tanggalUbah && baris("Terakhir diubah", formatWaktu(p.tanggalUbah))}
            </div>

            {/* Admin: jumlah & lama angsuran yang disetujui, simulasi di bawahnya langsung mengikuti */}
            {bisaUbah && (
                <div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                            <label htmlFor="jumlah-acc" className="mb-1.5 block text-sm font-medium text-base-content/80">Jumlah Disetujui</label>
                            <div className="relative">
                                <span className="pointer-events-none absolute top-1/2 left-3.5 z-10 -translate-y-1/2 text-sm text-base-content/50">Rp</span>
                                <input
                                    id="jumlah-acc"
                                    className="input h-11 w-full rounded-xl pl-10 font-semibold"
                                    inputMode="numeric"
                                    value={jumlahAcc ? jumlahAcc.toLocaleString("id-ID") : ""}
                                    onChange={(e) => setJumlahAcc(Math.min(Number(e.target.value.replace(/\D/g, "")) || 0, 999_999_999_999))}
                                    placeholder="0"
                                    disabled={!!proses}
                                />
                            </div>
                        </div>
                        <div>
                            <label htmlFor="lama-acc" className="mb-1.5 block text-sm font-medium text-base-content/80">Lama Angsuran</label>
                            <select
                                id="lama-acc"
                                className="select h-11 w-full rounded-xl"
                                value={lamaAcc}
                                onChange={(e) => setLamaAcc(Number(e.target.value))}
                                disabled={!!proses}
                            >
                                {Array.from({ length: info.maksLama }, (_, i) => i + 1).map((n) => (
                                    <option key={n} value={n}>{n} bulan</option>
                                ))}
                            </select>
                        </div>
                    </div>
                    {salahJumlah && <p className="mt-1 text-xs text-error">{salahJumlah}</p>}
                    <p className="mt-1 text-xs text-base-content/60">
                        Diajukan: <b>{formatRupiah(p.jumlah)}</b>, <b>{p.lamaAngsuran} bulan</b>
                        {diubah && (
                            <button
                                type="button"
                                className="ml-2 cursor-pointer font-semibold text-primary hover:underline"
                                disabled={!!proses}
                                onClick={() => { setJumlahAcc(p.jumlah); setLamaAcc(p.lamaAngsuran); }}
                            >
                                Kembalikan
                            </button>
                        )}
                    </p>
                </div>
            )}

            <TabelSimulasi
                jenis={p.jenis}
                jumlah={jumlahTampil}
                lamaAngsuran={lamaTampil}
                bungaPersen={p.bungaPersen}
                // disetujui/lunas: dari tanggal acc; menunggu: perkiraan dari tanggal acc yang dipilih / hari ini
                tanggalAcuan={p.tanggalProses && (disetujui || p.status === "lunas") ? p.tanggalProses : menunggu ? tanggalWib(tanggalAcc || hariIni()) : undefined}
                perkiraan={menunggu}
                terbayar={progres.terbayar}
            />

            {/* Admin: tanggal acc (saat menyetujui) / ubah tanggal acc pinjaman yang disetujui */}
            {isPetugas && ((menunggu && !kasbon) || disetujui) && (
                <div>
                    <label className="mb-1.5 block text-sm font-medium text-base-content/80">Tanggal Acc</label>
                    <div className="flex flex-wrap items-center gap-2">
                        <input
                            type="date"
                            className="input h-11 min-w-0 flex-1 rounded-xl"
                            value={tanggalAcc}
                            onChange={(e) => setTanggalAcc(e.target.value)}
                            disabled={!!proses || simpanTanggal}
                        />
                        {disetujui && (
                            <Button
                                type="button"
                                variant="outline"
                                className="h-11 gap-2 rounded-xl"
                                isLoading={simpanTanggal}
                                disabled={simpanTanggal || !tanggalAcc || tanggalAcc === tanggalAccTersimpan}
                                onClick={simpanTanggalAcc}
                            >
                                <CalendarCheck size={16} /> Simpan Tanggal
                            </Button>
                        )}
                    </div>
                    <p className="mt-1 text-xs text-base-content/60">Angsuran pertama: <b>{bulanMulaiAcc}</b></p>
                </div>
            )}

            {menunggu && isPetugas && kasbon && (
                <p className="flex items-start gap-2 rounded-xl border border-primary/30 bg-primary/5 p-3 text-xs text-base-content/70">
                    <CalendarCheck size={16} className="mt-0.5 shrink-0 text-primary" />
                    <span>Kasbon disetujui sekaligus: tutup popup ini, pilih tanggal acc di kartu <b>Acc Kasbon</b>, centang pengajuan, lalu Setujui.</span>
                </p>
            )}

            {menunggu && isPetugas && !kasbon && (
                <TandaTangan label={INFO_JENIS[p.jenis]?.sederhana ? "Tanda Tangan Penyetuju (opsional)" : "Tanda Tangan Penyetuju (untuk Setujui)"} onChange={setTtdPenyetuju} disabled={!!proses} />
            )}

            {menunggu && isPetugas && (
                <div>
                    <label className="mb-1.5 block text-sm font-medium text-base-content/80">Catatan <span className="font-normal text-base-content/50">(opsional)</span></label>
                    <input
                        className="input h-11 w-full rounded-xl"
                        value={catatan}
                        onChange={(e) => setCatatan(e.target.value)}
                        placeholder="Mis. alasan ditolak"
                        maxLength={255}
                        disabled={!!proses}
                    />
                </div>
            )}

            {/* tombol menempel di bawah popup */}
            {(!kasbon || bolehEdit || (menunggu && (isPetugas || milikSaya))) && <div className="sticky -bottom-5 -mx-5 -mb-5 flex flex-wrap gap-2 border-t border-base-300 bg-base-100 px-5 py-4">
                {!kasbon && <Link
                    href={`/cetakPinjaman?id=${p.idPinjaman}`}
                    className={cn("btn h-11 flex-1 gap-2 rounded-xl border-base-300 bg-transparent font-bold shadow-none", menunggu && (isPetugas || milikSaya) && "max-sm:basis-full", menunggu && isPetugas && milikSaya && "sm:basis-full")}
                >
                    <Printer size={16} /> Cetak Formulir
                </Link>}
                {bolehEdit && (
                    <Button
                        type="button"
                        variant="outline"
                        className="h-11 flex-1 gap-2 rounded-xl"
                        disabled={!!proses}
                        onClick={() => onEdit(p)}
                    >
                        <SquarePen size={16} /> Edit
                    </Button>
                )}
                {menunggu && isPetugas && (
                    <>
                        <Button
                            type="button"
                            variant="outline"
                            className="h-11 flex-1 rounded-xl text-error hover:bg-error/10"
                            isLoading={proses === "tolak"}
                            disabled={!!proses}
                            onClick={() => jalankan("tolak")}
                        >
                            Tolak
                        </Button>
                        {!kasbon && <Button
                            type="button"
                            variant="primary"
                            className="h-11 flex-1 gap-2 rounded-xl"
                            isLoading={proses === "setujui"}
                            disabled={!!proses}
                            onClick={() => jalankan("setujui")}
                        >
                            <CheckCircle2 size={16} /> Setujui
                        </Button>}
                    </>
                )}
                {menunggu && !isPetugas && milikSaya && (
                    <Button
                        type="button"
                        variant="outline"
                        className="h-11 flex-1 rounded-xl text-error hover:bg-error/10"
                        isLoading={proses === "batal"}
                        disabled={!!proses}
                        onClick={() => jalankan("batal")}
                    >
                        Batalkan
                    </Button>
                )}
            </div>}
        </div>
    );
}
