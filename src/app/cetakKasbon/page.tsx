import { kalauGagal } from "@/src/lib/apiClient";
import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";
import { PinjamanService } from "@/src/features/pinjaman/pinjaman.service";
import { ikutDicetak } from "@/src/features/pinjaman/simulasi";
import { bolehAksi } from "@/src/lib/roleAccess";
import { getSession } from "@/src/lib/session";
import moment from "moment-timezone";
import { redirect } from "next/navigation";
import CetakKasbonClient from "./CetakKasbonClient";

interface PageProps {
    searchParams: Promise<{ dari?: string; sampai?: string; status?: string; cari?: string }>;
}

// cetak daftar kasbon anggota sesuai filter tabel kasbon: periode, status, pencarian (format kertas "DAFTAR KASBON ANGGOTA"), khusus Admin
export default async function CetakKasbon({ searchParams }: PageProps) {
    const pengaturanPromise = PengaturanService.getPengaturan();
    const params = await searchParams;
    // "" = tanpa batas (sama dengan filter periode di tabel kasbon)
    const bacaTanggal = (t?: string) => (moment(t ?? "", "YYYY-MM-DD", true).isValid() ? String(t) : "");
    const dari = bacaTanggal(params.dari);
    const sampai = bacaTanggal(params.sampai);
    const status = String(params.status ?? "");
    const cari = String(params.cari ?? "");

    const [session, hakAkses] = await Promise.all([getSession(), PengaturanService.getHakAkses()]);
    if (!bolehAksi(session?.role, "pinjaman.proses", hakAkses)) redirect("/kasbon");

    // urut pengajuan
    const daftar = (await PinjamanService.getDaftarPinjaman({ jenis: "kasbon" }).catch(kalauGagal([])))
        .filter((p) => ikutDicetak(p, { dari, sampai, status, cari }))
        .sort((a, b) => a.idPinjaman - b.idPinjaman);

    return (
        <main className="p-5 w-full flex justify-center bg-white print:p-0">
            <CetakKasbonClient daftar={daftar} dari={dari} sampai={sampai} status={status} pengaturan={(await pengaturanPromise).data} />
        </main>
    );
}
