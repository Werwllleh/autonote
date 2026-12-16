import {
  IsUUID,
  IsOptional,
  IsArray,
  IsString,
  IsBoolean,
} from 'class-validator';

export class ExportWorkOrderSummaryDto {
  @IsUUID()
  vehicleId: string;

  @IsOptional()
  @IsArray()
  @IsUUID('all', { each: true })
  expenseIds?: string[];

  @IsOptional()
  @IsString()
  categorySlug?: string;

  @IsOptional()
  @IsBoolean()
  hidePrices?: boolean;

  @IsOptional()
  @IsString()
  title?: string;
}
