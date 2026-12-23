import { apiFetch } from "@/src/lib/apiClient"
import { BulanBonPayroll } from "@/src/types/bonKoperasi"

export const BonKoperasiService = {
    // potongan koperasi yang sudah ada di payroll untuk 1 bulan (YYYY-MM) + bulan sebelumnya
    getBonPayroll: async (bulan: string): Promise<BulanBonPayroll> => {
        return apiFetch<BulanBonPayroll>('/get-bon-payroll', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ bulan }),
            cache: 'no-store'
        })
    },
}
