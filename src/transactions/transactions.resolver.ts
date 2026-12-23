import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { DepositInput } from './dto/deposit.input.js';
import { TransferInput } from './dto/transfer.input.js';
import { WithdrawInput } from './dto/withdraw.input.js';
import { TransactionModel } from './models/transaction.model.js';
import { TransactionsService } from './transactions.service.js';

@Resolver(() => TransactionModel)
export class TransactionsResolver {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Mutation(() => TransactionModel)
  deposit(
    @Args('input', { type: () => DepositInput }) input: DepositInput,
  ): Promise<TransactionModel> {
    return this.transactionsService.deposit(input);
  }

  @Mutation(() => TransactionModel)
  withdraw(
    @Args('input', { type: () => WithdrawInput }) input: WithdrawInput,
  ): Promise<TransactionModel> {
    return this.transactionsService.withdraw(input);
  }

  @Mutation(() => TransactionModel)
  transfer(
    @Args('input', { type: () => TransferInput }) input: TransferInput,
  ): Promise<TransactionModel> {
    return this.transactionsService.transfer(input);
  }
}
