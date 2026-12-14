'use client';

import { Button } from "@/src/components/ui/Button";
import { useToast } from "@/src/context/ToastContext";
import { simpanLogo, simpanPengaturan } from "@/src/features/pengaturan/action";
import { cn } from "@/src/lib/cn";
import { Pengaturan, PengaturanResponse } from "@/src/types/pengaturan";
import { Building2, Eye, ImageUp, PenLine, ReceiptText, RotateCcw, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

interface IdentitasKoperasiProps {
    pengaturan: PengaturanResponse;
    logo: string; // data URL, "" = logo bawaan
}

const BATAS_LOGO = 60000; // panjang data URL maksimal (sama dengan backend)

// kecilkan gambar di browser (sisi terpanjang 256px) agar tersimpan ringan di pengaturan
async function kompresLogo(file: File): Promise<string> {
    const url = URL.createObjectURL(file);
    try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const el = new window.Image();
            el.onload = () => resolve(el);
            el.onerror = () => reject(new Error("Gambar tidak bisa dibaca."));
            el.src = url;
        });
        for (const sisi of [256, 192, 128]) {
            const skala = Math.min(1, sisi / Math.max(img.width, img.height));
            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Math.round(img.width * skala));
            canvas.height = Math.max(1, Math.round(img.height * skala));
            canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
            for (const [tipe, mutu] of [["image/png", undefined], ["image/webp", 0.9], ["image/jpeg", 0.85]] as const) {
                const hasil = canvas.toDataURL(tipe, mutu);
                if (hasil.startsWith(`data:${tipe}`) && hasil.length <= BATAS_LOGO) return hasil;
            }
        }
        throw new Error("Gambar terlalu rumit untuk dijadikan logo. Coba gambar lain.");
    } finally {
        URL.revokeObjectURL(url);
    }
}

type KunciIdentitas = "namaKoperasi" | "alamat" | "telepon1" | "telepon2" | "pesanStruk" | "ukuranStruk"
    | "ttdKoperasiNama" | "ttdKoperasiJabatan" | "ttdHrdNama" | "ttdHrdJabatan";
const KUNCI: KunciIdentitas[] = ["namaKoperasi", "alamat", "telepon1", "telepon2", "pesanStruk", "ukuranStruk", "ttdKoperasiNama", "ttdKoperasiJabatan", "ttdHrdNama", "ttdHrdJabatan"];

export function InfoTerakhirDiubah({ info }: { info: PengaturanResponse["terakhirDiubah"] }) {
    if (!info?.tanggalUbah) return <span>Masih memakai pengaturan bawaan.</span>;
    return (
        <span>
            Terakhir diubah {new Date(info.tanggalUbah).toLocaleString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
            {info.userUbah ? ` oleh ${info.userUbah}` : ""}
        </span>
    );
}

function Kolom({ label, children, ket }: { label: string; children: React.ReactNode; ket?: string }) {
    return (
        <div>
            <label className="mb-1.5 block text-sm font-medium text-base-content/80">{label}</label>
            {children}
            {ket && <p className="mt-1 text-[11px] text-base-content/50">{ket}</p>}
        </div>
    );
}

export default function IdentitasKoperasi({ pengaturan, logo: logoServer }: IdentitasKoperasiProps) {
    const router = useRouter();
    const { showToast } = useToast();
    const awal = pengaturan.data;
    const [isi, setIsi] = useState<Pick<Pengaturan, KunciIdentitas>>(() => Object.fromEntries(KUNCI.map((k) => [k, awal[k]])) as Pick<Pengaturan, KunciIdentitas>);
    const [menyimpan, setMenyimpan] = useState(false);
    const sedangSimpan = useRef(false);

    const ubah = (k: KunciIdentitas, v: string) => setIsi((lama) => ({ ...lama, [k]: v }));
    const [logoBaru, setLogoBaru] = useState<string | null>(null); // null = belum dipilih
    const [simpanLogoJalan, setSimpanLogoJalan] = useState(false);
    const inputLogoRef = useRef<HTMLInputElement>(null);
    // logo yang baru disimpan langsung dipakai, tanpa menunggu halaman dimuat ulang
    const [logoTersimpan, setLogoTersimpan] = useState<string | null>(null);
    const logo = logoTersimpan ?? logoServer;
    const logoTampil = logoBaru ?? (logo || "/logo-koperasi");

    const pilihLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        if (!file.type.startsWith("image/")) return showToast("Pilih file gambar (PNG, JPG, atau WEBP).", "warning");
        if (file.size > 5 * 1024 * 1024) return showToast("Ukuran gambar maksimal 5 MB.", "warning");
        try {
            setLogoBaru(await kompresLogo(file));
        } catch (error) {
            showToast(error instanceof Error ? error.message : "Gambar tidak bisa dibaca.", "error");
        }
    };

    const kirimLogo = async (nilai: string) => {
        if (simpanLogoJalan) return;
        setSimpanLogoJalan(true);
        try {
            const hasil = await simpanLogo(nilai);
            if (hasil.error) return showToast(hasil.error, "error");
            // perbarui cache gambar browser lalu ganti logo di pratinjau & sidebar seketika
            await fetch("/logo-koperasi", { cache: "reload" }).catch(() => null);
            setLogoTersimpan(nilai);
            setLogoBaru(null);
            showToast(nilai ? "Logo tersimpan." : "Logo dikembalikan ke bawaan.", "success");
            window.dispatchEvent(new Event("logo-koperasi-berubah"));
            router.refresh();
        } catch {
            showToast("Gagal terhubung ke server. Periksa koneksi lalu coba lagi.", "error");
        } finally {
            setSimpanLogoJalan(false);
        }
    };
    const adaPerubahan = KUNCI.some((k) => isi[k] !== awal[k]);

    const handleSimpan = async (e: React.FormEvent) => {
        e.preventDefault();
        if (sedangSimpan.current) return;
        sedangSimpan.current = true;
        setMenyimpan(true);
        try {
            const hasil = await simpanPengaturan(isi);
            if (hasil.error) {
                showToast(hasil.error, "error");
                return;
            }
            showToast("Identitas koperasi & struk tersimpan.", "success");
            router.refresh();
        } catch {
            showToast("Gagal terhubung ke server. Periksa koneksi lalu coba lagi.", "error");
        } finally {
            sedangSimpan.current = false;
            setMenyimpan(false);
        }
    };

    return (
        <form onSubmit={handleSimpan} className="grid grid-cols-1 gap-3 @4xl:grid-cols-[minmax(0,1fr)_340px] @4xl:items-start">
            <div className="flex min-w-0 flex-col gap-3">
                {/* identitas */}
                <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
                    <div className="flex items-center gap-3 border-b border-base-200 px-5 py-4">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <Building2 size={18} />
                        </span>
                        <div className="min-w-0">
                            <h2 className="font-bold">Identitas Koperasi</h2>
                            <p className="text-xs text-base-content/60">Tampil di kop laporan cetak (Kasir, Detail, Rekap, Rugi Laba) dan struk.</p>
                        </div>
                    </div>
                    <div className="space-y-4 p-5">
                        <Kolom label="Nama Koperasi">
                            <input required maxLength={255} value={isi.namaKoperasi} onChange={(e) => ubah("namaKoperasi", e.target.value)} className="input h-11 w-full rounded-xl" />
                        </Kolom>
                        <Kolom label="Alamat">
                            <input maxLength={255} value={isi.alamat} onChange={(e) => ubah("alamat", e.target.value)} className="input h-11 w-full rounded-xl" />
                        </Kolom>
                        <div className="grid grid-cols-1 gap-4 @md:grid-cols-2">
                            <Kolom label="Telepon 1">
                                <input maxLength={50} inputMode="tel" value={isi.telepon1} onChange={(e) => ubah("telepon1", e.target.value)} className="input h-11 w-full rounded-xl" />
                            </Kolom>
                            <Kolom label="Telepon 2" ket="Kosongkan jika tidak ada.">
                                <input maxLength={50} inputMode="tel" value={isi.telepon2} onChange={(e) => ubah("telepon2", e.target.value)} className="input h-11 w-full rounded-xl" />
                            </Kolom>
                        </div>
                    </div>
                </div>

                {/* logo */}
                <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
                    <div className="flex items-center gap-3 border-b border-base-200 px-5 py-4">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <ImageUp size={18} />
                        </span>
                        <div className="min-w-0">
                            <h2 className="font-bold">Logo Koperasi</h2>
                            <p className="text-xs text-base-content/60">Tampil di sidebar, halaman login, dan kop laporan cetak.</p>
                        </div>
                    </div>
                    <div className="flex flex-col gap-4 p-5 @md:flex-row @md:items-center">
                        <span className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border border-base-300 bg-white p-2 shadow-sm">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={logoTampil} alt="Logo koperasi" className="max-h-full max-w-full object-contain" />
                        </span>
                        <div className="flex min-w-0 flex-1 flex-col gap-2">
                            <p className="text-xs text-base-content/60">
                                {logoBaru ? "Logo baru belum disimpan." : logo ? "Memakai logo yang diunggah Admin." : "Memakai logo bawaan aplikasi."}
                                {" "}Gambar persegi dengan latar putih/transparan paling rapi; ukurannya dikecilkan otomatis.
                            </p>
                            <input ref={inputLogoRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={pilihLogo} />
                            <div className="flex flex-wrap gap-2">
                                {logoBaru ? (
                                    <>
                                        <Button type="button" variant="primary" isLoading={simpanLogoJalan} onClick={() => kirimLogo(logoBaru)} className="h-10 gap-2 rounded-xl">
                                            <Save size={15} /> Simpan Logo
                                        </Button>
                                        <button type="button" onClick={() => setLogoBaru(null)} className="btn btn-ghost h-10 rounded-xl text-sm">Batal</button>
                                    </>
                                ) : (
                                    <>
                                        <button type="button" onClick={() => inputLogoRef.current?.click()} className="btn h-10 gap-2 rounded-xl text-sm">
                                            <ImageUp size={15} /> Pilih Gambar
                                        </button>
                                        {logo && (
                                            <button type="button" disabled={simpanLogoJalan} onClick={() => kirimLogo("")} className="btn btn-ghost h-10 gap-2 rounded-xl text-sm">
                                                <RotateCcw size={15} /> Pakai bawaan
                                            </button>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* struk */}
                <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
                    <div className="flex items-center gap-3 border-b border-base-200 px-5 py-4">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <ReceiptText size={18} />
                        </span>
                        <div className="min-w-0">
                            <h2 className="font-bold">Struk Kasir</h2>
                            <p className="text-xs text-base-content/60">Dipakai saat kasir menekan Simpan &amp; Cetak.</p>
                        </div>
                    </div>
                    <div className="space-y-4 p-5">
                        <Kolom label="Pesan di bawah struk">
                            <input maxLength={255} value={isi.pesanStruk} onChange={(e) => ubah("pesanStruk", e.target.value)} className="input h-11 w-full rounded-xl" placeholder="Terima kasih atas kunjungan Anda" />
                        </Kolom>
                        <div>
                            <p className="mb-1.5 text-sm font-medium text-base-content/80">Ukuran kertas printer</p>
                            <div className="grid grid-cols-2 gap-2">
                                {[{ v: "58", ket: "Printer kecil" }, { v: "80", ket: "Printer standar" }].map((u) => (
                                    <button
                                        key={u.v}
                                        type="button"
                                        onClick={() => ubah("ukuranStruk", u.v)}
                                        className={cn(
                                            "rounded-xl border p-3 text-left transition-colors cursor-pointer",
                                            isi.ukuranStruk === u.v ? "border-primary bg-primary/5" : "border-base-300 hover:bg-base-200/60"
                                        )}
                                    >
                                        <span className={cn("block text-sm font-bold", isi.ukuranStruk === u.v && "text-primary")}>{u.v} mm</span>
                                        <span className="block text-xs text-base-content/60">{u.ket}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* penanda tangan laporan Rekap Tagihan Koperasi */}
                <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
                    <div className="flex items-center gap-3 border-b border-base-200 px-5 py-4">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <PenLine size={18} />
                        </span>
                        <div className="min-w-0">
                            <h2 className="font-bold">Tanda Tangan Rekap Tagihan</h2>
                            <p className="text-xs text-base-content/60">Tampil di bawah laporan Rekap Tagihan Koperasi. Nama kosong = garis untuk ditulis tangan.</p>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 gap-4 p-5 @md:grid-cols-2">
                        <Kolom label="Dibuat oleh (nama)">
                            <input maxLength={100} value={isi.ttdKoperasiNama} onChange={(e) => ubah("ttdKoperasiNama", e.target.value)} className="input h-11 w-full rounded-xl" />
                        </Kolom>
                        <Kolom label="Jabatan">
                            <input maxLength={100} value={isi.ttdKoperasiJabatan} onChange={(e) => ubah("ttdKoperasiJabatan", e.target.value)} className="input h-11 w-full rounded-xl" placeholder="Ka. Koperasi" />
                        </Kolom>
                        <Kolom label="Mengetahui (nama)">
                            <input maxLength={100} value={isi.ttdHrdNama} onChange={(e) => ubah("ttdHrdNama", e.target.value)} className="input h-11 w-full rounded-xl" />
                        </Kolom>
                        <Kolom label="Jabatan">
                            <input maxLength={100} value={isi.ttdHrdJabatan} onChange={(e) => ubah("ttdHrdJabatan", e.target.value)} className="input h-11 w-full rounded-xl" placeholder="Ka. HRD" />
                        </Kolom>
                    </div>
                </div>
            </div>

            {/* pratinjau + simpan */}
            <div className="flex min-w-0 flex-col gap-3 @4xl:sticky @4xl:top-[80px]">
                <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
                    <div className="flex items-center gap-2 border-b border-base-200 px-4 py-3 text-sm font-semibold">
                        <Eye size={16} className="text-base-content/50" /> Pratinjau
                    </div>
                    <div className="space-y-3 bg-base-200/50 p-4">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-base-content/50">Kop laporan</p>
                        <div className="rounded-lg bg-white p-3 text-black shadow-sm">
                            <p className="text-[11px] font-bold">LAPORAN KASIR</p>
                            <p className="break-words text-[11px] font-semibold">{isi.namaKoperasi || "-"}</p>
                            {isi.alamat && <p className="break-words text-[10px]">{isi.alamat}</p>}
                            {isi.telepon1 && <p className="text-[10px]">{isi.telepon1}</p>}
                            {isi.telepon2 && <p className="text-[10px]">{isi.telepon2}</p>}
                        </div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-base-content/50">Struk ({isi.ukuranStruk} mm)</p>
                        <div className={cn("mx-auto rounded-lg bg-white p-3 font-mono text-[10px] leading-snug text-black shadow-sm", isi.ukuranStruk === "58" ? "w-[170px]" : "w-[230px]")}>
                            <p className="break-words text-center font-bold">{isi.namaKoperasi || "-"}</p>
                            {isi.alamat && <p className="break-words text-center">{isi.alamat}</p>}
                            {(isi.telepon1 || isi.telepon2) && <p className="break-words text-center">{[isi.telepon1, isi.telepon2].filter(Boolean).join(" / ")}</p>}
                            <div className="my-1.5 border-t border-dashed border-black" />
                            <p className="text-center font-bold">BUKTI PEMBAYARAN</p>
                            <div className="my-1.5 border-t border-dashed border-black" />
                            <p className="flex justify-between"><span>Kopi Susu</span><span>2 x 5.000</span></p>
                            <p className="flex justify-between font-bold"><span>TOTAL</span><span>10.000</span></p>
                            <div className="my-1.5 border-t border-dashed border-black" />
                            <p className="break-words text-center">{isi.pesanStruk}</p>
                        </div>
                    </div>
                </div>

                <div className="flex flex-col gap-2 rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm">
                    <Button type="submit" variant="primary" isLoading={menyimpan} disabled={!adaPerubahan} className="h-11 w-full gap-2 rounded-xl">
                        <Save size={16} /> Simpan Perubahan
                    </Button>
                    {adaPerubahan && (
                        <button
                            type="button"
                            onClick={() => setIsi(Object.fromEntries(KUNCI.map((k) => [k, awal[k]])) as Pick<Pengaturan, KunciIdentitas>)}
                            className="btn btn-ghost h-10 gap-2 rounded-xl text-sm"
                        >
                            <RotateCcw size={15} /> Batalkan perubahan
                        </button>
                    )}
                    <p className="text-center text-[11px] text-base-content/50"><InfoTerakhirDiubah info={pengaturan.terakhirDiubah} /></p>
                </div>
            </div>
        </form>
    );
}
