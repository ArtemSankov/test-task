import { ApolloServerPluginLandingPageDisabled } from '@apollo/server/plugin/disabled';
import { ApolloServerPluginLandingPageLocalDefault } from '@apollo/server/plugin/landingPage/default';
import { ApolloDriver, type ApolloDriverConfig } from '@nestjs/apollo';
import { registerAs } from '@nestjs/config';

export const graphqlConfig = registerAs('graphql', (): ApolloDriverConfig => {
  const sandbox = process.env.GRAPHQL_SANDBOX !== 'false';

  return {
    driver: ApolloDriver,
    autoSchemaFile: true,
    playground: false,
    // Off by default in production, but the sandbox needs it
    introspection: sandbox,
    plugins: [
      sandbox
        ? ApolloServerPluginLandingPageLocalDefault()
        : ApolloServerPluginLandingPageDisabled(),
    ],
  };
});
