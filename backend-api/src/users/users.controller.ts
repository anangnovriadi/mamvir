import { Controller, Get, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { ListUsersQueryDto } from './dto/list-users-query.dto.js';
import { UsersPolicy } from './users.policy.js';
import { UsersService } from './users.service.js';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Can(UsersPolicy, 'list')
  list(@Query() query: ListUsersQueryDto) {
    return this.usersService.listRegistered(query);
  }
}
