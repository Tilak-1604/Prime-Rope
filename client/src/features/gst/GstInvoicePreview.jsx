import { formatDateDDMMYYYY } from '@/utils/format';

function formatBillNum(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return '0';
  return Number.isInteger(num) ? String(num) : String(Math.round(num * 100) / 100);
}

/**
 * Draws the fixed Prime Rope Tax Invoice onto a high-res A4 canvas and downloads it as a .jpg.
 */
export function downloadInvoiceAsJpg(invoice) {
  const W = 1240;
  const H = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  const L = 70;
  const R = W - 70;
  const BW = R - L;
  let y = 70;

  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 3;
  ctx.strokeRect(L, y, BW, H - 140);

  // Header
  ctx.fillStyle = '#000000';
  ctx.textAlign = 'center';
  ctx.font = 'bold 16px Arial, Helvetica, sans-serif';
  ctx.fillText('TAX INVOICE', W / 2, y + 26);

  ctx.fillStyle = '#dc2626';
  ctx.font = 'bold 20px Arial, Helvetica, sans-serif';
  ctx.fillText('|| SWAMI-SHREEJI ||', W / 2, y + 58);

  ctx.fillStyle = '#000000';
  ctx.font = 'bold 52px Arial, Helvetica, sans-serif';
  ctx.fillText('PRIME ROPE', W / 2, y + 114);

  ctx.font = '18px Arial, Helvetica, sans-serif';
  ctx.fillText(
    'GF Plot no. 32,33 Vidhata ind. Estet Vi-2,Haripura,Kadodara,Surat-394325',
    W / 2,
    y + 144
  );

  ctx.textAlign = 'left';
  ctx.font = 'bold 20px Arial, Helvetica, sans-serif';
  ctx.fillText('GSTN :   24AZGPV0246A1ZR', L + 16, y + 178);
  ctx.textAlign = 'right';
  ctx.fillText('MO : 9274852285', R - 16, y + 178);

  y += 192;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(L, y);
  ctx.lineTo(R, y);
  ctx.stroke();

  // Party & Bill Info Grid
  const splitX = L + 740;
  const labelX = L + 150;
  const rowH = 38;
  const infoH = rowH * 5;

  ctx.beginPath();
  ctx.moveTo(splitX, y);
  ctx.lineTo(splitX, y + infoH);
  ctx.moveTo(labelX, y);
  ctx.lineTo(labelX, y + infoH);
  for (let i = 1; i <= 5; i++) {
    ctx.moveTo(L, y + i * rowH);
    ctx.lineTo(i <= 2 ? R : splitX, y + i * rowH);
  }
  ctx.stroke();

  const addressLines = String(invoice.partyAddress || '')
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  const addr1 = addressLines[0] || '';
  const addr2 = addressLines.slice(1).join(', ');

  ctx.textAlign = 'right';
  ctx.font = 'bold 18px Arial, Helvetica, sans-serif';
  ctx.fillText('M/S :', labelX - 10, y + 26);
  ctx.fillText('ADDRESS :', labelX - 10, y + rowH + 26);
  ctx.fillText('TRANSPORT :', labelX - 10, y + rowH * 3 + 26);
  ctx.fillText('GSTN :', labelX - 10, y + rowH * 4 + 26);

  ctx.textAlign = 'left';
  ctx.font = 'bold 19px Arial, Helvetica, sans-serif';
  ctx.fillText(String(invoice.partyName || '').slice(0, 42), labelX + 12, y + 26);
  ctx.font = '18px Arial, Helvetica, sans-serif';
  ctx.fillText(addr1.slice(0, 46), labelX + 12, y + rowH + 26);
  ctx.fillText(addr2.slice(0, 46), labelX + 12, y + rowH * 2 + 26);
  ctx.fillText(String(invoice.transport || '').slice(0, 42), labelX + 12, y + rowH * 3 + 26);
  ctx.font = 'bold 19px Arial, Helvetica, sans-serif';
  ctx.fillText(String(invoice.partyGst || '').slice(0, 24), labelX + 12, y + rowH * 4 + 26);

  // Right side: Bill No & Date
  ctx.font = 'bold 18px Arial, Helvetica, sans-serif';
  ctx.fillText(`BILL NO. :  ${invoice.billNo || ''}`, splitX + 14, y + 26);
  ctx.fillText(
    `DATE :  ${invoice.date ? formatDateDDMMYYYY(invoice.date) : ''}`,
    splitX + 14,
    y + rowH + 26
  );

  y += infoH;

  // Items Table Header
  const colSr = L + 95;
  const colDesc = L + 540;
  const colHsn = L + 685;
  const colWt = L + 835;
  const colRate = L + 960;

  const thH = 42;
  ctx.beginPath();
  ctx.moveTo(L, y + thH);
  ctx.lineTo(R, y + thH);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = 'bold 18px Arial, Helvetica, sans-serif';
  ctx.fillText('SR.NO.', (L + colSr) / 2, y + 28);
  ctx.fillText('DESCRIPTION', (colSr + colDesc) / 2, y + 28);
  ctx.fillText('HSN', (colDesc + colHsn) / 2, y + 28);
  ctx.fillText('WEIGHT', (colHsn + colWt) / 2, y + 28);
  ctx.fillText('RATE', (colWt + colRate) / 2, y + 28);
  ctx.fillText('AMOUNT', (colRate + R) / 2, y + 28);

  const itemsAreaH = 660;
  const itemsEndY = y + thH + itemsAreaH;

  for (const cx of [colSr, colDesc, colHsn, colWt, colRate]) {
    ctx.beginPath();
    ctx.moveTo(cx, y);
    ctx.lineTo(cx, itemsEndY);
    ctx.stroke();
  }

  // Items Rows
  let iy = y + thH + 42;
  ctx.font = '19px Arial, Helvetica, sans-serif';
  (invoice.items || []).forEach((it, idx) => {
    if (iy > itemsEndY - 20) return;
    ctx.textAlign = 'center';
    ctx.fillText(String(idx + 1), (L + colSr) / 2, iy);
    ctx.textAlign = 'left';
    ctx.fillText(String(it.description || '').slice(0, 34), colSr + 14, iy);
    ctx.textAlign = 'center';
    ctx.fillText(String(it.hsn || ''), (colDesc + colHsn) / 2, iy);
    ctx.fillText(formatBillNum(it.weight), (colHsn + colWt) / 2, iy);
    ctx.fillText(formatBillNum(it.rate), (colWt + colRate) / 2, iy);
    ctx.fillText(formatBillNum(it.amount), (colRate + R) / 2, iy);
    iy += 42;
  });

  y = itemsEndY;
  ctx.beginPath();
  ctx.moveTo(L, y);
  ctx.lineTo(R, y);
  ctx.stroke();

  // Totals & Tax Section
  const taxStartX = colHsn;
  const taxValX = colRate;
  const taxRows = [
    { label: 'SUB TOTAL', val: formatBillNum(invoice.subTotal), bold: true },
    {
      label: invoice.cgstRate > 0 ? `CGST ( ${invoice.cgstRate}% )` : 'CGST',
      val: invoice.cgstRate > 0 ? formatBillNum(invoice.cgstAmount) : '',
    },
    {
      label: invoice.sgstRate > 0 ? `SGST ( ${invoice.sgstRate}% )` : 'SGST',
      val: invoice.sgstRate > 0 ? formatBillNum(invoice.sgstAmount) : '',
    },
    {
      label: invoice.igstRate > 0 ? `IGST ( ${invoice.igstRate}% )` : 'IGST',
      val: invoice.igstRate > 0 ? formatBillNum(invoice.igstAmount) : '',
    },
    { label: '', val: formatBillNum(invoice.preRoundTotal) },
    { label: 'Rounding of', val: formatBillNum(invoice.roundOff) },
    { label: 'TOTAL AMOUNT', val: formatBillNum(invoice.grandTotal), bold: true },
  ];

  const tRowH = 38;
  const taxH = tRowH * taxRows.length;
  ctx.beginPath();
  ctx.moveTo(taxStartX, y);
  ctx.lineTo(taxStartX, y + taxH);
  ctx.moveTo(taxValX, y);
  ctx.lineTo(taxValX, y + taxH);
  ctx.stroke();

  taxRows.forEach((tr, idx) => {
    const ry = y + idx * tRowH;
    if (idx === 1 || idx === 4 || idx === 5 || idx === 6) {
      ctx.beginPath();
      ctx.moveTo(taxStartX, ry);
      ctx.lineTo(R, ry);
      ctx.stroke();
    }
    ctx.font = tr.bold ? 'bold 19px Arial, Helvetica, sans-serif' : '18px Arial, Helvetica, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(tr.label, taxValX - 14, ry + 26);
    ctx.textAlign = 'center';
    ctx.fillText(tr.val, (taxValX + R) / 2, ry + 26);
  });

  y += taxH;
  ctx.beginPath();
  ctx.moveTo(L, y);
  ctx.lineTo(R, y);
  ctx.stroke();

  // Bank Detail & Signature
  const bankH = 148;
  const bankSplitX = colWt - 60;
  ctx.beginPath();
  ctx.moveTo(bankSplitX, y);
  ctx.lineTo(bankSplitX, y + bankH);
  ctx.moveTo(L, y + bankH);
  ctx.lineTo(R, y + bankH);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = 'bold 18px Arial, Helvetica, sans-serif';
  ctx.fillText('BANK DETAIL', L + 14, y + 30);
  ctx.font = '18px Arial, Helvetica, sans-serif';
  ctx.fillText('ICICI BANK ( KADODARA )', L + 14, y + 62);
  ctx.fillText('CURRENT A/C NO : 347805500648', L + 14, y + 94);
  ctx.fillText('IFSC : ICIC0003478', L + 14, y + 126);

  ctx.textAlign = 'right';
  ctx.font = 'bold 19px Arial, Helvetica, sans-serif';
  ctx.fillText('For, PRIME ROPE', R - 16, y + 30);
  ctx.font = '18px Arial, Helvetica, sans-serif';
  ctx.fillText('Authorised Signatory', R - 16, y + 132);

  y += bankH;

  // Remark Footer
  ctx.textAlign = 'left';
  ctx.font = 'bold 17px Arial, Helvetica, sans-serif';
  ctx.fillText('REMARK', L + 14, y + 28);
  ctx.font = '16px Arial, Helvetica, sans-serif';
  ctx.fillText(
    '1) We are not responsible for any loss or damage during transit.',
    L + 14,
    y + 58
  );
  ctx.fillText(
    '2) Payment should be made bill to bill by A/c Payees RTGS/Online Transfer only.',
    L + 14,
    y + 86
  );
  ctx.fillText(
    '3) 50% payment will have to be paid on bill date.',
    L + 14,
    y + 114
  );

  const link = document.createElement('a');
  const safeBillNo = String(invoice.billNo || 'Draft').replace(/[^a-zA-Z0-9_-]/g, '_');
  link.download = `Prime-Rope-Bill-${safeBillNo}.jpg`;
  link.href = canvas.toDataURL('image/jpeg', 0.95);
  link.click();
}

export function GstInvoicePreview({ invoice }) {
  return (
    <div
      id="gst-invoice-print-area"
      className="mx-auto w-full min-w-[620px] max-w-[780px] border-2 border-black bg-white text-black font-sans text-xs sm:text-sm print:min-w-0 print:max-w-none print:w-full"
    >
      {/* Header */}
      <div className="border-b-2 border-black px-3 py-2 text-center">
        <p className="text-[10px] font-bold tracking-wide">TAX INVOICE</p>
        <p className="text-xs font-bold text-red-600 mt-0.5">
          || SWAMI-SHREEJI ||
        </p>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-wide mt-0.5">
          PRIME ROPE
        </h2>
        <p className="text-[11px] sm:text-xs">
          GF Plot no. 32,33 Vidhata ind. Estet Vi-2,Haripura,Kadodara,Surat-394325
        </p>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
          <span>GSTN : 24AZGPV0246A1ZR</span>
          <span>MO : 9274852285</span>
        </div>
      </div>

      {/* Party & Bill Info */}
      <div className="grid grid-cols-12 border-b-2 border-black text-xs">
        <div className="col-span-8 border-r border-black">
          <div className="grid grid-cols-12 border-b border-black">
            <div className="col-span-3 border-r border-black px-2 py-1 text-right font-bold">
              M/S :
            </div>
            <div className="col-span-9 px-2 py-1 font-bold uppercase">
              {invoice.partyName}
            </div>
          </div>
          <div className="grid grid-cols-12 border-b border-black min-h-[44px]">
            <div className="col-span-3 border-r border-black px-2 py-1 text-right font-bold">
              ADDRESS :
            </div>
            <div className="col-span-9 px-2 py-1 whitespace-pre-line">
              {invoice.partyAddress}
            </div>
          </div>
          <div className="grid grid-cols-12 border-b border-black">
            <div className="col-span-3 border-r border-black px-2 py-1 text-right font-bold">
              TRANSPORT :
            </div>
            <div className="col-span-9 px-2 py-1">{invoice.transport}</div>
          </div>
          <div className="grid grid-cols-12">
            <div className="col-span-3 border-r border-black px-2 py-1 text-right font-bold">
              GSTN :
            </div>
            <div className="col-span-9 px-2 py-1 font-bold uppercase">
              {invoice.partyGst}
            </div>
          </div>
        </div>

        <div className="col-span-4">
          <div className="border-b border-black px-2 py-1 font-bold">
            BILL NO. : <span className="font-normal">{invoice.billNo}</span>
          </div>
          <div className="border-b border-black px-2 py-1 font-bold">
            DATE :{' '}
            <span className="font-normal">
              {invoice.date ? formatDateDDMMYYYY(invoice.date) : ''}
            </span>
          </div>
        </div>
      </div>

      {/* Items Table */}
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="border-b border-black font-bold">
            <th className="w-12 border-r border-black px-2 py-1.5 text-center">
              SR.NO.
            </th>
            <th className="border-r border-black px-2 py-1.5 text-center">
              DESCRIPTION
            </th>
            <th className="w-20 border-r border-black px-2 py-1.5 text-center">
              HSN
            </th>
            <th className="w-20 border-r border-black px-2 py-1.5 text-center">
              WEIGHT
            </th>
            <th className="w-20 border-r border-black px-2 py-1.5 text-center">
              RATE
            </th>
            <th className="w-24 px-2 py-1.5 text-center">AMOUNT</th>
          </tr>
        </thead>
        <tbody>
          {(invoice.items || []).map((item, idx) => (
            <tr key={idx}>
              <td className="border-r border-black px-2 py-1 text-center">
                {idx + 1}
              </td>
              <td className="border-r border-black px-2 py-1">
                {item.description}
              </td>
              <td className="border-r border-black px-2 py-1 text-center">
                {item.hsn}
              </td>
              <td className="border-r border-black px-2 py-1 text-center tabular-nums">
                {formatBillNum(item.weight)}
              </td>
              <td className="border-r border-black px-2 py-1 text-center tabular-nums">
                {formatBillNum(item.rate)}
              </td>
              <td className="px-2 py-1 text-center tabular-nums">
                {formatBillNum(item.amount)}
              </td>
            </tr>
          ))}
          <tr className="h-32">
            <td className="border-r border-black" />
            <td className="border-r border-black" />
            <td className="border-r border-black" />
            <td className="border-r border-black" />
            <td className="border-r border-black" />
            <td />
          </tr>
        </tbody>
      </table>

      {/* Totals & Taxes */}
      <div className="grid grid-cols-12 border-t border-black text-xs">
        <div className="col-span-6 border-r border-black" />
        <div className="col-span-6">
          <div className="grid grid-cols-12 border-b border-black font-bold">
            <div className="col-span-7 border-r border-black px-2 py-1 text-right">
              SUB TOTAL
            </div>
            <div className="col-span-5 px-2 py-1 text-center tabular-nums">
              {formatBillNum(invoice.subTotal)}
            </div>
          </div>
          <div className="grid grid-cols-12">
            <div className="col-span-7 border-r border-black px-2 py-0.5 text-right">
              {invoice.cgstRate > 0 ? `CGST ( ${invoice.cgstRate}% )` : 'CGST'}
            </div>
            <div className="col-span-5 px-2 py-0.5 text-center tabular-nums">
              {invoice.cgstRate > 0 ? formatBillNum(invoice.cgstAmount) : ''}
            </div>
          </div>
          <div className="grid grid-cols-12">
            <div className="col-span-7 border-r border-black px-2 py-0.5 text-right">
              {invoice.sgstRate > 0 ? `SGST ( ${invoice.sgstRate}% )` : 'SGST'}
            </div>
            <div className="col-span-5 px-2 py-0.5 text-center tabular-nums">
              {invoice.sgstRate > 0 ? formatBillNum(invoice.sgstAmount) : ''}
            </div>
          </div>
          <div className="grid grid-cols-12 border-b border-black">
            <div className="col-span-7 border-r border-black px-2 py-0.5 text-right">
              {invoice.igstRate > 0 ? `IGST ( ${invoice.igstRate}% )` : 'IGST'}
            </div>
            <div className="col-span-5 px-2 py-0.5 text-center tabular-nums">
              {invoice.igstRate > 0 ? formatBillNum(invoice.igstAmount) : ''}
            </div>
          </div>
          <div className="grid grid-cols-12 border-b border-black">
            <div className="col-span-7 border-r border-black px-2 py-0.5" />
            <div className="col-span-5 px-2 py-0.5 text-center tabular-nums">
              {formatBillNum(invoice.preRoundTotal)}
            </div>
          </div>
          <div className="grid grid-cols-12 border-b border-black">
            <div className="col-span-7 border-r border-black px-2 py-0.5 text-right">
              Rounding of
            </div>
            <div className="col-span-5 px-2 py-0.5 text-center tabular-nums">
              {formatBillNum(invoice.roundOff)}
            </div>
          </div>
          <div className="grid grid-cols-12 font-bold">
            <div className="col-span-7 border-r border-black px-2 py-1 text-right">
              TOTAL AMOUNT
            </div>
            <div className="col-span-5 px-2 py-1 text-center tabular-nums">
              {formatBillNum(invoice.grandTotal)}
            </div>
          </div>
        </div>
      </div>

      {/* Bank Detail & Signature */}
      <div className="grid grid-cols-12 border-t border-black text-xs">
        <div className="col-span-7 border-r border-black px-2 py-2 space-y-0.5">
          <p className="font-bold">BANK DETAIL</p>
          <p>ICICI BANK ( KADODARA )</p>
          <p>CURRENT A/C NO : 347805500648</p>
          <p>IFSC : ICIC0003478</p>
        </div>
        <div className="col-span-5 px-2 py-2 flex flex-col justify-between text-right">
          <p className="font-bold">For, PRIME ROPE</p>
          <p className="pt-8">Authorised Signatory</p>
        </div>
      </div>

      {/* Remark Footer */}
      <div className="border-t border-black px-2 py-2 text-[11px] space-y-0.5">
        <p className="font-bold">REMARK</p>
        <p>1) We are not responsible for any loss or damage during transit.</p>
        <p>
          2) Payment should be made bill to bill by A/c Payees RTGS/Online
          Transfer only.
        </p>
        <p>3) 50% payment will have to be paid on bill date.</p>
      </div>
    </div>
  );
}
