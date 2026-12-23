import { AsyncLocalStorage } from 'node:async_hooks';
import { Injectable } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from './prisma.service.js';

// Lets services make several repository calls atomic without seeing the
// database client: repositories pick up the current transaction themselves.
@Injectable()
export class UnitOfWork {
  private readonly storage = new AsyncLocalStorage<Prisma.TransactionClient>();

  constructor(private readonly prisma: PrismaService) {}

  run<T>(work: () => Promise<T>): Promise<T> {
    if (this.storage.getStore()) {
      return work();
    }
    return this.prisma.$transaction((tx) => this.storage.run(tx, work));
  }

  /** For repositories: the current transaction, or the plain client. */
  get client(): Prisma.TransactionClient {
    return this.storage.getStore() ?? this.prisma;
  }

  /** For repositories: fails when there is no transaction to take part in. */
  get transactionClient(): Prisma.TransactionClient {
    const tx = this.storage.getStore();
    if (!tx) {
      throw new Error('This operation must run inside UnitOfWork.run()');
    }
    return tx;
  }
}
