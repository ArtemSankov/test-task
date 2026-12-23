import { Injectable } from '@nestjs/common';
import { AccountsService } from '../accounts/accounts.service.js';
import { WalletError } from '../common/wallet.error.js';
import { UnitOfWork } from '../prisma/unit-of-work.js';
import { assertValidAmount } from './amount.js';
import type { DepositInput } from './dto/deposit.input.js';
import type { TransferInput } from './dto/transfer.input.js';
import type { WithdrawInput } from './dto/withdraw.input.js';
import {
  type NewTransaction,
  type Transaction,
  TransactionStatus,
} from './entities/transaction.entity.js';
import { TransactionsRepository } from './transactions.repository.js';

type Movement = Pick<
  NewTransaction,
  'accountFromId' | 'accountToId' | 'amount'
>;

@Injectable()
export class TransactionsService {
  constructor(
    private readonly uow: UnitOfWork,
    private readonly accounts: AccountsService,
    private readonly transactions: TransactionsRepository,
  ) {}

  async deposit(input: DepositInput): Promise<Transaction> {
    const { amount } = input;
    assertValidAmount(amount);
    return this.uow.run(async () => {
      await this.accounts.lock([input.accountId]);
      return this.record({
        accountFromId: null,
        accountToId: input.accountId,
        amount,
      });
    });
  }

  async withdraw(input: WithdrawInput): Promise<Transaction> {
    const { amount } = input;
    assertValidAmount(amount);
    return this.uow.run(async () => {
      await this.accounts.lock([input.accountId]);
      await this.accounts.assertAvailable(input.accountId, amount);
      return this.record({
        accountFromId: input.accountId,
        accountToId: null,
        amount,
      });
    });
  }

  async transfer(input: TransferInput): Promise<Transaction> {
    const { accountFromId, accountToId, amount } = input;
    assertValidAmount(amount);
    if (accountFromId === accountToId) {
      throw new WalletError(
        'SAME_ACCOUNT',
        'Cannot transfer to the same account',
      );
    }
    return this.uow.run(async () => {
      const [first, second] = await this.accounts.lock([
        accountFromId,
        accountToId,
      ]);
      if (first.currency !== second.currency) {
        throw new WalletError(
          'CURRENCY_MISMATCH',
          'Accounts must have the same currency',
        );
      }
      await this.accounts.assertAvailable(accountFromId, amount);
      return this.record({ accountFromId, accountToId, amount });
    });
  }

  private record(movement: Movement): Promise<Transaction> {
    return this.transactions.create({
      ...movement,
      status: TransactionStatus.COMPLETED,
      createdAt: new Date(),
    });
  }
}
