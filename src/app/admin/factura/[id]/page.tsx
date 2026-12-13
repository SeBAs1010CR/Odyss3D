"use client";

import { useEffect, useRef, useState } from "react";
import { toPng } from "html-to-image";
import QRCode from "qrcode";
import { useParams } from "next/navigation";
import { fetchOrder } from "@/lib/admin/api";
import { formatMoney, padNumber, toNum } from "@/lib/admin/format";
import type { Order } from "@/lib/admin/types";

const SITE_URL = "https://odyss3d.com";

export default function FacturaPage() {
  const params = useParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [qr, setQr] = useState("");
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const facturaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchOrder(params.id)
      .then((o) => {
        if (!o) setError("Pedido no encontrado.");
        setOrder(o);
      })
      .catch((e) => setError(e.message));
  }, [params.id]);

  useEffect(() => {
    QRCode.toDataURL(SITE_URL, { margin: 1, width: 240 })
      .then(setQr)
      .catch(() => setQr(""));
  }, []);

  const downloadImage = async () => {
    if (!facturaRef.current || !order) return;
    setDownloading(true);
    try {
      const dataUrl = await toPng(facturaRef.current, {
        pixelRatio: 3,
        backgroundColor: "#ffffff",
        width: facturaRef.current.offsetWidth,
        height: facturaRef.current.offsetHeight,
        style: { margin: "0", transform: "none" },
      });
      // Blob (no data:) para que iPhone pueda "Visualizar" el PNG en su propia vista.
      // No se revoca la URL: si se borra, la opción Visualizar no abre nada.
      const blob = await (await fetch(dataUrl)).blob();
      const link = document.createElement("a");
      link.download = `factura-${padNumber(toNum(order.number)).replace("#", "")}.png`;
      link.href = URL.createObjectURL(blob);
      link.click();
    } finally {
      setDownloading(false);
    }
  };

  if (error) return <p style={{ padding: 16 }}>{error}</p>;
  if (!order) return <p style={{ padding: 16 }}>Cargando…</p>;

  const lines = [
    ...(order.items ?? []).map((it) => ({ key: it.id, qty: it.quantity, name: it.name, total: Number(it.total) })),
    ...(order.accessories ?? []).map((a) => ({ key: a.id, qty: a.quantity, name: a.name, total: Number(a.total) })),
  ];
  const subtotal = lines.reduce((s, l) => s + l.total, 0);
  const transport = Number(order.transport_cost) || 0;
  const discountValue = Math.max(0, Math.round((subtotal - (Number(order.total) - transport)) * 100) / 100);
  const fechaTexto = order.order_date
    ? order.order_date.split("-").reverse().join("-")
    : "—";

  return (
    <>
      <style>{`
        @page { size: 55mm auto; margin: 2mm; }
        html, body { background: #fff; color: #000; margin: 0; }
        .factura { box-sizing: border-box; width: 55mm; max-width: 55mm; margin: 0; padding: 3mm 3mm 4mm;
          background: #fff; color: #000; font-family: "Roboto Mono", "Courier New", monospace;
          font-size: 8.5px; line-height: 1.35; }
        .factura .center { text-align: center; }
        .factura .logo { width: 44mm; display: block; margin: 0 auto 3mm; }
        .factura .biz { text-align: center; margin: 0; }
        .factura .biz p { margin: 0.6mm 0; }
        .factura .dashes { border: 0; border-top: 1px dashed #000; margin: 3mm 0; }
        .factura .title { text-align: center; font-weight: bold; margin: 0 0 3mm; }
        .factura .meta p { margin: 0.8mm 0; }
        .factura table { width: 100%; border-collapse: collapse; margin-top: 3mm; }
        .factura th { text-align: left; font-weight: bold; padding: 0 0 1mm; border-bottom: 1px dashed #000; }
        .factura td { vertical-align: top; padding: 1.2mm 0; }
        .factura .r { text-align: right; white-space: nowrap; }
        .factura .sum { display: flex; justify-content: space-between; margin: 1.6mm 0; }
        .factura .sum b { font-weight: bold; }
        .factura .total-row { font-weight: bold; font-size: 10px; }
        .factura .thanks { text-align: center; font-weight: bold; font-size: 10px; margin: 6mm 0 3mm; }
        .factura .qr { width: 28mm; height: 28mm; display: block; margin: 0 auto; }
        .factura .visit { text-align: center; margin: 1.5mm 0 4mm; }
        .factura .mark { width: 9mm; display: block; margin: 0 auto 1.5mm; }
        .factura .tagline { text-align: center; font-size: 7.5px; }
        .factura .legal { text-align: center; font-size: 7px; margin-top: 4mm; }
        .print-btn { display: block; margin: 12px auto; padding: 6px 12px; }
      `}</style>

      <div className="factura" ref={facturaRef}>
        <img className="logo" src="/images/branding/logo-print.png" alt="ODYSS3D" />

        <div className="biz">
          <p>San José, Vázquez de Coronado</p>
          <p>odyss3d@hotmail.com</p>
          <p>+506 6395-9409</p>
        </div>

        <hr className="dashes" />
        <p className="title">Factura</p>

        <div className="meta">
          <p>Fecha: {fechaTexto}</p>
          <p>Moneda: Colones</p>
          <p>Pedido: {padNumber(toNum(order.number))}</p>
          {order.customer?.name && <p>Cliente: {order.customer.name}</p>}
          {order.transport_type && <p>Envío: {order.transport_type}</p>}
          {order.delivery_address && <p>Ubicación: {order.delivery_address}</p>}
        </div>

        <table>
          <thead>
            <tr>
              <th style={{ width: "12%" }}>CANT.</th>
              <th>DESCRIPCIÓN</th>
              <th className="r">PRECIO</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l) => (
              <tr key={l.key}>
                <td>{l.qty}</td>
                <td>{l.name.toUpperCase()}</td>
                <td className="r">{formatMoney(l.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <hr className="dashes" />

        <div className="sum"><span>SUBTOTAL:</span><b>{formatMoney(subtotal)}</b></div>
        <div className="sum">
          <span>DESCUENTO{order.discount_percent ? ` (${order.discount_percent}%)` : ""}:</span>
          <b>{discountValue > 0 ? `-${formatMoney(discountValue)}` : formatMoney(0)}</b>
        </div>
        {transport > 0 && (
          <div className="sum"><span>ENVÍO:</span><b>{formatMoney(transport)}</b></div>
        )}

        <hr className="dashes" />

        <div className="sum total-row"><span>TOTAL:</span><span>{formatMoney(order.total)}</span></div>

        <hr className="dashes" />

        <p className="thanks">¡GRACIAS POR TU COMPRA!</p>

        {qr && <img className="qr" src={qr} alt="QR odyss3d.com" />}
        <p className="visit">VISITA NUESTRO SITIO WEB</p>


        <p className="tagline">IMPRESIÓN 3D | DISEÑO | IDEAS A TU MEDIDA</p>

        <p className="legal">No constituye factura ni comprobante electrónico tributario</p>
      </div>

      <button type="button" className="print-btn" onClick={downloadImage} disabled={downloading}>
        {downloading ? "Generando imagen…" : "Descargar imagen"}
      </button>
    </>
  );
}
