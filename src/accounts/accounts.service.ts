import { Injectable } from '@nestjs/common';
import type { Decimal } from '../common/decimal.js';
import { WalletError } from '../common/wallet.error.js';
import type { Transaction } from '../transactions/entities/transaction.entity.js';
import { AccountsRepository } from './accounts.repository.js';
import type { Account, AccountBalance } from './entities/account.entity.js';
import type { AccountModel } from './models/account.model.js';

@Injectable()
export class AccountsService {
  constructor(private readonly accounts: AccountsRepository) {}

  async findByUser(userId: number): Promise<AccountModel[]> {
    const records = await this.accounts.findBalancesByUser(userId);
    return records.map((record) => ({
      id: record.id,
      currency: record.currency,
      balance: record.balance,
      available: this.available(record),
    }));
  }

  getTransactions(accountId: number): Promise<Transaction[]> {
    return this.accounts.findTransactions(accountId);
  }

  /** Locks the accounts until the current unit of work ends. */
  async lock(ids: number[]): Promise<Account[]> {
    const accounts = await this.accounts.lock(ids);
    const missing = ids.find((id) => !accounts.some((a) => a.id === id));
    if (missing !== undefined) {
      throw new WalletError(
        'ACCOUNT_NOT_FOUND',
        `Account ${missing} not found`,
      );
    }
    return accounts;
  }

  /** Call only after lock(), otherwise the answer may already be outdated. */
  async assertAvailable(accountId: number, amount: Decimal): Promise<void> {
    const record = await this.accounts.findBalance(accountId);
    if (!record || this.available(record).lt(amount)) {
      throw new WalletError('INSUFFICIENT_FUNDS', 'Insufficient funds');
    }
  }

  private available(record: AccountBalance): Decimal {
    return record.balance.minus(record.held);
  }
}
