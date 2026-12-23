import { kalauGagal } from "@/src/lib/apiClient";
import moment from "moment-timezone";
import LaporanPinjamanClient from "./LaporanPinjamanClient";
import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";
import { PinjamanService } from "@/src/features/pinjaman/pinjaman.service";
import { getSession } from "@/src/lib/session";
import { redirect } from "next/navigation";
import { bolehAksi } from "@/src/lib/roleAccess";

interface PageProps {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

// laporan pinjaman yang sudah disetujui (termasuk yang sudah lunas), semua jenis digabung, per tanggal pengajuan
export default async function LaporanPinjaman({ searchParams }: PageProps) {
    // identitas koperasi untuk kop laporan (diambil bersamaan dengan data laporan)
    const pengaturanPromise = PengaturanService.getPengaturan();
    const params = await searchParams;

    const [session, hakAkses] = await Promise.all([getSession(), PengaturanService.getHakAkses()]);
    if (!bolehAksi(session?.role, "laporan.pinjaman", hakAkses)) redirect("/laporan");

    const startDate =
        (params.startDate as string) ||
        moment().tz("Asia/Jakarta").startOf("month").format("YYYY-MM-DD");
    const endDate =
        (params.endDate as string) ||
        moment().tz("Asia/Jakarta").format("YYYY-MM-DD");
    // petugas pinjaman / izin laporan semua pelanggan: semua data (atau 1 pelanggan dari filter), lainnya hanya milik sendiri
    const semua = bolehAksi(session?.role, "pinjaman.proses", hakAkses) || bolehAksi(session?.role, "laporan.semuaPelanggan", hakAkses);
    const kdPelanggan = semua
        ? (params.kdPelanggan as string) || undefined
        : String(session?.userId ?? "-");
    const autoPrint = (params.autoPrint as string) || undefined;

    const daftar = await PinjamanService.getDaftarPinjaman(kdPelanggan ? { kdPelanggan } : {}).catch(kalauGagal([]));
    const dataLaporan = daftar
        .filter((p) => {
            if (p.status !== "disetujui" && p.status !== "lunas") return false;
            const tgl = moment(p.tanggal).tz("Asia/Jakarta").format("YYYY-MM-DD");
            return tgl >= startDate && tgl <= endDate;
        })
        .reverse(); // urut dari yang terlama

    return (
        <main className="p-5 w-full flex justify-center">
            <LaporanPinjamanClient
                pengaturan={(await pengaturanPromise).data}
                dataLaporan={dataLaporan}
                startDate={startDate}
                endDate={endDate}
                autoPrint={autoPrint}
            />
        </main>
    );
}
