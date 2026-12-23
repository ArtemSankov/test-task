import { Field, InputType, Int } from '@nestjs/graphql';
import type { Decimal } from '../../common/decimal.js';
import { DecimalScalar } from '../../common/decimal.scalar.js';

@InputType()
export class TransferInput {
  @Field(() => Int)
  accountFromId!: number;

  @Field(() => Int)
  accountToId!: number;

  @Field(() => DecimalScalar)
  amount!: Decimal;
}
