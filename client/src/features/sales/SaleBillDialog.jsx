import { useEffect, useState } from 'react';
import { FileDown, Image as ImageIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormDialog } from '@/components/common';
import {
  formatDateDDMMYYYY,
  roundRupee,
  toISTDateInputValue,
} from '@/utils/format';

function downloadSaleBillAsJpg({ billNo, date, partyName, items, total }) {
  const W = 720;
  const H = 1200;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  const L = 40;
  const R = W - 40;
  const BW = R - L;
  let y = 40;

  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2;
  ctx.strokeRect(L, y, BW, H - 80);

  // Header
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 13px Arial, Helvetica, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('श्री गणेशाय नमः', L + 14, y + 24);
  ctx.textAlign = 'right';
  ctx.fillText('|| स्वामी श्रीजी ||', R - 14, y + 24);

  ctx.textAlign = 'center';
  ctx.font = 'bold 34px Arial, Helvetica, sans-serif';
  ctx.fillText('PRIME ROPE', W / 2, y + 66);

  y += 82;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(L, y);
  ctx.lineTo(R, y);
  ctx.stroke();

  // Bill No & Date row
  ctx.font = 'bold 15px Arial, Helvetica, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Bill No. :  ${billNo || ''}`, L + 14, y + 26);
  ctx.textAlign = 'right';
  ctx.fillText(
    `Date :  ${date ? formatDateDDMMYYYY(date) : ''}`,
    R - 14,
    y + 26
  );

  y += 40;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(L, y);
  ctx.lineTo(R, y);
  ctx.stroke();

  // Party Name
  ctx.textAlign = 'left';
  ctx.font = 'bold 19px Arial, Helvetica, sans-serif';
  ctx.fillText(`To,   ${partyName || ''}`, L + 24, y + 36);

  y += 56;
  ctx.beginPath();
  ctx.moveTo(L, y);
  ctx.lineTo(R, y);
  ctx.stroke();

  // Note line
  ctx.textAlign = 'center';
  ctx.font = '16px Arial, Helvetica, sans-serif';
  ctx.fillText(
    'Please receive the undermentioned goods in good order and condition',
    W / 2,
    y + 28
  );

  y += 42;
  ctx.beginPath();
  ctx.moveTo(L, y);
  ctx.lineTo(R, y);
  ctx.stroke();

  // Table Columns: No. | DESCRIPTION | QTY. | RATE | AMOUNT
  const colNo = L + 52;
  const colDesc = L + 345;
  const colQty = L + 440;
  const colRate = L + 525;
  const thH = 36;

  ctx.beginPath();
  ctx.moveTo(L, y + thH);
  ctx.lineTo(R, y + thH);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = 'bold 15px Arial, Helvetica, sans-serif';
  ctx.fillText('No.', (L + colNo) / 2, y + 23);
  ctx.fillText('DESCRIPTION', (colNo + colDesc) / 2, y + 23);
  ctx.fillText('QTY.', (colDesc + colQty) / 2, y + 23);
  ctx.fillText('RATE', (colQty + colRate) / 2, y + 23);
  ctx.fillText('AMOUNT', (colRate + R) / 2, y + 23);

  const tableBodyH = 660;
  const tableEndY = y + thH + tableBodyH;

  for (const cx of [colNo, colDesc, colQty, colRate]) {
    ctx.beginPath();
    ctx.moveTo(cx, y);
    ctx.lineTo(cx, tableEndY);
    ctx.stroke();
  }

  let iy = y + thH + 40;
  ctx.font = '18px Arial, Helvetica, sans-serif';
  (items || []).forEach((it, idx) => {
    if (iy > tableEndY - 24) return;
    const desc = it.remark ? `${it.itemName} [${it.remark}]` : it.itemName;
    ctx.textAlign = 'center';
    ctx.fillText(`${idx + 1}.`, (L + colNo) / 2, iy);
    ctx.textAlign = 'left';
    ctx.fillText(String(desc || '').slice(0, 36), colNo + 14, iy);
    ctx.textAlign = 'center';
    ctx.fillText(String(it.weight ?? ''), (colDesc + colQty) / 2, iy);
    ctx.fillText(String(it.rate ?? ''), (colQty + colRate) / 2, iy);
    ctx.fillText(String(roundRupee(it.total)), (colRate + R) / 2, iy);
    iy += 42;
  });

  y = tableEndY;
  ctx.beginPath();
  ctx.moveTo(L, y);
  ctx.lineTo(R, y);
  ctx.stroke();

  // Total Row
  const totalRowH = 44;
  ctx.beginPath();
  ctx.moveTo(colRate, y);
  ctx.lineTo(colRate, y + totalRowH);
  ctx.moveTo(L, y + totalRowH);
  ctx.lineTo(R, y + totalRowH);
  ctx.stroke();

  ctx.textAlign = 'right';
  ctx.font = 'bold 19px Arial, Helvetica, sans-serif';
  ctx.fillText('TOTAL', colRate - 16, y + 29);
  ctx.textAlign = 'center';
  ctx.fillText(String(roundRupee(total)), (colRate + R) / 2, y + 29);

  y += totalRowH;

  // Footer terms & signatures
  ctx.textAlign = 'left';
  ctx.font = '14px Arial, Helvetica, sans-serif';
  ctx.fillText(
    'If any difference is found in Quantity and Rate etc., It should be notified in writing within',
    L + 16,
    y + 32
  );
  ctx.fillText('24 hours. No Claim will be entertained thereafter', L + 16, y + 54);

  ctx.font = 'bold 14px Arial, Helvetica, sans-serif';
  ctx.fillText('Received By : ______________', L + 14, H - 64);
  ctx.textAlign = 'right';
  ctx.fillText('Prepared By : ______________', R - 14, H - 64);

  const link = document.createElement('a');
  const safeNo = String(billNo || 'Sale').replace(/[^a-zA-Z0-9_-]/g, '_');
  link.download = `Prime-Rope-Sale-Bill-${safeNo}.jpg`;
  link.href = canvas.toDataURL('image/jpeg', 0.95);
  link.click();
}

export function SaleBillDialog({ open, onOpenChange, sale }) {
  const [billNo, setBillNo] = useState('');
  const [billDate, setBillDate] = useState(toISTDateInputValue());

  useEffect(() => {
    if (!open || !sale) return;
    setBillNo(sale.billNo || '');
    setBillDate(toISTDateInputValue(sale.date));
  }, [open, sale]);

  if (!sale) return null;

  const billItems =
    Array.isArray(sale.items) && sale.items.length > 0
      ? sale.items
      : [
          {
            itemName: sale.itemName,
            weight: sale.weight,
            rate: sale.rate,
            total: sale.total,
            remark: '',
          },
        ];

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Sale Bill"
      description="Preview, print/save as PDF, or download as JPG."
      className="max-w-3xl"
    >
      <div className="space-y-4">
        {/* Editable Bill No & Date */}
        <div className="grid gap-3 sm:grid-cols-2 print:hidden">
          <div className="space-y-1">
            <Label htmlFor="sale-bill-preview-no">Bill No.</Label>
            <Input
              id="sale-bill-preview-no"
              type="text"
              value={billNo}
              onChange={(e) => setBillNo(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="sale-bill-preview-date">Date</Label>
            <Input
              id="sale-bill-preview-date"
              type="date"
              value={billDate}
              onChange={(e) => setBillDate(e.target.value)}
            />
          </div>
        </div>

        {/* Fixed Sale Bill Layout */}
        <div
          id="sale-bill-print-area"
          className="mx-auto w-full max-w-lg border-2 border-slate-800 bg-white text-slate-900 font-sans text-xs sm:text-sm print:max-w-lg"
        >
          <div className="border-b border-slate-800 px-4 py-2.5 space-y-1">
            <div className="flex items-center justify-between text-[11px] sm:text-xs font-semibold">
              <span>श्री गणेशाय नमः</span>
              <span>|| स्वामी श्रीजी ||</span>
            </div>
            <h2 className="text-center text-3xl font-bold tracking-tight">
              PRIME ROPE
            </h2>
          </div>

          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-1.5 text-xs sm:text-sm">
            <p className="font-bold">
              Bill No. : <span className="font-normal">{billNo}</span>
            </p>
            <p className="font-bold">
              Date :{' '}
              <span className="font-normal">
                {billDate ? formatDateDDMMYYYY(billDate) : ''}
              </span>
            </p>
          </div>

          <div className="border-b border-slate-800 px-4 py-2 font-semibold">
            To, <span className="ml-2 font-bold">{sale.partyName}</span>
          </div>

          <div className="border-b border-slate-800 px-4 py-1.5 text-center text-[11px] sm:text-xs">
            Please receive the undermentioned goods in good order and condition
          </div>

          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 font-bold">
                <th className="w-12 border-r border-slate-800 px-2 py-1.5 text-center">
                  No.
                </th>
                <th className="border-r border-slate-800 px-2 py-1.5 text-center">
                  DESCRIPTION
                </th>
                <th className="w-20 border-r border-slate-800 px-2 py-1.5 text-center">
                  QTY.
                </th>
                <th className="w-20 border-r border-slate-800 px-2 py-1.5 text-center">
                  RATE
                </th>
                <th className="w-24 px-2 py-1.5 text-center">AMOUNT</th>
              </tr>
            </thead>
            <tbody>
              {billItems.map((it, idx) => (
                <tr key={idx} className="border-b border-slate-200">
                  <td className="border-r border-slate-800 px-2 py-1.5 text-center">
                    {idx + 1}.
                  </td>
                  <td className="border-r border-slate-800 px-2 py-1.5">
                    {it.itemName}
                    {it.remark ? ` [${it.remark}]` : ''}
                  </td>
                  <td className="border-r border-slate-800 px-2 py-1.5 text-center tabular-nums">
                    {it.weight}
                  </td>
                  <td className="border-r border-slate-800 px-2 py-1.5 text-center tabular-nums">
                    {it.rate}
                  </td>
                  <td className="px-2 py-1.5 text-center tabular-nums">
                    {roundRupee(it.total)}
                  </td>
                </tr>
              ))}
              <tr className="h-24">
                <td className="border-r border-slate-800" />
                <td className="border-r border-slate-800" />
                <td className="border-r border-slate-800" />
                <td className="border-r border-slate-800" />
                <td />
              </tr>
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-800 font-bold">
                <td
                  colSpan={4}
                  className="border-r border-slate-800 px-3 py-1.5 text-right"
                >
                  TOTAL
                </td>
                <td className="px-2 py-1.5 text-center tabular-nums">
                  {roundRupee(sale.total)}
                </td>
              </tr>
            </tfoot>
          </table>

          <div className="border-t border-slate-800 px-4 py-2 text-[11px] space-y-4">
            <p>
              If any difference is found in Quantity and Rate etc., It should be
              notified in writing within 24 hours. No Claim will be entertained
              thereafter
            </p>
            <div className="flex flex-wrap items-center justify-between gap-4 pt-3 font-semibold">
              <span>Received By : ___________________</span>
              <span>Prepared By : ___________________</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap justify-end gap-2 print:hidden">
          <Button
            type="button"
            variant="outline"
            onClick={() => window.print()}
          >
            <FileDown className="h-4 w-4" />
            <span>Download PDF</span>
          </Button>
          <Button
            type="button"
            onClick={() =>
              downloadSaleBillAsJpg({
                billNo,
                date: billDate,
                partyName: sale.partyName,
                items: billItems,
                total: sale.total,
              })
            }
          >
            <ImageIcon className="h-4 w-4" />
            <span>Download JPG</span>
          </Button>
        </div>
      </div>
    </FormDialog>
  );
}
