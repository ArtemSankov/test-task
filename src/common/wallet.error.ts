import { GraphQLError } from 'graphql';

export type WalletErrorCode =
  | 'INVALID_AMOUNT'
  | 'ACCOUNT_NOT_FOUND'
  | 'SAME_ACCOUNT'
  | 'CURRENCY_MISMATCH'
  | 'INSUFFICIENT_FUNDS';

export class WalletError extends GraphQLError {
  constructor(code: WalletErrorCode, message: string) {
    super(message, { extensions: { code } });
  }
}
