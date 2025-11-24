import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { User, UserRole } from '../users/entities/user.entity';
import { Customer } from '../customers/entities/customer.entity';
import { ApiKey } from './entities/api-key.entity';
import { AdminLoginDto } from './dto/admin-login.dto';
import { CustomerLoginDto } from './dto/customer-login.dto';
import { CustomerSignupDto } from './dto/customer-signup.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    @InjectRepository(Customer)
    private customersRepository: Repository<Customer>,
    @InjectRepository(ApiKey)
    private apiKeysRepository: Repository<ApiKey>,
    private jwtService: JwtService,
  ) {}

  async validateUser(email: string, password: string): Promise<User | null> {
    const user = await this.usersRepository.findOne({ where: { email } });
    if (user && (await bcrypt.compare(password, user.passwordHash))) {
      return user;
    }
    return null;
  }

  async adminLogin(adminLoginDto: AdminLoginDto) {
    const user = await this.validateUser(
      adminLoginDto.email,
      adminLoginDto.password,
    );

    if (!user || user.role !== UserRole.ADMIN) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = { sub: user.id, email: user.email, role: user.role };
    const token = this.jwtService.sign(payload);

    return {
      success: true,
      token,
      email: user.email,
      expires_in: 3600,
    };
  }

  async customerLogin(customerLoginDto: CustomerLoginDto) {
    const user = await this.validateUser(
      customerLoginDto.email,
      customerLoginDto.password,
    );

    if (!user || user.role !== UserRole.CUSTOMER) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const customer = await this.customersRepository.findOne({
      where: { userId: user.id },
    });

    if (!customer) {
      throw new UnauthorizedException('Customer profile not found');
    }

    const payload = { sub: user.id, email: user.email, role: user.role };
    const token = this.jwtService.sign(payload);

    return {
      success: true,
      token,
      name: customer.name,
      phone: customer.phone,
      expires_in: 3600,
    };
  }

  async customerSignup(customerSignupDto: CustomerSignupDto) {
    const existingUser = await this.usersRepository.findOne({
      where: { email: customerSignupDto.email },
    });

    if (existingUser) {
      throw new BadRequestException('Email already exists');
    }

    const passwordHash = await bcrypt.hash(customerSignupDto.password, 10);

    // Create user
    const user = this.usersRepository.create({
      email: customerSignupDto.email,
      passwordHash,
      role: UserRole.CUSTOMER,
    });
    const savedUser = await this.usersRepository.save(user);

    // Create customer
    const customer = this.customersRepository.create({
      userId: savedUser.id,
      name: customerSignupDto.name,
      email: customerSignupDto.email,
      phone: customerSignupDto.phone,
    });
    await this.customersRepository.save(customer);

    const payload = { sub: savedUser.id, email: savedUser.email, role: savedUser.role };
    const token = this.jwtService.sign(payload);

    return {
      success: true,
      message: 'Account created successfully',
      token,
      name: customer.name,
      phone: customer.phone,
      expires_in: 3600,
    };
  }

  async sdkLogin(customerLoginDto: CustomerLoginDto) {
    const user = await this.validateUser(
      customerLoginDto.email,
      customerLoginDto.password,
    );

    if (!user || user.role !== UserRole.CUSTOMER) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const customer = await this.customersRepository.findOne({
      where: { userId: user.id },
    });

    if (!customer) {
      throw new UnauthorizedException('Customer profile not found');
    }

    // Generate or get existing API key
    const existingApiKey = await this.apiKeysRepository.findOne({
      where: { userId: user.id },
      order: { createdAt: 'DESC' },
    });

    let apiKey = existingApiKey?.key;

    // Generate new API key if none exists or if expired
    if (!apiKey || (existingApiKey?.expiresAt && existingApiKey.expiresAt < new Date())) {
      const newKey = `sk-sdk-${uuidv4().replace(/-/g, '')}`;
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 24); // 24 hour expiry

      const apiKeyEntity = this.apiKeysRepository.create({
        userId: user.id,
        key: newKey,
        expiresAt,
      });
      await this.apiKeysRepository.save(apiKeyEntity);
      apiKey = newKey;
    }

    const payload = { sub: user.id, email: user.email, role: user.role };
    const token = this.jwtService.sign(payload);

    return {
      success: true,
      api_key: apiKey,
      token,
      name: customer.name,
      phone: customer.phone,
      expires_in: 3600,
    };
  }

  async validateApiKey(apiKey: string): Promise<User | null> {
    const keyEntity = await this.apiKeysRepository.findOne({
      where: { key: apiKey },
      relations: ['user'],
    });

    if (!keyEntity) {
      return null;
    }

    // Check if expired
    if (keyEntity.expiresAt && keyEntity.expiresAt < new Date()) {
      return null;
    }

    return keyEntity.user;
  }
}

