import { Injectable } from '@nestjs/common';
import type { UserModel } from './models/user.model.js';
import { UsersRepository } from './users.repository.js';

@Injectable()
export class UsersService {
  constructor(private readonly users: UsersRepository) {}

  findByName(name: string): Promise<UserModel | null> {
    return this.users.findByName(name);
  }
}
