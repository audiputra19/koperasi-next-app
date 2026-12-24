import { kalauGagal } from "@/src/lib/apiClient";
import { MenuService } from "@/src/features/menu/menu.service";
import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";
import { bulanPertamaAngsuran } from "@/src/features/pinjaman/simulasi";
import { SimpananService } from "@/src/features/simpanan/simpanan.service";
import { getSession } from "@/src/lib/session";
import { bolehAksi } from "@/src/lib/roleAccess";
import { BulanSimpananRutin } from "@/src/types/simpanan";
import moment from "moment-timezone";
import SimpananClient from "./SimpananClient";

interface PageProps {
    searchParams: Promise<{ tab?: string; bulan?: string; dari?: string; sampai?: string }>;
}

// simpanan semua anggota: saldo per anggota & riwayat setor/tarik. Input/ubah/hapus = izin simpanan.kelola.
export default async function SimpananPage({ searchParams }: PageProps) {
    const params = await searchParams;
    const tab = params.tab === "riwayat" || params.tab === "rutin" ? params.tab : "saldo";
    const formatTanggal = /^\d{4}-\d{2}-\d{2}$/;
    const hariIni = moment().tz("Asia/Jakarta");
    const tglDari = formatTanggal.test(params.dari ?? "") ? String(params.dari) : hariIni.clone().startOf("month").format("YYYY-MM-DD");
    const tglSampai = formatTanggal.test(params.sampai ?? "") ? String(params.sampai) : hariIni.format("YYYY-MM-DD");

    // setoran rutin: bawaan = bulan potongan berjalan (tgl 21 ke atas = bulan depan)
    const bulan = /^\d{4}-(0[1-9]|1[0-2])$/.test(params.bulan ?? "") ? String(params.bulan) : bulanPertamaAngsuran(hariIni.toDate()).format("YYYY-MM");

    const [session, hakAkses, pengaturan] = await Promise.all([
        getSession(),
        PengaturanService.getHakAkses(),
        PengaturanService.getPengaturan(),
    ]);
    const rutinKosong: BulanSimpananRutin = { bulan, data: [], aktif: [] };
    const bolehKelola = bolehAksi(session?.role, "simpanan.kelola", hakAkses);

    const [saldo, riwayat, rutin, pelanggan] = await Promise.all([
        SimpananService.getSaldoSimpanan().catch(kalauGagal([])),
        tab === "riwayat" ? SimpananService.getDaftarSimpanan({ tglDari, tglSampai }).catch(kalauGagal([])) : Promise.resolve([]),
        // dipakai juga formulir input (anggota yang sudah rutin tidak ditambahkan lagi)
        tab === "rutin" || bolehKelola ? SimpananService.getSimpananRutin(bulan).catch(kalauGagal(rutinKosong)) : Promise.resolve(rutinKosong),
        // daftar anggota untuk form input (hanya yang boleh mengelola)
        bolehKelola ? MenuService.getDaftarPelanggan().catch(kalauGagal([])) : Promise.resolve([]),
    ]);

    return (
        <main className="p-5 w-full flex justify-center">
            <SimpananClient
                tab={tab}
                saldo={saldo}
                riwayat={riwayat}
                rutin={rutin}
                pelanggan={pelanggan}
                tglDari={tglDari}
                tglSampai={tglSampai}
                wajibBulanan={Number(pengaturan.data.simpananWajibBulanan) || 0}
            />
        </main>
    );
}
