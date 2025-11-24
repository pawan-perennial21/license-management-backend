import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional } from 'class-validator';

export class UpdateCustomerDto {
  @ApiProperty({ example: 'Jane Smith Updated', required: false })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiProperty({ example: '+1987654321', required: false })
  @IsString()
  @IsOptional()
  phone?: string;
}

