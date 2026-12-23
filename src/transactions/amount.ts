import { Decimal } from '../common/decimal.js';
import { WalletError } from '../common/wallet.error.js';

// The largest value of the NUMERIC(38, 2) column, not a business limit.
const MAX_AMOUNT = new Decimal(`${'9'.repeat(36)}.99`);

export function assertValidAmount(amount: Decimal): void {
  if (amount.lte(0) || amount.gt(MAX_AMOUNT) || amount.decimalPlaces() > 2) {
    throw new WalletError(
      'INVALID_AMOUNT',
      'Amount must be positive, with at most 36 digits before the point and 2 after',
    );
  }
}
