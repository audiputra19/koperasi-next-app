import { kalauGagal } from "@/src/lib/apiClient";
import { MenuService } from "@/src/features/menu/menu.service";
import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";
import { getSession } from "@/src/lib/session";
import moment from "moment-timezone";
import SettingsClient, { BagianPengaturan } from "./SettingsClient";
import DaftarPelangganClient from "../(menuUtama)/daftarPelanggan/DaftarPelangganClient";

interface PageProps {
    searchParams: Promise<{ tab?: string; dari?: string; sampai?: string }>;
}

const DAFTAR_BAGIAN: BagianPengaturan[] = ["akun", "pengguna", "hakAkses", "koperasi", "transaksi", "log"];

// Admin: semua bagian. Role lain hanya Akun Saya (profil & ganti password)
export default async function SettingsPage({ searchParams }: PageProps) {
    const session = await getSession();
    const params = await searchParams;
    const isAdmin = session?.role === "Admin";

    // Anggota: Akun Saya = tampilan profil anggota yang sama dengan menu Daftar Pelanggan (kredit, tema, ubah password)
    if (session?.role === "Anggota") {
        const [akun, pengaturanAnggota] = await Promise.all([
            session.userId ? MenuService.getDaftarPelanggan(session.userId).catch(kalauGagal([])) : Promise.resolve([]),
            PengaturanService.getPengaturan(),
        ]);
        return (
            <main className="p-5 w-full flex justify-center">
                <DaftarPelangganClient
                    dataAwal={akun.filter((p) => String(p.kode) === String(session.userId)) as []}
                    session={session}
                    tanggalResetLimit={pengaturanAnggota.data.tanggalResetLimit}
                />
            </main>
        );
    }
    const tab = isAdmin && DAFTAR_BAGIAN.includes(params.tab as BagianPengaturan) ? params.tab as BagianPengaturan : "akun";

    // log aktivitas: bawaan 7 hari terakhir
    const hariIni = moment().tz("Asia/Jakarta");
    const tglDari = params.dari || hariIni.clone().subtract(6, "days").format("YYYY-MM-DD");
    const tglSampai = params.sampai || hariIni.format("YYYY-MM-DD");

    const [akunSaya, daftarKaryawan, pengaturan, logo, dataLog] = await Promise.all([
        tab === "akun" && session?.userId
            ? MenuService.getDaftarPelanggan(session.userId).then((d) => d[0] ?? null).catch(kalauGagal(null))
            : Promise.resolve(null),
        tab === "pengguna"
            ? MenuService.getDaftarPelanggan().then((d) => d.filter((p) => p.sumber === "karyawan")).catch(kalauGagal([]))
            : Promise.resolve([]),
        tab === "koperasi" || tab === "transaksi" || tab === "hakAkses" ? PengaturanService.getPengaturan() : Promise.resolve(null),
        tab === "koperasi" ? PengaturanService.getLogo(true) : Promise.resolve(""),
        tab === "log" ? PengaturanService.getLogAktivitas(tglDari, tglSampai).catch(kalauGagal(null)) : Promise.resolve([]),
    ]);

    return (
        <main className="p-5 w-full flex justify-center">
            <SettingsClient
                session={session}
                tab={tab}
                akunSaya={akunSaya}
                daftarKaryawan={daftarKaryawan}
                pengaturan={pengaturan}
                logo={logo}
                log={{ data: dataLog ?? [], gagal: dataLog === null, tglDari, tglSampai }}
            />
        </main>
    );
}
