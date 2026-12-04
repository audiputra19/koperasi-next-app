import { MenuService } from "@/src/features/menu/menu.service";
import DaftarPelangganClient from "./DaftarPelangganClient";
import { getSession } from "@/src/lib/session";
import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";

export default async function DaftarPelangganPage() {
    const session = await getSession();
    const isAnggota = session?.role === "Anggota";
    const isKasir = session?.role === "Kasir";

    const [daftarPelangganRaw, pengaturan] = await Promise.all([
        MenuService.getDaftarPelanggan((isAnggota || isKasir) ? session.userId : undefined),
        // tanggal reset limit untuk teks periode di halaman Akun anggota
        isAnggota ? PengaturanService.getPengaturan() : Promise.resolve(null),
    ]);

    return (
        <main className="p-5 w-full flex justify-center">
            <DaftarPelangganClient 
                dataAwal={daftarPelangganRaw as []}
                session={session}
                tanggalResetLimit={pengaturan?.data.tanggalResetLimit}
            />
        </main>            
    );
}