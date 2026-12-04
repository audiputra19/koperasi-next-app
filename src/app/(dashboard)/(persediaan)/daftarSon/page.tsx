import { SonService } from "@/src/features/persediaan/persediaan.service";
import DaftarSonClient from "./DaftarSonClient";
import { getSession } from "@/src/lib/session";
import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";

export default async function DaftarSonPage() {
    // batas edit/hapus transaksi untuk selain Admin (Pengaturan → Aturan Transaksi)
    const pengaturanPromise = PengaturanService.getPengaturan();
    const [sonListRaw, session] = await Promise.all([
        SonService.getDaftarSon(),
        getSession(),
    ]);

    return (
        <main className="p-5 w-full flex justify-center">
            <DaftarSonClient
                initialData={sonListRaw || []}
                session={session}
                batasEditHari={(await pengaturanPromise).data.batasEditHari}
            />
        </main>
    );
}