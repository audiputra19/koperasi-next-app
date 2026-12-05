'use client';

import { Autocomplete } from "@/src/components/ui/AutoComplete";
import { Button } from "@/src/components/ui/Button";
import { useToast } from "@/src/context/ToastContext";
import { simpanPengguna } from "@/src/features/auth/action";
import { cn } from "@/src/lib/cn";
import { SessionPayload } from "@/src/types/auth";
import { DaftarPelanggan } from "@/src/types/menu";
import { Check, Eye, EyeOff, Save, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useKeteranganPeran } from "./AkunSaya";
import { PERAN_PETUGAS } from "./PenggunaPeran";

interface FormPenggunaProps {
    mode: "tambah" | "ubah";
    data: DaftarPelanggan | null;
    kandidat: DaftarPelanggan[];
    session: SessionPayload | null;
    onClose: () => void;
}

export default function FormPengguna({ mode, data, kandidat, session, onClose }: FormPenggunaProps) {
    const router = useRouter();
    const { showToast } = useToast();
    const keteranganPeran = useKeteranganPeran();
    const [karyawan, setKaryawan] = useState<DaftarPelanggan | null>(data);
    const [peran, setPeran] = useState<string>(data?.role && PERAN_PETUGAS.includes(data.role as typeof PERAN_PETUGAS[number]) ? data.role : "Kasir");
    const [password, setPassword] = useState("");
    const [tampilPassword, setTampilPassword] = useState(false);
    const [menyimpan, setMenyimpan] = useState(false);
    const sedangSimpan = useRef(false);

    const diriSendiri = String(karyawan?.kode ?? "") === String(session?.userId);
    const punyaPassword = karyawan ? (Number(karyawan.hasPassword) === 1 || String(karyawan.hasPassword) === "true") : false;
    const wajibPassword = !punyaPassword;

    const handleSimpan = async (e: React.FormEvent) => {
        e.preventDefault();
        if (sedangSimpan.current) return;
        if (!karyawan) return showToast("Pilih karyawan terlebih dahulu.", "warning");
        if (wajibPassword && !password) return showToast("Karyawan ini belum punya password, isi password untuk login.", "warning");
        if (password && password.length < 6) return showToast("Password minimal 6 karakter.", "warning");

        sedangSimpan.current = true;
        setMenyimpan(true);
        try {
            const hasil = await simpanPengguna({ kode: String(karyawan.kode), role: peran, password: password || undefined });
            if (hasil.error) {
                showToast(hasil.error, "error");
                return;
            }
            showToast(mode === "tambah" ? `${karyawan.nama} sekarang bisa masuk sebagai ${peran}.` : "Perubahan pengguna tersimpan.", "success");
            onClose();
            router.refresh();
        } catch {
            showToast("Gagal terhubung ke server. Periksa koneksi lalu coba lagi.", "error");
        } finally {
            sedangSimpan.current = false;
            setMenyimpan(false);
        }
    };

    return (
        <form onSubmit={handleSimpan} className="space-y-4">
            {/* karyawan */}
            {mode === "tambah" && !karyawan ? (
                <div>
                    <label className="mb-1.5 block text-sm font-medium text-base-content/80">Karyawan</label>
                    <Autocomplete
                        options={kandidat}
                        placeholder="Cari nama atau ID karyawan"
                        valueKey="kode"
                        labelKey="nama"
                        onSelect={(k) => setKaryawan(k)}
                        autoFocus
                    />
                </div>
            ) : karyawan && (
                <div className="flex items-center gap-3 rounded-xl border border-base-300 bg-base-200/40 p-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                        {karyawan.nama.charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{karyawan.nama}</p>
                        <p className="truncate font-mono text-xs text-base-content/50">ID {karyawan.kode}</p>
                    </div>
                    {mode === "tambah" && (
                        <button type="button" onClick={() => setKaryawan(null)} className="btn btn-ghost btn-sm btn-square rounded-lg" aria-label="Ganti karyawan">
                            <X size={16} />
                        </button>
                    )}
                </div>
            )}

            {/* peran */}
            <div>
                <p className="mb-1.5 text-sm font-medium text-base-content/80">Peran</p>
                <div className="grid grid-cols-1 gap-2">
                    {PERAN_PETUGAS.map((p) => {
                        const aktif = peran === p;
                        return (
                            <button
                                key={p}
                                type="button"
                                disabled={diriSendiri && p !== "Admin"}
                                onClick={() => setPeran(p)}
                                className={cn(
                                    "flex items-start gap-3 rounded-xl border p-3 text-left transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40",
                                    aktif ? "border-primary bg-primary/5" : "border-base-300 hover:bg-base-200/60"
                                )}
                            >
                                <span className={cn(
                                    "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2",
                                    aktif ? "border-primary bg-primary text-primary-content" : "border-base-300"
                                )}>
                                    {aktif && <Check size={12} strokeWidth={3} />}
                                </span>
                                <span className="min-w-0">
                                    <span className="block text-sm font-semibold">{p}</span>
                                    <span className="block text-xs text-base-content/60">{keteranganPeran(p).menu}</span>
                                </span>
                            </button>
                        );
                    })}
                </div>
                {diriSendiri && <p className="mt-1.5 text-[11px] text-base-content/50">Peran akun sendiri tidak bisa diubah.</p>}
            </div>

            {/* password */}
            <div>
                <label className="mb-1.5 block text-sm font-medium text-base-content/80">
                    {wajibPassword ? "Password" : "Reset Password"}
                </label>
                <label className="input h-11 w-full rounded-xl">
                    <input
                        type={tampilPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="grow"
                        autoComplete="new-password"
                        placeholder={wajibPassword ? "Minimal 6 karakter" : "Kosongkan jika tidak diubah"}
                    />
                    <button
                        type="button"
                        onClick={() => setTampilPassword((v) => !v)}
                        className="-mr-1 rounded-md p-1 text-base-content/40 transition-colors cursor-pointer hover:text-base-content"
                        aria-label={tampilPassword ? "Sembunyikan password" : "Tampilkan password"}
                    >
                        {tampilPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                </label>
                <p className="mt-1 text-[11px] text-base-content/50">
                    {wajibPassword ? "Karyawan ini belum punya password. Berikan password ini kepadanya untuk login." : "Isi untuk mengganti password pengguna ini (misalnya lupa password)."}
                </p>
            </div>

            <div className="sticky -bottom-5 -mx-5 -mb-5 flex justify-end gap-2 border-t border-base-300 bg-base-100 px-5 py-4">
                <Button type="button" onClick={onClose} variant="outline" className="h-11 rounded-xl">
                    Batal
                </Button>
                <Button type="submit" variant="primary" isLoading={menyimpan} className="h-11 gap-2 rounded-xl">
                    <Save size={16} /> Simpan
                </Button>
            </div>
        </form>
    );
}
