import {
  Controller,
  Get,
  Post,
  Body,
  Delete,
  Param,
  Query,
  UseGuards,
  Request,
  ParseIntPipe,
  Inject,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SubscriptionsService } from './subscriptions.service';
import { SubscriptionRequestDto } from './dto/subscription-request.dto';
import { AssignSubscriptionDto } from './dto/assign-subscription.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../auth/guards/admin.guard';
import { CustomerGuard } from '../auth/guards/customer.guard';
import { Customer } from '../customers/entities/customer.entity';
import { SubscriptionStatus } from './entities/subscription.entity';

@ApiTags('Subscription Management')
@Controller()
export class SubscriptionsController {
  constructor(
    private readonly subscriptionsService: SubscriptionsService,
    @InjectRepository(Customer)
    private customersRepository: Repository<Customer>,
  ) {}

  // Admin endpoints
  @Get('api/v1/admin/subscriptions')
  @ApiBearerAuth('BearerAuth')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiOperation({ summary: 'List all subscriptions' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: SubscriptionStatus,
  })
  @ApiResponse({
    status: 200,
    description: 'Subscriptions retrieved successfully',
  })
  findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('status') status?: SubscriptionStatus,
  ) {
    return this.subscriptionsService.findAll(
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
      status,
    );
  }

  @Post('api/v1/admin/subscriptions/:subscription_id/approve')
  @ApiBearerAuth('BearerAuth')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiOperation({ summary: 'Approve subscription request' })
  @ApiResponse({
    status: 200,
    description: 'Subscription approved successfully',
  })
  approveSubscription(@Param('subscription_id', ParseIntPipe) id: number) {
    return this.subscriptionsService.approveSubscription(id);
  }

  @Post('api/v1/admin/customers/:customer_id/assign-subscription')
  @ApiBearerAuth('BearerAuth')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiOperation({ summary: 'Assign subscription to customer' })
  @ApiResponse({
    status: 200,
    description: 'Subscription assigned successfully',
  })
  assignSubscription(
    @Param('customer_id', ParseIntPipe) customerId: number,
    @Body() assignSubscriptionDto: AssignSubscriptionDto,
  ) {
    return this.subscriptionsService.assignSubscription(
      customerId,
      assignSubscriptionDto,
    );
  }

  @Delete(
    'api/v1/admin/customers/:customer_id/subscription/:subscription_id',
  )
  @ApiBearerAuth('BearerAuth')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiOperation({ summary: 'Unassign subscription' })
  @ApiResponse({
    status: 200,
    description: 'Subscription unassigned successfully',
  })
  unassignSubscription(
    @Param('customer_id', ParseIntPipe) customerId: number,
    @Param('subscription_id', ParseIntPipe) subscriptionId: number,
  ) {
    return this.subscriptionsService.unassignSubscription(
      customerId,
      subscriptionId,
    );
  }

  // Customer endpoints
  @Get('api/v1/customer/subscription')
  @ApiBearerAuth('BearerAuth')
  @UseGuards(JwtAuthGuard, CustomerGuard)
  @ApiOperation({ summary: "Get customer's current subscription" })
  @ApiResponse({
    status: 200,
    description: 'Current subscription retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'No active subscription found' })
  async getCustomerSubscription(@Request() req) {
    const customer = await this.customersRepository.findOne({
      where: { userId: req.user.userId },
    });

    if (!customer) {
      throw new Error('Customer not found');
    }

    return this.subscriptionsService.findCustomerSubscription(customer.id);
  }

  @Post('api/v1/customer/subscription')
  @ApiBearerAuth('BearerAuth')
  @UseGuards(JwtAuthGuard, CustomerGuard)
  @ApiOperation({ summary: 'Request new subscription' })
  @ApiResponse({
    status: 201,
    description: 'Subscription request submitted successfully',
  })
  async requestSubscription(
    @Request() req,
    @Body() subscriptionRequestDto: SubscriptionRequestDto,
  ) {
    const customer = await this.customersRepository.findOne({
      where: { userId: req.user.userId },
    });

    if (!customer) {
      throw new Error('Customer not found');
    }

    return this.subscriptionsService.requestSubscription(
      customer.id,
      subscriptionRequestDto,
    );
  }

  @Delete('api/v1/customer/subscription')
  @ApiBearerAuth('BearerAuth')
  @UseGuards(JwtAuthGuard, CustomerGuard)
  @ApiOperation({ summary: 'Deactivate current subscription' })
  @ApiResponse({
    status: 200,
    description: 'Subscription deactivated successfully',
  })
  async deactivateSubscription(@Request() req) {
    const customer = await this.customersRepository.findOne({
      where: { userId: req.user.userId },
    });

    if (!customer) {
      throw new Error('Customer not found');
    }

    return this.subscriptionsService.deactivateSubscription(customer.id);
  }

  @Get('api/v1/customer/subscription-history')
  @ApiBearerAuth('BearerAuth')
  @UseGuards(JwtAuthGuard, CustomerGuard)
  @ApiOperation({ summary: 'Get subscription history' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({
    name: 'sort',
    required: false,
    enum: ['asc', 'desc'],
  })
  @ApiResponse({
    status: 200,
    description: 'Subscription history retrieved successfully',
  })
  async getSubscriptionHistory(
    @Request() req,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('sort') sort?: 'asc' | 'desc',
  ) {
    const customer = await this.customersRepository.findOne({
      where: { userId: req.user.userId },
    });

    if (!customer) {
      throw new Error('Customer not found');
    }

    return this.subscriptionsService.getSubscriptionHistory(
      customer.id,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
      sort || 'desc',
    );
  }
}

