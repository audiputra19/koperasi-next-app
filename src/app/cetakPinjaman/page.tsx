import { kalauGagal } from "@/src/lib/apiClient";
import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";
import { PinjamanService } from "@/src/features/pinjaman/pinjaman.service";
import { INFO_JENIS } from "@/src/features/pinjaman/simulasi";
import { bolehAksi } from "@/src/lib/roleAccess";
import { getSession } from "@/src/lib/session";
import { redirect } from "next/navigation";
import CetakPinjamanClient from "./CetakPinjamanClient";

interface PageProps {
    searchParams: Promise<{ id?: string }>;
}

// cetak formulir pinjaman dana (format kertas koperasi) + lampiran jadwal angsuran
export default async function CetakPinjaman({ searchParams }: PageProps) {
    const pengaturanPromise = PengaturanService.getPengaturan();
    const params = await searchParams;
    const idPinjaman = Number(params.id) || 0;

    const [session, hakAkses, daftar] = await Promise.all([
        getSession(),
        PengaturanService.getHakAkses(),
        idPinjaman ? PinjamanService.getDaftarPinjaman({ idPinjaman }).catch(kalauGagal([])) : Promise.resolve([]),
    ]);
    const pinjaman = daftar[0];
    if (!pinjaman) redirect("/kreditBarang");

    // hanya pemohon sendiri atau Admin (izin pinjaman.proses)
    const milikSaya = String(pinjaman.kdPelanggan) === String(session?.userId);
    if (!milikSaya && !bolehAksi(session?.role, "pinjaman.proses", hakAkses)) {
        redirect(INFO_JENIS[pinjaman.jenis]?.path ?? "/kreditBarang");
    }

    return (
        <main className="p-5 w-full flex justify-center bg-white print:p-0">
            <CetakPinjamanClient pinjaman={pinjaman} pengaturan={(await pengaturanPromise).data} />
        </main>
    );
}
