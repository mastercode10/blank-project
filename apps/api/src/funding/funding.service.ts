import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FundingRequest, FundingStatus, FundingType } from './funding-request.entity';
import { WalletService } from '../wallet/wallet.service';
import { User } from '../users/user.entity';
import { CreateDepositDto } from './dto/create-deposit.dto';
import { CreateWithdrawDto } from './dto/create-withdraw.dto';

@Injectable()
export class FundingService {
  constructor(
    @InjectRepository(FundingRequest)
    private readonly fundingRepository: Repository<FundingRequest>,
    private readonly walletService: WalletService
  ) {}

  async createDeposit(user: User, dto: CreateDepositDto) {
    const amount = Number(dto.amount);
    if (amount <= 0) {
      throw new BadRequestException('Amount must be positive');
    }

    // In a real integration, deposits would start as PENDING and be completed by webhooks.
    const funding = this.fundingRepository.create({
      user,
      type: FundingType.DEPOSIT,
      currency: dto.currency,
      amount: dto.amount,
      method: dto.method,
      status: FundingStatus.COMPLETED,
      externalReference: dto.externalReference
    });

    const saved = await this.fundingRepository.save(funding);

    await this.walletService.creditAccount({
      userId: user.id,
      currency: dto.currency,
      amount: dto.amount,
      reference: `deposit:${saved.id}`,
      description: `Deposit via ${dto.method}`
    });

    return saved;
  }

  async createWithdraw(user: User, dto: CreateWithdrawDto) {
    const amount = Number(dto.amount);
    if (amount <= 0) {
      throw new BadRequestException('Amount must be positive');
    }

    // In a real integration, withdrawals would be processed asynchronously.
    const funding = this.fundingRepository.create({
      user,
      type: FundingType.WITHDRAWAL,
      currency: dto.currency,
      amount: dto.amount,
      method: dto.method,
      status: FundingStatus.COMPLETED,
      externalReference: dto.externalReference
    });

    const saved = await this.fundingRepository.save(funding);

    await this.walletService.debitAccount({
      userId: user.id,
      currency: dto.currency,
      amount: dto.amount,
      reference: `withdraw:${saved.id}`,
      description: `Withdrawal via ${dto.method}`
    });

    return saved;
  }

  async listForUser(userId: string, type?: FundingType) {
    const where: any = { user: { id: userId } };
    if (type) {
      where.type = type;
    }

    return this.fundingRepository.find({
      where,
      order: { createdAt: 'DESC' }
    });
  }
}