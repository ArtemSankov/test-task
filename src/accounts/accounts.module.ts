import { Module } from '@nestjs/common';
import { AccountsResolver } from './accounts.resolver.js';
import { AccountsRepository } from './accounts.repository.js';
import { AccountsService } from './accounts.service.js';

@Module({
  providers: [AccountsRepository, AccountsService, AccountsResolver],
  exports: [AccountsService],
})
export class AccountsModule {}
