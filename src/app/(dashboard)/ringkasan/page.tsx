import { kalauGagal } from "@/src/lib/apiClient";
import { cn } from "@/src/lib/cn";
import { getSession } from "@/src/lib/session";
import { MenuService } from "@/src/features/menu/menu.service";
import { PenjualanService } from "@/src/features/penjualan/penjualan.service";
import { PinjamanService } from "@/src/features/pinjaman/pinjaman.service";
import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";
import { SimpananService } from "@/src/features/simpanan/simpanan.service";
import { TitipanDanaService } from "@/src/features/titipanDana/titipanDana.service";
import { INFO_JENIS, bulanPertamaAngsuran, hitungSimulasi, namaBulanAngsuran, pinjamanBerjalan, progresPinjaman } from "@/src/features/pinjaman/simulasi";
import { ArrowRight, ClipboardList, HandCoins, PiggyBank, Receipt, Scissors, ShoppingCart, Wallet } from "lucide-react";
import moment from "moment-timezone";
import Link from "next/link";
import type { ReactNode } from "react";

const TZ = "Asia/Jakarta";
const NAMA_HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

const rupiah = (n: number) => `Rp ${Math.round(n).toLocaleString("id-ID")}`;

// Ringkasan milik yang login (semua role): pinjaman, belanja periode limit, pesanan aktif.
// Simpanan dari menu Simpanan (riwayat setor/tarik, saldo awal dari Excel per 20/11/2026).
export default async function RingkasanPage() {
    const session = await getSession();
    const kode = session?.userId ? String(session.userId) : "";
    const sekarang = moment().tz(TZ);
    const hariIni = sekarang.format("YYYY-MM-DD");

    const pengaturan = await PengaturanService.getPengaturan();
    // periode limit belanja (sama dengan backend): tanggal reset s/d sehari sebelum tanggal reset bulan berikutnya
    const tglReset = Number(pengaturan.data.tanggalResetLimit) || 21;
    const awalPeriode = tglReset === 1
        ? sekarang.clone().startOf("month")
        : (sekarang.date() >= tglReset ? sekarang.clone() : sekarang.clone().subtract(1, "month")).startOf("month").date(tglReset);
    const akhirPeriode = awalPeriode.clone().add(1, "month").subtract(1, "day");
    // bulan potongan gaji = bulan akhir periode limit (periode 21/11–20/12 → potongan Desember)
    const bulanPotongan = akhirPeriode.clone().startOf("month");

    const [pelangganList, pinjamanList, penjualanList, orderList, pesananPoList, saldoList, riwayatSimpananList, titipanBulan, pulsaBulan] = kode
        ? await Promise.all([
            MenuService.getDaftarPelanggan(kode).catch(kalauGagal([])),
            PinjamanService.getDaftarPinjaman({ kdPelanggan: kode }).catch(kalauGagal([])),
            PenjualanService.getDaftarPenjualan(awalPeriode.format("YYYY-MM-DD"), hariIni).catch(kalauGagal([])),
            PenjualanService.getDaftarOrder("menunggu").catch(kalauGagal([])),
            PenjualanService.getPesananPreOrder({ kdPelanggan: kode, status: "menunggu" }).catch(kalauGagal([])),
            SimpananService.getSaldoSimpanan(kode).catch(kalauGagal([])),
            SimpananService.getDaftarSimpanan({ kdPelanggan: kode }).catch(kalauGagal([])),
            TitipanDanaService.getTitipanDana(bulanPotongan.format("YYYY-MM"), kode).catch(kalauGagal(null)),
            TitipanDanaService.getTagihanPulsa(bulanPotongan.format("YYYY-MM"), kode).catch(kalauGagal(null)),
        ])
        : [[], [], [], [], [], [], [], null, null];

    const pelanggan = (Array.isArray(pelangganList) ? pelangganList : []).find((p) => String(p.kode) === kode) ?? null;

    // ===== simpanan =====
    const saldoSimpanan = (Array.isArray(saldoList) ? saldoList : []).find((x) => x.kdPelanggan === kode) ?? null;
    // setoran rutin yang bulannya belum tiba tidak ditampilkan
    const akhirHariIni = moment().tz(TZ).endOf("day");
    const riwayatSimpanan = (Array.isArray(riwayatSimpananList) ? riwayatSimpananList : []).filter((x) => !moment(x.tanggal).isAfter(akhirHariIni)).slice(0, 5);
    const NAMA_JENIS_SIMPANAN: Record<string, string> = { pokok: "Pokok", wajib: "Wajib", sukarela: "Sukarela" };
    // simpanan wajib bulanan (Pengaturan) untuk anggota koperasi / yang sudah punya simpanan
    const wajibBulanan = Number(pengaturan.data.simpananWajibBulanan) || 0;
    const kenaWajib = wajibBulanan > 0 && (Number(pelanggan?.idKategori) === 1 || !!saldoSimpanan);

    // ===== pinjaman =====
    const pinjaman = Array.isArray(pinjamanList) ? pinjamanList : [];
    const berjalan = pinjaman
        .filter(pinjamanBerjalan)
        .sort((a, b) => moment(b.tanggal).valueOf() - moment(a.tanggal).valueOf());
    const disetujui = berjalan.filter((p) => p.status === "disetujui");
    const menungguPinjaman = berjalan.filter((p) => p.status === "menunggu");
    const sisaPinjaman = disetujui.reduce((sum, p) => sum + progresPinjaman(p).sisaPokok, 0);
    const angsuranPerBulan = disetujui.reduce((sum, p) => sum + Number(p.angsuranPerBulan || 0), 0);

    // ===== belanja periode ini (semua metode dihitung ke limit, sama dengan backend) =====
    const belanja = (Array.isArray(penjualanList) ? penjualanList : [])
        .filter((p) => String(p.kdPelanggan) === kode)
        .sort((a, b) => moment(b.tanggal).valueOf() - moment(a.tanggal).valueOf());
    const totalBelanja = belanja.reduce((sum, p) => sum + Number(p.total || 0), 0);
    const totalKredit = belanja.filter((p) => String(p.metode) === "2").reduce((sum, p) => sum + Number(p.total || 0), 0);
    const limit = Number(pelanggan?.limitBelanja ?? 0);
    const sisaLimit = Math.max(0, limit - totalBelanja);
    const persenLimit = limit > 0 ? Math.min(100, (totalBelanja / limit) * 100) : 0;

    // ===== potongan gaji bulan ini =====
    // bulan potongan = bulan akhir periode limit (periode 21/11–20/12 → potongan Desember, angsuran dianggap terbayar tgl 21).
    // angsuran: pinjaman disetujui yang punya angsuran di bulan itu (angsuran terakhir ikut selisih pembulatan).
    const NAMA_BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
    const teksBulanPotongan = `${NAMA_BULAN[bulanPotongan.month()]} ${bulanPotongan.year()}`;
    const potonganPinjaman = pinjaman
        .filter((p) => p.status === "disetujui" && p.tanggalProses)
        .map((p) => {
            const ke = bulanPotongan.diff(bulanPertamaAngsuran(p.tanggalProses as string), "months") + 1;
            if (ke < 1 || ke > p.lamaAngsuran) return null;
            const baris = hitungSimulasi(p.jenis, Number(p.jumlah), p.lamaAngsuran, Number(p.bungaPersen)).jadwal[ke - 1];
            return { id: p.idPinjaman, nama: INFO_JENIS[p.jenis]?.nama ?? p.jenis, no: p.noPinjaman, ke, lama: p.lamaAngsuran, nilai: baris?.angsuran ?? 0 };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);
    // titipan dana (SPSI, dll) bulan itu; bulan yang belum disimpan petugas mengikuti bulan sebelumnya
    // tagihan pulsa: transaksi pulsa/token/tagihan selama periode bulan itu, dijumlah jadi 1 baris
    const transaksiPulsa = pulsaBulan?.data ?? [];
    const potonganTitipan = [
        ...(titipanBulan?.data ?? []).map((x) => ({ judul: `Titipan ${x.keterangan}`, ket: "Titipan dana potong gaji", jumlah: x.jumlah })),
        ...(transaksiPulsa.length > 0
            ? [{ judul: "Tagihan Pulsa", ket: `${transaksiPulsa.length} transaksi (${[...new Set(transaksiPulsa.map((x) => x.jenis))].join(", ")})`, jumlah: transaksiPulsa.reduce((s, x) => s + x.hargaJual, 0) }]
            : []),
    ];
    // simpanan sukarela: setoran bertanggal bulan itu (sama dengan Rekap Tagihan)
    const potonganSukarela = (Array.isArray(riwayatSimpananList) ? riwayatSimpananList : [])
        .filter((x) => x.jenis === "sukarela" && x.tipe === "setor" && moment(x.tanggal).tz(TZ).isSame(bulanPotongan, "month"))
        .reduce((sum, x) => sum + Number(x.jumlah || 0), 0);
    const totalPotongan = potonganPinjaman.reduce((sum, x) => sum + x.nilai, 0) + totalKredit + potonganSukarela + (kenaWajib ? wajibBulanan : 0)
        + potonganTitipan.reduce((sum, x) => sum + x.jumlah, 0);

    // ===== pesanan yang belum diproses kasir =====
    const order = (Array.isArray(orderList) ? orderList : []).filter((o) => String(o.kdPelanggan) === kode);
    const pesananPo = Array.isArray(pesananPoList) ? pesananPoList : [];

    const kartu = "min-w-0 rounded-2xl border border-base-300 bg-base-100 shadow-sm";
    const ikonBiru = "flex shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-primary to-blue-400 text-primary-content shadow-md shadow-primary/25";
    const judulKartu = (ikon: ReactNode, teks: string, sub?: ReactNode) => (
        <div className="mb-4 flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">{ikon}</span>
            <div className="min-w-0">
                <h2 className="text-base font-bold leading-tight">{teks}</h2>
                {sub && <p className="mt-0.5 text-xs text-base-content/60">{sub}</p>}
            </div>
        </div>
    );
    const kosong = (teks: string) => (
        <div className="rounded-xl bg-base-200/60 py-8 text-center text-sm text-base-content/50">{teks}</div>
    );

    const kpi = [
        {
            id: "simpanan", judul: "Total Simpanan", nilai: rupiah(saldoSimpanan?.total ?? 0), icon: <PiggyBank size={20} />,
            ket: saldoSimpanan ? `Pokok ${rupiah(saldoSimpanan.pokok)} · Wajib ${rupiah(saldoSimpanan.wajib)}` : "Belum ada simpanan",
        },
        {
            id: "pinjaman", judul: "Sisa Pinjaman", nilai: rupiah(sisaPinjaman), icon: <HandCoins size={20} />,
            ket: disetujui.length > 0 ? `${disetujui.length} pinjaman · angsuran ${rupiah(angsuranPerBulan)}/bln` : "Tidak ada pinjaman berjalan",
        },
        {
            id: "belanja", judul: "Belanja Periode Ini", nilai: rupiah(totalBelanja), icon: <ShoppingCart size={20} />,
            ket: limit > 0 ? `Sisa limit ${rupiah(sisaLimit)}` : "Tanpa limit belanja",
        },
    ];

    return (
        <main className="p-5 w-full flex justify-center overflow-x-clip">
            <div className="w-full max-w-[1200px] min-w-0 flex flex-col gap-4">
                {/* JUDUL */}
                <div className={cn(kartu, "overflow-hidden")}>
                    <div className="h-1.5 bg-linear-to-r from-primary to-blue-400" />
                    <div className="flex min-w-0 items-center gap-4 p-4 sm:p-5">
                        <span className={cn(ikonBiru, "h-12 w-12")}>
                            <Wallet size={24} />
                        </span>
                        <div className="min-w-0">
                            <h1 className="break-words text-xl font-bold leading-snug">{pelanggan?.nama ?? session?.nama ?? "Ringkasan"}</h1>
                            <p className="text-sm text-base-content/60">
                                ID {kode || "-"} · per {NAMA_HARI[sekarang.day()]}, {sekarang.format("DD/MM/YYYY")}
                            </p>
                        </div>
                    </div>
                </div>

                {/* ANGKA UTAMA */}
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
                    {kpi.map((k) => (
                        <div key={k.id} className={cn(kartu, "flex items-start gap-3 p-4")}>
                            <span className={cn(ikonBiru, "h-10 w-10")}>{k.icon}</span>
                            <div className="min-w-0">
                                <p className="text-sm font-medium text-base-content/60">{k.judul}</p>
                                <p className="whitespace-nowrap text-xl font-bold lg:text-lg xl:text-xl">{k.nilai}</p>
                                <p className="mt-0.5 text-xs text-base-content/60">{k.ket}</p>
                            </div>
                        </div>
                    ))}
                </div>

                {/* POTONGAN GAJI */}
                <div className={cn(kartu, "overflow-hidden")}>
                    <div className="grid grid-cols-1 md:grid-cols-[minmax(0,300px)_minmax(0,1fr)]">
                        <div className="flex items-start gap-3 border-b border-base-300 bg-primary/5 p-4 sm:p-5 md:border-r md:border-b-0">
                            <span className={cn(ikonBiru, "h-10 w-10")}><Scissors size={20} /></span>
                            <div className="min-w-0">
                                <p className="text-sm font-medium text-base-content/60">Total Potongan Gaji</p>
                                <p className="whitespace-nowrap text-2xl font-bold text-primary">{rupiah(totalPotongan)}</p>
                                <p className="mt-0.5 text-xs text-base-content/60">{teksBulanPotongan} · dipotong tgl 21</p>
                            </div>
                        </div>
                        <div className="flex min-w-0 flex-col divide-y divide-base-300 px-4 py-2 sm:px-5">
                            {potonganPinjaman.map((x) => (
                                <div key={x.id} className="flex items-center justify-between gap-3 py-2.5">
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium">Angsuran {x.nama}</p>
                                        <p className="break-words text-xs text-base-content/60">{x.no} · <span className="whitespace-nowrap">ke-{x.ke} dari {x.lama}</span></p>
                                    </div>
                                    <span className="shrink-0 whitespace-nowrap text-sm font-bold">{rupiah(x.nilai)}</span>
                                </div>
                            ))}
                            <div className="flex items-center justify-between gap-3 py-2.5">
                                <div className="min-w-0">
                                    <p className="text-sm font-medium">Belanja Kredit</p>
                                    <p className="text-xs text-base-content/60">
                                        <span className="whitespace-nowrap">{awalPeriode.format("DD/MM/YYYY")} – {akhirPeriode.format("DD/MM/YYYY")}</span> <span className="whitespace-nowrap">(sampai hari ini)</span>
                                    </p>
                                </div>
                                <span className="shrink-0 whitespace-nowrap text-sm font-bold">{rupiah(totalKredit)}</span>
                            </div>
                            {potonganSukarela > 0 && (
                                <div className="flex items-center justify-between gap-3 py-2.5">
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium">Simpanan Sukarela</p>
                                        <p className="text-xs text-base-content/60">Setoran {teksBulanPotongan}</p>
                                    </div>
                                    <span className="shrink-0 whitespace-nowrap text-sm font-bold">{rupiah(potonganSukarela)}</span>
                                </div>
                            )}
                            <div className="flex items-center justify-between gap-3 py-2.5">
                                <div className="min-w-0">
                                    <p className="text-sm font-medium">Simpanan Wajib</p>
                                    <p className="text-xs text-base-content/60">{kenaWajib ? "Potongan tiap bulan" : wajibBulanan > 0 ? "Bukan anggota koperasi" : "Belum diatur"}</p>
                                </div>
                                <span className={cn("shrink-0 whitespace-nowrap text-sm font-bold", !kenaWajib && "text-base-content/40")}>{kenaWajib ? rupiah(wajibBulanan) : "-"}</span>
                            </div>
                            {potonganTitipan.map((x, i) => (
                                <div key={`titipan-${i}`} className="flex items-center justify-between gap-3 py-2.5">
                                    <div className="min-w-0">
                                        <p className="break-words text-sm font-medium">{x.judul}</p>
                                        <p className="break-words text-xs text-base-content/60">{x.ket}</p>
                                    </div>
                                    <span className="shrink-0 whitespace-nowrap text-sm font-bold">{rupiah(x.jumlah)}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                    {/* PINJAMAN */}
                    <div className={cn(kartu, "p-4 sm:p-5")}>
                        {judulKartu(<HandCoins size={18} />, "Pinjaman Berjalan",
                            menungguPinjaman.length > 0 ? `${menungguPinjaman.length} pengajuan menunggu persetujuan` : undefined
                        )}
                        {berjalan.length === 0 ? kosong("Tidak ada pinjaman berjalan.") : (
                            <div className="flex flex-col gap-3">
                                {berjalan.map((p) => {
                                    const info = INFO_JENIS[p.jenis];
                                    const progres = progresPinjaman(p);
                                    const menunggu = p.status === "menunggu";
                                    const persen = p.lamaAngsuran > 0 ? (progres.terbayar / p.lamaAngsuran) * 100 : 0;
                                    // angsuran berikutnya: bulan ke-(terbayar + 1), dipotong tgl 21
                                    const berikutnya = !menunggu && p.tanggalProses
                                        ? namaBulanAngsuran(bulanPertamaAngsuran(p.tanggalProses), progres.terbayar + 1)
                                        : null;
                                    return (
                                        <Link
                                            key={p.idPinjaman}
                                            href={info?.path ?? "/kreditBarang"}
                                            className="group flex flex-col gap-2.5 rounded-xl border border-base-300 p-3.5 transition-colors hover:border-primary/40 hover:bg-primary/5"
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="min-w-0">
                                                    <p className="truncate text-sm font-semibold">{info?.nama ?? p.jenis}</p>
                                                    <p className="break-words text-xs text-base-content/60">{p.noPinjaman} · {rupiah(p.jumlah)}</p>
                                                </div>
                                                {menunggu ? (
                                                    <span className="badge badge-sm badge-soft badge-primary shrink-0 whitespace-nowrap">Menunggu</span>
                                                ) : (
                                                    <div className="shrink-0 text-right">
                                                        <p className="whitespace-nowrap text-sm font-bold">{rupiah(progres.sisaPokok)}</p>
                                                        <p className="whitespace-nowrap text-[11px] text-base-content/50">sisa pokok</p>
                                                    </div>
                                                )}
                                            </div>
                                            {!menunggu && (
                                                <>
                                                    <div className="h-1.5 overflow-hidden rounded-full bg-base-200">
                                                        <div className="h-full rounded-full bg-linear-to-r from-primary to-blue-400" style={{ width: `${persen}%` }} />
                                                    </div>
                                                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-base-content/60">
                                                        <span className="whitespace-nowrap">Terbayar {progres.terbayar}/{p.lamaAngsuran} angsuran</span>
                                                        <span className="whitespace-nowrap">
                                                            {rupiah(p.angsuranPerBulan)}/bln{berikutnya && ` · berikutnya ${berikutnya}`}
                                                        </span>
                                                    </div>
                                                </>
                                            )}
                                        </Link>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* BELANJA */}
                    <div className={cn(kartu, "p-4 sm:p-5")}>
                        {judulKartu(<Receipt size={18} />, "Belanja Periode Ini",
                            <span className="whitespace-nowrap">Periode {awalPeriode.format("DD/MM/YYYY")} – {akhirPeriode.format("DD/MM/YYYY")}</span>
                        )}
                        {/* daftar transaksi sengaja tidak ditampilkan (permintaan user), cukup pemakaian limit */}
                        <div className="rounded-xl bg-base-200/60 p-3.5">
                            <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
                                <div className="min-w-0">
                                    <p className="text-xs text-base-content/60">Terpakai · {belanja.length} transaksi</p>
                                    <p className="whitespace-nowrap text-base font-bold">{rupiah(totalBelanja)}</p>
                                </div>
                                <div className="sm:text-right">
                                    <p className="text-xs text-base-content/60">{limit > 0 ? `Limit ${rupiah(limit)}` : "Limit belanja"}</p>
                                    <p className="whitespace-nowrap text-base font-bold text-primary">{limit > 0 ? `Sisa ${rupiah(sisaLimit)}` : "Tanpa limit"}</p>
                                </div>
                            </div>
                            {limit > 0 && (
                                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-base-300">
                                    <div className="h-full rounded-full bg-linear-to-r from-primary to-blue-400" style={{ width: `${persenLimit}%` }} />
                                </div>
                            )}
                        </div>
                    </div>

                    {/* SIMPANAN */}
                    <div className={cn(kartu, "p-4 sm:p-5")}>
                        {judulKartu(<PiggyBank size={18} />, "Simpanan")}
                        <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-3">
                            {[
                                { nama: "Simpanan Pokok", nilai: saldoSimpanan?.pokok ?? 0 },
                                { nama: "Simpanan Wajib", nilai: saldoSimpanan?.wajib ?? 0 },
                                { nama: "Simpanan Sukarela", nilai: saldoSimpanan?.sukarela ?? 0 },
                            ].map((x) => (
                                <div key={x.nama} className="min-w-0 rounded-xl bg-base-200/60 px-3 py-2.5">
                                    <p className="truncate text-xs text-base-content/60">{x.nama}</p>
                                    <p className="whitespace-nowrap text-sm font-bold">{rupiah(x.nilai)}</p>
                                </div>
                            ))}
                        </div>
                        {riwayatSimpanan.length > 0 ? (
                            <div className="mt-3 flex flex-col divide-y divide-base-300">
                                {riwayatSimpanan.map((r) => (
                                    <div key={r.idSimpanan} className="flex items-center justify-between gap-3 py-2.5">
                                        <div className="min-w-0">
                                            <p className="text-sm font-medium">{r.tipe === "tarik" ? "Tarik" : "Setor"} {NAMA_JENIS_SIMPANAN[r.jenis] ?? r.jenis}</p>
                                            <p className="break-words text-xs text-base-content/60">
                                                <span className="whitespace-nowrap">{moment(r.tanggal).tz(TZ).format("DD/MM/YYYY")}</span>{r.keterangan ? ` · ${r.keterangan}` : ""}
                                            </p>
                                        </div>
                                        <span className={cn("shrink-0 whitespace-nowrap text-sm font-bold", r.tipe === "tarik" && "text-error")}>
                                            {r.tipe === "tarik" ? "-" : "+"}{rupiah(r.jumlah)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="mt-3 text-xs text-base-content/50">Belum ada riwayat simpanan.</p>
                        )}
                    </div>

                    {/* PESANAN AKTIF */}
                    <div className={cn(kartu, "p-4 sm:p-5")}>
                        {judulKartu(<ClipboardList size={18} />, "Pesanan Belum Diambil")}
                        {order.length + pesananPo.length === 0 ? kosong("Tidak ada pesanan yang menunggu.") : (
                            <div className="flex flex-col gap-2">
                                {order.map((o) => (
                                    <Link key={`o-${o.idOrder}`} href="/belanja"
                                        className="flex items-center justify-between gap-3 rounded-xl border border-base-300 px-3.5 py-2.5 transition-colors hover:border-primary/40 hover:bg-primary/5">
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-semibold">Order Belanja</p>
                                            <p className="break-words text-xs text-base-content/60">
                                                {o.noOrder} · {moment(o.tanggal).tz(TZ).format("DD/MM/YYYY")}
                                            </p>
                                        </div>
                                        <span className="shrink-0 whitespace-nowrap text-sm font-bold">{rupiah(o.total)}</span>
                                    </Link>
                                ))}
                                {pesananPo.map((ps) => (
                                    <Link key={`p-${ps.idPesanan}`} href="/preOrder"
                                        className="flex items-center justify-between gap-3 rounded-xl border border-base-300 px-3.5 py-2.5 transition-colors hover:border-primary/40 hover:bg-primary/5">
                                        <div className="min-w-0">
                                            <p className="break-words text-sm font-semibold">Pre Order · {ps.judulPo}</p>
                                            <p className="break-words text-xs text-base-content/60">
                                                {ps.noPesanan} · {moment(ps.tanggal).tz(TZ).format("DD/MM/YYYY")}
                                            </p>
                                        </div>
                                        <span className="shrink-0 whitespace-nowrap text-sm font-bold">{rupiah(ps.total)}</span>
                                    </Link>
                                ))}
                            </div>
                        )}
                        <Link href="/laporan" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                            Lihat laporan lengkap <ArrowRight size={14} />
                        </Link>
                    </div>
                </div>
            </div>
        </main>
    );
}
