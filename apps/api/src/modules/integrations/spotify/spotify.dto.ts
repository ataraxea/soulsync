import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsString,
  Length,
  Matches,
  Max,
  Min,
} from 'class-validator';

export class ConfirmSpotifyDto {
  @ApiProperty()
  @IsString()
  @Matches(/^[A-Za-z0-9_-]{43}$/)
  ticket!: string;
}

export class SpotifySearchDto {
  @ApiProperty({ example: 'Radiohead' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(2, 100)
  q!: string;

  @ApiPropertyOptional({ enum: ['artist', 'track', 'album'], default: 'track' })
  @IsIn(['artist', 'track', 'album'])
  type: 'artist' | 'track' | 'album' = 'track';

  @ApiPropertyOptional({ default: 10, maximum: 10 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10)
  limit: number = 10;

  @ApiPropertyOptional({ default: 0 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(1000)
  offset: number = 0;
}

export class SpotifyTopDto {
  @ApiPropertyOptional({
    enum: ['short_term', 'medium_term', 'long_term'],
    default: 'medium_term',
  })
  @IsIn(['short_term', 'medium_term', 'long_term'])
  timeRange: 'short_term' | 'medium_term' | 'long_term' = 'medium_term';

  @ApiPropertyOptional({ default: 10, maximum: 20 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  limit: number = 10;
}