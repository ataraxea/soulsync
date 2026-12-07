import {
  ApiProperty,
  ApiPropertyOptional,
  PartialType,
} from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Length,
  MaxLength,
} from 'class-validator';

export class CreatePlaylistDto {
  @ApiProperty({ example: 'Midnight Frequencies' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(1, 100)
  name!: string;

  @ApiPropertyOptional({
    example: 'Late night music with my favorite people.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string | null;

  @ApiPropertyOptional({
    enum: ['PRIVATE', 'FRIENDS', 'PUBLIC'],
    default: 'PRIVATE',
  })
  @IsOptional()
  @IsIn(['PRIVATE', 'FRIENDS', 'PUBLIC'])
  visibility?: 'PRIVATE' | 'FRIENDS' | 'PUBLIC';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2048)
  @IsUrl({
    protocols: ['https'],
    require_protocol: true,
  })
  coverUrl?: string | null;
}

export class UpdatePlaylistDto extends PartialType(
  CreatePlaylistDto,
  { skipNullProperties: false },
) {}

export class AddPlaylistTrackDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  trackId!: string;
}

export class ReorderPlaylistTracksDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMaxSize(200)
  @IsUUID('all', { each: true })
  @ArrayUnique((value: unknown) =>
    typeof value === 'string'
      ? value.toLowerCase()
      : value,
  )
  trackIds!: string[];
}