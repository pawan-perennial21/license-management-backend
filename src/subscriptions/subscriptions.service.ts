import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan } from 'typeorm';
import { Subscription, SubscriptionStatus } from './entities/subscription.entity';
import { SubscriptionPack } from '../subscription-packs/entities/subscription-pack.entity';
import { Customer } from '../customers/entities/customer.entity';
import { SubscriptionRequestDto } from './dto/subscription-request.dto';
import { AssignSubscriptionDto } from './dto/assign-subscription.dto';

@Injectable()
export class SubscriptionsService {
  constructor(
    @InjectRepository(Subscription)
    private subscriptionsRepository: Repository<Subscription>,
    @InjectRepository(SubscriptionPack)
    private subscriptionPacksRepository: Repository<SubscriptionPack>,
    @InjectRepository(Customer)
    private customersRepository: Repository<Customer>,
  ) {}

  async findAll(page = 1, limit = 10, status?: SubscriptionStatus) {
    const skip = (page - 1) * limit;
    const where: any = {};

    if (status) {
      where.status = status;
    }

    const [subscriptions, total] =
      await this.subscriptionsRepository.findAndCount({
        where,
        skip,
        take: limit,
        relations: ['customer', 'pack'],
        order: { createdAt: 'DESC' },
      });

    return {
      success: true,
      subscriptions: subscriptions.map((sub) => ({
        id: sub.id,
        customer_id: sub.customerId,
        pack_id: sub.packId,
        status: sub.status,
        pack_name: sub.pack?.name,
        pack_sku: sub.pack?.sku,
        price: sub.pack ? parseFloat(sub.pack.price.toString()) : null,
        validity_months: sub.pack?.validityMonths,
        requested_at: sub.requestedAt,
        approved_at: sub.approvedAt,
        assigned_at: sub.assignedAt,
        expires_at: sub.expiresAt,
        deactivated_at: sub.deactivatedAt,
        created_at: sub.createdAt,
        updated_at: sub.updatedAt,
      })),
      pagination: {
        page,
        limit,
        total,
      },
    };
  }

  async findCustomerSubscription(customerId: number) {
    const subscription = await this.subscriptionsRepository.findOne({
      where: {
        customerId,
        status: SubscriptionStatus.ACTIVE,
        expiresAt: MoreThan(new Date()),
      },
      relations: ['pack'],
      order: { createdAt: 'DESC' },
    });

    if (!subscription) {
      throw new NotFoundException('No active subscription found');
    }

    const isValid =
      subscription.status === SubscriptionStatus.ACTIVE &&
      subscription.expiresAt &&
      subscription.expiresAt > new Date();

    return {
      success: true,
      subscription: {
        id: subscription.id,
        pack: {
          name: subscription.pack?.name,
          sku: subscription.pack?.sku,
          price: subscription.pack
            ? parseFloat(subscription.pack.price.toString())
            : null,
          validity_months: subscription.pack?.validityMonths,
        },
        status: subscription.status,
        assigned_at: subscription.assignedAt,
        expires_at: subscription.expiresAt,
        is_valid: isValid,
      },
    };
  }

  async requestSubscription(
    customerId: number,
    subscriptionRequestDto: SubscriptionRequestDto,
  ) {
    // Check if customer has active subscription
    const activeSubscription = await this.subscriptionsRepository.findOne({
      where: {
        customerId,
        status: SubscriptionStatus.ACTIVE,
        expiresAt: MoreThan(new Date()),
      },
    });

    if (activeSubscription) {
      throw new BadRequestException(
        'Customer already has an active subscription',
      );
    }

    // Find pack by SKU
    const pack = await this.subscriptionPacksRepository.findOne({
      where: { sku: subscriptionRequestDto.sku },
    });

    if (!pack) {
      throw new NotFoundException('Subscription pack not found');
    }

    // Create subscription request
    const subscription = this.subscriptionsRepository.create({
      customerId,
      packId: pack.id,
      status: SubscriptionStatus.REQUESTED,
    });

    const savedSubscription =
      await this.subscriptionsRepository.save(subscription);

    return {
      success: true,
      message: 'Subscription request submitted successfully',
      subscription: {
        id: savedSubscription.id,
        status: savedSubscription.status,
        requested_at: savedSubscription.requestedAt,
      },
    };
  }

  async approveSubscription(subscriptionId: number) {
    const subscription = await this.subscriptionsRepository.findOne({
      where: { id: subscriptionId },
      relations: ['pack'],
    });

    if (!subscription) {
      throw new NotFoundException('Subscription not found');
    }

    if (subscription.status !== SubscriptionStatus.REQUESTED) {
      throw new BadRequestException('Subscription is not in requested status');
    }

    subscription.status = SubscriptionStatus.APPROVED;
    subscription.approvedAt = new Date();
    await this.subscriptionsRepository.save(subscription);

    return {
      success: true,
      message: 'Subscription approved successfully',
    };
  }

  async assignSubscription(
    customerId: number,
    assignSubscriptionDto: AssignSubscriptionDto,
  ) {
    const customer = await this.customersRepository.findOne({
      where: { id: customerId },
    });

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    const pack = await this.subscriptionPacksRepository.findOne({
      where: { id: assignSubscriptionDto.pack_id },
    });

    if (!pack) {
      throw new NotFoundException('Subscription pack not found');
    }

    // Deactivate any existing active subscriptions
    await this.subscriptionsRepository.update(
      {
        customerId,
        status: SubscriptionStatus.ACTIVE,
      },
      {
        status: SubscriptionStatus.INACTIVE,
        deactivatedAt: new Date(),
      },
    );

    // Calculate expiry date
    const expiresAt = new Date();
    expiresAt.setMonth(expiresAt.getMonth() + pack.validityMonths);

    // Create new active subscription
    const subscription = this.subscriptionsRepository.create({
      customerId,
      packId: pack.id,
      status: SubscriptionStatus.ACTIVE,
      assignedAt: new Date(),
      approvedAt: new Date(),
      expiresAt,
    });

    await this.subscriptionsRepository.save(subscription);

    return {
      success: true,
      message: 'Subscription assigned successfully',
    };
  }

  async deactivateSubscription(customerId: number, subscriptionId?: number) {
    const where: any = { customerId, status: SubscriptionStatus.ACTIVE };

    if (subscriptionId) {
      where.id = subscriptionId;
    }

    const subscription = await this.subscriptionsRepository.findOne({
      where,
    });

    if (!subscription) {
      throw new NotFoundException('Active subscription not found');
    }

    subscription.status = SubscriptionStatus.INACTIVE;
    subscription.deactivatedAt = new Date();
    await this.subscriptionsRepository.save(subscription);

    return {
      success: true,
      message: 'Subscription deactivated successfully',
      deactivated_at: subscription.deactivatedAt,
    };
  }

  async unassignSubscription(customerId: number, subscriptionId: number) {
    const subscription = await this.subscriptionsRepository.findOne({
      where: { id: subscriptionId, customerId },
    });

    if (!subscription) {
      throw new NotFoundException('Subscription not found');
    }

    subscription.status = SubscriptionStatus.INACTIVE;
    subscription.deactivatedAt = new Date();
    await this.subscriptionsRepository.save(subscription);

    return {
      success: true,
      message: 'Subscription unassigned successfully',
    };
  }

  async getSubscriptionHistory(
    customerId: number,
    page = 1,
    limit = 10,
    sort: 'asc' | 'desc' = 'desc',
  ) {
    const skip = (page - 1) * limit;

    const [history, total] =
      await this.subscriptionsRepository.findAndCount({
        where: { customerId },
        skip,
        take: limit,
        relations: ['pack'],
        order: { createdAt: sort.toUpperCase() as 'ASC' | 'DESC' },
      });

    return {
      success: true,
      history: history.map((sub) => ({
        id: sub.id,
        pack_name: sub.pack?.name,
        status: sub.status,
        assigned_at: sub.assignedAt,
        expires_at: sub.expiresAt,
      })),
      pagination: {
        page,
        limit,
        total,
      },
    };
  }
}

