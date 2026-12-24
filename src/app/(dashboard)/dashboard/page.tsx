import { kalauGagal } from "@/src/lib/apiClient";
import { BonKoperasiService } from "@/src/features/bonKoperasi/bonKoperasi.service";
import { DashboardService } from "@/src/features/dashboard/dashboard.service";
import { hitungRekapTagihan } from "@/src/features/laporan/rekapTagihan";
import { PenjualanService } from "@/src/features/penjualan/penjualan.service";
import { PembelianService } from "@/src/features/pembelian/pembelian.service";
import { MenuService } from "@/src/features/menu/menu.service";
import { PinjamanService } from "@/src/features/pinjaman/pinjaman.service";
import { SimpananService } from "@/src/features/simpanan/simpanan.service";
import { getSession } from "@/src/lib/session";
import { bolehAksi, bolehBukaMenu } from "@/src/lib/roleAccess";
import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";
import moment from "moment-timezone";
import DashboardView from "./DashboardView";
import { BolehKoperasi, DataKoperasi } from "./SeksiKoperasi";

const TZ = "Asia/Jakarta";
const daftar = <T,>(isi: T | T[]): T[] => (Array.isArray(isi) ? isi : [isi]).filter(Boolean);

// simpanan, pinjaman & potongan gaji bulan ini; hanya mengambil yang boleh dilihat
async function ambilKoperasi(bulan: string, boleh: BolehKoperasi): Promise<DataKoperasi> {
    const bonPromise = boleh.kirimBon ? BonKoperasiService.getBonPayroll(bulan).catch(kalauGagal(null)) : null;
    if (boleh.potongan) {
        const pengaturan = await PengaturanService.getPengaturan();
        // rekap sudah mengambil pinjaman & saldo semua anggota
        const [rekap, bon] = await Promise.all([hitungRekapTagihan(bulan, pengaturan.data), bonPromise]);
        return {
            pinjaman: rekap.gagal.includes("pinjaman") ? null : rekap.pinjaman,
            saldo: rekap.gagal.includes("simpanan") ? null : rekap.saldo,
            rekap: rekap.data, bon,
            // pengaturan gagal dibaca = simpanan wajib jadi 0
            gagal: pengaturan.terakhirDiubah ? rekap.gagal : ["pengaturan", ...rekap.gagal],
        };
    }
    const [pinjaman, saldo, bon] = await Promise.all([
        boleh.pinjaman ? PinjamanService.getDaftarPinjaman({}).catch(kalauGagal(null)) : null,
        boleh.simpanan ? SimpananService.getSaldoSimpanan().catch(kalauGagal(null)) : null,
        bonPromise,
    ]);
    return { pinjaman, saldo, rekap: null, bon, gagal: [] };
}

export default async function DashboardPage() {
    const sekarang = moment().tz(TZ);
    const hariIni = sekarang.format("YYYY-MM-DD");
    const awalBulan = sekarang.clone().startOf("month");
    // penjualan diambil sekali sejak awal bulan lalu: perbandingan bulan lalu & grafik 30 hari
    const tglDariPenjualan = awalBulan.clone().subtract(1, "month").format("YYYY-MM-DD");

    const [session, hakAkses] = await Promise.all([getSession(), PengaturanService.getHakAkses()]);
    const aksi = (id: string) => bolehAksi(session?.role, id, hakAkses);
    const boleh: BolehKoperasi = {
        prosesPinjaman: aksi("pinjaman.proses"),
        // semua pinjaman: sama dengan syarat Laporan Pinjaman semua anggota
        pinjaman: aksi("pinjaman.proses") || (aksi("laporan.pinjaman") && aksi("laporan.semuaPelanggan")),
        simpanan: bolehBukaMenu(session?.role, "/simpanan", hakAkses),
        potongan: aksi("laporan.rekapTagihan"),
        kirimBon: aksi("bon.kirim"),
        menu: ["/kasbon", "/kreditBarang", "/sukarela", "/simpanan", "/bonKoperasi", "/laporan"].filter((m) => bolehBukaMenu(session?.role, m, hakAkses)),
    };
    // tidak ditunggu: bagian toko tampil dulu, bagian koperasi menyusul
    const koperasi = boleh.pinjaman || boleh.simpanan || boleh.potongan || boleh.kirimBon
        ? ambilKoperasi(sekarang.format("YYYY-MM"), boleh)
        : null;
    koperasi?.catch(() => {}); // error tetap diterima komponen yang menunggu, ini hanya mencegah unhandled rejection

    const [
        populerItems, restockItems, expiredItems,
        penjualan, pembelianBulanIni, orderMenunggu, preOrderBerlangsung, daftarItem,
    ] = await Promise.all([
        // kalau salah satu gagal, dashboard tetap tampil
        DashboardService.getPopulerItem().catch(kalauGagal([])),
        DashboardService.getRestockItem().catch(kalauGagal([])),
        DashboardService.getExpiredItem().catch(kalauGagal([])),
        PenjualanService.getDaftarPenjualan(tglDariPenjualan, hariIni).catch(kalauGagal([])),
        PembelianService.getDaftarPembelian(awalBulan.format("YYYY-MM-DD"), hariIni).catch(kalauGagal([])),
        PenjualanService.getDaftarOrder("menunggu").catch(kalauGagal([])),
        PenjualanService.getDaftarPreOrder(true).catch(kalauGagal([])),
        MenuService.getDaftarItems().catch(kalauGagal([])),
    ]);

    return (
        <DashboardView
            session={session}
            hakAkses={hakAkses}
            listPopuler={daftar(populerItems).flat()}
            // stok minimal 0 = barang yang tidak perlu distok ulang
            listRestock={daftar(restockItems).flat().filter((item) => Number(item.stok_minimal) > 0)}
            listExpired={daftar(expiredItems).flat()}
            listPenjualan={Array.isArray(penjualan) ? penjualan : []}
            listPembelian={Array.isArray(pembelianBulanIni) ? pembelianBulanIni : []}
            listOrder={Array.isArray(orderMenunggu) ? orderMenunggu : []}
            listPo={Array.isArray(preOrderBerlangsung) ? preOrderBerlangsung : []}
            listItem={Array.isArray(daftarItem) ? daftarItem : []}
            koperasi={koperasi}
            boleh={boleh}
        />
    );
}
