import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

// Needs DATABASE_URL to point to a migrated database. Every test works on
// its own user, so the seed data stays untouched.

interface GraphQLResult<T> {
  data: T | null;
  errors?: { extensions: { code: string } }[];
}

interface WalletUser {
  accounts: {
    id: number;
    currency: string;
    balance: string;
    available: string;
    transactions: { amount: string; createdAt: string }[];
  }[];
  monthlyStats: {
    month: string;
    currency: string;
    income: string;
    expense: string;
    count: number;
  }[];
}

const USER = `query ($name: String!) { user(name: $name) {
  accounts { id currency balance available transactions { amount createdAt } }
  monthlyStats { month currency income expense count }
} }`;
const DEPOSIT = `mutation ($input: DepositInput!) { deposit(input: $input) { id } }`;
const WITHDRAW = `mutation ($input: WithdrawInput!) { withdraw(input: $input) { id } }`;
const TRANSFER = `mutation ($input: TransferInput!) { transfer(input: $input) { id } }`;

describe('wallet', () => {
  // Two applications stand for two replicas behind the load balancer.
  let apps: INestApplication[];
  let urls: string[];
  let prisma: PrismaService;
  let createdUsers: number[] = [];

  beforeAll(async () => {
    apps = await Promise.all(
      [0, 1].map(() => NestFactory.create(AppModule, { logger: false })),
    );
    urls = [];
    for (const app of apps) {
      await app.listen(0, '127.0.0.1');
      urls.push(`${await app.getUrl()}/graphql`);
    }
    prisma = apps[0].get(PrismaService);
  });

  afterEach(async () => {
    const ofUsers = { userId: { in: createdUsers } };
    await prisma.transaction.deleteMany({
      where: { OR: [{ accountFrom: ofUsers }, { accountTo: ofUsers }] },
    });
    await prisma.account.deleteMany({ where: ofUsers });
    await prisma.user.deleteMany({ where: { id: { in: createdUsers } } });
    createdUsers = [];
  });

  afterAll(async () => {
    await Promise.all(apps.map((app) => app.close()));
  });

  async function gql<T>(
    query: string,
    variables: object,
    replica = 0,
  ): Promise<GraphQLResult<T>> {
    const response = await fetch(urls[replica], {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query, variables }),
    });
    return (await response.json()) as GraphQLResult<T>;
  }

  async function getUser(name: string): Promise<WalletUser> {
    const result = await gql<{ user: WalletUser }>(USER, { name });
    expect(result.errors).toBeUndefined();
    return result.data!.user;
  }

  async function createUser(currencies: string[], balance = 0) {
    const name = `e2e-${Date.now()}-${Math.random()}`;
    const user = await prisma.user.create({
      data: {
        name,
        accounts: { create: currencies.map((currency) => ({ currency })) },
      },
      include: { accounts: { orderBy: { id: 'asc' } } },
    });
    createdUsers.push(user.id);
    const ids = user.accounts.map((account) => account.id);
    if (balance > 0) {
      for (const accountId of ids) {
        await gql(DEPOSIT, { input: { accountId, amount: String(balance) } });
      }
    }
    return { name, ids };
  }

  const codes = (result: GraphQLResult<unknown>) =>
    result.errors?.map((error) => error.extensions.code);

  it('returns null for an unknown user', async () => {
    const result = await gql<{ user: null }>(USER, { name: 'nobody' });
    expect(result).toEqual({ data: { user: null } });
  });

  it('computes the seeded wallet', async () => {
    const alice = await getUser('Alice');
    expect(
      alice.accounts.map(({ transactions, ...account }) => ({
        ...account,
        transactions: transactions.length,
      })),
    ).toMatchSnapshot();
    expect(alice.monthlyStats).toMatchSnapshot();
  });

  it('deposits, withdraws and transfers', async () => {
    const { name, ids } = await createUser(['USD', 'USD']);
    const [accountFromId, accountToId] = ids;
    await gql(DEPOSIT, { input: { accountId: accountFromId, amount: '0.1' } });
    await gql(DEPOSIT, { input: { accountId: accountFromId, amount: '0.2' } });
    await gql(WITHDRAW, {
      input: { accountId: accountFromId, amount: '0.05' },
    });
    await gql(TRANSFER, {
      input: { accountFromId, accountToId, amount: '0.25' },
    });

    const user = await getUser(name);
    expect(user.accounts.map((a) => a.balance)).toEqual(['0.00', '0.25']);
    expect(user.accounts.map((a) => a.transactions.length)).toEqual([4, 1]);
    // The transfer between own accounts is neither income nor expense.
    expect(user.monthlyStats).toEqual([
      expect.objectContaining({ income: '0.30', expense: '0.05', count: 3 }),
    ]);
  });

  it('keeps every cent of amounts beyond double precision', async () => {
    const { name, ids } = await createUser(['USD']);
    const accountId = ids[0];
    const amount = '123456789012345678901234567890123456.78';
    await gql(DEPOSIT, { input: { accountId, amount } });
    await gql(WITHDRAW, { input: { accountId, amount: '0.01' } });

    const { accounts } = await getUser(name);
    const left = '123456789012345678901234567890123456.77';
    expect(accounts[0]).toMatchObject({ balance: left, available: left });
    expect(accounts[0].transactions[0].amount).toBe(amount);
  });

  it.each([10.5, '1e3', 'abc', ''])(
    'rejects %p as an amount',
    async (amount) => {
      const input = { accountId: 101, amount };
      expect(codes(await gql(DEPOSIT, { input }))).toEqual(['BAD_USER_INPUT']);
    },
  );

  it('does not let held money be spent', async () => {
    const { name, ids } = await createUser(['USD'], 100);
    await prisma.transaction.create({
      data: {
        accountFromId: ids[0],
        amount: '60',
        status: 'HELD',
        createdAt: new Date(),
      },
    });
    const { accounts } = await getUser(name);
    expect(accounts[0]).toMatchObject({
      balance: '100.00',
      available: '40.00',
    });

    const input = { accountId: ids[0], amount: '40.01' };
    expect(codes(await gql(WITHDRAW, { input }))).toEqual([
      'INSUFFICIENT_FUNDS',
    ]);
  });

  it('rejects invalid operations without recording anything', async () => {
    const { name, ids } = await createUser(['USD', 'EUR'], 10);
    const [usd, eur] = ids;
    const cases: [string, object, string][] = [
      [DEPOSIT, { accountId: usd, amount: '-1' }, 'INVALID_AMOUNT'],
      [DEPOSIT, { accountId: 0, amount: '1' }, 'ACCOUNT_NOT_FOUND'],
      [WITHDRAW, { accountId: usd, amount: '10.01' }, 'INSUFFICIENT_FUNDS'],
      [WITHDRAW, { accountId: usd, amount: '0.001' }, 'INVALID_AMOUNT'],
      [
        TRANSFER,
        { accountFromId: usd, accountToId: usd, amount: '1' },
        'SAME_ACCOUNT',
      ],
      [
        TRANSFER,
        { accountFromId: usd, accountToId: eur, amount: '1' },
        'CURRENCY_MISMATCH',
      ],
      [
        TRANSFER,
        { accountFromId: usd, accountToId: 0, amount: '1' },
        'ACCOUNT_NOT_FOUND',
      ],
    ];
    for (const [mutation, input, code] of cases) {
      expect(codes(await gql(mutation, { input }))).toEqual([code]);
    }
    const { accounts } = await getUser(name);
    expect(accounts.map((a) => a.transactions.length)).toEqual([1, 1]);
  });

  it('never overdraws under concurrent withdrawals on two replicas', async () => {
    const { name, ids } = await createUser(['USD'], 100);
    const input = { accountId: ids[0], amount: '30' };
    const results = await Promise.all(
      Array.from({ length: 20 }, (_, i) => gql(WITHDRAW, { input }, i % 2)),
    );
    expect(results.filter((result) => !result.errors)).toHaveLength(3);
    expect(results.flatMap((result) => codes(result) ?? [])).toEqual(
      Array<string>(17).fill('INSUFFICIENT_FUNDS'),
    );
    expect((await getUser(name)).accounts[0].balance).toBe('10.00');
  });

  it('handles opposite concurrent transfers without deadlocks', async () => {
    const { name, ids } = await createUser(['USD', 'USD'], 100);
    const results = await Promise.all(
      Array.from({ length: 20 }, (_, i) => {
        // Both directions run on both replicas.
        const [accountFromId, accountToId] =
          i % 4 < 2 ? ids : [...ids].reverse();
        const input = { accountFromId, accountToId, amount: '1' };
        return gql(TRANSFER, { input }, i % 2);
      }),
    );
    expect(results.filter((result) => result.errors)).toEqual([]);
    const { accounts } = await getUser(name);
    expect(accounts.map((a) => a.balance)).toEqual(['100.00', '100.00']);
  });
});
