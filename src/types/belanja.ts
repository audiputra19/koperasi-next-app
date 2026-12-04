export interface DataBelanja {
    barcode: string;
    kodeItem: string;
    namaItem: string;
    jenis: string;
    jumlah: number;
    satuan: string;
    harga: number;
}

export interface DataPelanggan {
    kodePelanggan: string | undefined;
    namaPelanggan: string | undefined;
    sumberPelanggan?: string | undefined;
}

export interface DaftarBelanja {
    idTransaksi: string;
    tanggal: string;
    kdPelanggan: number;
    namaPelanggan: string;
    total: number;
    userBuat: string;
    userUbah: string;
    metode: number;
    sumber: string;
}

export type StatusOrderBelanja = "menunggu" | "selesai" | "batal";

export interface OrderBelanjaDetail {
    kodeItem: string;
    namaItem: string;
    jenis: string;
    jumlah: number;
    satuan: string;
    harga: number;
}

export interface OrderBelanja {
    idOrder: number;
    tanggal: string;
    kdPelanggan: string;
    namaPelanggan: string;
    sumber: string;
    total: number;
    status: StatusOrderBelanja;
    idTransaksi: string | null;
    userProses: string | null;
    tanggalProses: string | null;
    items: OrderBelanjaDetail[];
}

export interface OrderBelanjaState {
    error?: string;
    success?: string;
    idOrder?: number;
}
