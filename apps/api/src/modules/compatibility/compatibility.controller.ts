import {
  Controller,
  Get,
  Header,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { CompatibilityService } from './compatibility.service.js';
import { MatchesQueryDto } from './dto/matches-query.dto.js';

@ApiTags('Music Compatibility')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('compatibility')
export class CompatibilityController {
  constructor(
    private readonly compatibility: CompatibilityService,
  ) {}

  @Get('me/matches')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary: 'Get previously calculated music matches',
  })
  getMyMatches(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: MatchesQueryDto,
  ) {
    return this.compatibility.getMyMatches(
      user.id,
      query.limit,
    );
  }

  @Get(':username/details')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary: 'Get compatibility breakdown and shared music',
  })
  getDetails(
    @CurrentUser() user: AuthenticatedUser,
    @Param('username') username: string,
  ) {
    return this.compatibility.compare(
      user.id,
      username,
      true,
    );
  }

  @Get(':username')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary: 'Calculate musical compatibility',
  })
  compare(
    @CurrentUser() user: AuthenticatedUser,
    @Param('username') username: string,
  ) {
    return this.compatibility.compare(
      user.id,
      username,
    );
  }
}