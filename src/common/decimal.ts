import { Decimal as DecimalJs } from 'decimal.js';

// decimal.js rounds results to 20 significant digits by default, which is
// less than an amount column can hold.
export const Decimal = DecimalJs.clone({ precision: 60 });
export type Decimal = DecimalJs;
