import moment from "moment-timezone";
import { LaporanService } from "@/src/features/laporan/laporan.service";
import { PenjualanService } from "@/src/features/penjualan/penjualan.service";
import LaporanPenjualanRugiLabaClient from "./LaporanPenjualanRugiLabaClient";
import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";
import { getSession } from "@/src/lib/session";
import { bolehAksi } from "@/src/lib/roleAccess";
import { redirect } from "next/navigation";

interface PageProps {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function LaporanPenjualanRugiLaba({ searchParams }: PageProps) {
    // identitas koperasi untuk kop laporan (diambil bersamaan dengan data laporan)
    const pengaturanPromise = PengaturanService.getPengaturan();
    const params = await searchParams;

    // izin laporan (Pengaturan → Hak Akses)
    const [session, hakAkses] = await Promise.all([getSession(), PengaturanService.getHakAkses()]);
    if (!bolehAksi(session?.role, "laporan.rugiLaba", hakAkses)) redirect("/laporan");

    const startDate =
        (params.startDate as string) ||
        moment().tz("Asia/Jakarta").startOf("month").format("YYYY-MM-DD");
    const endDate =
        (params.endDate as string) ||
        moment().tz("Asia/Jakarta").format("YYYY-MM-DD");
    // tanpa izin laporan semua pelanggan: hanya data sendiri
    const kdPelanggan = bolehAksi(session?.role, "laporan.semuaPelanggan", hakAkses)
        ? (params.kdPelanggan as string) || undefined
        : String(session?.userId ?? "-");
    const autoPrint = (params.autoPrint as string) || undefined;

    const dataLaporan = await LaporanService.getLaporan(startDate, endDate, kdPelanggan);

    const detailEntries = await Promise.all(
        (dataLaporan || []).map(async (item) => {
            try {
                const result = await PenjualanService.getDaftarPenjualanDetail(item.idTransaksi);
                return [item.idTransaksi, result] as const;
            } catch (error) {
                console.error(`Gagal fetch detail untuk ${item.idTransaksi}`, error);
                return [item.idTransaksi, []] as const;
            }
        })
    );
    const kasirDetails = Object.fromEntries(detailEntries);

    return (
        <main className="p-5 w-full flex justify-center">
            <LaporanPenjualanRugiLabaClient
                pengaturan={(await pengaturanPromise).data}
                dataLaporan={dataLaporan}
                kasirDetails={kasirDetails}
                startDate={startDate}
                endDate={endDate}
                autoPrint={autoPrint}
            />
        </main>
    );
}