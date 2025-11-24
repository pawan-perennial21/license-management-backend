import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { SubscriptionPacksService } from './subscription-packs.service';
import { CreateSubscriptionPackDto } from './dto/create-subscription-pack.dto';
import { UpdateSubscriptionPackDto } from './dto/update-subscription-pack.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../auth/guards/admin.guard';

@ApiTags('Subscription Pack Management', 'Admin')
@ApiBearerAuth('BearerAuth')
@Controller('api/v1/admin/subscription-packs')
@UseGuards(JwtAuthGuard, AdminGuard)
export class SubscriptionPacksController {
  constructor(
    private readonly subscriptionPacksService: SubscriptionPacksService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List subscription packs' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({
    status: 200,
    description: 'Subscription packs retrieved successfully',
  })
  findAll(@Query('page') page?: string, @Query('limit') limit?: string) {
    return this.subscriptionPacksService.findAll(
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );
  }

  @Post()
  @ApiOperation({ summary: 'Create subscription pack' })
  @ApiResponse({
    status: 201,
    description: 'Subscription pack created successfully',
  })
  @ApiResponse({ status: 400, description: 'Validation error' })
  create(@Body() createSubscriptionPackDto: CreateSubscriptionPackDto) {
    return this.subscriptionPacksService.create(createSubscriptionPackDto);
  }

  @Patch(':pack_id')
  @ApiOperation({ summary: 'Update subscription pack' })
  @ApiResponse({
    status: 200,
    description: 'Subscription pack updated successfully',
  })
  @ApiResponse({ status: 404, description: 'Subscription pack not found' })
  update(
    @Param('pack_id', ParseIntPipe) id: number,
    @Body() updateSubscriptionPackDto: UpdateSubscriptionPackDto,
  ) {
    return this.subscriptionPacksService.update(id, updateSubscriptionPackDto);
  }

  @Delete(':pack_id')
  @ApiOperation({ summary: 'Soft delete subscription pack' })
  @ApiResponse({
    status: 200,
    description: 'Subscription pack deleted successfully',
  })
  @ApiResponse({ status: 404, description: 'Subscription pack not found' })
  remove(@Param('pack_id', ParseIntPipe) id: number) {
    return this.subscriptionPacksService.remove(id);
  }
}

