import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  OneToMany,
} from 'typeorm';
import { Subscription } from '../../subscriptions/entities/subscription.entity';
import { ApiProperty } from '@nestjs/swagger';

@Entity('subscription_packs')
export class SubscriptionPack {
  @ApiProperty({ example: 1 })
  @PrimaryGeneratedColumn()
  id: number;

  @ApiProperty({ example: 'Premium Plan' })
  @Column()
  name: string;

  @ApiProperty({ example: 'Full access to all features' })
  @Column({ type: 'text', nullable: true })
  description: string;

  @ApiProperty({ example: 'premium-plan' })
  @Column({ unique: true })
  sku: string;

  @ApiProperty({ example: 29.99 })
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: number;

  @ApiProperty({ example: 12 })
  @Column({ name: 'validity_months' })
  validityMonths: number;

  @CreateDateColumn({ name: 'created_at' })
  @ApiProperty({ example: '2024-01-01T00:00:00Z' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  @ApiProperty({ example: '2024-01-01T00:00:00Z' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date;

  @OneToMany(() => Subscription, (subscription) => subscription.pack)
  subscriptions: Subscription[];
}

