import { Parent, ResolveField, Resolver } from '@nestjs/graphql';
import { TransactionModel } from '../transactions/models/transaction.model.js';
import { AccountsService } from './accounts.service.js';
import { AccountModel } from './models/account.model.js';

@Resolver(() => AccountModel)
export class AccountsResolver {
  constructor(private readonly accountsService: AccountsService) {}

  @ResolveField(() => [TransactionModel])
  transactions(@Parent() account: AccountModel): Promise<TransactionModel[]> {
    return this.accountsService.getTransactions(account.id);
  }
}
