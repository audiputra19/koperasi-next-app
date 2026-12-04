import logo from '@/public/images/koperasi-logo.jpg';
import Image from "next/image";

const poin = [
    { judul: "Kasir & pesanan", ket: "Penjualan anggota, order belanja, dan pre order." },
    { judul: "Persediaan", ket: "Pembelian, stock opname, dan kartu stok barang." },
    { judul: "Laporan", ket: "Rekap penjualan, rugi laba, dan laporan kasir." },
];

export default function LoginBrand() {
    return (
        <div className="relative flex h-full flex-col overflow-hidden bg-primary p-10 text-primary-content xl:p-14">
            {/* ilustrasi besar di pojok kanan bawah, sedikit keluar dari tepi panel */}
            <div className="pointer-events-none absolute -bottom-28 -right-28 h-[380px] w-[380px] rounded-full bg-white/[0.07] xl:h-[520px] xl:w-[520px]" />
            <Image
                src="/images/login-image.png"
                alt="Ilustrasi login"
                width={420}
                height={420}
                className="pointer-events-none absolute -bottom-10 -right-8 h-auto w-[240px] xl:w-[370px]"
                priority
            />

            {/* logo */}
            <div className="relative flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-white">
                    <Image src={logo} alt="Logo Kopsa" width={32} height={32} priority />
                </span>
                <div className="leading-tight">
                    <p className="text-lg font-bold">Kopsa</p>
                    <p className="text-xs text-white/70">Koperasi Karyawan</p>
                </div>
            </div>

            {/* judul + poin di tengah panel (tidak menumpuk di atas) */}
            <div className="relative mt-10 flex flex-1 flex-col justify-center pb-24 xl:pb-32">
            <div className="max-w-[440px]">
                <h2 className="text-3xl font-bold leading-tight xl:text-[40px]">
                    Belanja, stok, dan laporan koperasi tercatat rapi.
                </h2>
                <p className="mt-3 text-sm text-white/75 xl:text-base">
                    Untuk pengurus, kasir, dan anggota Koperasi Karyawan.
                </p>
            </div>

            {/* poin bernomor */}
            <ol className="mt-10 max-w-[300px] xl:max-w-[340px]">
                {poin.map((p, i) => (
                    <li key={p.judul} className="flex gap-4 border-t border-white/15 py-3.5">
                        <span className="w-6 shrink-0 text-xs font-semibold tabular-nums text-white/50">
                            {String(i + 1).padStart(2, "0")}
                        </span>
                        <div className="min-w-0">
                            <p className="text-sm font-semibold">{p.judul}</p>
                            <p className="text-xs leading-relaxed text-white/70">{p.ket}</p>
                        </div>
                    </li>
                ))}
            </ol>
            </div>
        </div>
    )
}
