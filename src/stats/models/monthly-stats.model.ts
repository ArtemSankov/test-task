import { Field, Int, ObjectType } from '@nestjs/graphql';
import type { Decimal } from '../../common/decimal.js';
import { DecimalScalar } from '../../common/decimal.scalar.js';

@ObjectType('MonthlyStats', {
  description:
    'Completed income and expense for one UTC month in one currency, ' +
    'without transfers between accounts of the same user',
})
export class MonthlyStatsModel {
  @Field(() => String, { description: 'YYYY-MM' })
  month!: string;

  @Field(() => String)
  currency!: string;

  @Field(() => DecimalScalar)
  income!: Decimal;

  @Field(() => DecimalScalar)
  expense!: Decimal;

  @Field(() => Int, { description: 'Number of transactions counted' })
  count!: number;
}
