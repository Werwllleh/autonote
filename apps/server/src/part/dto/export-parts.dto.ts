import {
  IsUUID,
  IsArray,
  ValidateNested,
  IsString,
  IsOptional,
  IsNumber,
  Min,
  IsBoolean,
  ArrayMinSize,
} from 'class-validator';
import { Type } from 'class-transformer';

export class ExportPartItemDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  article?: string;

  @IsNumber()
  @Min(1)
  quantity: number;

  @IsOptional()
  @IsString()
  location?: string;
}

export class ExportPartsDto {
  @IsUUID()
  vehicleId: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ExportPartItemDto)
  items: ExportPartItemDto[];

  @IsOptional()
  @IsBoolean()
  includeLocation?: boolean;
}
