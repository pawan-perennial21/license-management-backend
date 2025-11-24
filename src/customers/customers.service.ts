import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { Customer } from './entities/customer.entity';
import { User, UserRole } from '../users/entities/user.entity';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class CustomersService {
  constructor(
    @InjectRepository(Customer)
    private customersRepository: Repository<Customer>,
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async findAll(page = 1, limit = 10, search?: string) {
    const skip = (page - 1) * limit;
    const where: any = {};

    if (search) {
      where.name = Like(`%${search}%`);
    }

    const [customers, total] = await this.customersRepository.findAndCount({
      where,
      skip,
      take: limit,
      relations: ['user'],
      order: { createdAt: 'DESC' },
    });

    return {
      success: true,
      customers: customers.map((customer) => ({
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        created_at: customer.createdAt,
        updated_at: customer.updatedAt,
      })),
      pagination: {
        page,
        limit,
        total,
      },
    };
  }

  async findOne(id: number) {
    const customer = await this.customersRepository.findOne({
      where: { id },
      relations: ['user'],
    });

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    return {
      success: true,
      customer: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        created_at: customer.createdAt,
        updated_at: customer.updatedAt,
      },
    };
  }

  async create(createCustomerDto: CreateCustomerDto) {
    // Check for existing user with the same email
    // Since we delete the user when deleting a customer, this should only find active users
    const existingUser = await this.usersRepository.findOne({
      where: { email: createCustomerDto.email },
    });

    if (existingUser) {
      throw new BadRequestException('Email already exists');
    }

    // Create user with default password (should be changed by customer)
    const defaultPassword = await bcrypt.hash('TempPassword123!', 10);
    const user = this.usersRepository.create({
      email: createCustomerDto.email,
      passwordHash: defaultPassword,
      role: UserRole.CUSTOMER,
    });
    const savedUser = await this.usersRepository.save(user);

    // Create customer
    const customer = this.customersRepository.create({
      userId: savedUser.id,
      name: createCustomerDto.name,
      email: createCustomerDto.email,
      phone: createCustomerDto.phone,
    });
    const savedCustomer = await this.customersRepository.save(customer);

    return {
      success: true,
      customer: {
        id: savedCustomer.id,
        name: savedCustomer.name,
        email: savedCustomer.email,
        phone: savedCustomer.phone,
        created_at: savedCustomer.createdAt,
        updated_at: savedCustomer.updatedAt,
      },
    };
  }

  async update(id: number, updateCustomerDto: UpdateCustomerDto) {
    const customer = await this.customersRepository.findOne({
      where: { id },
    });

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    Object.assign(customer, updateCustomerDto);
    await this.customersRepository.save(customer);

    return {
      success: true,
      customer: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        created_at: customer.createdAt,
        updated_at: customer.updatedAt,
      },
    };
  }

  async remove(id: number) {
    const customer = await this.customersRepository.findOne({
      where: { id },
      relations: ['user'],
    });

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    // Soft delete the customer
    await this.customersRepository.softDelete(id);

    // Also delete the associated user to allow email reuse
    // Since User entity doesn't have soft delete, we'll hard delete it
    // This allows recreating a customer with the same email
    if (customer.user) {
      await this.usersRepository.delete(customer.user.id);
    }

    return {
      success: true,
      message: 'Customer deleted successfully',
    };
  }
}

