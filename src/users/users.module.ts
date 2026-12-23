import { Module } from '@nestjs/common';
import { AccountsModule } from '../accounts/accounts.module.js';
import { StatsModule } from '../stats/stats.module.js';
import { UsersResolver } from './users.resolver.js';
import { UsersRepository } from './users.repository.js';
import { UsersService } from './users.service.js';

@Module({
  imports: [AccountsModule, StatsModule],
  providers: [UsersRepository, UsersService, UsersResolver],
})
export class UsersModule {}
