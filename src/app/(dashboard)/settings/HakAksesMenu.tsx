'use client';

import { Button } from "@/src/components/ui/Button";
import { useToast } from "@/src/context/ToastContext";
import { simpanPengaturan } from "@/src/features/pengaturan/action";
import { cn } from "@/src/lib/cn";
import { bacaHakAkses, DAFTAR_AKSI, DAFTAR_MENU, HAK_AKSES_BAWAAN, punyaMenuAksi, ROLE_DIATUR } from "@/src/lib/roleAccess";
import { HakAkses, PengaturanResponse, RoleDiatur } from "@/src/types/pengaturan";
import { Check, Info, LogIn, MousePointerClick, RotateCcw, Save, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { Fragment, useRef, useState } from "react";
import { InfoTerakhirDiubah } from "./IdentitasKoperasi";

interface HakAksesMenuProps {
    pengaturan: PengaturanResponse;
}

const salin = (h: HakAkses): HakAkses => JSON.parse(JSON.stringify(h));
const GRUP = [...new Set(DAFTAR_MENU.map((m) => m.grup))];
const GRUP_AKSI = [...new Set(DAFTAR_AKSI.map((a) => a.grup))];
// aksi untuk beberapa menu (mis. 4 menu pinjaman) → nama grupnya
const namaMenu = (path: string | string[]) => Array.isArray(path)
    ? DAFTAR_MENU.find((m) => m.path === path[0])?.grup ?? path.join(", ")
    : DAFTAR_MENU.find((m) => m.path === path)?.nama ?? path;
// Anggota tidak bisa diatur menu & izin aksinya (selalu bawaan), agar tidak salah centang
const ROLE_TABEL = ROLE_DIATUR.filter((r) => r !== "Anggota");

function Centang({ aktif, onClick, label, nonaktif }: { aktif: boolean; onClick: () => void; label: string; nonaktif?: boolean }) {
    return (
        <button
            type="button"
            role="checkbox"
            aria-checked={aktif}
            aria-label={label}
            title={label}
            onClick={onClick}
            disabled={nonaktif}
            className={cn(
                "mx-auto flex h-6 w-6 items-center justify-center rounded-md border-2 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-30",
                aktif ? "border-primary bg-primary text-primary-content" : "border-base-300 hover:border-primary/50"
            )}
        >
            {aktif && <Check size={14} strokeWidth={3} />}
        </button>
    );
}

export default function HakAksesMenu({ pengaturan }: HakAksesMenuProps) {
    const router = useRouter();
    const { showToast } = useToast();
    const awal = bacaHakAkses(pengaturan.data.hakAkses);
    const [hak, setHak] = useState<HakAkses>(() => salin(awal));
    const satuTabAdminAwal = pengaturan.data.satuTabAdmin !== "0";
    const [satuTabAdmin, setSatuTabAdmin] = useState(satuTabAdminAwal);
    const [menyimpan, setMenyimpan] = useState(false);
    const sedangSimpan = useRef(false);

    const adaPerubahan = JSON.stringify(hak) !== JSON.stringify(awal) || satuTabAdmin !== satuTabAdminAwal;
    const samaBawaan = JSON.stringify(hak) === JSON.stringify(HAK_AKSES_BAWAAN) && satuTabAdmin;

    const ubahAksi = (role: RoleDiatur, aksi: string) => {
        setHak((lama) => {
            const baru = salin(lama);
            const r = baru[role];
            r.aksi = r.aksi.includes(aksi) ? r.aksi.filter((a) => a !== aksi) : [...r.aksi, aksi];
            return baru;
        });
    };

    const ubahMenu = (role: RoleDiatur, path: string) => {
        setHak((lama) => {
            const baru = salin(lama);
            const r = baru[role];
            r.menu = r.menu.includes(path) ? r.menu.filter((p) => p !== path) : [...r.menu, path];
            // halaman awal harus menu yang masih boleh dibuka
            if (!r.menu.includes(r.halamanAwal)) r.halamanAwal = DAFTAR_MENU.find((m) => r.menu.includes(m.path))?.path ?? "";
            return baru;
        });
    };

    const handleSimpan = async () => {
        if (sedangSimpan.current) return;
        const kosong = ROLE_DIATUR.find((r) => hak[r].menu.length === 0);
        if (kosong) return showToast(`${kosong} minimal harus punya 1 menu.`, "warning");

        sedangSimpan.current = true;
        setMenyimpan(true);
        try {
            const hakSamaBawaan = JSON.stringify(hak) === JSON.stringify(HAK_AKSES_BAWAAN);
            const hasil = await simpanPengaturan({ hakAkses: hakSamaBawaan ? "" : JSON.stringify(hak), satuTabAdmin: satuTabAdmin ? "1" : "0" });
            if (hasil.error) {
                showToast(hasil.error, "error");
                return;
            }
            showToast("Hak akses tersimpan. Berlaku untuk pengguna paling lambat 30 detik lagi.", "success");
            router.refresh();
        } catch {
            showToast("Gagal terhubung ke server. Periksa koneksi lalu coba lagi.", "error");
        } finally {
            sedangSimpan.current = false;
            setMenyimpan(false);
        }
    };

    return (
        <div className="flex flex-col gap-3">
            {/* menu per role */}
            <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
                <div className="flex items-center gap-3 border-b border-base-200 px-5 py-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <ShieldCheck size={18} />
                    </span>
                    <div className="min-w-0">
                        <h2 className="font-bold">Menu yang Boleh Dibuka</h2>
                        <p className="text-xs text-base-content/60">Admin selalu bisa membuka semua menu, termasuk Pengaturan.</p>
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-base-200 text-xs text-base-content/60">
                                <th className="px-4 py-2.5 text-left font-semibold @md:px-5">Menu</th>
                                {ROLE_TABEL.map((r) => (
                                    <th key={r} className="w-[68px] px-1 py-2.5 text-center font-semibold @md:w-24 @md:px-2">
                                        {r}
                                        <span className="block text-[10px] font-normal text-base-content/40">{hak[r].menu.length} menu</span>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {GRUP.map((grup) => (
                                <Fragment key={grup}>
                                    <tr className="bg-base-200/50">
                                        <td colSpan={ROLE_TABEL.length + 1} className="px-4 py-1.5 @md:px-5 text-[11px] font-semibold uppercase tracking-wider text-base-content/50">{grup}</td>
                                    </tr>
                                    {DAFTAR_MENU.filter((m) => m.grup === grup).map((m) => (
                                        <tr key={m.path} className="border-b border-base-200 last:border-0 hover:bg-base-200/30">
                                            <td className="px-4 py-2.5 font-medium @md:px-5">{m.nama}</td>
                                            {ROLE_TABEL.map((r) => (
                                                <td key={r} className="px-1 py-2.5 text-center @md:px-2">
                                                    <Centang aktif={hak[r].menu.includes(m.path)} onClick={() => ubahMenu(r, m.path)} label={`${m.nama} untuk ${r}`} />
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </Fragment>
                            ))}
                        </tbody>
                    </table>
                </div>
                <p className="flex items-start gap-2 border-t border-base-200 px-5 py-3 text-xs text-base-content/50">
                    <Info size={14} className="mt-px shrink-0" />
                    Menu yang dicentang hanya bisa dibuka. Tombol tambah, edit, hapus, dan proses di dalamnya diatur di Izin Aksi di bawah.
                </p>
            </div>

            {/* izin aksi per role */}
            <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
                <div className="flex items-center gap-3 border-b border-base-200 px-5 py-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <MousePointerClick size={18} />
                    </span>
                    <div className="min-w-0">
                        <h2 className="font-bold">Izin Aksi</h2>
                        <p className="text-xs text-base-content/60">Apa yang boleh dilakukan di dalam menu. Admin selalu boleh semua.</p>
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-base-200 text-xs text-base-content/60">
                                <th className="px-4 py-2.5 text-left font-semibold @md:px-5">Aksi</th>
                                {ROLE_TABEL.map((r) => (
                                    <th key={r} className="w-[68px] px-1 py-2.5 text-center font-semibold @md:w-24 @md:px-2">
                                        {r}
                                        <span className="block text-[10px] font-normal text-base-content/40">{hak[r].aksi.length} izin</span>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {GRUP_AKSI.map((grup) => (
                                <Fragment key={grup}>
                                    <tr className="bg-base-200/50">
                                        <td colSpan={ROLE_TABEL.length + 1} className="px-4 py-1.5 @md:px-5 text-[11px] font-semibold uppercase tracking-wider text-base-content/50">{grup}</td>
                                    </tr>
                                    {DAFTAR_AKSI.filter((a) => a.grup === grup).map((a) => (
                                        <tr key={a.id} className="border-b border-base-200 last:border-0 hover:bg-base-200/30">
                                            <td className="px-4 py-2.5 font-medium @md:px-5">{a.nama}</td>
                                            {ROLE_TABEL.map((r) => {
                                                const punyaMenu = punyaMenuAksi(hak[r].menu, a);
                                                return (
                                                    <td key={r} className="px-1 py-2.5 text-center @md:px-2">
                                                        <Centang
                                                            aktif={punyaMenu && hak[r].aksi.includes(a.id)}
                                                            onClick={() => ubahAksi(r, a.id)}
                                                            nonaktif={!punyaMenu}
                                                            label={punyaMenu ? `${a.nama} untuk ${r}` : `${r} belum diberi menu ${namaMenu(a.menu)}`}
                                                        />
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                    ))}
                                </Fragment>
                            ))}
                        </tbody>
                    </table>
                </div>
                <p className="flex items-start gap-2 border-t border-base-200 px-5 py-3 text-xs text-base-content/50">
                    <Info size={14} className="mt-px shrink-0" />
                    Kotak yang pudar berarti role itu belum diberi menunya. Batas hari edit/hapus transaksi tetap mengikuti Aturan Transaksi.
                </p>
            </div>

            {/* setelah login */}
            <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
                <div className="flex items-center gap-3 border-b border-base-200 px-5 py-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <LogIn size={18} />
                    </span>
                    <div className="min-w-0">
                        <h2 className="font-bold">Setelah Login</h2>
                        <p className="text-xs text-base-content/60">Halaman pertama yang dibuka, dan apakah aplikasi dibatasi 1 tab.</p>
                    </div>
                </div>
                <div className="divide-y divide-base-200">
                    <div className="flex flex-col gap-3 px-5 py-3.5 @xl:flex-row @xl:items-center">
                        <p className="w-24 shrink-0 font-semibold">Admin</p>
                        <p className="min-w-0 flex-1 text-xs text-base-content/60">Halaman awal Dashboard.</p>
                        <label className="flex shrink-0 cursor-pointer items-center gap-2 text-sm">
                            <input
                                type="checkbox"
                                className="toggle toggle-primary toggle-sm"
                                checked={satuTabAdmin}
                                onChange={(e) => setSatuTabAdmin(e.target.checked)}
                            />
                            Hanya 1 tab
                        </label>
                    </div>
                    {ROLE_DIATUR.map((r) => (
                        <div key={r} className="flex flex-col gap-3 px-5 py-3.5 @xl:flex-row @xl:items-center">
                            <p className="w-24 shrink-0 font-semibold">{r}</p>
                            <label className="flex min-w-0 flex-1 items-center gap-2">
                                <span className="shrink-0 text-xs text-base-content/60">Halaman awal</span>
                                <select
                                    value={hak[r].halamanAwal}
                                    onChange={(e) => setHak((lama) => { const baru = salin(lama); baru[r].halamanAwal = e.target.value; return baru; })}
                                    className="select select-sm h-10 min-w-0 flex-1 rounded-xl"
                                    disabled={hak[r].menu.length === 0}
                                >
                                    {hak[r].menu.length === 0 && <option value="">Belum ada menu</option>}
                                    {DAFTAR_MENU.filter((m) => hak[r].menu.includes(m.path)).map((m) => (
                                        <option key={m.path} value={m.path}>{m.nama}</option>
                                    ))}
                                </select>
                            </label>
                            <label className="flex shrink-0 cursor-pointer items-center gap-2 text-sm">
                                <input
                                    type="checkbox"
                                    className="toggle toggle-primary toggle-sm"
                                    checked={hak[r].satuTab}
                                    onChange={(e) => setHak((lama) => { const baru = salin(lama); baru[r].satuTab = e.target.checked; return baru; })}
                                />
                                Hanya 1 tab
                            </label>
                        </div>
                    ))}
                </div>
                <p className="flex items-start gap-2 border-t border-base-200 px-5 py-3 text-xs text-base-content/50">
                    <Info size={14} className="mt-px shrink-0" />
                    &quot;Hanya 1 tab&quot; mencegah aplikasi dibuka di banyak tab sekaligus.
                </p>
            </div>

            <div className="flex flex-col gap-3 rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm @xl:flex-row @xl:items-center @xl:justify-between">
                <p className="text-xs text-base-content/50"><InfoTerakhirDiubah info={pengaturan.terakhirDiubah} /></p>
                <div className="flex flex-wrap gap-2">
                    {!samaBawaan && (
                        <button type="button" onClick={() => { setHak(salin(HAK_AKSES_BAWAAN)); setSatuTabAdmin(true); }} className="btn btn-ghost h-11 flex-1 gap-2 rounded-xl text-sm @xl:flex-none">
                            <RotateCcw size={15} /> Kembali ke bawaan
                        </button>
                    )}
                    <Button type="button" onClick={handleSimpan} variant="primary" isLoading={menyimpan} disabled={!adaPerubahan} className="h-11 flex-1 gap-2 rounded-xl @xl:flex-none">
                        <Save size={16} /> Simpan Perubahan
                    </Button>
                </div>
            </div>
        </div>
    );
}
