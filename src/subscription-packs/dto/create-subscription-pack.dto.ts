import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsNumber,
  Min,
  Max,
  MinLength,
} from 'class-validator';

export class CreateSubscriptionPackDto {
  @ApiProperty({ example: 'Premium Plan' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'Full access to all features' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({ example: 'premium-plan' })
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  sku: string;

  @ApiProperty({ example: 29.99 })
  @IsNumber()
  @Min(0)
  price: number;

  @ApiProperty({ example: 12, minimum: 1, maximum: 12 })
  @IsNumber()
  @Min(1)
  @Max(12)
  validity_months: number;
}

