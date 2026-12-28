import { bolehAksi, bolehBukaMenu } from "@/src/lib/roleAccess";
import { cn } from "@/src/lib/cn";
import { SessionPayload } from "@/src/types/auth";
import { OrderBelanja, PreOrder } from "@/src/types/belanja";
import { ExpiredItem, PopulerItem, RestockItem } from "@/src/types/dashboard";
import { DaftarItem } from "@/src/types/menu";
import { DaftarPembelian } from "@/src/types/pembelian";
import { HakAkses } from "@/src/types/pengaturan";
import { DaftarPenjualan } from "@/src/types/penjualan";
import {
    AlertTriangle, CalendarDays, CalendarX, ChartColumn, ClipboardCheck, ClipboardList, Flame, Package,
    Receipt, ShoppingBag, ShoppingCart, Users, Wallet
} from "lucide-react";
import moment from "moment-timezone";
import { ReactNode, Suspense } from "react";
import GrafikBatang from "./Grafik";
import {
    AngkaPinjaman, AngkaSimpanan, BolehKoperasi, DataKoperasi, GrafikKoperasi, TindakanBon, TindakanPinjaman
} from "./SeksiKoperasi";
import {
    BarisTindakan, BatangDatar, Donat, KartuAngka, Kerangka, NAMA_BULAN, TZ, Tren, judulKartu, kartu, kosong, lihat, ringkas, rupiah
} from "./bagian";

const NAMA_HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const METODE_LABEL: Record<string, string> = { "1": "Tunai", "2": "Kredit", "3": "QRIS" };

interface Props {
    session: SessionPayload | null;
    hakAkses: HakAkses;
    listPopuler: PopulerItem[]; // tahun ini
    listRestock: RestockItem[];
    listExpired: ExpiredItem[];
    listPenjualan: DaftarPenjualan[]; // dari awal bulan lalu s/d hari ini
    listPembelian: DaftarPembelian[]; // bulan ini
    listOrder: OrderBelanja[]; // menunggu
    listPo: PreOrder[]; // berlangsung
    listItem: DaftarItem[];
    // simpanan, pinjaman, potongan gaji: dimuat menyusul (null = tidak punya akses)
    koperasi: Promise<DataKoperasi> | null;
    boleh: BolehKoperasi;
}

export default function DashboardView({
    session, hakAkses, listPopuler, listRestock, listExpired, listPenjualan, listPembelian, listOrder, listPo, listItem, koperasi, boleh
}: Props) {
    const sekarang = moment().tz(TZ);
    const awalBulan = sekarang.clone().startOf("month");
    const jumlah = (list: { total: number }[]) => list.reduce((sum, p) => sum + Number(p.total || 0), 0);

    // ===== penjualan =====
    const jual = listPenjualan.map((p) => {
        const waktu = moment(p.tanggal).tz(TZ);
        return { ...p, waktu, hari: waktu.format("YYYY-MM-DD") };
    });
    const perHari = new Map<string, typeof jual>();
    jual.forEach((p) => perHari.set(p.hari, [...(perHari.get(p.hari) ?? []), p]));
    const jualTanggal = (m: moment.Moment) => perHari.get(m.format("YYYY-MM-DD")) ?? [];

    const jualHariIni = jualTanggal(sekarang);
    const jualBulanIni = jual.filter((p) => p.waktu.isSameOrAfter(awalBulan));
    // bulan lalu sampai tanggal & jam yang sama, agar perbandingannya adil
    const jualBulanLalu = jual.filter((p) => p.waktu.isBefore(awalBulan) && p.waktu.isSameOrBefore(sekarang.clone().subtract(1, "month")));
    const omzetHariIni = jumlah(jualHariIni);
    const omzetBulanIni = jumlah(jualBulanIni);
    const omzetBulanLalu = jumlah(jualBulanLalu);
    const tren = omzetBulanLalu > 0 ? ((omzetBulanIni - omzetBulanLalu) / omzetBulanLalu) * 100 : null;

    const batang = (hari: number) => Array.from({ length: hari }, (_, i) => {
        const tgl = sekarang.clone().subtract(hari - 1 - i, "day");
        const list = jualTanggal(tgl);
        const iniHari = i === hari - 1;
        const nama = NAMA_HARI[tgl.day()];
        return {
            kunci: tgl.format("YYYY-MM-DD"),
            label: hari > 12 ? tgl.format("DD/MM") : iniHari ? "Hari ini" : nama.slice(0, 3),
            judul: `${iniHari ? "Hari ini" : nama}, ${tgl.date()} ${NAMA_BULAN[tgl.month()].slice(0, 3)}`,
            total: jumlah(list),
            ket: `${list.length} transaksi`,
        };
    });

    const perMetode = Object.entries(METODE_LABEL).map(([kode, nama]) => {
        const list = jualBulanIni.filter((p) => String(p.metode) === kode);
        return { nama, nilai: jumlah(list), teks: rupiah(jumlah(list)), ket: `${list.length} transaksi` };
    });

    // bulan lalu (sebulan penuh) vs bulan ini, per minggu tanggal
    const awalBulanLalu = awalBulan.clone().subtract(1, "month");
    const jualBulanLaluPenuh = jual.filter((p) => p.waktu.isSameOrAfter(awalBulanLalu) && p.waktu.isBefore(awalBulan));
    const hariTerbanyak = Math.max(awalBulan.daysInMonth(), awalBulanLalu.daysInMonth());
    const perMinggu = [1, 8, 15, 22, 29].filter((dari) => dari <= hariTerbanyak).map((dari) => {
        const sampai = Math.min(dari + 6, hariTerbanyak);
        const total = (list: typeof jual) => jumlah(list.filter((p) => p.waktu.date() >= dari && p.waktu.date() <= sampai));
        return {
            label: dari === sampai ? String(dari) : `${dari}–${sampai}`,
            lalu: total(jualBulanLaluPenuh),
            ini: dari > sekarang.date() ? null : total(jualBulanIni),
            berjalan: sekarang.date() >= dari && sekarang.date() <= sampai,
        };
    });

    // ===== persediaan (item aktif, restock = stok ≤ stok minimal) =====
    const nilaiPersediaan = listItem.reduce((sum, item) => sum + Math.max(0, Number(item.stok) || 0) * (Number(item.hargaBeli) || 0), 0);
    const itemAktif = listItem.filter((item) => Number(item.status) === 1);
    const habis = itemAktif.filter((item) => Number(item.stok) <= 0).length;
    const menipis = itemAktif.filter((item) => Number(item.stok) > 0 && Number(item.stok) <= Number(item.stokMinimal)).length;
    const teksItem = (n: number) => `${n.toLocaleString("id-ID")} item`;

    const jam = sekarang.hour();
    const salam = jam < 11 ? "Selamat pagi" : jam < 15 ? "Selamat siang" : jam < 19 ? "Selamat sore" : "Selamat malam";
    const namaPendek = session?.nama?.split(" ").slice(0, 2).join(" ") ?? "";
    // isi mengikuti Pengaturan → Hak Akses; tanpa akses ke halamannya tidak dijadikan link
    const buka = (path: string) => (bolehBukaMenu(session?.role, path, hakAkses) ? path : undefined);

    const tindakan = [
        {
            judul: "Order Belanja", nilai: listOrder.length, ket: "menunggu diproses",
            icon: <ShoppingCart size={20} />, path: "/orderBelanja", tampil: bolehAksi(session?.role, "order.proses", hakAkses),
        },
        {
            judul: "Pre Order", nilai: listPo.reduce((sum, po) => sum + Number(po.pesananMenunggu || 0), 0), ket: `pesanan · ${listPo.length} PO buka`,
            icon: <ClipboardList size={20} />, path: "/preOrder", tampil: bolehAksi(session?.role, "preOrder.proses", hakAkses),
        },
        { judul: "Perlu Restock", nilai: listRestock.length, ket: "stok habis atau menipis", icon: <AlertTriangle size={20} />, path: "#stok", tampil: true },
        { judul: "Kedaluwarsa", nilai: listExpired.length, ket: "barang perlu dicek", icon: <CalendarX size={20} />, path: "#stok", tampil: true },
    ].filter((t) => t.tampil);

    // tanpa akses simpanan/pinjaman (bawaan Kasir) tempatnya diisi pembelian & persediaan
    const adaSimpanan = !!koperasi && boleh.simpanan;
    const adaPinjaman = !!koperasi && boleh.pinjaman;
    const pembelian = { judul: "Pembelian Bulan Ini", nilai: jumlah(listPembelian), ket: `${listPembelian.length} transaksi`, icon: <ShoppingBag size={20} /> };
    const persediaan = { judul: "Nilai Persediaan", nilai: nilaiPersediaan, ket: "stok × harga beli", icon: <Package size={20} /> };
    const pelanggan = new Set(jualBulanIni.map((p) => `${p.sumber}-${p.kdPelanggan}`)).size;
    const kotak = [
        { judul: "Hari Ini", nilai: rupiah(omzetHariIni), ket: `${jualHariIni.length} transaksi`, icon: <CalendarDays size={18} /> },
        { judul: "Rata-rata", nilai: rupiah(jualBulanIni.length > 0 ? omzetBulanIni / jualBulanIni.length : 0), ket: "per transaksi", icon: <Receipt size={18} /> },
        adaSimpanan
            ? { judul: "Pembelian", nilai: rupiah(pembelian.nilai), ket: pembelian.ket, icon: <ShoppingBag size={18} /> }
            : { judul: "Transaksi", nilai: jualBulanIni.length.toLocaleString("id-ID"), ket: "bulan ini", icon: <ShoppingCart size={18} /> },
        adaPinjaman
            ? { judul: "Persediaan", nilai: rupiah(persediaan.nilai), ket: persediaan.ket, icon: <Package size={18} /> }
            : { judul: "Pelanggan", nilai: pelanggan.toLocaleString("id-ID"), ket: "belanja bulan ini", icon: <Users size={18} /> },
    ];

    const daftarBarang = (judul: string, total: number, isi: ReactNode, teksKosong: string) => (
        <div className="min-w-0">
            <div className="mb-1 flex items-center justify-between gap-2 text-sm font-semibold">
                {judul}
                <span className="rounded-full bg-base-content/5 px-2.5 py-0.5 text-xs">{teksItem(total)}</span>
            </div>
            {total === 0 ? kosong(teksKosong) : <div className={cn("max-h-[236px] divide-y divide-base-300/60 overflow-y-auto pr-2", koperasi && boleh.prosesPinjaman && "xl:max-h-[450px]")}>{isi}</div>}
        </div>
    );
    const barisBarang = (kunci: string, nama: string, ket: string, nilai: string, ketNilai: string) => (
        <div key={kunci} className="flex items-center justify-between gap-3 py-2">
            <div className="min-w-0">
                <div className="break-words text-sm font-medium leading-snug">{nama}</div>
                <div className="break-all text-xs text-base-content/60">{ket}</div>
            </div>
            <div className="shrink-0 whitespace-nowrap text-right">
                <div className="text-sm font-semibold text-error">{nilai}</div>
                <div className="text-xs text-base-content/60">{ketNilai}</div>
            </div>
        </div>
    );
    const ketBarang = (barcode: string, rak: string) => [barcode, rak && `Rak ${rak}`].filter(Boolean).join(" · ");

    return (
        <main className="flex w-full grow justify-center p-4 sm:p-5">
            <div className="flex w-full min-w-0 max-w-[1440px] flex-col gap-4 sm:gap-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                        <h1 className="break-words text-lg font-semibold leading-tight tracking-tight sm:text-xl">{salam}{namaPendek && `, ${namaPendek}`}</h1>
                        <p className="mt-0.5 text-xs text-base-content/60 sm:text-sm">Pantau penjualan, stok, dan keuangan koperasi hari ini.</p>
                    </div>
                    <span className="flex shrink-0 items-center gap-2 rounded-full border border-base-300 bg-base-100 px-3.5 py-2 text-xs font-medium shadow-sm">
                        <CalendarDays size={16} className="text-primary" />
                        {NAMA_HARI[sekarang.day()]}, {sekarang.date()} {NAMA_BULAN[sekarang.month()]} {sekarang.year()}
                    </span>
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-12">
                    {/* KARTU UTAMA */}
                    <div className={cn(kartu, "flex flex-col p-5 lg:row-span-2 xl:col-span-4")}>
                        {judulKartu(<Wallet size={20} />, "Penjualan Bulan Ini", lihat(buka("/daftarPenjualan"), "Lihat"))}
                        <div className="break-words text-2xl font-bold leading-tight tracking-tight">{rupiah(omzetBulanIni)}</div>
                        <div className="mt-2 min-h-6"><Tren persen={tren} ket="dari bulan lalu (tanggal sama)" /></div>
                        <div className="mt-5 grid flex-1 grid-cols-2 gap-3">
                            {kotak.map((k) => (
                                <div key={k.judul} className="flex min-w-0 flex-col justify-between gap-3 rounded-2xl bg-base-content/[.04] p-3 sm:p-3.5 xl:p-3 2xl:p-3.5">
                                    <div className="flex items-center gap-2 text-xs font-medium leading-tight text-base-content/70">
                                        <span className="shrink-0 text-primary">{k.icon}</span>{k.judul}
                                    </div>
                                    <div>
                                        <div className="break-words text-sm font-semibold leading-tight tracking-tight">{k.nilai}</div>
                                        <div className="mt-1 text-xs text-base-content/60">{k.ket}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {adaSimpanan
                        ? <Suspense fallback={<Kerangka className="h-[150px] xl:col-span-4" />}><AngkaSimpanan koperasi={koperasi} boleh={boleh} /></Suspense>
                        : <KartuAngka {...pembelian} nilai={rupiah(pembelian.nilai)} path={buka("/daftarPembelian")} />}
                    {adaPinjaman
                        ? <Suspense fallback={<Kerangka className="h-[150px] xl:col-span-4" />}><AngkaPinjaman koperasi={koperasi} /></Suspense>
                        : <KartuAngka {...persediaan} nilai={rupiah(persediaan.nilai)} path={buka("/daftarItem")} />}

                    <GrafikBatang
                        judul="Grafik Penjualan" icon={<ChartColumn size={20} />} className="lg:col-span-2 xl:col-span-8"
                        periode={[{ id: "7", nama: "7 Hari", data: batang(7) }, { id: "30", nama: "30 Hari", data: batang(30) }]}
                        banding={{
                            data: perMinggu,
                            bulanLalu: { nama: NAMA_BULAN[awalBulanLalu.month()], ket: "sebulan penuh", total: jumlah(jualBulanLaluPenuh) },
                            bulanIni: { nama: NAMA_BULAN[sekarang.month()], ket: `s/d tgl ${sekarang.date()}`, total: omzetBulanIni },
                        }}
                    />

                    {/* TINDAKAN + BARANG PERLU DICEK */}
                    <div className={cn(kartu, "p-5 lg:col-span-2 xl:col-span-4")}>
                        {judulKartu(<ClipboardCheck size={20} />, "Perlu Tindakan")}
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-1">
                            {koperasi && boleh.prosesPinjaman && (
                                <Suspense fallback={[1, 2, 3].map((i) => <div key={i} className="skeleton h-14 rounded-2xl" />)}><TindakanPinjaman koperasi={koperasi} menu={boleh.menu} /></Suspense>
                            )}
                            {tindakan.map((t) => (
                                <BarisTindakan key={t.judul} judul={t.judul} nilai={t.nilai.toLocaleString("id-ID")} ket={t.ket} icon={t.icon} path={t.path} aktif={t.nilai > 0} />
                            ))}
                            {koperasi && boleh.kirimBon && (
                                <Suspense fallback={<div className="skeleton h-14 rounded-2xl" />}><TindakanBon koperasi={koperasi} /></Suspense>
                            )}
                        </div>
                    </div>

                    <div id="stok" className={cn(kartu, "scroll-mt-20 p-5 lg:col-span-2 xl:col-span-8")}>
                        {judulKartu(<AlertTriangle size={20} />, "Barang Perlu Dicek")}
                        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                            {daftarBarang("Perlu Restock", listRestock.length,
                                listRestock.map((item, i) => barisBarang(`${i}`, item.nama, ketBarang(item.barcode, item.rak), `Sisa ${item.jumlah}`, `min ${item.stok_minimal}`)),
                                "Semua stok aman")}
                            {daftarBarang("Kedaluwarsa", listExpired.length,
                                listExpired.map((item, i) => barisBarang(`${i}`, item.nama, ketBarang(item.barcode, item.rak), moment(item.expiredDate).format("DD/MM/YYYY"), `beli ${item.jumlah}`)),
                                "Tidak ada barang kedaluwarsa")}
                        </div>
                    </div>

                    {/* PINJAMAN & POTONGAN GAJI */}
                    {koperasi && (boleh.pinjaman || boleh.potongan) && (
                        <Suspense fallback={<Kerangka className="h-[360px] lg:col-span-2 xl:col-span-12" />}>
                            <GrafikKoperasi koperasi={koperasi} boleh={boleh} />
                        </Suspense>
                    )}

                    {/* ANALISIS PENJUALAN & STOK */}
                    <div className={cn(kartu, "flex flex-col p-5 xl:col-span-4")}>
                        {judulKartu(<Receipt size={20} />, "Cara Bayar Bulan Ini")}
                        <Donat data={perMetode} tengah={ringkas(omzetBulanIni)} ketTengah={`${jualBulanIni.length} transaksi`} />
                    </div>
                    <div className={cn(kartu, "flex flex-col p-5 xl:col-span-4")}>
                        {judulKartu(<Flame size={20} />, "Barang Terlaris",
                            <span className="shrink-0 rounded-full bg-base-content/5 px-3 py-1.5 text-xs font-semibold">Tahun {sekarang.year()}</span>
                        )}
                        {listPopuler.length === 0 ? kosong("Belum ada data") : (
                            <BatangDatar data={listPopuler.map((item) => ({ nama: item.nama, nilai: Number(item.total) || 0, teks: `${Number(item.total || 0).toLocaleString("id-ID")} terjual` }))} />
                        )}
                    </div>
                    <div className={cn(kartu, "flex flex-col p-5 lg:col-span-2 xl:col-span-4")}>
                        {judulKartu(<Package size={20} />, "Kondisi Stok", lihat(buka("/daftarItem"), "Lihat"))}
                        <Donat
                            tengah={itemAktif.length.toLocaleString("id-ID")} ketTengah="item aktif"
                            data={[
                                { nama: "Aman", nilai: itemAktif.length - habis - menipis, teks: teksItem(itemAktif.length - habis - menipis) },
                                { nama: "Menipis", nilai: menipis, teks: teksItem(menipis) },
                                { nama: "Habis", nilai: habis, teks: teksItem(habis), merah: true },
                            ]}
                        />
                    </div>
                </div>
            </div>
        </main>
    );
}
