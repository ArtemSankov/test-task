import type { Decimal } from '../../common/decimal.js';

export interface Account {
  id: number;
  currency: string;
}

export interface AccountBalance extends Account {
  /** Sum of completed transactions. */
  balance: Decimal;
  /** Sum of outgoing holds that are still open. */
  held: Decimal;
}
