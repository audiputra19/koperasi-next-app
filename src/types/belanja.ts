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

export interface BelanjaQrPayload {
    tipe: "belanja";
    kodePelanggan: string;
    tanggal: string;
    items: [string, number][];
}

export interface BelanjaQrState {
    error?: string;
    token?: string;
}

export interface BelanjaStatusState {
    error?: string;
    status?: "menunggu" | "lunas" | "kadaluarsa";
    idTransaksi?: string;
}

export interface BelanjaPreview {
    token: string;
    tanggal: string;
    dataPelanggan: DataPelanggan;
    dataKasir: DataBelanja[];
    total: number;
}

export interface BelanjaPreviewState {
    error?: string;
    data?: BelanjaPreview;
}
