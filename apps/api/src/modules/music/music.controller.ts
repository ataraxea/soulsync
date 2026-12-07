import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SearchMusicDto } from './dto/search-music.dto.js';
import { MusicService } from './music.service.js';

@ApiTags('Music Catalog')
@Controller('music')
export class MusicController {
  constructor(private readonly music: MusicService) {}

  @Get('artists')
  @ApiOperation({ summary: 'Search music artists' })
  findArtists(@Query() query: SearchMusicDto) {
    return this.music.findArtists(query);
  }

  @Get('tracks')
  @ApiOperation({ summary: 'Search music tracks' })
  findTracks(@Query() query: SearchMusicDto) {
    return this.music.findTracks(query);
  }

  @Get('genres')
  @ApiOperation({ summary: 'Search music genres' })
  findGenres(@Query() query: SearchMusicDto) {
    return this.music.findGenres(query);
  }
}