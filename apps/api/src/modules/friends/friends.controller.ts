import {
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { PaginationDto } from '../../common/social/pagination.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { FriendsService } from './friends.service.js';

@ApiTags('Friends')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('friends')
export class FriendsController {
  constructor(private readonly friends: FriendsService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Get my friends' })
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: PaginationDto,
  ) {
    return this.friends.list(user.id, 'friends', query);
  }

  @Get('requests/incoming')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Get incoming friend requests' })
  incoming(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: PaginationDto,
  ) {
    return this.friends.list(user.id, 'incoming', query);
  }

  @Get('requests/outgoing')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Get outgoing friend requests' })
  outgoing(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: PaginationDto,
  ) {
    return this.friends.list(user.id, 'outgoing', query);
  }

  @Get('blocked')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Get users blocked by me' })
  blocked(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: PaginationDto,
  ) {
    return this.friends.list(user.id, 'blocked', query);
  }

  @Post('request/:userId')
  @ApiOperation({ summary: 'Send a friend request' })
  request(
    @CurrentUser() user: AuthenticatedUser,
    @Param('userId', ParseUUIDPipe) targetId: string,
  ) {
    return this.friends.request(user.id, targetId.toLowerCase());
  }

  @Patch('requests/:id/accept')
  @ApiOperation({ summary: 'Accept a friend request' })
  accept(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) requestId: string,
  ) {
    return this.friends.respond(
      user.id,
      requestId,
      'ACCEPTED',
    );
  }

  @Patch('requests/:id/decline')
  @ApiOperation({ summary: 'Decline a friend request' })
  decline(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) requestId: string,
  ) {
    return this.friends.respond(
      user.id,
      requestId,
      'DECLINED',
    );
  }

  @Post('block/:userId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Block a user' })
  block(
    @CurrentUser() user: AuthenticatedUser,
    @Param('userId', ParseUUIDPipe) targetId: string,
  ) {
    return this.friends.block(user.id, targetId.toLowerCase());
  }

  @Delete('block/:userId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Unblock a user' })
  unblock(
    @CurrentUser() user: AuthenticatedUser,
    @Param('userId', ParseUUIDPipe) targetId: string,
  ) {
    return this.friends.unblock(user.id, targetId.toLowerCase());
  }

  @Delete(':userId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove a friend or cancel a request' })
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('userId', ParseUUIDPipe) targetId: string,
  ) {
    return this.friends.remove(user.id, targetId.toLowerCase());
  }
}