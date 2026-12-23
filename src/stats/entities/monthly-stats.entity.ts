import type { Decimal } from '../../common/decimal.js';

export interface MonthlyStats {
  /** YYYY-MM, in UTC. */
  month: string;
  currency: string;
  income: Decimal;
  expense: Decimal;
  count: number;
}
