import { Decimal } from '../common/decimal.js';
import type { Transaction as TransactionRow } from '../generated/prisma/client.js';
import type { Transaction } from './entities/transaction.entity.js';

export function toTransaction(row: TransactionRow): Transaction {
  return {
    id: row.id,
    accountFromId: row.accountFromId,
    accountToId: row.accountToId,
    amount: new Decimal(row.amount.toString()),
    status: row.status,
    createdAt: row.createdAt,
  };
}
