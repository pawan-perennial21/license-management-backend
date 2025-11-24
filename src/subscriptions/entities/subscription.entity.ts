import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Customer } from '../../customers/entities/customer.entity';
import { SubscriptionPack } from '../../subscription-packs/entities/subscription-pack.entity';
import { ApiProperty } from '@nestjs/swagger';

export enum SubscriptionStatus {
  REQUESTED = 'requested',
  APPROVED = 'approved',
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  EXPIRED = 'expired',
}

@Entity('subscriptions')
export class Subscription {
  @ApiProperty({ example: 1 })
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'customer_id' })
  customerId: number;

  @Column({ name: 'pack_id' })
  packId: number;

  @ApiProperty({ example: 'active', enum: SubscriptionStatus })
  @Column({
    type: 'enum',
    enum: SubscriptionStatus,
    default: SubscriptionStatus.REQUESTED,
  })
  status: SubscriptionStatus;

  @CreateDateColumn({ name: 'requested_at' })
  @ApiProperty({ example: '2024-01-15T10:30:00Z' })
  requestedAt: Date;

  @Column({ type: 'timestamp', nullable: true, name: 'approved_at' })
  @ApiProperty({ example: '2024-01-15T10:30:00Z', nullable: true })
  approvedAt: Date;

  @Column({ type: 'timestamp', nullable: true, name: 'assigned_at' })
  @ApiProperty({ example: '2024-01-01T00:00:00Z', nullable: true })
  assignedAt: Date;

  @Column({ type: 'timestamp', nullable: true, name: 'expires_at' })
  @ApiProperty({ example: '2025-01-01T00:00:00Z', nullable: true })
  expiresAt: Date;

  @Column({ type: 'timestamp', nullable: true, name: 'deactivated_at' })
  @ApiProperty({ example: '2024-01-15T10:30:00Z', nullable: true })
  deactivatedAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @ManyToOne(() => Customer, (customer) => customer.subscriptions)
  @JoinColumn({ name: 'customer_id' })
  customer: Customer;

  @ManyToOne(() => SubscriptionPack, (pack) => pack.subscriptions)
  @JoinColumn({ name: 'pack_id' })
  pack: SubscriptionPack;
}

