import moment from "moment-timezone";
import { redirect } from "next/navigation";
import LaporanRekapTagihanClient from "./LaporanRekapTagihanClient";
import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";
import { hitungRekapTagihan } from "@/src/features/laporan/rekapTagihan";
import { getSession } from "@/src/lib/session";
import { bolehAksi } from "@/src/lib/roleAccess";

interface PageProps {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

const TZ = "Asia/Jakarta";

// bulan rekap = bulan periode akhir filter. Rumusnya di features/laporan/rekapTagihan.ts
export default async function LaporanRekapTagihan({ searchParams }: PageProps) {
    const params = await searchParams;
    const [session, hakAkses, pengaturan] = await Promise.all([
        getSession(),
        PengaturanService.getHakAkses(),
        PengaturanService.getPengaturan(),
    ]);
    if (!bolehAksi(session?.role, "laporan.rekapTagihan", hakAkses)) redirect("/laporan");

    const endDate = (params.endDate as string) || moment().tz(TZ).format("YYYY-MM-DD");
    const bulan = endDate.slice(0, 7);
    const kdPelanggan = (params.kdPelanggan as string) || "";
    const autoPrint = (params.autoPrint as string) || undefined;
    const { data } = await hitungRekapTagihan(bulan, pengaturan.data, kdPelanggan);

    return (
        <main className="p-5 w-full flex justify-center">
            <LaporanRekapTagihanClient pengaturan={pengaturan.data} data={data} autoPrint={autoPrint} />
        </main>
    );
}
