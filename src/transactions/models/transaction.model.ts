import { Field, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import type { Decimal } from '../../common/decimal.js';
import { DecimalScalar } from '../../common/decimal.scalar.js';
import { TransactionStatus } from '../entities/transaction.entity.js';

registerEnumType(TransactionStatus, { name: 'TransactionStatus' });

@ObjectType('Transaction')
export class TransactionModel {
  @Field(() => Int)
  id!: number;

  @Field(() => Int, { nullable: true })
  accountFromId!: number | null;

  @Field(() => Int, { nullable: true })
  accountToId!: number | null;

  @Field(() => DecimalScalar, { description: 'Always positive' })
  amount!: Decimal;

  @Field(() => TransactionStatus)
  status!: TransactionStatus;

  @Field(() => Date)
  createdAt!: Date;
}
