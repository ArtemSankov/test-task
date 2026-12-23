import { Injectable } from '@nestjs/common';
import { UnitOfWork } from '../prisma/unit-of-work.js';
import type {
  NewTransaction,
  Transaction,
} from './entities/transaction.entity.js';
import { toTransaction } from './transaction.mapper.js';

@Injectable()
export class TransactionsRepository {
  constructor(private readonly uow: UnitOfWork) {}

  async create(data: NewTransaction): Promise<Transaction> {
    const row = await this.uow.client.transaction.create({ data });
    return toTransaction(row);
  }
}
