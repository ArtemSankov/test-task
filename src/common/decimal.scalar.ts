import { GraphQLError, GraphQLScalarType, Kind } from 'graphql';
import { Decimal } from './decimal.js';

const FORMAT = /^-?\d+(\.\d+)?$/;

function parse(value: unknown): Decimal {
  if (typeof value !== 'string' || !FORMAT.test(value)) {
    throw new GraphQLError('Decimal must be a string such as "100.50"');
  }
  return new Decimal(value);
}

// Money travels as a string: a JSON number is read as a double, which loses
// cents in large amounts before the server can notice.
export const DecimalScalar = new GraphQLScalarType<Decimal, string>({
  name: 'Decimal',
  description: 'Exact amount of money as a string, for example "100.50"',
  serialize: (value) => (value as Decimal).toFixed(2),
  parseValue: parse,
  parseLiteral: (node) =>
    parse(node.kind === Kind.STRING ? node.value : undefined),
});
