import { MenuService } from "@/src/features/menu/menu.service";
import DaftarPelangganClient from "./DaftarPelangganClient";
import { getSession } from "@/src/lib/session";
import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";
import { bolehAksi } from "@/src/lib/roleAccess";
import { redirect } from "next/navigation";

export default async function DaftarPelangganPage() {
    const session = await getSession();
    const isAnggota = session?.role === "Anggota";
    // anggota memakai Akun Saya (tampilan profil yang sama)
    if (isAnggota) redirect("/settings");
    // tanpa izin "lihat semua pelanggan" (Pengaturan → Hak Akses): hanya data sendiri
    const bolehSemua = !isAnggota && bolehAksi(session?.role, "pelanggan.kelola", await PengaturanService.getHakAkses());

    const [daftarPelangganRaw, pengaturan] = await Promise.all([
        MenuService.getDaftarPelanggan(bolehSemua ? undefined : session?.userId),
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