import { Field, Int, ObjectType } from '@nestjs/graphql';
import type { Decimal } from '../../common/decimal.js';
import { DecimalScalar } from '../../common/decimal.scalar.js';

@ObjectType('Account')
export class AccountModel {
  @Field(() => Int)
  id!: number;

  @Field(() => String)
  currency!: string;

  @Field(() => DecimalScalar, { description: 'Sum of completed transactions' })
  balance!: Decimal;

  @Field(() => DecimalScalar, {
    description: 'Balance minus outgoing holds that are still open',
  })
  available!: Decimal;
}
