import { Injectable } from '@nestjs/common';
import { UnitOfWork } from '../prisma/unit-of-work.js';
import type { User } from './entities/user.entity.js';

@Injectable()
export class UsersRepository {
  constructor(private readonly uow: UnitOfWork) {}

  findByName(name: string): Promise<User | null> {
    return this.uow.client.user.findUnique({ where: { name } });
  }
}
