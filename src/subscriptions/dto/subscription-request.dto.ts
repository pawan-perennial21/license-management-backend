import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';

export class SubscriptionRequestDto {
  @ApiProperty({ example: 'premium-plan' })
  @IsString()
  @IsNotEmpty()
  sku: string;
}

