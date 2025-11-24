import {
  Controller,
  Post,
  Get,
  Body,
  Delete,
  Query,
  UseGuards,
  Request,
  Inject,
  forwardRef,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiSecurity,
  ApiQuery,
} from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthService } from '../auth/auth.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { Customer } from '../customers/entities/customer.entity';
import { CustomerLoginDto } from '../auth/dto/customer-login.dto';
import { ApiKeyGuard } from '../auth/guards/api-key.guard';

@ApiTags('SDK Authentication', 'SDK')
@Controller('sdk')
export class SdkController {
  constructor(
    private readonly authService: AuthService,
    private readonly subscriptionsService: SubscriptionsService,
    @InjectRepository(Customer)
    private customersRepository: Repository<Customer>,
  ) {}

  @Post('auth/login')
  @ApiOperation({ summary: 'SDK authentication' })
  @ApiResponse({
    status: 200,
    description: 'Authentication successful',
  })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  async sdkLogin(@Body() customerLoginDto: CustomerLoginDto) {
    return this.authService.sdkLogin(customerLoginDto);
  }

  @Get('v1/subscription')
  @ApiSecurity('SDKApiKey')
  @UseGuards(ApiKeyGuard)
  @ApiTags('SDK Subscription')
  @ApiOperation({ summary: 'Get current subscription (SDK)' })
  @ApiResponse({
    status: 200,
    description: 'Current subscription retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'No active subscription found' })
  async getSubscription(@Request() req) {
    // Get customer from user in request
    const customer = await this.customersRepository.findOne({
      where: { userId: req.user.userId },
    });

    if (!customer) {
      throw new Error('Customer not found');
    }

    return this.subscriptionsService.findCustomerSubscription(customer.id);
  }

  @Post('v1/subscription')
  @ApiSecurity('SDKApiKey')
  @UseGuards(ApiKeyGuard)
  @ApiTags('SDK Subscription')
  @ApiOperation({ summary: 'Request new subscription (SDK)' })
  @ApiResponse({
    status: 201,
    description: 'Subscription request submitted successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Validation error or active subscription exists',
  })
  async requestSubscription(
    @Request() req,
    @Body() subscriptionRequestDto: { pack_sku: string },
  ) {
    const customer = await this.customersRepository.findOne({
      where: { userId: req.user.userId },
    });

    if (!customer) {
      throw new Error('Customer not found');
    }

    return this.subscriptionsService.requestSubscription(customer.id, {
      sku: subscriptionRequestDto.pack_sku,
    });
  }

  @Delete('v1/subscription')
  @ApiSecurity('SDKApiKey')
  @UseGuards(ApiKeyGuard)
  @ApiTags('SDK Subscription')
  @ApiOperation({ summary: 'Deactivate current subscription (SDK)' })
  @ApiResponse({
    status: 200,
    description: 'Subscription deactivated successfully',
  })
  @ApiResponse({ status: 404, description: 'No active subscription found' })
  async deactivateSubscription(@Request() req) {
    const customer = await this.customersRepository.findOne({
      where: { userId: req.user.userId },
    });

    if (!customer) {
      throw new Error('Customer not found');
    }

    return this.subscriptionsService.deactivateSubscription(customer.id);
  }

  @Get('v1/subscription-history')
  @ApiSecurity('SDKApiKey')
  @UseGuards(ApiKeyGuard)
  @ApiTags('SDK Subscription')
  @ApiOperation({ summary: 'Get subscription history (SDK)' })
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

