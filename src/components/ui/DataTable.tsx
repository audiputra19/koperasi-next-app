'use client';

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown, ChevronLeft, ChevronRight, FileSpreadsheet, FileText, Inbox, Search } from 'lucide-react';
import { cn } from "@/src/lib/cn";
import { useDataTable } from "@/src/hooks/useDataTable";
import { createPortal } from "react-dom";

export interface TableColumn<T> {
    header: string;
    sortKey?: keyof T;
    renderCell: (item: T, index: number) => React.ReactNode; // Tempat custom isi td (text, badge, button, dll)
    className?: string;
}

interface DataTableProps<T extends Record<string, unknown>> {
    dataAwal: T[];
    columns: TableColumn<T>[];
    searchKeys: (keyof T)[];
    filenameExport?: string;
    excelMapping: (item: T, idx: number) => Record<string, unknown>;
    pdfMapping: (item: T, idx: number) => (string | number)[];
    toolbarExtra?: React.ReactNode;
    // dipanggil saat isi pencarian berubah (mis. cetak yang mengikuti pencarian)
    onCari?: (kata: string) => void;
    // true: tabel memanjang mengikuti halaman (scroll halaman), search + header kolom menempel di bawah navbar,
    // footer menempel di bawah layar, tombol Excel/PDF jadi tombol melayang
    stickyHalaman?: boolean;
    // tombol di atas tabel (mis. Tambah Item). Mode stickyHalaman: ikut masuk ke toolbar yang menempel saat di-scroll
    tombolAtas?: React.ReactNode;
}

// tinggi minimal area tabel (= tinggi lama, pas di layar kecil)
const TINGGI_MIN = 390;
// mode stickyHalaman: jumlah baris yang ditambahkan tiap kali scroll mendekati bawah
const BARIS_PER_TAHAP = 30;

export default function DataTable<T extends Record<string, unknown>>({
    dataAwal,
    columns,
    searchKeys,
    filenameExport = "export-data",
    excelMapping,
    pdfMapping,
    toolbarExtra,
    onCari,
    stickyHalaman = false,
    tombolAtas
}: DataTableProps<T>) {
    
    const {
        searchQuery, setSearchQuery,
        sortConfig, handleSort,
        paginatedData, sortedData,
        currentPage, setCurrentPage,
        itemsPerPage, setItemsPerPage,
        totalPages, exportExcel, exportPDF
    } = useDataTable<T>({
        dataAwal,
        searchKeys,
        filenameExport
    });

    // Tinggi area tabel mengikuti layar: di layar besar tabel memanjang sampai bawah (tidak menggantung),
    // di layar kecil tetap minimal TINGGI_MIN seperti sebelumnya.
    const areaTabelRef = useRef<HTMLDivElement>(null);
    const footerRef = useRef<HTMLDivElement>(null);
    const [tinggiTabel, setTinggiTabel] = useState<number | null>(null);

    useEffect(() => {
        if (stickyHalaman) return;
        const area = areaTabelRef.current;
        if (!area) return;
        // tabel di dalam popup (Modal) tidak diubah
        if (area.closest('.fixed')) return;

        const wadahScroll = area.closest('.overflow-y-auto') as HTMLElement | null;

        const hitung = () => {
            const batas = wadahScroll ?? document.documentElement;
            const rectBatas = batas.getBoundingClientRect();
            const atasBatas = wadahScroll ? rectBatas.top : 0;
            const bawahBatas = wadahScroll ? rectBatas.bottom : window.innerHeight;
            const scrollTop = wadahScroll ? wadahScroll.scrollTop : window.scrollY;

            // posisi atas area tabel saat halaman belum di-scroll
            const atasArea = area.getBoundingClientRect().top - atasBatas + scrollTop;
            const tinggiFooter = footerRef.current?.offsetHeight ?? 0;
            const jarakBawah = 20 + 2; // padding bawah halaman (p-5) + border kartu

            const sisa = Math.floor((bawahBatas - atasBatas) - atasArea - tinggiFooter - jarakBawah);
            setTinggiTabel(Math.max(TINGGI_MIN, sisa));
        };

        hitung();
        window.addEventListener('resize', hitung);
        const pengamat = new ResizeObserver(hitung);
        if (wadahScroll) Array.from(wadahScroll.children).forEach((el) => pengamat.observe(el));
        return () => {
            window.removeEventListener('resize', hitung);
            pengamat.disconnect();
        };
    }, [stickyHalaman]);

    // ===== mode stickyHalaman =====
    // Semua yang menempel memakai CSS sticky asli (bergerak bersama scroll, tanpa telat 1 frame).
    // JavaScript hanya mengukur ukuran & memberi efek bayangan.
    const kartuRef = useRef<HTMLDivElement>(null);
    const toolbarRef = useRef<HTMLDivElement>(null);
    const tabelRef = useRef<HTMLTableElement>(null);
    const headerAsliRef = useRef<HTMLTableSectionElement>(null);
    const headerSalinanWadahRef = useRef<HTMLDivElement>(null);
    const headerSalinanRef = useRef<HTMLDivElement>(null);
    const tombolAtasRef = useRef<HTMLDivElement>(null);
    const [toolbarMenempel, setToolbarMenempel] = useState(false);
    const [headerMenempel, setHeaderMenempel] = useState(false);
    const [footerMenempel, setFooterMenempel] = useState(false);
    const [tombolDiToolbar, setTombolDiToolbar] = useState(false);
    // ukuran yang dibutuhkan header salinan & ruang tombol di toolbar
    const [ukuran, setUkuran] = useState({ toolbar: 0, header: 0, tombol: 0 });
    // lebar tiap kolom header asli, dipakai header salinan agar kolomnya sejajar
    const [lebarKolom, setLebarKolom] = useState<{ tabel: number; kolom: number[] }>({ tabel: 0, kolom: [] });

    // status menempel (untuk bayangan & ruang tombol), dicek saat scroll
    useEffect(() => {
        if (!stickyHalaman) return;
        const kartu = kartuRef.current;
        if (!kartu) return;
        const wadahScroll = kartu.closest('.overflow-y-auto') as HTMLElement | null;
        const periksa = () => {
            const toolbar = toolbarRef.current;
            if (!toolbar) return;
            const rectKartu = kartu.getBoundingClientRect();
            const bawahLayar = wadahScroll ? wadahScroll.getBoundingClientRect().bottom : window.innerHeight;
            setToolbarMenempel(rectKartu.top < toolbar.getBoundingClientRect().top - 1);
            const salinan = headerSalinanWadahRef.current;
            const area = areaTabelRef.current;
            if (salinan && area) setHeaderMenempel(salinan.getBoundingClientRect().top > area.getBoundingClientRect().top + 1);
            setFooterMenempel(rectKartu.bottom > bawahLayar + 1);
            // tombol atas mulai menempel (jarak ke kartu < gap normal 12px): ruang di toolbar langsung disiapkan,
            // jadi sudah terbuka sebelum baris toolbar sampai di bawah tombol
            const tombol = tombolAtasRef.current;
            if (tombol) setTombolDiToolbar(rectKartu.top - tombol.getBoundingClientRect().bottom < 11);
        };
        periksa();
        // dibatasi maks. 1x per frame agar scroll tetap ringan
        let frame = 0;
        const periksaNanti = () => {
            if (frame) return;
            frame = requestAnimationFrame(() => { frame = 0; periksa(); });
        };
        const target: HTMLElement | Window = wadahScroll ?? window;
        target.addEventListener('scroll', periksaNanti, { passive: true });
        window.addEventListener('resize', periksaNanti);
        // hanya saat tinggi kartu berubah (mis. baris bertambah). Perubahan lebar (animasi sidebar) tidak
        // memengaruhi status menempel, jadi tidak perlu dicek tiap frame
        let tinggiLama = -1;
        const pengamat = new ResizeObserver((entri) => {
            const tinggi = entri[0]?.contentRect.height ?? 0;
            if (tinggi === tinggiLama) return;
            tinggiLama = tinggi;
            periksaNanti();
        });
        pengamat.observe(kartu);
        return () => {
            cancelAnimationFrame(frame);
            target.removeEventListener('scroll', periksaNanti);
            window.removeEventListener('resize', periksaNanti);
            pengamat.disconnect();
        };
    }, [stickyHalaman]);

    // ukur kolom & tinggi (sebelum tampil ke layar agar header tidak sempat dobel)
    useLayoutEffect(() => {
        if (!stickyHalaman) return;
        const tabel = tabelRef.current;
        const headerAsli = headerAsliRef.current;
        const toolbar = toolbarRef.current;
        if (!tabel || !headerAsli || !toolbar) return;

        const ukur = () => {
            const kolom = Array.from(headerAsli.querySelectorAll('th')).map((th) => th.getBoundingClientRect().width);
            const lebarTabel = tabel.getBoundingClientRect().width;
            setLebarKolom((lama) =>
                lama.tabel === lebarTabel && lama.kolom.length === kolom.length && lama.kolom.every((l, i) => l === kolom[i])
                    ? lama
                    : { tabel: lebarTabel, kolom }
            );
            const baru = {
                toolbar: toolbar.offsetHeight,
                header: headerAsli.offsetHeight,
                tombol: tombolAtasRef.current?.offsetWidth ?? 0,
            };
            setUkuran((lama) =>
                lama.toolbar === baru.toolbar && lama.header === baru.header && lama.tombol === baru.tombol ? lama : baru
            );
        };

        ukur();
        // saat ukuran berubah terus-menerus (mis. animasi sidebar) ukur ulang setelah berhenti,
        // bukan tiap frame (header salinan memakai persen, jadi tetap sejajar selama animasi)
        let timer: ReturnType<typeof setTimeout> | undefined;
        const ukurNanti = () => {
            clearTimeout(timer);
            timer = setTimeout(ukur, 120);
        };
        // lebar kolom bisa berubah walau lebar tabel tetap (mis. font selesai dimuat), jadi tiap th diamati
        const pengamat = new ResizeObserver(ukurNanti);
        pengamat.observe(tabel);
        pengamat.observe(toolbar);
        headerAsli.querySelectorAll('th').forEach((th) => pengamat.observe(th));
        if (tombolAtasRef.current) pengamat.observe(tombolAtasRef.current);
        return () => {
            clearTimeout(timer);
            pengamat.disconnect();
        };
    }, [stickyHalaman, columns.length]);

    // render bertahap: mulai dari awal lagi tiap hasil search/sort berubah
    const [jumlahTampil, setJumlahTampil] = useState(BARIS_PER_TAHAP);
    const [dataSebelum, setDataSebelum] = useState(sortedData);
    if (dataSebelum !== sortedData) {
        setDataSebelum(sortedData);
        setJumlahTampil(BARIS_PER_TAHAP);
    }
    const penandaBawahRef = useRef<HTMLDivElement>(null);
    const masihAdaBaris = stickyHalaman && jumlahTampil < sortedData.length;
    useEffect(() => {
        const penanda = penandaBawahRef.current;
        if (!masihAdaBaris || !penanda) return;
        const pengamat = new IntersectionObserver((entri) => {
            if (entri[0]?.isIntersecting) setJumlahTampil((n) => n + BARIS_PER_TAHAP);
        }, { rootMargin: "800px 0px" });
        pengamat.observe(penanda);
        return () => pengamat.disconnect();
    }, [masihAdaBaris, jumlahTampil]);

    // ===== tooltip tombol di tabel (data-tip) =====
    // tooltip CSS daisyUI tertutup header yang menempel / terpotong area tabel & tepi layar,
    // jadi di dalam tabel diganti tooltip melayang (di atas semua elemen). Hanya untuk mouse.
    const [tip, setTip] = useState<{ teks: string; x: number; y: number; bawah: boolean } | null>(null);
    const tipElRef = useRef<HTMLElement | null>(null);
    const tipRef = useRef<HTMLDivElement>(null);

    const tampilTip = (e: React.PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        const el = (e.target as HTMLElement).closest<HTMLElement>("[data-tip]");
        if (!el || el === tipElRef.current) return;
        const teks = el.getAttribute("data-tip");
        if (!teks) return;
        tipElRef.current = el;
        const rect = el.getBoundingClientRect();
        // batas atas = bawah header kolom (yang menempel / header asli); kalau tidak muat di atas, tampil di bawah
        const header = stickyHalaman ? headerSalinanWadahRef.current : areaTabelRef.current?.querySelector("thead");
        const batasAtas = header ? header.getBoundingClientRect().bottom : 0;
        const bawah = rect.top - 36 < Math.max(batasAtas, 0);
        setTip({ teks, x: rect.left + rect.width / 2, y: bawah ? rect.bottom + 6 : rect.top - 6, bawah });
    };
    const sembunyiTip = (e?: React.PointerEvent) => {
        if (e && tipElRef.current && tipElRef.current.contains(e.relatedTarget as Node)) return;
        tipElRef.current = null;
        setTip(null);
    };

    // tooltip tidak keluar layar di kiri/kanan
    useLayoutEffect(() => {
        const el = tipRef.current;
        if (!el || !tip) return;
        const lebar = el.offsetWidth;
        const kiri = Math.min(Math.max(tip.x - lebar / 2, 8), window.innerWidth - lebar - 8);
        el.style.left = `${kiri}px`;
        el.style.visibility = "visible";
    }, [tip]);

    // scroll / klik: tooltip langsung hilang (posisinya fixed)
    useEffect(() => {
        if (!tip) return;
        const tutup = () => { tipElRef.current = null; setTip(null); };
        window.addEventListener("scroll", tutup, true);
        window.addEventListener("pointerdown", tutup, true);
        return () => {
            window.removeEventListener("scroll", tutup, true);
            window.removeEventListener("pointerdown", tutup, true);
        };
    }, [tip]);

    const tooltipMelayang = tip && typeof document !== "undefined" && createPortal(
        <div
            ref={tipRef}
            role="tooltip"
            className="pointer-events-none fixed z-[9999] whitespace-nowrap rounded-md bg-neutral px-2.5 py-1 text-xs font-medium text-neutral-content shadow-lg"
            style={{ top: tip.y, left: tip.x, visibility: "hidden", transform: tip.bawah ? undefined : "translateY(-100%)" }}
        >
            {tip.teks}
        </div>,
        document.body
    );

    // geser horizontal tabel → header salinan ikut bergeser
    const sinkronGeser = (e: React.UIEvent<HTMLDivElement>) => {
        if (headerSalinanRef.current) headerSalinanRef.current.scrollLeft = e.currentTarget.scrollLeft;
    };

    const handleDownloadExcel = () => exportExcel(excelMapping);
    const handleDownloadPDF = () => {
        const headers = [['No', ...columns.map(c => c.header)]];
        exportPDF(headers, pdfMapping);
    };

    const renderIcon = (key: keyof T) => {
        if (sortConfig?.key !== key) return <ArrowUpDown size={13} className="opacity-30" />;
        return sortConfig.direction === 'asc'
            ? <ArrowUp size={13} className="text-primary" />
            : <ArrowDown size={13} className="text-primary" />;
    };

    // baris header kolom (dipakai header asli & salinan yang menempel)
    // lebar: lebar kolom dalam persen dari lebar tabel (header salinan)
    const renderBarisHeader = (lebar?: string[]) => (
        <tr className="text-[11px] uppercase tracking-wide text-base-content/60 [&>th]:whitespace-nowrap">
            <th className="bg-base-200 text-center w-[60px]" style={lebar ? { width: lebar[0] } : undefined}>No</th>
            {/* 2. Render Header Secara Dinamis */}
            {columns.map((col, idx) => {
                const gaya = lebar ? { width: lebar[idx + 1] } : undefined;
                if (col.sortKey) {
                    return (
                        <th 
                            key={idx} 
                            style={gaya}
                            className={cn("text-center bg-base-200 cursor-pointer select-none transition-colors hover:bg-base-300", col.className)} 
                            onClick={() => handleSort(col.sortKey!)}
                        >
                            <div className="flex items-center justify-center gap-1">
                                {col.header} {renderIcon(col.sortKey)}
                            </div>
                        </th>
                    );
                }
                return (
                    <th key={idx} style={gaya} className={cn("text-center bg-base-200", col.className)}>
                        {col.header}
                    </th>
                );
            })}
        </tr>
    );

    const inputSearch = (
        <label className="input w-full min-w-0 max-w-[300px] rounded-xl border-0 bg-base-200 focus-within:outline-2 focus-within:outline-primary/40">
            <Search size={18} className="text-base-content/40 shrink-0" />
            <input
                type="text"
                placeholder="Search..."
                className="grow"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); onCari?.(e.target.value); }}
            />
        </label>
    );

    const renderTombolEkspor = (ringkas: boolean) => (
        <div className={cn("flex gap-2 justify-end", ringkas ? "shrink-0" : "w-full sm:w-auto")}>
            <button 
                onClick={handleDownloadExcel} 
                className={cn(
                    "flex justify-center items-center gap-1.5 py-2 px-3 text-xs font-bold rounded-lg cursor-pointer",
                    "bg-base-200 text-base-content/80 transition-colors hover:bg-primary/10 hover:text-primary"
                )}
            >
                <FileSpreadsheet size={15} className={cn(ringkas && "hidden sm:block")} />
                {ringkas ? <><span className="sm:hidden">XLS</span><span className="hidden sm:inline">Excel</span></> : "Excel"}
            </button>
            <button 
                onClick={handleDownloadPDF} 
                className={cn(
                    "flex justify-center items-center gap-1.5 py-2 px-3 text-xs font-bold rounded-lg cursor-pointer",
                    "bg-base-200 text-base-content/80 transition-colors hover:bg-primary/10 hover:text-primary"
                )}
            >
                <FileText size={15} className={cn(ringkas && "hidden sm:block")} /> PDF
            </button>
        </div>
    );

    // mode stickyHalaman: tanpa halaman, baris ditampilkan bertahap (BARIS_PER_TAHAP) saat di-scroll mendekati bawah,
    // agar data ribuan baris tetap ringan. Search/sort/ekspor tetap memakai semua data.
    const dataTampil = stickyHalaman ? sortedData.slice(0, jumlahTampil) : paginatedData;
    const isiTabel = (
        <tbody>
            {dataTampil.length > 0 ? (
                dataTampil.map((item, index) => {
                    const nomorBaris = stickyHalaman ? index + 1 : (currentPage - 1) * itemsPerPage + index + 1;
                    return (
                        <tr key={index} className="border-base-200 transition-colors hover:bg-primary/5">
                            <th className="text-center font-medium text-base-content/50">{nomorBaris}</th>
                            {/* 3. Render Kolom Baris Secara Dinamis */}
                            {columns.map((col, colIdx) => (
                                <td key={colIdx} className={col.className}>
                                    {col.renderCell(item, index)}
                                </td>
                            ))}
                        </tr>
                    );
                })
            ) : (
                <tr>
                    <td colSpan={columns.length + 1} className="py-14">
                        <div className="flex flex-col items-center gap-3 text-base-content/50">
                            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-base-200">
                                <Inbox size={26} />
                            </span>
                            <span className="text-sm">No data available in table</span>
                        </div>
                    </td>
                </tr>
            )}
        </tbody>
    );

    const renderFooter = (ringkas: boolean) => (
        <div className={cn("flex items-center justify-between gap-3 text-xs px-1", !ringkas && "flex-col sm:flex-row")}>
            <div className="flex items-center gap-2 text-base-content/70">
                <span className={cn(ringkas && "hidden sm:inline")}>Show</span>
                <select 
                    className="select select-bordered select-sm rounded-lg w-[70px]" 
                    value={itemsPerPage} 
                    onChange={(e) => { setItemsPerPage(Number(e.target.value)); setCurrentPage(1); }}
                >
                    <option value={5}>5</option>
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                </select>
                <span className={cn("whitespace-nowrap", !ringkas && "min-w-[100px]")}><span className={cn(ringkas && "hidden sm:inline")}>entry of </span><b className="text-base-content">{sortedData.length}</b> data</span>
            </div>
            <div className="flex items-center gap-1.5">
                <button
                    className="btn btn-sm btn-ghost btn-square rounded-lg"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(p => p - 1)}
                    aria-label="Prev"
                >
                    <ChevronLeft size={16} />
                </button>
                <span className={cn("rounded-lg bg-base-200 px-3 py-1.5 text-center font-semibold whitespace-nowrap", ringkas ? "sm:min-w-[100px]" : "min-w-[100px]")}>
                    Page {currentPage} / {totalPages || 1}
                </span>
                <button
                    className="btn btn-sm btn-ghost btn-square rounded-lg"
                    disabled={currentPage === totalPages || totalPages === 0}
                    onClick={() => setCurrentPage(p => p + 1)}
                    aria-label="Next"
                >
                    <ChevronRight size={16} />
                </button>
            </div>
        </div>
    );

    if (stickyHalaman) {
        // jarak tombol & ruang yang disiapkan di toolbar untuknya
        const ruangTombol = tombolAtas && tombolDiToolbar ? ukuran.tombol + 10 : 0;

        return (
            <div className="flex w-full flex-col gap-3">
                {/* tombol atas (mis. Tambah) ikut menempel: ikut ter-scroll lalu berhenti tepat di baris toolbar.
                    top = navbar + strip (4) + padding toolbar (12) + (tinggi search 40 - tinggi tombol 36) / 2 */}
                {tombolAtas && (
                    <div className="pointer-events-none sticky top-[74px] z-30 flex justify-end pr-3 sm:top-[86px] sm:pr-4">
                        <div
                            ref={tombolAtasRef}
                            className={cn(
                                "pointer-events-auto",
                                "[&_button]:transition-[font-size,padding,gap,box-shadow] [&_button]:duration-300 [&_button]:ease-out",
                                tombolDiToolbar && "[&_button]:shadow-lg [&_button]:shadow-primary/25",
                                // HP: saat di toolbar tulisan tombol mengecil halus jadi ikon saja agar search tetap lega
                                tombolDiToolbar && "max-sm:[&_button]:gap-0 max-sm:[&_button]:px-2.5 max-sm:[&_button]:text-[0px]"
                            )}
                        >
                            {tombolAtas}
                        </div>
                    </div>
                )}
                {/* overflow-clip (bukan hidden) agar sticky di dalam kartu tetap jalan */}
                <div ref={kartuRef} className="rounded-2xl border border-base-300 bg-base-100 shadow-sm overflow-clip">
                    {/* search menempel di bawah navbar (navbar 57px di HP, 69px sm ke atas; 1px menumpuk garis bawah navbar) */}
                    <div
                        ref={toolbarRef}
                        className={cn(
                            "sticky top-[56px] sm:top-[68px] z-20 border-b",
                            "transition-[background-color,box-shadow,border-color] duration-300 ease-out",
                            toolbarMenempel
                                ? "bg-base-100 shadow-md border-base-300"
                                : "bg-base-100 border-base-300"
                        )}
                    >
                        <div className="h-1 bg-linear-to-r from-primary to-blue-400" />
                        <div className="flex items-center gap-2 p-3 sm:gap-3 sm:px-4">
                            {inputSearch}
                            {/* sisi kanan bergeser halus memberi ruang saat tombol atas turun ke toolbar */}
                            <div
                                className="ml-auto flex shrink-0 items-center gap-2 transition-[margin] duration-300 ease-out sm:gap-3"
                                style={{ marginRight: ruangTombol }}
                            >
                                {/* periode dll: di layar besar satu baris dengan search */}
                                {toolbarExtra && <div className="hidden shrink-0 lg:block">{toolbarExtra}</div>}
                                {renderTombolEkspor(true)}
                            </div>
                        </div>
                    </div>

                    {/* periode dll di HP/tablet: ikut tergulung (tidak menempel) agar layar tidak sempit */}
                    {toolbarExtra && (
                        <div className="border-b border-base-300 p-3 sm:px-4 lg:hidden">{toolbarExtra}</div>
                    )}

                    {/* header kolom yang menempel: menutupi header asli persis (margin bawah negatif),
                        lalu sticky asli di bawah toolbar. Header asli tetap ada untuk menentukan lebar kolom. */}
                    <div
                        ref={headerSalinanWadahRef}
                        className={cn(
                            "sticky z-10 top-[calc(56px+var(--tinggi-toolbar))] sm:top-[calc(68px+var(--tinggi-toolbar))]",
                            "transition-shadow duration-300 ease-out",
                            headerMenempel ? "shadow-md" : "shadow-none",
                            ukuran.header === 0 && "invisible"
                        )}
                        style={{ "--tinggi-toolbar": `${ukuran.toolbar}px`, marginBottom: -ukuran.header } as React.CSSProperties}
                    >
                        <div ref={headerSalinanRef} className="overflow-hidden">
                            {/* min-width 100% + kolom persen: tetap sejajar walau ukuran sedikit tertinggal */}
                            <table className="table table-fixed" style={{ width: lebarKolom.tabel || undefined, minWidth: "100%" }}>
                                <thead>{renderBarisHeader(lebarKolom.tabel ? lebarKolom.kolom.map((l) => `${(l / lebarKolom.tabel) * 100}%`) : undefined)}</thead>
                            </table>
                        </div>
                    </div>

                    <div
                        ref={areaTabelRef}
                        className="tabel-tooltip overflow-x-auto"
                        onScroll={sinkronGeser}
                        onPointerOver={tampilTip}
                        onPointerOut={sembunyiTip}
                    >
                        <table ref={tabelRef} className="table table-hovered">
                            {/* header asli: tertutup header salinan, hanya untuk lebar kolom */}
                            <thead ref={headerAsliRef} aria-hidden>{renderBarisHeader()}</thead>
                            {isiTabel}
                        </table>
                    </div>
                    {tooltipMelayang}
                    {/* penanda: terlihat (mendekati bawah) → baris berikutnya ditampilkan */}
                    {jumlahTampil < sortedData.length && <div ref={penandaBawahRef} className="h-px" />}

                    {/* footer (jumlah data) menempel di bawah layar selama tabel masih berlanjut */}
                    <div
                        ref={footerRef}
                        className={cn(
                            "sticky bottom-0 z-20 border-t border-base-300 px-3 py-2.5 sm:px-4",
                            "transition-[background-color,box-shadow] duration-300 ease-out",
                            footerMenempel
                                ? "bg-base-100 shadow-[0_-6px_16px_rgba(0,0,0,0.06)]"
                                : "bg-base-100"
                        )}
                    >
                        <p className="px-1 text-xs text-base-content/70">
                            Total <b className="text-base-content">{sortedData.length.toLocaleString("id-ID")}</b> data
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-4 w-full">
            <div className={cn("rounded-2xl border border-base-300 bg-base-100 shadow-sm overflow-hidden flex flex-col")}>
                <div className="h-1 bg-linear-to-r from-primary to-blue-400" />
                <div className="border-b border-base-300 p-3 sm:px-4 bg-base-100 z-10">
                    <div className="flex flex-col sm:flex-row justify-between items-center gap-3">
                        {inputSearch}
                        {toolbarExtra}
                        {renderTombolEkspor(false)}
                    </div>
                </div>
                
                <div
                    ref={areaTabelRef}
                    className={cn("tabel-tooltip overflow-auto", tinggiTabel === null && "max-h-[390px]")}
                    onPointerOver={tampilTip}
                    onPointerOut={sembunyiTip}
                    style={tinggiTabel !== null ? { height: tinggiTabel } : undefined}
                >
                    <table className="table table-hovered table-pin-rows">
                        <thead>{renderBarisHeader()}</thead>
                        {isiTabel}
                    </table>
                </div>
                {tooltipMelayang}
                
                <div ref={footerRef} className="border-t border-base-300 p-3 sm:px-4 bg-base-100 z-10">
                    {renderFooter(false)}
                </div>
            </div>
        </div>
    );
}
