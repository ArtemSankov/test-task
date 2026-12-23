import type { Decimal } from '../../common/decimal.js';

export const TransactionStatus = {
  HELD: 'HELD',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
} as const;

export type TransactionStatus =
  (typeof TransactionStatus)[keyof typeof TransactionStatus];

export interface Transaction {
  id: number;
  /** Null for a deposit. */
  accountFromId: number | null;
  /** Null for a withdrawal. */
  accountToId: number | null;
  amount: Decimal;
  status: TransactionStatus;
  createdAt: Date;
}

export type NewTransaction = Omit<Transaction, 'id'>;
