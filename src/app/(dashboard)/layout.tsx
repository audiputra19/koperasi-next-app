import Navbar from "@/src/components/common/Navbar";
import SatuTab from "@/src/components/common/SatuTab";
import Sidebar from "@/src/components/common/sidebar/Sidebar";
import TabBarMobile from "@/src/components/common/TabBarMobile";
import { SidebarProvider } from "@/src/context/SidebarContext";
import { HakAksesProvider } from "@/src/context/HakAksesContext";
import { getSession } from "@/src/lib/session";
import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";
import { RoleDiatur } from "@/src/types/pengaturan";
import { cookies } from "next/headers";
import { ReactNode } from "react";

export default async function DashboardLayout({
    children,
}: Readonly<{
    children: ReactNode;
}>) {
    const [session, hakAkses, satuTabAdmin, pengaturan] = await Promise.all([
        getSession(), PengaturanService.getHakAkses(), PengaturanService.getSatuTabAdmin(), PengaturanService.getPengaturanCepat(),
    ]);
    // batasi 1 tab per role sesuai Pengaturan → Hak Akses (termasuk Admin)
    const satuTab = session?.role === "Admin" ? satuTabAdmin : (hakAkses[session?.role as RoleDiatur]?.satuTab ?? true);
    // sidebar diciutkan tetap tersimpan saat refresh (cookie diisi oleh Sidebar)
    const sidebarCiut = (await cookies()).get("kopsa-sidebar-ciut")?.value === "1";

    return (
        <SatuTab aktif={satuTab}>
        <HakAksesProvider
            role={session?.role}
            hakAkses={hakAkses}
            pengaturan={{ daftarSatuan: pengaturan.daftarSatuan, metodeAktif: pengaturan.metodeAktif, metodePembelianAktif: pengaturan.metodePembelianAktif, tanggalResetLimit: pengaturan.tanggalResetLimit }}
        >
        <SidebarProvider>
            <div className="flex flex-col md:flex-row h-screen overflow-hidden">
                <Sidebar session={session} awalCiut={sidebarCiut} hakAkses={hakAkses} />
                <div id="konten-utama" className="flex flex-1 flex-col overflow-y-auto bg-base-200 mb-[65px] sm:mb-0">
                    <Navbar session={session} />
                    {children}
                </div>
                <div className="sm:hidden bg-red-500">
                    <TabBarMobile session={session} hakAkses={hakAkses} />
                </div>
            </div>
        </SidebarProvider>
        </HakAksesProvider>
        </SatuTab>
    )
}