import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import env from '../config/env.js';
import { getDatabaseStatus } from '../config/db.js';
import { AppPreference } from '../models/AppPreference.js';
import { Expense } from '../models/Expense.js';
import { Purchase } from '../models/Purchase.js';
import { Sale } from '../models/Sale.js';
import { Withdrawal } from '../models/Withdrawal.js';
import { ApiError } from '../utils/ApiError.js';
import {
  multiplyMoney,
  roundMoney,
  toDecimal,
  toDecimal128,
} from '../utils/financial.js';
import {
  BACKUP_SCHEMA_VERSION,
  backupPayloadSchema,
} from '../validators/backup.validator.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BACKUP_DIR = path.resolve(__dirname, '../../backups');

export async function supportsMongoTransactions() {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    return false;
  }
  try {
    const hello = await mongoose.connection.db.admin().command({ hello: 1 });
    return Boolean(hello.setName || hello.msg === 'isdbgrid');
  } catch {
    return false;
  }
}

export async function getPreferences() {
  let pref = await AppPreference.findOne({ key: 'default' });
  if (!pref) {
    pref = await AppPreference.create({
      key: 'default',
      businessName: 'Prime Rope',
    });
  }
  return pref.toJSON();
}

export async function updatePreferences({ businessName }) {
  const pref = await AppPreference.findOneAndUpdate(
    { key: 'default' },
    { $set: { businessName } },
    { new: true, upsert: true, runValidators: true }
  );
  return pref.toJSON();
}

export async function getSettingsOverview() {
  const [
    preferences,
    purchasesCount,
    expensesCount,
    salesCount,
    withdrawalsCount,
    supportsTransactions,
  ] = await Promise.all([
    getPreferences(),
    Purchase.countDocuments(),
    Expense.countDocuments(),
    Sale.countDocuments(),
    Withdrawal.countDocuments(),
    supportsMongoTransactions(),
  ]);

  const dbStatus = getDatabaseStatus();

  let restoreDisabledReason = null;
  if (!env.ENABLE_BACKUP_RESTORE) {
    restoreDisabledReason =
      'Restore is disabled by server configuration (ENABLE_BACKUP_RESTORE=false).';
  } else if (!supportsTransactions) {
    restoreDisabledReason =
      'Connected MongoDB instance is standalone (transactions unavailable). Use manual mongorestore procedure.';
  }

  return {
    preferences: {
      businessName: preferences.businessName,
    },
    application: {
      name: 'Business Hisab Management System',
      version: '1.0.0',
      environment: env.NODE_ENV,
      currency: 'INR',
      locale: 'en-IN',
      dateFormat: 'DD/MM/YYYY',
      timezone: env.TZ,
      karigarMode: 'Single Labour',
    },
    database: {
      connected: dbStatus.connected,
      status: dbStatus.status,
      name: dbStatus.name,
      supportsTransactions,
    },
    counts: {
      purchases: purchasesCount,
      expenses: expensesCount,
      sales: salesCount,
      withdrawals: withdrawalsCount,
      total: purchasesCount + expensesCount + salesCount + withdrawalsCount,
    },
    backupPolicy: {
      restoreEnabledByConfig: env.ENABLE_BACKUP_RESTORE,
      restoreSupported: Boolean(env.ENABLE_BACKUP_RESTORE && supportsTransactions),
      restoreDisabledReason,
    },
  };
}

export async function buildBackupPayload() {
  const [preferences, purchases, expenses, sales, withdrawals] =
    await Promise.all([
      getPreferences(),
      Purchase.find({}).sort({ date: 1, createdAt: 1 }),
      Expense.find({}).sort({ date: 1, createdAt: 1 }),
      Sale.find({}).sort({ date: 1, createdAt: 1 }),
      Withdrawal.find({}).sort({ date: 1, createdAt: 1 }),
    ]);

  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    createdAt: new Date().toISOString(),
    timezone: env.TZ,
    preferences: {
      businessName: preferences.businessName,
    },
    counts: {
      purchases: purchases.length,
      expenses: expenses.length,
      sales: sales.length,
      withdrawals: withdrawals.length,
    },
    data: {
      purchases: purchases.map((d) => d.toJSON()),
      expenses: expenses.map((d) => d.toJSON()),
      sales: sales.map((d) => d.toJSON()),
      withdrawals: withdrawals.map((d) => d.toJSON()),
    },
  };
}

function assertUniqueIds(records, label) {
  const seen = new Set();
  for (const rec of records) {
    if (seen.has(rec._id)) {
      throw new ApiError(
        400,
        `Duplicate record ID "${rec._id}" found in ${label}`
      );
    }
    seen.add(rec._id);
  }
}

export function validateAndPreviewBackup(rawPayload) {
  const parsed = backupPayloadSchema.parse(rawPayload);

  assertUniqueIds(parsed.data.purchases, 'purchases');
  assertUniqueIds(parsed.data.expenses, 'expenses');
  assertUniqueIds(parsed.data.sales, 'sales');
  assertUniqueIds(parsed.data.withdrawals, 'withdrawals');

  return {
    valid: true,
    schemaVersion: parsed.schemaVersion,
    createdAt: parsed.createdAt,
    preferences: parsed.preferences || null,
    counts: {
      purchases: parsed.data.purchases.length,
      expenses: parsed.data.expenses.length,
      sales: parsed.data.sales.length,
      withdrawals: parsed.data.withdrawals.length,
      total:
        parsed.data.purchases.length +
        parsed.data.expenses.length +
        parsed.data.sales.length +
        parsed.data.withdrawals.length,
    },
  };
}

async function savePreRestoreBackupFile(snapshot) {
  try {
    await fs.mkdir(BACKUP_DIR, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filePath = path.join(BACKUP_DIR, `pre-restore-${stamp}.json`);
    await fs.writeFile(filePath, JSON.stringify(snapshot, null, 2), 'utf8');
    return path.basename(filePath);
  } catch {
    return null;
  }
}

/**
 * Atomically restores a validated backup inside a MongoDB transaction.
 * Guarded by ENABLE_BACKUP_RESTORE=true and replica-set/mongos transaction support.
 */
export async function restoreBackup({ backup }, options = {}) {
  const allowRestore =
    options.forceConfigEnabled ?? env.ENABLE_BACKUP_RESTORE;
  if (!allowRestore) {
    throw new ApiError(
      403,
      'Backup restore is disabled by server configuration (ENABLE_BACKUP_RESTORE=false).'
    );
  }

  const txSupported = await supportsMongoTransactions();
  if (!txSupported) {
    throw new ApiError(
      409,
      'Atomic restore requires a MongoDB replica set or sharded cluster. Use the documented manual restore procedure for standalone MongoDB.'
    );
  }

  // Validate all records and duplicate IDs before modifying database
  const preview = validateAndPreviewBackup(backup);
  const parsed = backupPayloadSchema.parse(backup);

  // Create pre-restore snapshot
  const preRestoreBackup = await buildBackupPayload();
  const preRestoreFileName = await savePreRestoreBackupFile(preRestoreBackup);

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      await Promise.all([
        Purchase.deleteMany({}, { session }),
        Expense.deleteMany({}, { session }),
        Sale.deleteMany({}, { session }),
        Withdrawal.deleteMany({}, { session }),
      ]);

      if (parsed.preferences?.businessName) {
        await AppPreference.findOneAndUpdate(
          { key: 'default' },
          { $set: { businessName: parsed.preferences.businessName } },
          { upsert: true, session }
        );
      }

      if (parsed.data.purchases.length) {
        const docs = parsed.data.purchases.map((p) => {
          const items =
            Array.isArray(p.items) && p.items.length > 0
              ? p.items.map((it) => ({
                  itemName: it.itemName,
                  weight: toDecimal128(it.weight),
                  rate: toDecimal128(it.rate),
                  total: toDecimal128(multiplyMoney(it.weight, it.rate), 0),
                  remark: it.remark || '',
                }))
              : [
                  {
                    itemName: p.itemName,
                    weight: toDecimal128(p.weight),
                    rate: toDecimal128(p.rate),
                    total: toDecimal128(multiplyMoney(p.weight, p.rate), 0),
                    remark: '',
                  },
                ];

          const totalSum = items.reduce(
            (acc, it) => acc.plus(toDecimal(it.total)),
            toDecimal(0)
          );

          return {
            _id: new mongoose.Types.ObjectId(p._id),
            date: p.date,
            partyName: p.partyName,
            items,
            itemName: p.itemName,
            weight: toDecimal128(p.weight),
            rate: toDecimal128(p.rate),
            total: toDecimal128(roundMoney(totalSum), 0),
            ...(p.createdAt ? { createdAt: new Date(p.createdAt) } : {}),
            ...(p.updatedAt ? { updatedAt: new Date(p.updatedAt) } : {}),
          };
        });
        await Purchase.insertMany(docs, { session, ordered: true });
      }

      if (parsed.data.expenses.length) {
        const docs = parsed.data.expenses.map((e) => ({
          _id: new mongoose.Types.ObjectId(e._id),
          date: e.date,
          expenseName: e.expenseName,
          amount: toDecimal128(e.amount, 0),
          ...(e.createdAt ? { createdAt: new Date(e.createdAt) } : {}),
          ...(e.updatedAt ? { updatedAt: new Date(e.updatedAt) } : {}),
        }));
        await Expense.insertMany(docs, { session, ordered: true });
      }

      if (parsed.data.sales.length) {
        const docs = parsed.data.sales.map((s) => {
          const items =
            Array.isArray(s.items) && s.items.length > 0
              ? s.items.map((it) => ({
                  itemName: it.itemName,
                  weight: toDecimal128(it.weight),
                  rate: toDecimal128(it.rate),
                  total: toDecimal128(multiplyMoney(it.weight, it.rate), 0),
                  labourRate: toDecimal128(it.labourRate),
                  labourAmount: toDecimal128(
                    multiplyMoney(it.weight, it.labourRate),
                    0
                  ),
                  remark: it.remark || '',
                }))
              : [
                  {
                    itemName: s.itemName,
                    weight: toDecimal128(s.weight),
                    rate: toDecimal128(s.rate),
                    total: toDecimal128(multiplyMoney(s.weight, s.rate), 0),
                    labourRate: toDecimal128(s.labourRate),
                    labourAmount: toDecimal128(
                      multiplyMoney(s.weight, s.labourRate),
                      0
                    ),
                    remark: '',
                  },
                ];

          const totalSum = items.reduce(
            (acc, it) => acc.plus(toDecimal(it.total)),
            toDecimal(0)
          );
          const labourSum = items.reduce(
            (acc, it) => acc.plus(toDecimal(it.labourAmount)),
            toDecimal(0)
          );

          return {
            _id: new mongoose.Types.ObjectId(s._id),
            date: s.date,
            partyName: s.partyName,
            items,
            itemName: s.itemName,
            weight: toDecimal128(s.weight),
            rate: toDecimal128(s.rate),
            total: toDecimal128(roundMoney(totalSum), 0),
            labourRate: toDecimal128(s.labourRate),
            labourAmount: toDecimal128(roundMoney(labourSum), 0),
            ...(s.createdAt ? { createdAt: new Date(s.createdAt) } : {}),
            ...(s.updatedAt ? { updatedAt: new Date(s.updatedAt) } : {}),
          };
        });
        await Sale.insertMany(docs, { session, ordered: true });
      }

      if (parsed.data.withdrawals.length) {
        const docs = parsed.data.withdrawals.map((w) => ({
          _id: new mongoose.Types.ObjectId(w._id),
          date: w.date,
          amount: toDecimal128(w.amount, 0),
          ...(w.createdAt ? { createdAt: new Date(w.createdAt) } : {}),
          ...(w.updatedAt ? { updatedAt: new Date(w.updatedAt) } : {}),
        }));
        await Withdrawal.insertMany(docs, { session, ordered: true });
      }
    });
  } finally {
    await session.endSession();
  }

  return {
    restoredCounts: preview.counts,
    preRestoreFileName,
    preRestoreBackup,
  };
}
