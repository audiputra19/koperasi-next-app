import { MenuService } from "@/src/features/menu/menu.service";
import { PenjualanService } from "@/src/features/penjualan/penjualan.service";
import { getSession } from "@/src/lib/session";
import PreOrderAdminClient from "./PreOrderAdminClient";
import PreOrderAnggotaClient from "./PreOrderAnggotaClient";

interface PageProps {
    searchParams: Promise<{ id?: string }>;
}

export default async function PreOrderPage({ searchParams }: PageProps) {
    const session = await getSession();
    const params = await searchParams;
    const isPetugas = ["Admin", "Kasir"].includes(session?.role ?? "");

    // anggota: pre order yang sedang berlangsung + riwayat pesanannya sendiri
    if (!isPetugas) {
        const [daftarPreOrder, pesananSaya] = await Promise.all([
            PenjualanService.getDaftarPreOrder(true),
            PenjualanService.getPesananPreOrder({ kdPelanggan: String(session?.userId ?? "-") }),
        ]);

        return (
            <main className="p-5 w-full flex justify-center">
                <PreOrderAnggotaClient daftarPreOrder={daftarPreOrder} pesananSaya={pesananSaya} />
            </main>
        );
    }

    // admin/kasir: daftar pre order, atau detail 1 pre order (?id=)
    const idPo = Number(params.id) || 0;
    const [daftarPreOrder, daftarItem, daftarPesanan] = await Promise.all([
        PenjualanService.getDaftarPreOrder(),
        MenuService.getDaftarItems(),
        idPo ? PenjualanService.getPesananPreOrder({ idPo }) : Promise.resolve([]),
    ]);

    return (
        <main className="p-5 w-full flex justify-center">
            <PreOrderAdminClient
                daftarPreOrder={daftarPreOrder}
                daftarItem={daftarItem}
                preOrderDipilih={daftarPreOrder.find((po) => po.idPo === idPo) ?? null}
                daftarPesanan={daftarPesanan}
            />
        </main>
    );
}
