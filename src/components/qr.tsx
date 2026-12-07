import qrcode from "qrcode-generator";

/** رمز QR بصيغة SVG (حادّ في أي حجم، ويُحفظ مع صورة البطاقة) */
export function QrCode({ value, className, style, color = "#111" }: { value: string; className?: string; style?: React.CSSProperties; color?: string }) {
  const qr = qrcode(0, "M");
  qr.addData(value);
  qr.make();
  const n = qr.getModuleCount();
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
  return (
    <svg viewBox={`-2 -2 ${n + 4} ${n + 4}`} className={className} style={style} shapeRendering="crispEdges" aria-hidden>
      <rect x={-2} y={-2} width={n + 4} height={n + 4} fill="#fff" />
      <path d={d} fill={color} />
    </svg>
  );
}
