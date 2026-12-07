import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class ExternalCatalogSearchDto {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  q!: string;

  @IsIn(['artist', 'track'])
  type!: 'artist' | 'track';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  page = 1;
}

export class ImportCatalogItemDto {
  @IsIn(['artist', 'track'])
  type!: 'artist' | 'track';

  @IsUUID()
  mbid!: string;
}