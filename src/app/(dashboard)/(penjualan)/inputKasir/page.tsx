import { cn } from "@/src/lib/cn";
import { InputKasirClient } from "./InputKasirClient";
import { MenuService } from "@/src/features/menu/menu.service";
import { getSession } from "@/src/lib/session";
import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";

export default async function InputKasir() {
    const [daftarPelanggan, daftarItem, session, pengaturan] = await Promise.all([
        MenuService.getDaftarPelanggan(),
        MenuService.getDaftarItems(),
        getSession(),
        PengaturanService.getPengaturan(),
    ]);
    const user = session ? { nama: session.nama } : null;

    return (
        <main className={cn(
            "p-5 w-full flex justify-center"
        )}>
            <InputKasirClient 
                dataPelanggan={daftarPelanggan || []}
                dataItem={daftarItem || []} 
                initialUser={user}
                session={session}
                pengaturan={pengaturan.data}
            />
        </main>
    )
}