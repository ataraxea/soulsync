import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsOptional,
  IsString,
  Length,
  Max,
  Min,
  IsNumber,
} from 'class-validator';
import { PaginationDto } from '../../../common/social/pagination.dto.js';

export class DiscoverySearchDto extends PaginationDto {
  @ApiPropertyOptional({ example: 'listener' })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(1, 50)
  q?: string;
}

export class RecommendationsDto extends PaginationDto {
  @ApiPropertyOptional({ default: 0 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  minScore: number = 0;

  @ApiPropertyOptional({ default: 0 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  minConfidence: number = 0;
}