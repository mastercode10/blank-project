import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>
  ) {}

  async createUser(params: {
    email: string;
    passwordHash: string;
    country?: string;
  }): Promise<User> {
    const existing = await this.usersRepository.findOne({
      where: { email: params.email.toLowerCase() }
    });

    if (existing) {
      throw new ConflictException('Email already in use');
    }

    const user = this.usersRepository.create({
      email: params.email.toLowerCase(),
      passwordHash: params.passwordHash,
      country: params.country
    });

    return this.usersRepository.save(user);
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({
      where: { email: email.toLowerCase() }
    });
  }

  async findById(id: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { id } });
  }
}