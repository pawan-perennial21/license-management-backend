import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions, TypeOrmOptionsFactory } from '@nestjs/typeorm';
import { User } from '../users/entities/user.entity';
import { Customer } from '../customers/entities/customer.entity';
import { SubscriptionPack } from '../subscription-packs/entities/subscription-pack.entity';
import { Subscription } from '../subscriptions/entities/subscription.entity';
import { ApiKey } from '../auth/entities/api-key.entity';

@Injectable()
export class TypeOrmConfigService implements TypeOrmOptionsFactory {
  constructor(private configService: ConfigService) {}

  createTypeOrmOptions(): TypeOrmModuleOptions {
    return {
      type: 'postgres',
      host: this.configService.get('DB_HOST', 'localhost'),
      port: this.configService.get('DB_PORT', 5432),
      username: this.configService.get('DB_USERNAME', 'postgres'),
      password: this.configService.get('DB_PASSWORD', 'postgres'),
      database: this.configService.get('DB_DATABASE', 'license_management'),
      entities: [User, Customer, SubscriptionPack, Subscription, ApiKey],
      synchronize: false, // Disable auto-sync to prevent schema conflicts with existing database
      logging: this.configService.get('NODE_ENV') === 'development',
      migrations: ['dist/migrations/**/*.js'],
      migrationsRun: false,
    };
  }
}

