import { kalauGagal } from "@/src/lib/apiClient";
import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";
import { PenjualanService } from "@/src/features/penjualan/penjualan.service";
import { bolehAksi } from "@/src/lib/roleAccess";
import { getSession } from "@/src/lib/session";
import { redirect } from "next/navigation";
import CetakPreOrderClient from "./CetakPreOrderClient";

interface PageProps {
    searchParams: Promise<{ id?: string; status?: string; barang?: string }>;
}

// cetak daftar pesanan anggota satu pre order (format seperti "DAFTAR KASBON ANGGOTA"), khusus petugas pre order
export default async function CetakPreOrder({ searchParams }: PageProps) {
    const pengaturanPromise = PengaturanService.getPengaturan();
    const params = await searchParams;
    const idPo = Number(params.id) || 0;
    const status = ["menunggu", "selesai", "batal"].includes(params.status ?? "") ? String(params.status) : "";
    const barang = String(params.barang ?? "");

    const [session, hakAkses] = await Promise.all([getSession(), PengaturanService.getHakAkses()]);
    const isPetugas = ["preOrder.kelola", "preOrder.proses", "preOrder.atasNama"].some((aksi) => bolehAksi(session?.role, aksi, hakAkses));
    if (!idPo || !isPetugas) redirect("/preOrder");

    const [daftarPo, daftarPesanan] = await Promise.all([
        PenjualanService.getDaftarPreOrder(false, idPo).catch(kalauGagal([])),
        PenjualanService.getPesananPreOrder({ idPo }).catch(kalauGagal([])),
    ]);
    const po = daftarPo.find((p) => p.idPo === idPo);
    if (!po) redirect("/preOrder");

    const itemBarang = po.items.find((i) => i.kodeItem === barang) ?? null;

    // tanpa filter status: pesanan yang dibatalkan tidak ikut dicetak
    const daftar = daftarPesanan
        .filter((p) => (status ? p.status === status : p.status !== "batal"))
        .flatMap((p) => {
            if (!itemBarang) return [p];
            const items = p.items.filter((d) => d.kodeItem === itemBarang.kodeItem);
            if (items.length === 0) return [];
            return [{ ...p, items, total: items.reduce((s, d) => s + d.harga * d.jumlah, 0) }];
        })
        .sort((a, b) => a.idPesanan - b.idPesanan);

    return (
        <main className="p-5 w-full flex justify-center bg-white print:p-0">
            <CetakPreOrderClient
                po={po}
                daftar={daftar}
                status={status}
                namaBarang={itemBarang ? `${itemBarang.namaItem} (${itemBarang.satuan})` : ""}
                pengaturan={(await pengaturanPromise).data}
            />
        </main>
    );
}
