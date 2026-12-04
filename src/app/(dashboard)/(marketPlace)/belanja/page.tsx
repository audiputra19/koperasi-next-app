import { MenuService } from "@/src/features/menu/menu.service";
import BelanjaClient from "./BelanjaClient";
import { getSession } from "@/src/lib/session";
import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";
import moment from "moment-timezone";

export default async function Belanja() {
    const [session, daftarItemRaw, pengaturan] = await Promise.all([
        getSession(),
        MenuService.getDaftarItems(),
        PengaturanService.getPengaturan(),
    ]);

    // buka/tutup order belanja (Pengaturan → Aturan Transaksi); backend juga mengecek saat order dikirim
    const p = pengaturan.data;
    let pesanTutup: string | null = null;
    if (p.belanjaBuka === "0") {
        pesanTutup = p.pesanTutup || "Belanja online sedang ditutup sementara.";
    } else if (p.jamBuka && p.jamTutup) {
        const jam = moment().tz("Asia/Jakarta").format("HH:mm");
        const buka = p.jamBuka <= p.jamTutup ? jam >= p.jamBuka && jam < p.jamTutup : jam >= p.jamBuka || jam < p.jamTutup;
        if (!buka) pesanTutup = `Order belanja hanya bisa pukul ${p.jamBuka}–${p.jamTutup} WIB.`;
    }

    const dataAwal = daftarItemRaw.filter((item) => Number(item.stok) > 0);

    return (
        <main className="p-5 w-full flex justify-center">
            <BelanjaClient dataAwal={dataAwal} session={session} pesanTutup={pesanTutup} />
        </main>
    );
}