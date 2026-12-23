import { Decimal } from '../../src/common/decimal.js';
import { assertValidAmount } from '../../src/transactions/amount.js';

describe('assertValidAmount', () => {
  it.each(['0.01', '19.99', '1000000000000.01', `${'9'.repeat(36)}.99`])(
    'accepts %p',
    (value) => {
      expect(() => assertValidAmount(new Decimal(value))).not.toThrow();
    },
  );

  it.each(['0', '-1', '0.001', '10.005', `1${'0'.repeat(36)}`])(
    'rejects %p',
    (value) => {
      expect(() => assertValidAmount(new Decimal(value))).toThrow(
        'Amount must be positive',
      );
    },
  );
});
