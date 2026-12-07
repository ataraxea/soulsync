import {
  Body,
  Controller,
  Get,
  Header,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { ExternalCatalogService } from './external-catalog.service.js';
import {
  ExternalCatalogSearchDto,
  ImportCatalogItemDto,
} from './external-catalog.dto.js';

@ApiTags('External Music Catalog')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('music/external')
export class ExternalCatalogController {
  constructor(
    private readonly catalog: ExternalCatalogService,
  ) {}

  @Get('search')
  @Header('Cache-Control', 'no-store')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Search MusicBrainz catalog' })
  search(@Query() query: ExternalCatalogSearchDto) {
    return this.catalog.search(query);
  }

  @Post('import')
  @Header('Cache-Control', 'no-store')
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @ApiOperation({ summary: 'Import MusicBrainz catalog item' })
  importItem(@Body() dto: ImportCatalogItemDto) {
    return this.catalog.importItem(dto);
  }
}