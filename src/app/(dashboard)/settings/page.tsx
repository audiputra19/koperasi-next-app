import { MenuService } from "@/src/features/menu/menu.service";
import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";
import { getSession } from "@/src/lib/session";
import SettingsClient, { BagianPengaturan } from "./SettingsClient";

interface PageProps {
    searchParams: Promise<{ tab?: string }>;
}

const DAFTAR_BAGIAN: BagianPengaturan[] = ["akun", "pengguna", "hakAkses", "koperasi", "transaksi"];

// hanya Admin (dibatasi di roleAccess / middleware)
export default async function SettingsPage({ searchParams }: PageProps) {
    const session = await getSession();
    const params = await searchParams;
    const tab = DAFTAR_BAGIAN.includes(params.tab as BagianPengaturan) ? params.tab as BagianPengaturan : "akun";

    const [akunSaya, daftarKaryawan, pengaturan] = await Promise.all([
        tab === "akun" && session?.userId
            ? MenuService.getDaftarPelanggan(session.userId).then((d) => d[0] ?? null).catch(() => null)
            : Promise.resolve(null),
        tab === "pengguna"
            ? MenuService.getDaftarPelanggan().then((d) => d.filter((p) => p.sumber === "karyawan")).catch(() => [])
            : Promise.resolve([]),
        tab === "koperasi" || tab === "transaksi" || tab === "hakAkses" ? PengaturanService.getPengaturan() : Promise.resolve(null),
    ]);

    return (
        <main className="p-5 w-full flex justify-center">
            <SettingsClient
                session={session}
                tab={tab}
                akunSaya={akunSaya}
                daftarKaryawan={daftarKaryawan}
                pengaturan={pengaturan}
            />
        </main>
    );
}
