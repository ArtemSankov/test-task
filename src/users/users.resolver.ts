import { Args, Parent, Query, ResolveField, Resolver } from '@nestjs/graphql';
import { AccountsService } from '../accounts/accounts.service.js';
import { AccountModel } from '../accounts/models/account.model.js';
import { MonthlyStatsModel } from '../stats/models/monthly-stats.model.js';
import { StatsService } from '../stats/stats.service.js';
import { UserModel } from './models/user.model.js';
import { UsersService } from './users.service.js';

@Resolver(() => UserModel)
export class UsersResolver {
  constructor(
    private readonly usersService: UsersService,
    private readonly accountsService: AccountsService,
    private readonly statsService: StatsService,
  ) {}

  @Query(() => UserModel, { nullable: true })
  user(
    @Args('name', { type: () => String }) name: string,
  ): Promise<UserModel | null> {
    return this.usersService.findByName(name);
  }

  @ResolveField(() => [AccountModel])
  accounts(@Parent() user: UserModel): Promise<AccountModel[]> {
    return this.accountsService.findByUser(user.id);
  }

  @ResolveField(() => [MonthlyStatsModel])
  monthlyStats(@Parent() user: UserModel): Promise<MonthlyStatsModel[]> {
    return this.statsService.getMonthlyStats(user.id);
  }
}
