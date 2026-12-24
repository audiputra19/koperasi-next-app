import { ForkisService } from "@/src/features/forkis/forkis.service";
import { MenuService } from "@/src/features/menu/menu.service";
import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";
import { kalauGagal } from "@/src/lib/apiClient";
import { bolehAksi } from "@/src/lib/roleAccess";
import { getSession } from "@/src/lib/session";
import ForkisClient from "./ForkisClient";

// Potongan Forkis (infaq) tetap tiap bulan per karyawan, langsung di database payroll (dibaca slip gaji).
// Menggantikan halaman Forkis di sistem lama. Tambah/ubah/hapus = izin forkis.kelola.
export default async function ForkisPage() {
    const [session, hakAkses] = await Promise.all([getSession(), PengaturanService.getHakAkses()]);
    const [data, pelanggan] = await Promise.all([
        ForkisService.getForkis().catch(kalauGagal(null)),
        bolehAksi(session?.role, "forkis.kelola", hakAkses) ? MenuService.getDaftarPelanggan().catch(kalauGagal([])) : Promise.resolve([]),
    ]);

    return (
        <main className="p-5 w-full flex justify-center">
            <ForkisClient
                data={data ?? []}
                gagal={!data}
                karyawan={pelanggan.filter((p) => p.sumber === "karyawan").map((p) => ({ kode: String(p.kode), nama: String(p.nama ?? "").trim() }))}
            />
        </main>
    );
}
