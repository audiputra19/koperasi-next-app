import logo from '@/public/images/koperasi-logo.jpg';
import LoginBrand from "@/src/components/login/LoginBrand";
import LoginForm from "@/src/components/login/LoginForm";
import Image from "next/image";

export default function LoginPage() {
    const tahun = new Date().getFullYear();

    return (
        <main className="min-h-dvh bg-base-100 lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
            {/* DESKTOP: panel biru di kiri */}
            <div className="hidden lg:sticky lg:top-0 lg:block lg:h-dvh">
                <LoginBrand />
            </div>

            {/* Form (satu saja untuk semua layar) */}
            <div className="flex min-h-dvh flex-col">
                {/* HP & TABLET: sederhana, strip biru tipis + logo */}
                <div className="h-1.5 bg-primary lg:hidden" />
                <div className="mx-auto flex w-full max-w-[428px] items-center gap-3 px-6 pt-8 lg:hidden">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-base-300 bg-white">
                        <Image src={logo} alt="Logo Kopsa" width={28} height={28} priority />
                    </span>
                    <div className="leading-tight">
                        <p className="font-bold">Kopsa</p>
                        <p className="text-xs text-base-content/60">Koperasi Karyawan</p>
                    </div>
                </div>

                {/* HP: form di bawah logo. Desktop: form di tengah kolom kanan */}
                <div className="flex flex-1 flex-col px-6 pb-6 pt-10 lg:p-10">
                    <div className="flex flex-1 justify-center lg:items-center">
                        <LoginForm />
                    </div>
                    {/* footer: HP di tengah, desktop satu baris kiri-kanan */}
                    <div className="mx-auto mt-8 flex w-full max-w-[380px] flex-col items-center gap-1 text-xs text-base-content/40 lg:max-w-none lg:flex-row lg:justify-between lg:border-t lg:border-base-300 lg:pt-5">
                        <span>© {tahun} Koperasi Karyawan</span>
                        <span className="hidden lg:inline">Kopsa</span>
                    </div>
                </div>
            </div>
        </main>
    )
}
