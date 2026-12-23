import { kalauGagal } from "@/src/lib/apiClient";
import { cn } from "@/src/lib/cn"
import { DashboardService } from "@/src/features/dashboard/dashboard.service";
import { PenjualanService } from "@/src/features/penjualan/penjualan.service";
import { PembelianService } from "@/src/features/pembelian/pembelian.service";
import { MenuService } from "@/src/features/menu/menu.service";
import { getSession } from "@/src/lib/session";
import { bolehAksi } from "@/src/lib/roleAccess";
import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";
import {
    AlertTriangle, ArrowRight, BarChart3, CalendarX, ClipboardList, Flame, Handshake, LayoutDashboard,
    Package, PackageOpen, Receipt, ShoppingBag, ShoppingCart, ToolCase, TrendingDown, TrendingUp, Users, Wallet
} from "lucide-react";
import moment from "moment-timezone";
import Link from "next/link";
import type { ReactNode } from "react";

const TZ = "Asia/Jakarta";
const NAMA_HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const METODE_LABEL: Record<string, string> = { "1": "Tunai", "2": "Kredit", "3": "QRIS / E-Wallet" };

const rupiah = (n: number) => `Rp ${Math.round(n).toLocaleString("id-ID")}`;
// angka ringkas untuk label grafik: 1,2 jt / 850 rb
const ringkas = (n: number) => {
    if (n >= 1_000_000) return `${(n / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt`;
    if (n >= 1_000) return `${Math.round(n / 1_000).toLocaleString("id-ID")} rb`;
    return n.toLocaleString("id-ID");
};

export default async function DashboardPage() {
    const sekarang = moment().tz(TZ);
    const hariIni = sekarang.format("YYYY-MM-DD");
    const kemarin = sekarang.clone().subtract(1, "day").format("YYYY-MM-DD");
    const awalBulan = sekarang.clone().startOf("month");
    const awal7Hari = sekarang.clone().subtract(6, "day").startOf("day");
    // penjualan diambil sekali: dari yang lebih awal antara awal bulan & 7 hari terakhir
    const tglDariPenjualan = moment.min(awalBulan, awal7Hari).format("YYYY-MM-DD");

    const [
        session,
        totalAnggota,
        totalSupplier,
        totalItem,
        populerItems,
        restockItems,
        expiredItems,
        penjualan,
        pembelianBulanIni,
        orderMenunggu,
        preOrderBerlangsung,
        daftarItem,
    ] = await Promise.all([
        getSession(),
        DashboardService.getTotalAnggota(),
        DashboardService.getTotalSupllier(),
        DashboardService.getTotalItem(),
        DashboardService.getPopulerItem(), // Asumsi: kembalikan array/object data
        DashboardService.getRestockItem(),
        DashboardService.getExpiredItem(),
        // data tambahan: kalau salah satu gagal, dashboard tetap tampil
        PenjualanService.getDaftarPenjualan(tglDariPenjualan, hariIni).catch(kalauGagal([])),
        PembelianService.getDaftarPembelian(awalBulan.format("YYYY-MM-DD"), hariIni).catch(kalauGagal([])),
        PenjualanService.getDaftarOrder("menunggu").catch(kalauGagal([])),
        PenjualanService.getDaftarPreOrder(true).catch(kalauGagal([])),
        MenuService.getDaftarItems().catch(kalauGagal([])),
    ]);

    const listPopuler = (Array.isArray(populerItems) ? populerItems : [populerItems]).filter(Boolean);
    const listRestock = (Array.isArray(restockItems) ? restockItems : [restockItems]).filter(Boolean);
    const listExpired = (Array.isArray(expiredItems) ? expiredItems : [expiredItems]).filter(Boolean);
    const maksPopuler = Math.max(1, ...listPopuler.map((item) => Number(item.total) || 0));

    // ===== ringkasan penjualan =====
    const listPenjualan = Array.isArray(penjualan) ? penjualan : [];
    const tglJual = (tanggal: string) => moment(tanggal).tz(TZ).format("YYYY-MM-DD");
    const jualHariIni = listPenjualan.filter((p) => tglJual(p.tanggal) === hariIni);
    const jualKemarin = listPenjualan.filter((p) => tglJual(p.tanggal) === kemarin);
    const jualBulanIni = listPenjualan.filter((p) => moment(p.tanggal).tz(TZ).isSameOrAfter(awalBulan));
    const jumlah = (list: { total: number }[]) => list.reduce((sum, p) => sum + Number(p.total || 0), 0);

    const omzetHariIni = jumlah(jualHariIni);
    const omzetKemarin = jumlah(jualKemarin);
    const omzetBulanIni = jumlah(jualBulanIni);
    const rataRata = jualBulanIni.length > 0 ? omzetBulanIni / jualBulanIni.length : 0;
    const selisihPersen = omzetKemarin > 0 ? ((omzetHariIni - omzetKemarin) / omzetKemarin) * 100 : null;

    const listPembelian = Array.isArray(pembelianBulanIni) ? pembelianBulanIni : [];
    const totalPembelian = jumlah(listPembelian);

    // grafik 7 hari terakhir
    const grafik = Array.from({ length: 7 }, (_, i) => {
        const tgl = awal7Hari.clone().add(i, "day");
        const kunci = tgl.format("YYYY-MM-DD");
        const list = listPenjualan.filter((p) => tglJual(p.tanggal) === kunci);
        return {
            kunci,
            hari: kunci === hariIni ? "Hari ini" : NAMA_HARI[tgl.day()],
            tanggal: tgl.format("DD/MM"),
            total: jumlah(list),
            transaksi: list.length,
        };
    });
    const maksGrafik = Math.max(1, ...grafik.map((g) => g.total));

    // metode pembayaran bulan ini
    const perMetode = Object.entries(METODE_LABEL).map(([kode, label]) => {
        const list = jualBulanIni.filter((p) => String(p.metode) === kode);
        return { label, total: jumlah(list), transaksi: list.length };
    });

    const transaksiTerbaru = [...listPenjualan]
        .sort((a, b) => moment(b.tanggal).valueOf() - moment(a.tanggal).valueOf())
        .slice(0, 5);

    // ===== persediaan =====
    const listItem = Array.isArray(daftarItem) ? daftarItem : [];
    const nilaiPersediaan = listItem.reduce((sum, item) => sum + Math.max(0, Number(item.stok) || 0) * (Number(item.hargaBeli) || 0), 0);
    const stokHabis = listItem.filter((item) => Number(item.stok) <= 0).length;

    // ===== perlu tindakan =====
    const listOrder = Array.isArray(orderMenunggu) ? orderMenunggu : [];
    const listPo = Array.isArray(preOrderBerlangsung) ? preOrderBerlangsung : [];
    const pesananPoMenunggu = listPo.reduce((sum, po) => sum + Number(po.pesananMenunggu || 0), 0);

    const jam = sekarang.hour();
    const salam = jam < 11 ? "Selamat pagi" : jam < 15 ? "Selamat siang" : jam < 19 ? "Selamat sore" : "Selamat malam";
    const namaPendek = session?.nama?.split(" ").slice(0, 2).join(" ") ?? "";
    // tindakan order/pre order sesuai izin (Pengaturan → Hak Akses)
    const hakAkses = await PengaturanService.getHakAkses();
    const bolehOrder = bolehAksi(session?.role, "order.proses", hakAkses);
    const bolehPreOrder = bolehAksi(session?.role, "preOrder.proses", hakAkses);

    const tindakan = [
        {
            id: "order", judul: "Order Belanja", nilai: listOrder.length, ket: "menunggu diproses",
            icon: <ShoppingCart size={20} />, path: "/orderBelanja", tampil: bolehOrder,
        },
        {
            id: "po", judul: "Pre Order", nilai: pesananPoMenunggu, ket: `pesanan · ${listPo.length} PO berlangsung`,
            icon: <ClipboardList size={20} />, path: "/preOrder", tampil: bolehPreOrder,
        },
        {
            id: "restock", judul: "Perlu Restock", nilai: listRestock.length, ket: "item di bawah stok minimal",
            icon: <AlertTriangle size={20} />, path: "/daftarItem", tampil: true,
        },
        {
            id: "expired", judul: "Kedaluwarsa", nilai: listExpired.length, ket: "item perlu dicek",
            icon: <CalendarX size={20} />, path: "/daftarItem", tampil: true,
        },
    ].filter((t) => t.tampil);

    const statsData = [
        { id: "anggota", title: "Anggota", value: totalAnggota.total, icon: <Users size={18} />, path: "/daftarPelanggan" },
        { id: "supplier", title: "Supplier", value: totalSupplier.total, icon: <Handshake size={18} />, path: "/daftarSupplier" },
        { id: "item", title: "Item", value: totalItem.total, icon: <ToolCase size={18} />, path: "/daftarItem" },
    ];

    const kpi = [
        {
            id: "hari", judul: "Penjualan Hari Ini", nilai: rupiah(omzetHariIni), icon: <Wallet size={20} />,
            ket: `${jualHariIni.length} transaksi`,
            tren: selisihPersen,
        },
        {
            id: "bulan", judul: "Penjualan Bulan Ini", nilai: rupiah(omzetBulanIni), icon: <BarChart3 size={20} />,
            ket: `${jualBulanIni.length} transaksi · rata-rata ${rupiah(rataRata)}`,
            tren: null,
        },
        {
            id: "beli", judul: "Pembelian Bulan Ini", nilai: rupiah(totalPembelian), icon: <ShoppingBag size={20} />,
            ket: `${listPembelian.length} transaksi pembelian`,
            tren: null,
        },
        {
            id: "stok", judul: "Nilai Persediaan", nilai: rupiah(nilaiPersediaan), icon: <Package size={20} />,
            ket: `${stokHabis} item stok habis`,
            tren: null,
        },
    ];

    // min-w-0: kartu tidak ikut melebar mengikuti isi (tabel cukup di-scroll di dalam kartu, HP tidak scroll ke samping)
    const kartu = "min-w-0 rounded-2xl border border-base-300 bg-base-100 shadow-sm";
    const ikonBiru = "flex shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-primary to-blue-400 text-primary-content shadow-md shadow-primary/25";
    const judulKartu = (ikon: ReactNode, teks: string, kanan?: ReactNode) => (
        <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">{ikon}</span>
                <h2 className="truncate text-base font-bold">{teks}</h2>
            </div>
            {kanan}
        </div>
    );
    const kosong = (teks: string, colSpan?: number) => colSpan ? (
        <tr>
            <td colSpan={colSpan} className="py-8 text-center text-sm text-base-content/50">{teks}</td>
        </tr>
    ) : (
        <div className="py-8 text-center text-sm text-base-content/50">{teks}</div>
    );

    return (
        <main className={cn(
            // overflow-x-clip: tooltip grafik di batang paling tepi tidak membuat halaman bisa digeser ke samping
            "p-5 w-full flex justify-center overflow-x-clip"
        )}>
            <div className={cn(
                "w-full max-w-[1440px] min-w-0 flex flex-col gap-4"
            )}>
                {/* SAPAAN + DATA MASTER */}
                <div className={cn(kartu, "overflow-hidden")}>
                    <div className="h-1.5 bg-linear-to-r from-primary to-blue-400" />
                    <div className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex min-w-0 items-center gap-4">
                            <span className={cn(ikonBiru, "h-12 w-12")}>
                                <LayoutDashboard size={24} />
                            </span>
                            <div className="min-w-0">
                                {/* tidak dipotong: di HP nama boleh turun ke baris berikutnya */}
                                <h1 className="break-words text-xl font-bold leading-snug">{salam}{namaPendek && `, ${namaPendek}`}</h1>
                                <p className="text-sm text-base-content/60">
                                    {NAMA_HARI[sekarang.day()]}, {sekarang.format("DD/MM/YYYY")} · Ringkasan koperasi hari ini
                                </p>
                            </div>
                        </div>
                        <div className="grid grid-cols-3 gap-2 lg:w-[380px] lg:shrink-0">
                            {statsData.map((item) => (
                                <Link
                                    key={item.id}
                                    href={item.path}
                                    className="group min-w-0 rounded-xl bg-base-200 px-3 py-2.5 transition-colors hover:bg-primary/10"
                                >
                                    <div className="flex items-center gap-1.5 text-xs text-base-content/60 group-hover:text-primary">
                                        <span className="shrink-0">{item.icon}</span>
                                        <span className="truncate">{item.title}</span>
                                    </div>
                                    <div className="mt-1 truncate text-xl font-black tracking-tight">
                                        {Number(item.value ?? 0).toLocaleString("id-ID")}
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>
                </div>

                {/* PERLU TINDAKAN */}
                <div className={cn("grid grid-cols-1 gap-3 sm:grid-cols-2", tindakan.length > 2 && "lg:grid-cols-4")}>
                    {tindakan.map((t) => (
                        <Link
                            key={t.id}
                            href={t.path}
                            className={cn(
                                kartu,
                                "group flex items-center gap-3 p-4 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md",
                                t.nilai > 0 && "border-primary/30"
                            )}
                        >
                            <span className={cn(
                                "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
                                t.nilai > 0 ? "bg-linear-to-br from-primary to-blue-400 text-primary-content shadow-md shadow-primary/25" : "bg-base-200 text-base-content/50"
                            )}>
                                {t.icon}
                            </span>
                            <div className="min-w-0 flex-1">
                                <div className="truncate text-xs font-semibold text-base-content/60">{t.judul}</div>
                                <div className="flex items-baseline gap-1.5">
                                    <span className="text-2xl font-black tracking-tight">{t.nilai.toLocaleString("id-ID")}</span>
                                    <span className="truncate text-xs text-base-content/50">{t.ket}</span>
                                </div>
                            </div>
                            <ArrowRight size={18} className="shrink-0 text-base-content/30 transition-transform group-hover:translate-x-1 group-hover:text-primary" />
                        </Link>
                    ))}
                </div>

                {/* KPI KEUANGAN */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {kpi.map((k) => (
                        <div key={k.id} className={cn(kartu, "flex flex-col gap-3 p-4")}>
                            <div className="flex items-center justify-between gap-2">
                                <span className="truncate text-sm font-semibold text-base-content/70">{k.judul}</span>
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">{k.icon}</span>
                            </div>
                            <div className="break-words text-2xl font-black leading-tight tracking-tight">{k.nilai}</div>
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-base-content/60">
                                {k.tren !== null && (
                                    <span className="flex items-center gap-1 rounded-full bg-base-200 px-2 py-0.5 font-semibold text-base-content/80">
                                        {k.tren >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                                        {k.tren >= 0 ? "+" : ""}{k.tren.toLocaleString("id-ID", { maximumFractionDigits: 1 })}% vs kemarin
                                    </span>
                                )}
                                <span className="truncate">{k.ket}</span>
                            </div>
                        </div>
                    ))}
                </div>

                {/* RESTOCK + KEDALUWARSA */}
                <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                    <div className={cn(kartu, "p-5")}>
                        {judulKartu(<AlertTriangle size={18} />, "Perlu Restock",
                            <span className="shrink-0 rounded-full bg-base-200 px-2.5 py-0.5 text-xs font-semibold">{listRestock.length} item</span>
                        )}
                        <div className="overflow-x-auto max-h-[260px] overflow-y-auto rounded-xl border border-base-200">
                            <table className="table table-sm w-full table-pin-rows">
                                <thead>
                                    <tr className="bg-base-200 text-[11px] uppercase tracking-wide text-base-content/60">
                                        <th className="bg-base-200">Nama Barang</th>
                                        <th className="bg-base-200 text-center whitespace-nowrap">Min</th>
                                        <th className="bg-base-200 text-center whitespace-nowrap">Stok</th>
                                        <th className="bg-base-200 text-center whitespace-nowrap">Rak</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {listRestock.length > 0 ? (
                                        listRestock.map((item, idx) => (
                                            <tr key={idx} className="border-base-200 hover:bg-primary/5">
                                                <td className="min-w-[160px]">
                                                    <div className="font-medium">{item.nama}</div>
                                                    <div className="font-mono text-xs text-base-content/40">{item.barcode}</div>
                                                </td>
                                                <td className="text-center">{item.stok_minimal}</td>
                                                <td className="text-center font-bold text-error">{item.jumlah}</td>
                                                <td className="text-center">{item.rak}</td>
                                            </tr>
                                        ))
                                    ) : kosong("Semua stok aman", 4)}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div className={cn(kartu, "p-5")}>
                        {judulKartu(<CalendarX size={18} />, "Barang Kedaluwarsa",
                            <span className="shrink-0 rounded-full bg-base-200 px-2.5 py-0.5 text-xs font-semibold">{listExpired.length} item</span>
                        )}
                        <div className="overflow-x-auto max-h-[260px] overflow-y-auto rounded-xl border border-base-200">
                            <table className="table table-sm w-full table-pin-rows">
                                <thead>
                                    <tr className="bg-base-200 text-[11px] uppercase tracking-wide text-base-content/60">
                                        <th className="bg-base-200">Nama Barang</th>
                                        <th className="bg-base-200 text-center whitespace-nowrap">Jumlah</th>
                                        <th className="bg-base-200 text-center whitespace-nowrap">Rak</th>
                                        <th className="bg-base-200 text-center whitespace-nowrap">Kedaluwarsa</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {listExpired.length > 0 ? (
                                        listExpired.map((item, idx) => (
                                            <tr key={idx} className="border-base-200 hover:bg-primary/5">
                                                <td className="min-w-[160px]">
                                                    <div className="font-medium">{item.nama}</div>
                                                    <div className="font-mono text-xs text-base-content/40">{item.barcode}</div>
                                                </td>
                                                <td className="text-center">{item.jumlah}</td>
                                                <td className="text-center">{item.rak}</td>
                                                <td className="text-center font-bold text-error whitespace-nowrap">{moment(item.expiredDate).format("YYYY-MM-DD")}</td>
                                            </tr>
                                        ))
                                    ) : kosong("Tidak ada barang kedaluwarsa", 4)}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                {/* GRAFIK + METODE */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                    <div className={cn(kartu, "p-5 lg:col-span-2")}>
                        {judulKartu(<BarChart3 size={18} />, "Penjualan 7 Hari Terakhir",
                            <span className="shrink-0 text-xs text-base-content/50">{rupiah(jumlah(grafik))}</span>
                        )}
                        <div className="flex h-52 items-end gap-2 border-b border-base-300 sm:gap-3">
                            {grafik.map((g) => {
                                const tinggi = g.total > 0 ? Math.max(4, (g.total / maksGrafik) * 100) : 0;
                                const tampilLabel = g.kunci === hariIni || g.total === maksGrafik;
                                return (
                                    <div
                                        key={g.kunci}
                                        className="tooltip tooltip-top flex h-full min-w-0 flex-1 flex-col items-center justify-end"
                                        data-tip={`${g.tanggal} · ${rupiah(g.total)} · ${g.transaksi} transaksi`}
                                    >
                                        {tampilLabel && g.total > 0 && (
                                            <span className="mb-1 truncate text-[11px] font-semibold text-base-content/70">{ringkas(g.total)}</span>
                                        )}
                                        <div
                                            className={cn(
                                                "w-full max-w-12 rounded-t-[4px] transition-opacity hover:opacity-80",
                                                g.kunci === hariIni ? "bg-primary" : "bg-primary/45"
                                            )}
                                            style={{ height: `${tinggi}%` }}
                                        />
                                    </div>
                                );
                            })}
                        </div>
                        <div className="mt-2 flex gap-2 sm:gap-3">
                            {grafik.map((g) => (
                                <div key={g.kunci} className="min-w-0 flex-1 text-center">
                                    <div className={cn("truncate text-[11px] font-semibold", g.kunci === hariIni ? "text-primary" : "text-base-content/70")}>{g.hari}</div>
                                    <div className="truncate text-[10px] text-base-content/40">{g.tanggal}</div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className={cn(kartu, "p-5")}>
                        {judulKartu(<Receipt size={18} />, "Metode Bayar Bulan Ini")}
                        <div className="flex flex-col gap-4">
                            {perMetode.map((m) => {
                                const persen = omzetBulanIni > 0 ? (m.total / omzetBulanIni) * 100 : 0;
                                return (
                                    <div key={m.label} className="flex flex-col gap-1.5">
                                        <div className="flex items-baseline justify-between gap-2 text-sm">
                                            <span className="truncate font-medium text-base-content/80">{m.label}</span>
                                            <span className="shrink-0 font-bold">{rupiah(m.total)}</span>
                                        </div>
                                        <div className="h-2 w-full overflow-hidden rounded-full bg-base-200">
                                            <div className="h-full rounded-full bg-primary" style={{ width: `${persen}%` }} />
                                        </div>
                                        <div className="text-xs text-base-content/50">
                                            {m.transaksi} transaksi · {persen.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* TRANSAKSI TERBARU + POPULER */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                    <div className={cn(kartu, "p-5 lg:col-span-2")}>
                        {judulKartu(<PackageOpen size={18} />, "Transaksi Terbaru",
                            <Link href="/daftarPenjualan" className="flex shrink-0 items-center gap-1 text-xs font-semibold text-primary hover:underline">
                                Lihat semua <ArrowRight size={14} />
                            </Link>
                        )}
                        {transaksiTerbaru.length === 0 ? kosong("Belum ada transaksi") : (
                            <div className="flex flex-col divide-y divide-base-200">
                                {transaksiTerbaru.map((p) => (
                                    <div key={p.idTransaksi} className="flex items-center gap-3 py-2.5">
                                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-base-200 text-sm font-bold text-base-content/70">
                                            {String(p.namaPelanggan ?? "?").charAt(0).toUpperCase()}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <div className="truncate text-sm font-medium">{p.namaPelanggan}</div>
                                            <div className="truncate text-xs text-base-content/50">
                                                {p.idTransaksi} · {moment(p.tanggal).tz(TZ).format("DD/MM HH:mm")} · {METODE_LABEL[String(p.metode)] ?? "-"}
                                            </div>
                                        </div>
                                        <span className="shrink-0 text-sm font-bold">{rupiah(Number(p.total || 0))}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className={cn(kartu, "p-5")}>
                        {judulKartu(<Flame size={18} />, "Item Terpopuler")}
                        <div className="flex flex-col gap-4">
                            {listPopuler.length > 0 ? (
                                listPopuler.map((item, idx) => (
                                    <div key={idx} className="flex flex-col gap-1.5">
                                        <div className="flex items-baseline justify-between gap-2 text-sm">
                                            <span className="min-w-0 truncate font-medium text-base-content/80">
                                                <span className="mr-1.5 text-base-content/40">{idx + 1}.</span>{item.nama}
                                            </span>
                                            <span className="shrink-0 text-xs font-bold">{item.total} terjual</span>
                                        </div>
                                        <div className="w-full bg-base-200 h-2 rounded-full overflow-hidden">
                                            <div
                                                className="bg-primary h-full rounded-full"
                                                style={{ width: `${(Number(item.total) / maksPopuler) * 100}%` }}
                                            />
                                        </div>
                                    </div>
                                ))
                            ) : kosong("No data available")}
                        </div>
                    </div>
                </div>

            </div>
        </main>
    )
}
