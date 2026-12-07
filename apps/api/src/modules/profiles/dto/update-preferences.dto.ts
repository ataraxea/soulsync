import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsDefined,
  IsNumber,
  IsUUID,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class PreferenceItemDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  id!: string;

  @ApiProperty({
    example: 0.85,
    minimum: 0,
    maximum: 1,
  })
  @IsNumber({
    allowNaN: false,
    allowInfinity: false,
  })
  @Min(0)
  @Max(1)
  weight!: number;
}

export class UpdatePreferencesDto {
  @ApiProperty({
    type: [PreferenceItemDto],
    maxItems: 100,
  })
  @IsDefined()
  @IsArray()
  @ArrayMaxSize(100)
  @ArrayUnique((item: PreferenceItemDto) => typeof item?.id === 'string' ? item.id.toLowerCase() : undefined)
  @ValidateNested({ each: true })
  @Type(() => PreferenceItemDto)
  items!: PreferenceItemDto[];
}