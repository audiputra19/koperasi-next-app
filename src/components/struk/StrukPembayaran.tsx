import { Fragment } from "react";
import { StrukData } from "@/src/types/struk";

export function StrukPembayaran({ data }: { data: StrukData }) {
    const tanggalFormatted = new Date(data.tanggal).toLocaleString("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
    });

    const lebarKertas = data.ukuranKertas === "58" ? "58mm" : "80mm";
    const lebarLayar = data.ukuranKertas === "58" ? "220px" : "300px";

    return (
        <div className="struk-container">
            {data.koperasi?.nama && (
                <>
                    <p className="koperasi">{data.koperasi.nama}</p>
                    {data.koperasi.alamat && <p className="center kecil">{data.koperasi.alamat}</p>}
                    {data.koperasi.telepon && <p className="center kecil">{data.koperasi.telepon}</p>}
                    <div className="divider" />
                </>
            )}
            <h2>BUKTI PEMBAYARAN</h2>
            <p className="center">{tanggalFormatted}</p>
            <div className="divider" />

            <table>
                <tbody>
                    <tr><td>Pelanggan</td><td className="right">{data.pelanggan}</td></tr>
                    <tr><td>Kasir</td><td className="right">{data.kasir}</td></tr>
                    <tr><td>Metode</td><td className="right">{data.metode}</td></tr>
                </tbody>
            </table>

            <div className="divider" />

            <table>
                <tbody>
                    {data.items.map((item, idx) => (
                        <Fragment key={idx}>
                            <tr>
                                <td colSpan={3} className="item-name">{item.namaItem}</td>
                            </tr>
                            <tr>
                                <td>{item.jumlah} x Rp {item.harga.toLocaleString("id-ID")}</td>
                                <td></td>
                                <td className="right">Rp {(item.jumlah * item.harga).toLocaleString("id-ID")}</td>
                            </tr>
                        </Fragment>
                    ))}
                </tbody>
            </table>

            <div className="divider" />

            <table>
                <tbody>
                    <tr className="total-row">
                        <td>TOTAL</td>
                        <td className="right">Rp {data.total.toLocaleString("id-ID")}</td>
                    </tr>
                </tbody>
            </table>

            <div className="divider" />
            <p className="footer">{data.pesan ?? "Terima kasih atas kunjungan Anda"}</p>

            <style jsx>{`
                .struk-container {
                    font-family: 'Courier New', monospace;
                    font-size: 12px;
                    width: ${lebarLayar};
                    margin: 0 auto;
                    padding: 12px;
                    color: #000;
                }
                h2 { text-align: center; margin: 0 0 4px; font-size: 16px; }
                .center { text-align: center; }
                .koperasi { text-align: center; font-weight: bold; font-size: 12px; margin: 0; }
                .kecil { font-size: 10px; margin: 0; }
                .right { text-align: right; }
                .divider { border-top: 1px dashed #000; margin: 8px 0; }
                table { width: 100%; border-collapse: collapse; }
                td { font-size: 12px; vertical-align: top; padding: 2px 0; }
                .item-name { padding-top: 6px; }
                .total-row td { font-weight: bold; font-size: 13px; }
                .footer { text-align: center; margin-top: 12px; font-size: 11px; }
            `}</style>

            <style jsx global>{`
                @media print {
                    @page {
                        /* ukuran kertas thermal dari menu Pengaturan (58mm / 80mm) */
                        size: ${lebarKertas} auto;
                        margin: 0;
                    }

                    html, body {
                        margin: 0;
                        padding: 0;
                        width: ${lebarKertas};
                    }

                    .struk-container {
                        width: 100% !important;
                        margin: 0 !important;
                        padding: 4mm !important;
                    }
                }
            `}</style>
        </div>
    );
}