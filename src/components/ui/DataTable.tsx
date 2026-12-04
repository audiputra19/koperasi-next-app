'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown, ChevronLeft, ChevronRight, FileSpreadsheet, FileText, Inbox, Search } from 'lucide-react';
import { cn } from "@/src/lib/cn";
import { useDataTable } from "@/src/hooks/useDataTable";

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
}

// tinggi minimal area tabel (= tinggi lama, pas di layar kecil)
const TINGGI_MIN = 390;

export default function DataTable<T extends Record<string, unknown>>({
    dataAwal,
    columns,
    searchKeys,
    filenameExport = "export-data",
    excelMapping,
    pdfMapping,
    toolbarExtra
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
    }, []);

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

    return (
        <div className="space-y-4 w-full">
            <div className={cn("rounded-2xl border border-base-300 bg-base-100 shadow-sm overflow-hidden flex flex-col")}>
                <div className="h-1 bg-linear-to-r from-primary to-blue-400" />
                <div className="border-b border-base-300 p-3 sm:px-4 bg-base-100 z-10">
                    <div className="flex flex-col sm:flex-row justify-between items-center gap-3">
                        <label className="input w-full max-w-[300px] rounded-xl border-0 bg-base-200 focus-within:outline-2 focus-within:outline-primary/40">
                            <Search size={18} className="text-base-content/40 shrink-0" />
                            <input
                                type="text"
                                placeholder="Search..."
                                className="grow"
                                value={searchQuery}
                                onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                            />
                        </label>
                        {toolbarExtra}
                        <div className="flex gap-2 w-full sm:w-auto justify-end">
                            <button 
                                onClick={handleDownloadExcel} 
                                className={cn(
                                    "flex justify-center items-center gap-1.5 py-2 px-3 text-xs font-bold rounded-lg cursor-pointer",
                                    "bg-base-200 text-base-content/80 transition-colors hover:bg-primary/10 hover:text-primary"
                                )}
                            >
                                <FileSpreadsheet size={15} /> Excel
                            </button>
                            <button 
                                onClick={handleDownloadPDF} 
                                className={cn(
                                    "flex justify-center items-center gap-1.5 py-2 px-3 text-xs font-bold rounded-lg cursor-pointer",
                                    "bg-base-200 text-base-content/80 transition-colors hover:bg-primary/10 hover:text-primary"
                                )}
                            >
                                <FileText size={15} /> PDF
                            </button>
                        </div>
                    </div>
                </div>
                
                <div
                    ref={areaTabelRef}
                    className={cn("overflow-auto", tinggiTabel === null && "max-h-[390px]")}
                    style={tinggiTabel !== null ? { height: tinggiTabel } : undefined}
                >
                    <table className="table table-hovered table-pin-rows">
                        <thead>
                            <tr className="text-[11px] uppercase tracking-wide text-base-content/60 [&>th]:whitespace-nowrap">
                                <th className="bg-base-200 text-center w-[60px]">No</th>
                                {/* 2. Render Header Secara Dinamis */}
                                {columns.map((col, idx) => {
                                    if (col.sortKey) {
                                        return (
                                            <th 
                                                key={idx} 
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
                                        <th key={idx} className={cn("text-center bg-base-200", col.className)}>
                                            {col.header}
                                        </th>
                                    );
                                })}
                            </tr>
                        </thead>
                        <tbody>
                            {paginatedData.length > 0 ? (
                                paginatedData.map((item, index) => {
                                    const nomorBaris = (currentPage - 1) * itemsPerPage + index + 1;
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
                    </table>
                </div>
                
                <div ref={footerRef} className="border-t border-base-300 p-3 sm:px-4 bg-base-100 z-10">
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs px-1">
                        <div className="flex items-center gap-2 text-base-content/70">
                            <span>Show</span>
                            <select 
                                className="select select-bordered select-sm rounded-lg w-[70px]" 
                                value={itemsPerPage} 
                                onChange={(e) => { setItemsPerPage(Number(e.target.value)); setCurrentPage(1); }}
                            >
                                <option value={5}>5</option>
                                <option value={10}>10</option>
                                <option value={25}>25</option>
                            </select>
                            <span className="min-w-[100px]">entry of <b className="text-base-content">{sortedData.length}</b> data</span>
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
                            <span className="min-w-[100px] rounded-lg bg-base-200 px-3 py-1.5 text-center font-semibold">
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
                </div>
            </div>
        </div>
    );
}
