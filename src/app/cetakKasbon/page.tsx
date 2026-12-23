import { kalauGagal } from "@/src/lib/apiClient";
import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";
import { PinjamanService } from "@/src/features/pinjaman/pinjaman.service";
import { bolehAksi } from "@/src/lib/roleAccess";
import { getSession } from "@/src/lib/session";
import moment from "moment-timezone";
import { redirect } from "next/navigation";
import CetakKasbonClient from "./CetakKasbonClient";

interface PageProps {
    searchParams: Promise<{ tanggal?: string }>;
}

// cetak daftar kasbon anggota per tanggal acc (format kertas "DAFTAR KASBON ANGGOTA"), khusus Admin
export default async function CetakKasbon({ searchParams }: PageProps) {
    const pengaturanPromise = PengaturanService.getPengaturan();
    const params = await searchParams;
    const tanggal = /^\d{4}-\d{2}-\d{2}$/.test(params.tanggal ?? "") ? String(params.tanggal) : "";

    const [session, hakAkses] = await Promise.all([getSession(), PengaturanService.getHakAkses()]);
    if (!tanggal || !bolehAksi(session?.role, "pinjaman.proses", hakAkses)) redirect("/kasbon");

    // kasbon yang disetujui (termasuk yang sudah lunas) dengan tanggal acc = tanggal dipilih, urut pengajuan
    const daftar = (await PinjamanService.getDaftarPinjaman({ jenis: "kasbon" }).catch(kalauGagal([])))
        .filter((p) => (p.status === "disetujui" || p.status === "lunas") && p.tanggalProses
            && moment(p.tanggalProses).tz("Asia/Jakarta").format("YYYY-MM-DD") === tanggal)
        .sort((a, b) => a.idPinjaman - b.idPinjaman);

    return (
        <main className="p-5 w-full flex justify-center bg-white print:p-0">
            <CetakKasbonClient daftar={daftar} tanggal={tanggal} pengaturan={(await pengaturanPromise).data} />
        </main>
    );
}
