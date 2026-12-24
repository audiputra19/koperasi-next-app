import { apiFetch } from "@/src/lib/apiClient"
import { Forkis } from "@/src/types/forkis"

export const ForkisService = {
    getForkis: async (): Promise<Forkis[]> => {
        return apiFetch<Forkis[]>('/get-forkis', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({}),
            cache: 'no-store'
        })
    },
}
