import { Injectable } from '@nestjs/common';
import { Decimal } from '../common/decimal.js';
import type { Prisma } from '../generated/prisma/client.js';
import { UnitOfWork } from '../prisma/unit-of-work.js';
import type { MonthlyStats } from './entities/monthly-stats.entity.js';

interface MonthlyStatsRow {
  month: string;
  currency: string;
  income: Prisma.Decimal;
  expense: Prisma.Decimal;
  count: number;
}

@Injectable()
export class StatsRepository {
  constructor(private readonly uow: UnitOfWork) {}

  // Completed transactions per UTC month and currency, without transfers
  // between accounts of the same user.
  async findMonthlyByUser(userId: number): Promise<MonthlyStats[]> {
    const rows = await this.uow.client.$queryRaw<MonthlyStatsRow[]>`
      SELECT to_char(t.created_at AT TIME ZONE 'UTC', 'YYYY-MM') AS month,
             own.currency,
             COALESCE(SUM(t.amount) FILTER (WHERE t.account_to = own.id), 0) AS income,
             COALESCE(SUM(t.amount) FILTER (WHERE t.account_from = own.id), 0) AS expense,
             COUNT(*)::int AS count
      FROM accounts own
      JOIN transactions t ON t.account_from = own.id OR t.account_to = own.id
      LEFT JOIN accounts other
        ON other.id = CASE WHEN t.account_from = own.id THEN t.account_to ELSE t.account_from END
      WHERE own.user_id = ${userId}
        AND t.status = 'COMPLETED'
        AND other.user_id IS DISTINCT FROM own.user_id
      GROUP BY 1, 2
      ORDER BY 1, 2`;

    return rows.map((row) => ({
      ...row,
      income: new Decimal(row.income.toString()),
      expense: new Decimal(row.expense.toString()),
    }));
  }
}
