import type { AccountsRepository } from '../../src/accounts/accounts.repository.js';
import { AccountsService } from '../../src/accounts/accounts.service.js';
import { Decimal } from '../../src/common/decimal.js';
import type { UnitOfWork } from '../../src/prisma/unit-of-work.js';
import type { NewTransaction } from '../../src/transactions/entities/transaction.entity.js';
import type { TransactionsRepository } from '../../src/transactions/transactions.repository.js';
import { TransactionsService } from '../../src/transactions/transactions.service.js';

// Business rules only, no database: account 1 has 100 USD with 60 on hold,
// account 2 is in USD and account 3 in EUR.
describe('TransactionsService', () => {
  const currencies = new Map([
    [1, 'USD'],
    [2, 'USD'],
    [3, 'EUR'],
  ]);
  let created: NewTransaction[];
  let service: TransactionsService;

  beforeEach(() => {
    created = [];
    const accounts = {
      lock: (ids: number[]) =>
        Promise.resolve(
          ids
            .filter((id) => currencies.has(id))
            .map((id) => ({ id, currency: currencies.get(id) })),
        ),
      findBalance: () =>
        Promise.resolve({ balance: new Decimal(100), held: new Decimal(60) }),
    } as unknown as AccountsRepository;
    const transactions = {
      create: (data: NewTransaction) => {
        created.push(data);
        return Promise.resolve({ id: 1, ...data });
      },
    } as unknown as TransactionsRepository;
    const uow = {
      run: <T>(work: () => Promise<T>) => work(),
    } as unknown as UnitOfWork;
    service = new TransactionsService(
      uow,
      new AccountsService(accounts),
      transactions,
    );
  });

  it('spends exactly what is available', async () => {
    await service.withdraw({ accountId: 1, amount: new Decimal('40') });
    expect(created).toEqual([
      expect.objectContaining({ accountFromId: 1, status: 'COMPLETED' }),
    ]);
  });

  it.each([
    [
      'INSUFFICIENT_FUNDS',
      { accountFromId: 1, accountToId: 2, amount: new Decimal('40.01') },
    ],
    [
      'CURRENCY_MISMATCH',
      { accountFromId: 1, accountToId: 3, amount: new Decimal('1') },
    ],
    [
      'SAME_ACCOUNT',
      { accountFromId: 1, accountToId: 1, amount: new Decimal('1') },
    ],
    [
      'ACCOUNT_NOT_FOUND',
      { accountFromId: 1, accountToId: 9, amount: new Decimal('1') },
    ],
    [
      'INVALID_AMOUNT',
      { accountFromId: 1, accountToId: 2, amount: new Decimal('0') },
    ],
  ])('rejects a transfer with %s', async (code, input) => {
    await expect(service.transfer(input)).rejects.toMatchObject({
      extensions: { code },
    });
    expect(created).toEqual([]);
  });
});
