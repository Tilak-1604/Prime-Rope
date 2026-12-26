import Decimal from 'decimal.js';
import { GstParty } from '../models/GstParty.js';
import { PartyPayment } from '../models/PartyPayment.js';
import { Sale } from '../models/Sale.js';
import { ApiError } from '../utils/ApiError.js';
import {
  roundMoney,
  subtractMoney,
  sumMoney,
  toDecimal,
  toMoneyNumber,
} from '../utils/financial.js';
import { buildSearchFilter, escapeRegex } from '../utils/queryBuilder.js';

function normalizePartyKey(name) {
  return String(name || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function buildPartyNameRegex(partyName) {
  const tokens = String(partyName || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length === 0) return null;
  return new RegExp(`^\\s*${tokens.map(escapeRegex).join('\\s+')}\\s*$`, 'i');
}

export async function listGstParties(query = {}) {
  const searchFilter = buildSearchFilter(query.search, [
    'partyName',
    'gstNumber',
    'address',
  ]);
  const filter = searchFilter || {};
  const partyDocs = await GstParty.find(filter).sort({
    partyName: 1,
    createdAt: -1,
  });

  const parties = partyDocs.map((doc) => doc.toJSON());
  const partyIds = partyDocs.map((doc) => doc._id);

  const [salesAgg, paymentsAgg] = await Promise.all([
    Sale.aggregate([
      {
        $group: {
          _id: { $toLower: { $trim: { input: '$partyName' } } },
          totalSalesAmount: { $sum: '$total' },
          salesCount: { $sum: 1 },
        },
      },
    ]),
    partyIds.length > 0
      ? PartyPayment.aggregate([
          { $match: { partyId: { $in: partyIds } } },
          {
            $group: {
              _id: '$partyId',
              totalPaidAmount: { $sum: '$amount' },
              paymentCount: { $sum: 1 },
            },
          },
        ])
      : Promise.resolve([]),
  ]);

  const salesByName = new Map();
  for (const row of salesAgg) {
    const key = normalizePartyKey(row._id);
    if (!key) continue;
    const prev = salesByName.get(key) || {
      totalSalesAmount: 0,
      salesCount: 0,
    };
    salesByName.set(key, {
      totalSalesAmount: sumMoney([
        prev.totalSalesAmount,
        toMoneyNumber(row.totalSalesAmount),
      ]).toNumber(),
      salesCount: prev.salesCount + (row.salesCount || 0),
    });
  }

  const paymentsByPartyId = new Map();
  for (const row of paymentsAgg) {
    paymentsByPartyId.set(String(row._id), {
      totalPaidAmount: toMoneyNumber(row.totalPaidAmount),
      paymentCount: row.paymentCount || 0,
    });
  }

  let grandSales = new Decimal(0);
  let grandPaid = new Decimal(0);

  const records = parties.map((party) => {
    const s = salesByName.get(normalizePartyKey(party.partyName)) || {
      totalSalesAmount: 0,
      salesCount: 0,
    };
    const p = paymentsByPartyId.get(String(party._id)) || {
      totalPaidAmount: 0,
      paymentCount: 0,
    };
    const pendingAmount = subtractMoney(
      s.totalSalesAmount,
      p.totalPaidAmount
    ).toNumber();

    grandSales = grandSales.plus(toDecimal(s.totalSalesAmount));
    grandPaid = grandPaid.plus(toDecimal(p.totalPaidAmount));

    return {
      ...party,
      totalSalesAmount: s.totalSalesAmount,
      salesCount: s.salesCount,
      totalPaidAmount: p.totalPaidAmount,
      paymentCount: p.paymentCount,
      pendingAmount,
    };
  });

  const totalSalesAmount = roundMoney(grandSales).toNumber();
  const totalPaidAmount = roundMoney(grandPaid).toNumber();
  const totalPendingAmount = subtractMoney(
    totalSalesAmount,
    totalPaidAmount
  ).toNumber();

  return {
    records,
    summary: {
      totalParties: records.length,
      totalSalesAmount,
      totalPaidAmount,
      totalPendingAmount,
    },
  };
}

export async function getGstPartyDetail(id) {
  const partyDoc = await GstParty.findById(id);
  if (!partyDoc) {
    throw new ApiError(404, 'GST party not found');
  }
  const party = partyDoc.toJSON();

  const nameRegex = buildPartyNameRegex(party.partyName);

  const [paymentDocs, saleDocs] = await Promise.all([
    PartyPayment.find({ partyId: party._id }).sort({ date: -1, createdAt: -1 }),
    nameRegex
      ? Sale.find({ partyName: nameRegex }).sort({ date: -1, createdAt: -1 })
      : Promise.resolve([]),
  ]);

  const payments = paymentDocs.map((d) => d.toJSON());
  const sales = saleDocs.map((d) => d.toJSON());

  const totalSalesAmount = sumMoney(sales.map((s) => s.total)).toNumber();
  const totalPaidAmount = sumMoney(payments.map((p) => p.amount)).toNumber();
  const pendingAmount = subtractMoney(
    totalSalesAmount,
    totalPaidAmount
  ).toNumber();

  // Build chronological combined ledger (Sales add receivable, Payments subtract receivable)
  const combined = [
    ...sales.map((s) => ({
      _id: `sale_${s._id}`,
      sourceId: s._id,
      date: s.date,
      createdAt: s.createdAt,
      type: 'sale',
      typeOrder: 0,
      description: s.billNo
        ? `Bill #${s.billNo} — ${s.itemName}`
        : `Sale — ${s.itemName}`,
      saleAmount: s.total,
      paidAmount: 0,
    })),
    ...payments.map((p) => ({
      _id: `payment_${p._id}`,
      sourceId: p._id,
      date: p.date,
      createdAt: p.createdAt,
      type: 'payment',
      typeOrder: 1,
      description: p.remark ? `Payment Received — ${p.remark}` : 'Payment Received',
      saleAmount: 0,
      paidAmount: p.amount,
    })),
  ];

  combined.sort((a, b) => {
    const dateDiff = new Date(a.date).getTime() - new Date(b.date).getTime();
    if (dateDiff !== 0) return dateDiff;
    const createdDiff =
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    if (createdDiff !== 0) return createdDiff;
    if (a.typeOrder !== b.typeOrder) return a.typeOrder - b.typeOrder;
    return String(a.sourceId).localeCompare(String(b.sourceId));
  });

  let running = new Decimal(0);
  const ledgerAsc = combined.map((entry) => {
    if (entry.type === 'sale') {
      running = running.plus(toDecimal(entry.saleAmount));
    } else {
      running = running.minus(toDecimal(entry.paidAmount));
    }
    return {
      ...entry,
      runningBalance: roundMoney(running).toNumber(),
    };
  });

  return {
    party,
    summary: {
      totalSalesAmount,
      salesCount: sales.length,
      totalPaidAmount,
      paymentCount: payments.length,
      pendingAmount,
    },
    payments,
    sales,
    ledger: ledgerAsc.reverse(),
  };
}

export async function createGstParty(payload) {
  const party = await GstParty.create(payload);
  return party.toJSON();
}

export async function updateGstParty(id, payload) {
  const party = await GstParty.findByIdAndUpdate(
    id,
    { $set: payload },
    { new: true, runValidators: true }
  );
  if (!party) {
    throw new ApiError(404, 'GST party not found');
  }
  return party.toJSON();
}

export async function deleteGstParty(id) {
  const deleted = await GstParty.findByIdAndDelete(id);
  if (!deleted) {
    throw new ApiError(404, 'GST party not found');
  }
  await PartyPayment.deleteMany({ partyId: deleted._id });
  return deleted.toJSON();
}

export async function createPartyPayment(partyId, payload) {
  const party = await GstParty.findById(partyId);
  if (!party) {
    throw new ApiError(404, 'GST party not found');
  }

  const payment = new PartyPayment({
    partyId: party._id,
    date: payload.date,
    amount: payload.amount,
    remark: payload.remark || '',
  });
  await payment.save();
  return payment.toJSON();
}

export async function updatePartyPayment(partyId, paymentId, payload) {
  const payment = await PartyPayment.findOne({ _id: paymentId, partyId });
  if (!payment) {
    throw new ApiError(404, 'Payment entry not found');
  }

  if (payload.date !== undefined) payment.date = payload.date;
  if (payload.amount !== undefined) payment.amount = payload.amount;
  if (payload.remark !== undefined) payment.remark = payload.remark;

  await payment.save();
  return payment.toJSON();
}

export async function deletePartyPayment(partyId, paymentId) {
  const deleted = await PartyPayment.findOneAndDelete({
    _id: paymentId,
    partyId,
  });
  if (!deleted) {
    throw new ApiError(404, 'Payment entry not found');
  }
  return deleted.toJSON();
}
