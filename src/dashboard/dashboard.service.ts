import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Customer } from '../customers/entities/customer.entity';
import { Subscription, SubscriptionStatus } from '../subscriptions/entities/subscription.entity';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Customer)
    private customersRepository: Repository<Customer>,
    @InjectRepository(Subscription)
    private subscriptionsRepository: Repository<Subscription>,
  ) {}

  async getDashboardData() {
    // Total customers (not soft deleted)
    const totalCustomers = await this.customersRepository.count({
      where: { deletedAt: null },
    });

    // Active subscriptions
    const activeSubscriptions = await this.subscriptionsRepository.count({
      where: { status: SubscriptionStatus.ACTIVE },
    });

    // Pending requests
    const pendingRequests = await this.subscriptionsRepository.count({
      where: { status: SubscriptionStatus.REQUESTED },
    });

    // Total revenue (sum of all active subscriptions)
    const activeSubs = await this.subscriptionsRepository.find({
      where: { status: SubscriptionStatus.ACTIVE },
      relations: ['pack'],
    });

    const totalRevenue = activeSubs.reduce((sum, sub) => {
      return sum + (sub.pack ? parseFloat(sub.pack.price.toString()) : 0);
    }, 0);

    // Recent activities
    const recentSubscriptions = await this.subscriptionsRepository.find({
      relations: ['customer', 'pack'],
      order: { updatedAt: 'DESC' },
      take: 10,
    });

    const recentActivities = recentSubscriptions.map((sub) => ({
      type: `${sub.status}_subscription`,
      customer: sub.customer?.name || 'Unknown',
      pack: sub.pack?.name || 'Unknown',
      timestamp: sub.updatedAt,
    }));

    return {
      success: true,
      data: {
        total_customers: totalCustomers,
        active_subscriptions: activeSubscriptions,
        pending_requests: pendingRequests,
        total_revenue: totalRevenue,
        recent_activities: recentActivities,
      },
    };
  }
}

