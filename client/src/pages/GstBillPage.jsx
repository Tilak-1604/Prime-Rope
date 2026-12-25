import { useMemo, useState } from 'react';
import {
  FileDown,
  Image as ImageIcon,
  Plus,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { PageHeader } from '@/components/common';
import { formatINR, roundRupee, toISTDateInputValue } from '@/utils/format';
import {
  GstInvoicePreview,
  downloadInvoiceAsJpg,
} from '@/features/gst/GstInvoicePreview';
import { useGstPartiesQuery } from '@/features/gst/useGstParties';

export default function GstBillPage() {
  const allPartiesQuery = useGstPartiesQuery({});
  const allParties = allPartiesQuery.data?.data?.records || [];

  // Bill generator state (independent from Sales)
  const [selectedPartyId, setSelectedPartyId] = useState('');
  const [partyName, setPartyName] = useState('');
  const [partyGst, setPartyGst] = useState('');
  const [partyAddress, setPartyAddress] = useState('');
  const [billNo, setBillNo] = useState('');
  const [billDate, setBillDate] = useState(toISTDateInputValue());
  const [transport, setTransport] = useState('');
  const [items, setItems] = useState([
    { description: '', hsn: '', weight: '', rate: '' },
  ]);
  const [cgstRate, setCgstRate] = useState('');
  const [sgstRate, setSgstRate] = useState('');
  const [igstRate, setIgstRate] = useState('');

  const handleSelectParty = (id) => {
    setSelectedPartyId(id);
    const found = allParties.find((p) => p._id === id);
    if (found) {
      setPartyName(found.partyName || '');
      setPartyGst(found.gstNumber || '');
      setPartyAddress(found.address || '');
    }
  };

  const handleItemChange = (index, field, value) => {
    setItems((prev) =>
      prev.map((it, i) => (i === index ? { ...it, [field]: value } : it))
    );
  };

  const handleAddItem = () => {
    setItems((prev) => [
      ...prev,
      { description: '', hsn: '', weight: '', rate: '' },
    ]);
  };

  const handleRemoveItem = (index) => {
    setItems((prev) =>
      prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)
    );
  };

  const computedInvoice = useMemo(() => {
    const computedItems = items.map((it) => {
      const w = Number(it.weight) || 0;
      const r = Number(it.rate) || 0;
      const amount = Math.round(w * r * 100) / 100;
      return { ...it, weight: w, rate: r, amount };
    });
    const subTotal =
      Math.round(
        computedItems.reduce((sum, it) => sum + it.amount, 0) * 100
      ) / 100;
    const cgstPct = Number(cgstRate) || 0;
    const sgstPct = Number(sgstRate) || 0;
    const igstPct = Number(igstRate) || 0;

    const cgstAmount = Math.round(((subTotal * cgstPct) / 100) * 100) / 100;
    const sgstAmount = Math.round(((subTotal * sgstPct) / 100) * 100) / 100;
    const igstAmount = Math.round(((subTotal * igstPct) / 100) * 100) / 100;

    const preRoundTotal =
      Math.round((subTotal + cgstAmount + sgstAmount + igstAmount) * 100) / 100;
    const grandTotal = roundRupee(preRoundTotal);
    const roundOff = Math.round((grandTotal - preRoundTotal) * 100) / 100;

    return {
      partyName,
      partyGst,
      partyAddress,
      billNo,
      date: billDate,
      transport,
      items: computedItems,
      subTotal,
      cgstRate: cgstPct,
      sgstRate: sgstPct,
      igstRate: igstPct,
      cgstAmount,
      sgstAmount,
      igstAmount,
      preRoundTotal,
      roundOff,
      grandTotal,
    };
  }, [
    partyName,
    partyGst,
    partyAddress,
    billNo,
    billDate,
    transport,
    items,
    cgstRate,
    sgstRate,
    igstRate,
  ]);

  return (
    <div className="space-y-6">
      <div className="print:hidden space-y-4">
        <PageHeader
          title="GST Bill"
          description="Independent GST billing (separate from Sales module)."
          actions={
            <div className="flex flex-wrap gap-2">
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
                onClick={() => downloadInvoiceAsJpg(computedInvoice)}
              >
                <ImageIcon className="h-4 w-4" />
                <span>Download JPG</span>
              </Button>
            </div>
          }
        />
      </div>

      <div className="space-y-6">
          {/* Bill Entry Form */}
          <Card className="print:hidden">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Bill Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="gst-select-party">Select Party</Label>
                  <Select
                    id="gst-select-party"
                    value={selectedPartyId}
                    onChange={(e) => handleSelectParty(e.target.value)}
                  >
                    <option value="">Select saved party</option>
                    {allParties.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.partyName} ({p.gstNumber})
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="gst-bill-no">Bill No.</Label>
                  <Input
                    id="gst-bill-no"
                    type="text"
                    value={billNo}
                    onChange={(e) => setBillNo(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="gst-bill-date">Date</Label>
                  <Input
                    id="gst-bill-date"
                    type="date"
                    value={billDate}
                    onChange={(e) => setBillDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="gst-bill-party-name">Party Name (M/S)</Label>
                  <Input
                    id="gst-bill-party-name"
                    type="text"
                    value={partyName}
                    onChange={(e) => setPartyName(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="gst-bill-party-gst">Party GSTN</Label>
                  <Input
                    id="gst-bill-party-gst"
                    type="text"
                    className="uppercase"
                    value={partyGst}
                    onChange={(e) => setPartyGst(e.target.value.toUpperCase())}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="gst-bill-transport">Transport</Label>
                  <Input
                    id="gst-bill-transport"
                    type="text"
                    value={transport}
                    onChange={(e) => setTransport(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="gst-bill-address">Party Address</Label>
                <textarea
                  id="gst-bill-address"
                  rows={2}
                  value={partyAddress}
                  onChange={(e) => setPartyAddress(e.target.value)}
                  className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                />
              </div>

              {/* Items */}
              <div className="space-y-2.5">
                <Label>Items</Label>
                {items.map((item, idx) => {
                  const rowAmt =
                    (Number(item.weight) || 0) * (Number(item.rate) || 0);
                  return (
                    <div
                      key={idx}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end rounded-md border border-slate-200 bg-slate-50/70 p-2.5"
                    >
                      <div className="sm:col-span-4 space-y-1">
                        <Label className="text-xs text-slate-600">
                          Description
                        </Label>
                        <Input
                          type="text"
                          value={item.description}
                          onChange={(e) =>
                            handleItemChange(idx, 'description', e.target.value)
                          }
                        />
                      </div>
                      <div className="sm:col-span-2 space-y-1">
                        <Label className="text-xs text-slate-600">HSN</Label>
                        <Input
                          type="text"
                          value={item.hsn}
                          onChange={(e) =>
                            handleItemChange(idx, 'hsn', e.target.value)
                          }
                        />
                      </div>
                      <div className="sm:col-span-2 space-y-1">
                        <Label className="text-xs text-slate-600">Weight</Label>
                        <Input
                          type="number"
                          step="any"
                          min="0"
                          inputMode="decimal"
                          value={item.weight}
                          onChange={(e) =>
                            handleItemChange(idx, 'weight', e.target.value)
                          }
                        />
                      </div>
                      <div className="sm:col-span-2 space-y-1">
                        <Label className="text-xs text-slate-600">Rate</Label>
                        <Input
                          type="number"
                          step="any"
                          min="0"
                          inputMode="decimal"
                          value={item.rate}
                          onChange={(e) =>
                            handleItemChange(idx, 'rate', e.target.value)
                          }
                        />
                      </div>
                      <div className="sm:col-span-2 flex items-center gap-1.5">
                        <div className="flex-1 space-y-1">
                          <span className="block text-xs font-medium text-slate-600">
                            Amount
                          </span>
                          <div className="flex h-9 items-center rounded-md border border-slate-200 bg-white px-2 text-xs font-semibold tabular-nums">
                            {Math.round(rowAmt * 100) / 100}
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          disabled={items.length <= 1}
                          onClick={() => handleRemoveItem(idx)}
                          aria-label={`Remove item ${idx + 1}`}
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      </div>
                    </div>
                  );
                })}

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddItem}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Item</span>
                </Button>
              </div>

              {/* Taxes */}
              <div className="grid gap-4 sm:grid-cols-4 pt-2 border-t border-slate-200">
                <div className="space-y-1.5">
                  <Label htmlFor="gst-cgst">CGST (%)</Label>
                  <Input
                    id="gst-cgst"
                    type="number"
                    step="any"
                    min="0"
                    inputMode="decimal"
                    value={cgstRate}
                    onChange={(e) => setCgstRate(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="gst-sgst">SGST (%)</Label>
                  <Input
                    id="gst-sgst"
                    type="number"
                    step="any"
                    min="0"
                    inputMode="decimal"
                    value={sgstRate}
                    onChange={(e) => setSgstRate(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="gst-igst">IGST (%)</Label>
                  <Input
                    id="gst-igst"
                    type="number"
                    step="any"
                    min="0"
                    inputMode="decimal"
                    value={igstRate}
                    onChange={(e) => setIgstRate(e.target.value)}
                  />
                </div>
                <div className="flex flex-col justify-end rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
                  <span className="text-xs text-slate-600">Grand Total</span>
                  <span className="text-lg font-bold text-slate-900 tabular-nums">
                    {formatINR(computedInvoice.grandTotal)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Live Fixed Invoice Preview (also used for Print/PDF) */}
          <div className="overflow-x-auto pb-4 print:overflow-visible print:pb-0">
            <GstInvoicePreview invoice={computedInvoice} />
          </div>
      </div>
    </div>
  );
}
