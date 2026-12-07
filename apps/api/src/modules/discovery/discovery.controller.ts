import {
  Controller,
  Get,
  Header,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { DiscoveryService } from './discovery.service.js';
import {
  DiscoverySearchDto,
  RecommendationsDto,
} from './dto/discovery.dto.js';

@ApiTags('Discovery')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('discovery')
export class DiscoveryController {
  constructor(
    private readonly discovery: DiscoveryService,
  ) {}

  @Get('search')
  @Header('Cache-Control', 'no-store')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Search public SoulSync users' })
  search(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: DiscoverySearchDto,
  ) {
    return this.discovery.search(user.id, query);
  }

  @Get('recommendations')
  @Header('Cache-Control', 'no-store')
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @ApiOperation({ summary: 'Discover compatible music listeners' })
  recommendations(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: RecommendationsDto,
  ) {
    return this.discovery.recommendations(
      user.id,
      query,
    );
  }
}