import { Field, InputType, Int } from '@nestjs/graphql';
import type { Decimal } from '../../common/decimal.js';
import { DecimalScalar } from '../../common/decimal.scalar.js';

@InputType()
export class WithdrawInput {
  @Field(() => Int)
  accountId!: number;

  @Field(() => DecimalScalar)
  amount!: Decimal;
}
