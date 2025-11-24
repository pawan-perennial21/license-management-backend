import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SubscriptionPack } from './entities/subscription-pack.entity';
import { CreateSubscriptionPackDto } from './dto/create-subscription-pack.dto';
import { UpdateSubscriptionPackDto } from './dto/update-subscription-pack.dto';

@Injectable()
export class SubscriptionPacksService {
  constructor(
    @InjectRepository(SubscriptionPack)
    private subscriptionPacksRepository: Repository<SubscriptionPack>,
  ) {}

  async findAll(page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const [packs, total] =
      await this.subscriptionPacksRepository.findAndCount({
        skip,
        take: limit,
        order: { createdAt: 'DESC' },
      });

    return {
      success: true,
      packs: packs.map((pack) => ({
        id: pack.id,
        name: pack.name,
        description: pack.description,
        sku: pack.sku,
        price: parseFloat(pack.price.toString()),
        validity_months: pack.validityMonths,
        created_at: pack.createdAt,
        updated_at: pack.updatedAt,
      })),
      pagination: {
        page,
        limit,
        total,
      },
    };
  }

  async findOne(id: number) {
    const pack = await this.subscriptionPacksRepository.findOne({
      where: { id },
    });

    if (!pack) {
      throw new NotFoundException('Subscription pack not found');
    }

    return {
      success: true,
      pack: {
        id: pack.id,
        name: pack.name,
        description: pack.description,
        sku: pack.sku,
        price: parseFloat(pack.price.toString()),
        validity_months: pack.validityMonths,
        created_at: pack.createdAt,
        updated_at: pack.updatedAt,
      },
    };
  }

  async findBySku(sku: string) {
    return this.subscriptionPacksRepository.findOne({ where: { sku } });
  }

  async create(createSubscriptionPackDto: CreateSubscriptionPackDto) {
    const existingPack = await this.subscriptionPacksRepository.findOne({
      where: { sku: createSubscriptionPackDto.sku },
    });

    if (existingPack) {
      throw new BadRequestException('SKU already exists');
    }

    const pack = this.subscriptionPacksRepository.create({
      name: createSubscriptionPackDto.name,
      description: createSubscriptionPackDto.description,
      sku: createSubscriptionPackDto.sku,
      price: createSubscriptionPackDto.price,
      validityMonths: createSubscriptionPackDto.validity_months,
    });

    const savedPack = await this.subscriptionPacksRepository.save(pack);

    return {
      success: true,
      pack: {
        id: savedPack.id,
        name: savedPack.name,
        description: savedPack.description,
        sku: savedPack.sku,
        price: parseFloat(savedPack.price.toString()),
        validity_months: savedPack.validityMonths,
        created_at: savedPack.createdAt,
        updated_at: savedPack.updatedAt,
      },
    };
  }

  async update(id: number, updateSubscriptionPackDto: UpdateSubscriptionPackDto) {
    const pack = await this.subscriptionPacksRepository.findOne({
      where: { id },
    });

    if (!pack) {
      throw new NotFoundException('Subscription pack not found');
    }

    if (
      updateSubscriptionPackDto.sku &&
      updateSubscriptionPackDto.sku !== pack.sku
    ) {
      const existingPack = await this.subscriptionPacksRepository.findOne({
        where: { sku: updateSubscriptionPackDto.sku },
      });

      if (existingPack) {
        throw new BadRequestException('SKU already exists');
      }
    }

    Object.assign(pack, {
      name: updateSubscriptionPackDto.name ?? pack.name,
      description: updateSubscriptionPackDto.description ?? pack.description,
      sku: updateSubscriptionPackDto.sku ?? pack.sku,
      price: updateSubscriptionPackDto.price ?? pack.price,
      validityMonths:
        updateSubscriptionPackDto.validity_months ?? pack.validityMonths,
    });

    await this.subscriptionPacksRepository.save(pack);

    return {
      success: true,
      pack: {
        id: pack.id,
        name: pack.name,
        description: pack.description,
        sku: pack.sku,
        price: parseFloat(pack.price.toString()),
        validity_months: pack.validityMonths,
        created_at: pack.createdAt,
        updated_at: pack.updatedAt,
      },
    };
  }

  async remove(id: number) {
    const pack = await this.subscriptionPacksRepository.findOne({
      where: { id },
    });

    if (!pack) {
      throw new NotFoundException('Subscription pack not found');
    }

    await this.subscriptionPacksRepository.softDelete(id);

    return {
      success: true,
      message: 'Subscription pack deleted successfully',
    };
  }
}

