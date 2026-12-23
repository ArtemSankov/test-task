import { appConfig } from '../../src/config/app.config.js';
import { databaseConfig } from '../../src/config/database.config.js';
import { graphqlConfig } from '../../src/config/graphql.config.js';

describe('config', () => {
  const env = process.env;

  beforeEach(() => {
    process.env = {};
  });

  afterAll(() => {
    process.env = env;
  });

  it('uses the default port and validates a custom one', () => {
    expect(appConfig()).toEqual({ port: 3001 });
    process.env.PORT = '4000';
    expect(appConfig()).toEqual({ port: 4000 });
    process.env.PORT = 'abc';
    expect(() => appConfig()).toThrow('PORT is not a valid port');
  });

  it('requires DATABASE_URL', () => {
    expect(() => databaseConfig()).toThrow('DATABASE_URL is not set');
  });

  it('turns introspection off together with the sandbox', () => {
    expect(graphqlConfig()).toMatchObject({ introspection: true });
    process.env.GRAPHQL_SANDBOX = 'false';
    expect(graphqlConfig()).toMatchObject({ introspection: false });
  });
});
