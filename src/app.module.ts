import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { GraphQLModule } from '@nestjs/graphql';
import { AppResolver } from './app.resolver.js';
import { appConfig } from './config/app.config.js';
import { databaseConfig } from './config/database.config.js';
import { graphqlConfig } from './config/graphql.config.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { TransactionsModule } from './transactions/transactions.module.js';
import { UsersModule } from './users/users.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, databaseConfig, graphqlConfig],
    }),
    GraphQLModule.forRootAsync<ApolloDriverConfig>({
      driver: ApolloDriver,
      ...graphqlConfig.asProvider(),
    }),
    PrismaModule,
    UsersModule,
    TransactionsModule,
  ],
  providers: [AppResolver],
})
export class AppModule {}
