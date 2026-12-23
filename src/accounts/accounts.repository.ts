import { Injectable } from '@nestjs/common';
import { Decimal } from '../common/decimal.js';
import { Prisma } from '../generated/prisma/client.js';
import { UnitOfWork } from '../prisma/unit-of-work.js';
import type { Transaction } from '../transactions/entities/transaction.entity.js';
import { toTransaction } from '../transactions/transaction.mapper.js';
import type { Account, AccountBalance } from './entities/account.entity.js';

interface AccountBalanceRow {
  id: number;
  currency: string;
  balance: Prisma.Decimal;
  held: Prisma.Decimal;
}

@Injectable()
export class AccountsRepository {
  constructor(private readonly uow: UnitOfWork) {}

  findBalancesByUser(userId: number): Promise<AccountBalance[]> {
    return this.queryBalances(Prisma.sql`a.user_id = ${userId}`);
  }

  async findBalance(id: number): Promise<AccountBalance | undefined> {
    const balances = await this.queryBalances(Prisma.sql`a.id = ${id}`);
    return balances[0];
  }

  // Prisma batches findUnique calls made in the same tick, so sibling
  // accounts share their queries.
  async findTransactions(id: number): Promise<Transaction[]> {
    const account = this.uow.client.account;
    const where = { id };
    const [outgoing, incoming] = await Promise.all([
      account.findUnique({ where }).outgoing(),
      account.findUnique({ where }).incoming(),
    ]);
    return [...(outgoing ?? []), ...(incoming ?? [])]
      .sort(
        (a, b) => a.createdAt.getTime() - b.createdAt.getTime() || a.id - b.id,
      )
      .map(toTransaction);
  }

  // Rows are locked in id order, so opposite transfers cannot deadlock. The
  // balance must be read in a later statement than the lock: only then does
  // READ COMMITTED show what the previous lock holder committed.
  lock(ids: number[]): Promise<Account[]> {
    return this.uow.transactionClient.$queryRaw<Account[]>`
      SELECT id, currency FROM accounts
      WHERE id IN (${Prisma.join(ids)})
      ORDER BY id
      FOR UPDATE`;
  }

  // A hold is closed once a child transaction has captured (COMPLETED) or
  // cancelled (FAILED) it. A partial capture releases the rest of the hold.
  private async queryBalances(where: Prisma.Sql): Promise<AccountBalance[]> {
    const rows = await this.uow.client.$queryRaw<AccountBalanceRow[]>`
        SELECT a.id,
               a.currency,
               COALESCE(SUM(CASE WHEN t.account_to = a.id THEN t.amount ELSE -t.amount END)
                 FILTER (WHERE t.status = 'COMPLETED'), 0) AS balance,
               COALESCE(SUM(t.amount) FILTER (
                 WHERE t.status = 'HELD'
                   AND t.account_from = a.id
                   AND NOT EXISTS (
                     SELECT 1 FROM transactions child
                     WHERE child.parent_id = t.id AND child.status <> 'HELD'
                   )
               ), 0) AS held
        FROM accounts a
        LEFT JOIN transactions t ON t.account_from = a.id OR t.account_to = a.id
        WHERE ${where}
        GROUP BY a.id
        ORDER BY a.id`;
    return rows.map((row) => ({
      ...row,
      balance: new Decimal(row.balance.toString()),
      held: new Decimal(row.held.toString()),
    }));
  }
}
