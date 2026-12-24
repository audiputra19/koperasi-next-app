"use client";

import { useSidebarMobile } from "@/src/context/SidebarContext";
import { logout } from '@/src/features/auth/action';
import { cn } from "@/src/lib/cn";
import { bolehBukaMenu } from '@/src/lib/roleAccess';
import { HakAkses } from '@/src/types/pengaturan';
import { AuthState, Role, SessionPayload } from '@/src/types/auth';
import { MenuItem, MenuItemWithDropdown, SidebarMenuItem } from "@/src/types/sidebar";
import { ChevronDown, ChevronRight, FileText, Layers, LayoutDashboard, LogOut, Package, PackageOpen, HandCoins, PanelLeftClose, PanelLeftOpen, PiggyBank, Scissors, Settings2, UserRound, Store, Wallet, Warehouse, X } from "lucide-react";
import Image from "next/image";
import Link from 'next/link';
import { usePathname } from "next/navigation";
import { Fragment, useActionState, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import SidebarDropdown from "./SidebarDropdown";
import SidebarLink from "./SidebarLink";

// layar HP/tablet kecil (< md): sidebar berupa panel geser, tidak pernah diciutkan
const MEDIA_LAYAR_KECIL = "(max-width: 767px)";
const pantauLayarKecil = (ubah: () => void) => {
    const media = window.matchMedia(MEDIA_LAYAR_KECIL);
    media.addEventListener("change", ubah);
    return () => media.removeEventListener("change", ubah);
};

// lebar sidebar (sama dengan md:w-[240px] / md:w-[78px]) & lama animasinya (duration-300)
const LEBAR_BUKA = 240;
const LEBAR_CIUT = 78;
const DURASI_ANIMASI_MS = 300;
// jumlah elemen di isi halaman; di atas ini animasi sidebar memakai mode ringan (lebar konten dikunci)
const BATAS_ELEMEN_HALAMAN_BERAT = 1200;

interface SidebarProps {
    session: SessionPayload | null
    // status ciut tersimpan (cookie), dibaca di layout agar saat refresh tidak berkedip
    awalCiut?: boolean
    hakAkses: HakAkses
}

export default function Sidebar({ session, awalCiut = false, hakAkses }: SidebarProps) {
    const [isCollapsed, setIsCollapsed] = useState<boolean>(awalCiut);
    // logo diganti di Pengaturan → gambar dimuat ulang tanpa refresh halaman
    const [versiLogo, setVersiLogo] = useState(0);
    useEffect(() => {
        const muatUlang = () => setVersiLogo(Date.now());
        window.addEventListener("logo-koperasi-berubah", muatUlang);
        return () => window.removeEventListener("logo-koperasi-berubah", muatUlang);
    }, []);
    const { isMobileOpen, closeSidebar } = useSidebarMobile();
    const initialState: AuthState = {};
    const [state, formAction, isPending] = useActionState(logout, initialState);
    const role = (session?.role as Role) ?? "";
    
    const menuData: SidebarMenuItem[] = [
        {
            id: '1',
            name: 'Dashboard',
            icon: <LayoutDashboard size={18} />,
            path: '/dashboard',
        },
        {
            id: '0',
            name: 'Ringkasan',
            icon: <Wallet size={18} />,
            path: '/ringkasan',
        },
        {
            id: '2',
            name: 'Menu Utama',
            icon: <Layers size={18} />,
            subMenu: [
                { id: '2-1', name: 'Daftar Pelanggan', path: '/daftarPelanggan' },
                { id: '2-2', name: 'Daftar Supplier', path: '/daftarSupplier' },
                { id: '2-3', name: 'Daftar Item', path: '/daftarItem' }
            ]
        },
        {
            id: '3',
            name: 'Persediaan',
            icon: <Warehouse size={18} />,
            subMenu: [
                { id: '3-1', name: 'Daftar SON', path: '/daftarSon' },
                { id: '3-2', name: 'Input SON', path: '/inputSon' }
            ]
        },
        {
            id: '4',
            name: 'Pembelian',
            icon: <Package size={18} />,
            subMenu: [
                { id: '4-1', name: 'Daftar Pembelian', path: '/daftarPembelian' },
                { id: '43-2', name: 'Input Pembelian', path: '/inputPembelian' }
            ]
        },
        {
            id: '5',
            name: 'Penjualan',
            icon: <PackageOpen size={18} />,
            subMenu: [
                { id: '5-1', name: 'Daftar Penjualan', path: '/daftarPenjualan' },
                { id: '5-2', name: 'Input Kasir', path: '/inputKasir' },
                { id: '5-3', name: 'Order Belanja', path: '/orderBelanja' }
            ]
        },
        {
            id: '6',
            name: 'Laporan',
            icon: <FileText size={18} />,
            path: '/laporan'
        },
        {
            id: '7',
            name: 'Marketplace',
            icon: <Store size={18} />,
            subMenu: [
                { id: '7-1', name: 'Pre Order', path: '/preOrder' },
                { id: '7-2', name: 'Belanja', path: '/belanja' }
            ]
        },
        {
            id: '10',
            name: 'Simpanan',
            icon: <PiggyBank size={18} />,
            path: '/simpanan',
        },
        {
            id: '11',
            name: 'Potongan Gaji',
            icon: <Scissors size={18} />,
            subMenu: [
                { id: '11-1', name: 'Titipan Dana', path: '/titipanDana' },
                { id: '11-2', name: 'Tagihan Pulsa', path: '/tagihanPulsa' },
                { id: '11-3', name: 'Bon Koperasi', path: '/bonKoperasi' },
                { id: '11-4', name: 'Forkis', path: '/forkis' }
            ]
        },
        {
            id: '9',
            name: 'Pinjaman',
            icon: <HandCoins size={18} />,
            subMenu: [
                { id: '9-2', name: 'Kredit Barang', path: '/kreditBarang' },
                { id: '9-3', name: 'Kasbon Mingguan', path: '/kasbon' },
                { id: '9-4', name: 'Sukarela', path: '/sukarela' }
            ]
        },
        {
            id: '8',
            name: 'Pengaturan',
            icon: <Settings2 size={18} />,
            path: '/settings'
        },
    ];

    const visibleMenu = menuData.map((item) => {
        if ('subMenu' in item && item.subMenu) {
            // anggota: Daftar Pelanggan (= profil sendiri) tidak ditampilkan, sudah ada Akun Saya di tab bar & menu profil
            const filteredSub = item.subMenu.filter((sub) => bolehBukaMenu(role, sub.path, hakAkses)
                && !(role === "Anggota" && sub.path === "/daftarPelanggan"));

            if (filteredSub.length === 0) return null;
            return { ...item, subMenu: filteredSub };
        }

        if (!item.path) return null;
        // menu Pengaturan hanya untuk Admin (role lain membuka Akun Saya dari menu profil)
        if (item.path === "/settings" && role !== "Admin") return null;

        if (bolehBukaMenu(role, item.path, hakAkses)) {
            return item;
        }

        return null;
    }).filter((item): item is SidebarMenuItem => item !== null);

    // status ciut (tersimpan) hanya berlaku di desktop; di layar kecil menu selalu lengkap
    const layarKecil = useSyncExternalStore(
        pantauLayarKecil,
        () => window.matchMedia(MEDIA_LAYAR_KECIL).matches,
        () => false
    );
    const tampilCollapsed = isCollapsed && !layarKecil && !isMobileOpen;

    const asideRef = useRef<HTMLElement>(null);
    // membereskan animasi halaman berat yang sedang berjalan (dipanggil saat selesai / diklik lagi)
    const selesaiAnimasi = useRef<(() => void) | null>(null);
    const toggleSidebar = () => {
        const ciut = !isCollapsed;
        const simpanCookie = () => {
            // disimpan 1 tahun, dibaca layout saat refresh
            document.cookie = `kopsa-sidebar-ciut=${ciut ? "1" : "0"}; path=/; max-age=31536000; samesite=lax`;
        };
        const konten = document.getElementById("konten-utama");
        const aside = asideRef.current;
        const wadah = konten?.parentElement;
        // Halaman ringan (mis. Input Kasir, Input SON): lebar sidebar dianimasikan biasa, isi halaman ikut
        // menyesuaikan tiap frame → paling mulus.
        // Halaman berat (elemen banyak, mis. tabel): menyusun ulang isi tiap frame
        // memakan thread utama sehingga sidebar ikut patah. Maka isi halaman disusun ulang 1x ke bentuk akhir,
        // lalu gerakan sidebar & geseran isi memakai animasi transform (dikerjakan compositor/GPU, tidak
        // tertahan thread utama).
        // Halaman bisa memilih sendiri lewat atribut data-animasi-sidebar: "transform" (selalu cara berat) atau
        // "ikut" (mis. Belanja: kartu harus ikut melebar perlahan). Cara "ikut": sidebar tetap digerakkan compositor
        // (selalu mulus), isi halaman melebar lewat transisi margin; kalau thread utama lambat yang turun frame
        // hanya isi halaman, sidebar tidak ikut patah.
        const pilihan = konten?.querySelector<HTMLElement>("[data-animasi-sidebar]")?.dataset.animasiSidebar;
        const ikut = pilihan === "ikut";
        const berat = konten && aside && wadah && (
            ikut || pilihan === "transform" || konten.getElementsByTagName("*").length > BATAS_ELEMEN_HALAMAN_BERAT
        );
        if (!berat) {
            setIsCollapsed(ciut);
            simpanCookie();
            return;
        }
        selesaiAnimasi.current?.();

        const geser = LEBAR_BUKA - LEBAR_CIUT;
        const lebarAkhir = ciut ? LEBAR_CIUT : LEBAR_BUKA;
        const easing = "cubic-bezier(0.4, 0, 0.2, 1)";
        // sidebar jadi lapisan di atas isi halaman selebar penuh (tepinya digeser dengan transform),
        // isi halaman langsung memakai posisi & lebar akhir di bawahnya
        wadah.style.position = "relative";
        wadah.style.backgroundColor = "var(--color-base-200)";
        Object.assign(aside.style, {
            position: "absolute", top: "0", left: "0", width: `${LEBAR_BUKA}px`,
            overflow: "hidden", transition: "none", willChange: "transform",
        });
        konten.style.marginLeft = `${ikut ? (ciut ? LEBAR_BUKA : LEBAR_CIUT) : lebarAkhir}px`;
        flushSync(() => setIsCollapsed(ciut));
        simpanCookie();
        if (ikut) {
            void konten.offsetWidth; // posisi awal dipasang dulu, baru transisi ke posisi akhir
            konten.style.transition = `margin-left ${DURASI_ANIMASI_MS}ms ${easing}`;
            konten.style.marginLeft = `${lebarAkhir}px`;
        }

        // tepi kanan sidebar: aside digeser ke kiri, isinya digeser balik (diam di tempat) → hanya tepinya bergerak
        const opsi: KeyframeAnimationOptions = { duration: DURASI_ANIMASI_MS, easing, fill: "forwards" };
        const tepiAwal = ciut ? 0 : -geser;
        const tepiAkhir = ciut ? -geser : 0;
        const animasi = [
            aside.animate([{ transform: `translateX(${tepiAwal}px)` }, { transform: `translateX(${tepiAkhir}px)` }], opsi),
            ...Array.from(aside.children).map((el) =>
                el.animate([{ transform: `translateX(${-tepiAwal}px)` }, { transform: `translateX(${-tepiAkhir}px)` }], opsi)
            ),
            // isi halaman (cara berat) mulai dari posisi lamanya lalu bergeser mengikuti tepi sidebar
            ...(ikut ? [] : [konten.animate([{ transform: `translateX(${ciut ? geser : -geser}px)` }, { transform: "translateX(0)" }], opsi)]),
        ];

        // selesai: kembali ke tata letak biasa (posisi & ukurannya sama, tidak terlihat berubah)
        const bereskan = () => {
            if (selesaiAnimasi.current !== bereskan) return;
            selesaiAnimasi.current = null;
            for (const prop of ["position", "top", "left", "width", "overflow", "willChange"] as const) aside.style[prop] = "";
            konten.style.transition = "";
            konten.style.marginLeft = "";
            wadah.style.position = "";
            wadah.style.backgroundColor = "";
            animasi.forEach((a) => a.cancel());
            void aside.offsetWidth; // lebar akhir dipasang tanpa transisi, baru transisi dikembalikan
            aside.style.transition = "";
        };
        selesaiAnimasi.current = bereskan;
        animasi[0].finished.then(bereskan, () => {});
    };

    // akordeon: hanya satu dropdown terbuka. Awalnya (dan tiap pindah halaman) grup halaman aktif yang dibuka.
    const pathname = usePathname();
    const idGrupAktif = visibleMenu.find((m) =>
        "subMenu" in m && m.subMenu?.some((sub) => sub.path === pathname)
    )?.id ?? null;
    const [dropdownTerbuka, setDropdownTerbuka] = useState<string | null>(idGrupAktif);
    const [pathnameSebelum, setPathnameSebelum] = useState(pathname);
    if (pathname !== pathnameSebelum) {
        setPathnameSebelum(pathname);
        if (idGrupAktif) setDropdownTerbuka(idGrupAktif);
    }

    // pengelompokan menu (label di atas tiap grup), mengikuti id menuData
    const grupMenu: Record<string, string> = {
        "1": "Utama",
        "0": "Utama",
        "2": "Data Master",
        "3": "Data Master",
        "4": "Transaksi",
        "5": "Transaksi",
        "6": "Lainnya",
        "7": "Lainnya",
        "9": "Lainnya",
        "10": "Lainnya",
        "11": "Lainnya",
    };

    return (
        <>
            {isMobileOpen && (
                <div 
                    className="fixed inset-0 bg-black/40 z-50 md:hidden" 
                    onClick={closeSidebar}
                />
            )}
            <aside
                ref={asideRef}
                className={cn(
                    "bg-base-100 bg-linear-to-b from-base-100 from-60% to-primary/5 border-r border-base-300 transition-[width,translate] duration-300 ease-in-out z-50 hidden md:flex md:flex-col md:sticky top-0",
                    tampilCollapsed ? 'md:w-[78px]' : 'md:w-[240px]',

                    // Mobile
                    "fixed top-0 left-0 w-[250px] flex flex-col h-dvh md:h-screen",
                    isMobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
                )}
            >
                {/* header logo. Lebar ciut 78px: logo 40px tepat di tengah (12 + 7 + 40/2 = 39).
                    Logo & tombol absolute agar animasi ciut/buka tidak lompat. */}
                <div className="relative mx-3 mt-3 h-[52px] shrink-0">
                    {/* logo: saat diciutkan sekaligus jadi tombol buka (ikon muncul saat disorot) */}
                    <button
                        type="button"
                        onClick={() => tampilCollapsed && toggleSidebar()}
                        tabIndex={tampilCollapsed ? 0 : -1}
                        aria-label={tampilCollapsed ? "Buka sidebar" : undefined}
                        className={cn(
                            "group/logo absolute left-[7px] top-1/2 -translate-y-1/2 rounded-xl",
                            tampilCollapsed ? "cursor-pointer" : "cursor-default"
                        )}
                    >
                        <span className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-base-100 ring-1 ring-base-300">
                            <Image
                                src={versiLogo ? `/logo-koperasi?v=${versiLogo}` : "/logo-koperasi"}
                                unoptimized
                                alt="Logo Kopsa"
                                width={28}
                                height={28}
                                className={cn(
                                    "shrink-0 rounded-md object-contain transition-opacity duration-200",
                                    tampilCollapsed && "group-hover/logo:opacity-0"
                                )}
                                priority
                            />
                            <span className={cn(
                                "absolute inset-0 flex items-center justify-center bg-base-100 text-base-content/70 opacity-0 transition-opacity duration-200",
                                tampilCollapsed && "group-hover/logo:opacity-100"
                            )}>
                                <PanelLeftOpen size={18} />
                            </span>
                        </span>
                    </button>

                    <div
                        className={cn(
                            "absolute inset-y-0 left-[58px] right-10 flex items-center transition-opacity ease-in-out",
                            tampilCollapsed
                                ? "opacity-0 duration-150 pointer-events-none"
                                : "opacity-100 duration-300 delay-100"
                        )}
                    >
                        <h1 className="flex items-baseline gap-0.5 text-lg font-bold tracking-tight">
                            Kopsa
                            {/* titik biru kecil sebagai aksen */}
                            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                        </h1>
                    </div>

                    {/* tombol ciutkan (desktop) / tutup (HP). Saat diciutkan disembunyikan: logo yang jadi tombol buka */}
                    <button
                        type="button"
                        onClick={() => {
                            if (window.innerWidth < 768) closeSidebar();
                            else toggleSidebar();
                        }}
                        aria-label={isMobileOpen ? "Tutup sidebar" : "Ciutkan sidebar"}
                        className={cn(
                            "absolute right-0 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-base-content/40 transition-all duration-300 ease-in-out cursor-pointer hover:bg-base-200 hover:text-base-content",
                            tampilCollapsed ? "pointer-events-none opacity-0" : "opacity-100 delay-100"
                        )}
                    >
                        <span className="md:hidden">
                            <X size={18} />
                        </span>
                        <span className="hidden md:block">
                            <PanelLeftClose size={18} />
                        </span>
                    </button>
                </div>
                <div className="mx-3 mt-3 h-px bg-base-300/70" />

                {/* px (bukan mx) agar garis penanda menu aktif di tepi kiri tidak terpotong overflow */}
                <div className="mt-3 px-3 space-y-1 flex-1 overflow-y-auto overflow-x-hidden no-scrollbar pb-3">
                    {visibleMenu.map((item, idx) => {
                        const grup = grupMenu[item.id] ?? "Menu";
                        const tampilLabel = idx === 0 || (grupMenu[visibleMenu[idx - 1].id] ?? "Menu") !== grup;

                        return (
                            <Fragment key={item.id}>
                                {tampilLabel && (
                                    // saat diciutkan label memudar & barisnya menutup (tinggi 0) → ikon rapat tanpa jarak antar grup
                                    <div className={cn(
                                        "relative overflow-hidden transition-[height,margin] duration-300 ease-in-out",
                                        tampilCollapsed ? "h-0 mt-0 mb-0" : cn("h-4 mb-1.5", idx === 0 ? "mt-0" : "mt-4")
                                    )}>
                                        <span className={cn(
                                            "absolute inset-y-0 left-[11px] text-[10px] font-bold uppercase tracking-widest text-base-content/40 whitespace-nowrap transition-opacity ease-in-out",
                                            tampilCollapsed ? "opacity-0 duration-150" : "opacity-100 duration-300 delay-100"
                                        )}>
                                            {grup}
                                        </span>
                                    </div>
                                )}
                                {'subMenu' in item && item.subMenu && item.subMenu.length > 0
                                    ? <SidebarDropdown
                                        item={item as MenuItemWithDropdown}
                                        isCollapsed={tampilCollapsed}
                                        isOpen={dropdownTerbuka === item.id}
                                        onToggle={() => setDropdownTerbuka((id) => (id === item.id ? null : item.id))}
                                    />
                                    : <SidebarLink item={item as MenuItem} isCollapsed={tampilCollapsed} />}
                            </Fragment>
                        );
                    })}
                </div>

                <div className="sm:hidden mt-auto shrink-0 border-t border-base-300 bg-base-100 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                    {/* seluruh kartu profil = tombol menu (dropdown CSS daisyUI), menu terbuka ke atas selebar footer */}
                    <div className="dropdown dropdown-top block w-full group">
                        <div
                            tabIndex={0}
                            role="button"
                            className="flex items-center justify-between gap-2 rounded-xl bg-base-200/60 p-2 transition-colors cursor-pointer active:bg-base-200 group-focus-within:bg-base-200"
                        >
                            <div className="flex min-w-0 items-center gap-2.5">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-primary to-blue-400 font-bold text-primary-content shadow-md shadow-primary/25">
                                    {session?.nama?.charAt(0)?.toUpperCase() || "?"}
                                </div>
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-bold">{session?.nama}</p>
                                    <p className="truncate text-[11px] text-base-content/50">{session?.role}</p>
                                </div>
                            </div>
                            <ChevronDown size={18} className="mr-1 shrink-0 rotate-180 text-base-content/50 transition-transform duration-200 group-focus-within:rotate-0" />
                        </div>

                        <div
                            tabIndex={0}
                            className="dropdown-content z-50 mb-2 w-full overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-xl shadow-base-content/5"
                        >
                            {/* kepala: siapa yang sedang login */}
                            <div className="relative overflow-hidden bg-linear-to-br from-primary to-blue-400 px-4 py-3.5 text-primary-content">
                                <div className="pointer-events-none absolute -right-6 -top-8 h-24 w-24 rounded-full bg-white/10" />
                                <div className="relative flex items-center gap-3">
                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-lg font-bold text-primary shadow-sm">
                                        {session?.nama?.charAt(0)?.toUpperCase() || "?"}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-bold">{session?.nama}</p>
                                        <div className="mt-1 flex min-w-0 items-center gap-1.5 text-[11px]">
                                            <span className="shrink-0 rounded-full bg-white/20 px-2 py-px font-medium">{session?.role ? session.role : "Anggota"}</span>
                                            {session?.userId ? <span className="truncate text-white/80">ID {session.userId}</span> : null}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="p-1.5">
                                {/* Admin: Pengaturan lengkap; role lain: Akun Saya (profil & ganti password) */}
                                {session && (
                                    <>
                                        <Link
                                            href="/settings"
                                            onClick={() => {
                                                (document.activeElement as HTMLElement | null)?.blur();
                                                closeSidebar();
                                            }}
                                            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors hover:bg-base-200 active:bg-base-200"
                                        >
                                            {session.role === "Admin"
                                                ? <Settings2 size={17} className="shrink-0 text-base-content/50" />
                                                : <UserRound size={17} className="shrink-0 text-base-content/50" />}
                                            <span className="min-w-0 flex-1 truncate">{session.role === "Admin" ? "Pengaturan" : "Akun Saya"}</span>
                                            <ChevronRight size={16} className="shrink-0 text-base-content/30" />
                                        </Link>
                                        <div className="mx-3 my-1 h-px bg-base-200" />
                                    </>
                                )}
                                {/* tombol di luar form (form-nya di bawah) agar seluruh baris bisa diklik */}
                                <button
                                    type="submit"
                                    form="form-logout-mobile"
                                    disabled={isPending}
                                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-error transition-colors cursor-pointer hover:bg-error/5 active:bg-error/5 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <LogOut size={17} className="shrink-0" />
                                    {isPending ? "Keluar..." : "Keluar"}
                                </button>
                            </div>
                        </div>
                    </div>
                    <form id="form-logout-mobile" action={formAction} className="hidden" />
                </div>
            </aside>
        </>
    )
}
