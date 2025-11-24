import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SdkController } from './sdk.controller';
import { AuthModule } from '../auth/auth.module';
import { SubscriptionsModule } from '../subscriptions/subscriptions.module';
import { Customer } from '../customers/entities/customer.entity';

@Module({
  imports: [
    AuthModule,
    SubscriptionsModule,
    TypeOrmModule.forFeature([Customer]),
  ],
  controllers: [SdkController],
})
export class SdkModule {}

