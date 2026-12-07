import { AvatarService } from './avatar.service.js';
import { AvatarController } from './avatar.controller.js';
import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

@Module({
  imports: [AuthModule],
  controllers: [AvatarController, UsersController],
  providers: [AvatarService, UsersService],
  exports: [UsersService],
})
export class UsersModule {}