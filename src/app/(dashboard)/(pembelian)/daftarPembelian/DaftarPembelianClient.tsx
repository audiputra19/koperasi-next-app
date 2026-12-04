'use client';

import DaftarPembelianTable from '@/src/components/pembelian/DaftarPembelianTable';
import { SessionPayload } from '@/src/types/auth';
import { DaftarPembelian } from '@/src/types/pembelian';

interface DaftarPembelianClientProps {
    dataAwal: DaftarPembelian[];
    session: SessionPayload | null;
    batasEditHari?: string;
    tglDari: string;
    tglSampai: string;
}

export default function DaftarPembelianClient({ dataAwal, session, tglDari, tglSampai, batasEditHari }: DaftarPembelianClientProps) {
    return (
        <div className="flex flex-col gap-3 w-full max-w-[1440px]">
            <DaftarPembelianTable 
                dataAwal={dataAwal} 
                session={session}
                batasEditHari={batasEditHari}
                tglDari={tglDari}
                tglSampai={tglSampai}
            />
        </div>
    );
}