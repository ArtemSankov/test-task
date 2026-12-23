import { Module } from '@nestjs/common';
import { AccountsModule } from '../accounts/accounts.module.js';
import { TransactionsResolver } from './transactions.resolver.js';
import { TransactionsRepository } from './transactions.repository.js';
import { TransactionsService } from './transactions.service.js';

@Module({
  imports: [AccountsModule],
  providers: [
    TransactionsRepository,
    TransactionsService,
    TransactionsResolver,
  ],
})
export class TransactionsModule {}
