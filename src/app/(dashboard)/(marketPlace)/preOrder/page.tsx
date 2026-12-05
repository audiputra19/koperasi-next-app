import { MenuService } from "@/src/features/menu/menu.service";
import { PenjualanService } from "@/src/features/penjualan/penjualan.service";
import { getSession } from "@/src/lib/session";
import { bolehAksi } from "@/src/lib/roleAccess";
import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";
import PreOrderAdminClient from "./PreOrderAdminClient";
import PreOrderAnggotaClient from "./PreOrderAnggotaClient";

interface PageProps {
    searchParams: Promise<{ id?: string; tab?: string }>;
}

export default async function PreOrderPage({ searchParams }: PageProps) {
    const session = await getSession();
    const params = await searchParams;
    // tampilan petugas untuk yang punya salah satu izin pre order (Pengaturan → Hak Akses)
    const hakAkses = await PengaturanService.getHakAkses();
    const isPetugas = ["preOrder.kelola", "preOrder.proses", "preOrder.atasNama"].some((aksi) => bolehAksi(session?.role, aksi, hakAkses));
    const kodeSaya = String(session?.userId ?? "-");

    // anggota: pre order yang sedang berlangsung + riwayat pesanannya sendiri
    if (!isPetugas) {
        const [daftarPreOrder, pesananSaya] = await Promise.all([
            PenjualanService.getDaftarPreOrder(true),
            PenjualanService.getPesananPreOrder({ kdPelanggan: kodeSaya }),
        ]);

        return (
            <main className="p-5 w-full flex justify-center">
                <PreOrderAnggotaClient daftarPreOrder={daftarPreOrder} pesananSaya={pesananSaya} />
            </main>
        );
    }

    // admin/kasir: tab "Kelola" (daftar / detail ?id=) dan tab "Isi Pre Order" (pesan untuk diri sendiri)
    const tab = params.tab === "isi" ? "isi" : "kelola";
    const idPo = tab === "kelola" ? Number(params.id) || 0 : 0;

    const [daftarPreOrder, daftarItem, daftarPesanan, pesananSaya, daftarPelanggan] = await Promise.all([
        PenjualanService.getDaftarPreOrder(),
        tab === "kelola" ? MenuService.getDaftarItems() : Promise.resolve([]),
        idPo ? PenjualanService.getPesananPreOrder({ idPo }) : Promise.resolve([]),
        tab === "isi" ? PenjualanService.getPesananPreOrder({ kdPelanggan: kodeSaya }) : Promise.resolve([]),
        idPo ? MenuService.getDaftarPelanggan() : Promise.resolve([]),
    ]);

    return (
        <main className="p-5 w-full flex justify-center">
            <PreOrderAdminClient
                tab={tab}
                daftarPreOrder={daftarPreOrder}
                daftarItem={daftarItem}
                preOrderDipilih={daftarPreOrder.find((po) => po.idPo === idPo) ?? null}
                daftarPesanan={daftarPesanan}
                daftarPelanggan={daftarPelanggan}
                pesananSaya={pesananSaya}
            />
        </main>
    );
}
