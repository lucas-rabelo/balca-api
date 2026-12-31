import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { USER_REPOSITORY } from './domain/user';
import { InMemoryUserRepository, TypeOrmUserRepository } from './infrastructure/user.repositories';
import { UserEntity } from './infrastructure/user.entity';

const isTest = process.env.NODE_ENV === 'test';
@Module({
  imports: isTest ? [] : [TypeOrmModule.forFeature([UserEntity])],
  providers: [{ provide: USER_REPOSITORY, useClass: isTest ? InMemoryUserRepository : TypeOrmUserRepository }],
  exports: [USER_REPOSITORY],
})
export class UsersModule {}
