import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { WalletAccount } from './wallet-account.entity';
import { WalletTransaction, WalletTransactionType } from './wallet-transaction.entity';
import { User } from '../users/user.entity';

const DEFAULT_WALLET_CURRENCIES = [
  'USD',
  'USDC',
  'USDT',
  'BTC',
  'ETH',
  'NGN',
  'KES',
  'ZAR',
  'GHS'
];

@Injectable()
export class WalletService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(WalletAccount)
    private readonly accountsRepository: Repository<WalletAccount>,
    @InjectRepository(WalletTransaction)
    private readonly transactionsRepository: Repository<WalletTransaction>
  ) {}

  async createDefaultAccountsForUser(user: User): Promise<void> {
    const existingAccounts = await this.accountsRepository.find({
      where: { user: { id: user.id } }
    });

    const existingCurrencies = new Set(existingAccounts.map((a) => a.currency));

    const accountsToCreate = DEFAULT_WALLET_CURRENCIES.filter(
      (currency) => !existingCurrencies.has(currency)
    ).map((currency) =>
      this.accountsRepository.create({
        user,
        currency,
        balance: '0'
      })
    );

    if (accountsToCreate.length > 0) {
      await this.accountsRepository.save(accountsToCreate);
    }
  }

  async getAccountsForUser(userId: string): Promise<WalletAccount[]> {
    return this.accountsRepository.find({
      where: { user: { id: userId } },
      order: { currency: 'ASC' }
    });
  }

  async getTransactionsForUser(
    userId: string,
    currency?: string
  ): Promise<WalletTransaction[]> {
    const where: any = {
      account: {
        user: { id: userId }
      }
    };

    if (currency) {
      where.account.currency = currency;
    }

    return this.transactionsRepository.find({
      where,
      order: { createdAt: 'DESC' }
    });
  }

  async creditAccount(params: {
    userId: string;
    currency: string;
    amount: string;
    reference?: string;
    description?: string;
  }): Promise<WalletAccount> {
    if (Number(params.amount) <= 0) {
      throw new BadRequestException('Amount must be positive');
    }

    return this.dataSource.transaction(async (manager) => {
      const account = await manager.findOne(WalletAccount, {
        where: { user: { id: params.userId }, currency: params.currency }
      });

      if (!account) {
        throw new NotFoundException('Wallet account not found');
      }

      const newBalance = (
        Number(account.balance) + Number(params.amount)
      ).toFixed(8);

      account.balance = newBalance;

      const tx = manager.create(WalletTransaction, {
        account,
        type: WalletTransactionType.CREDIT,
        amount: params.amount,
        reference: params.reference,
        description: params.description
      });

      await manager.save(tx);
      return manager.save(account);
    });
  }

  async debitAccount(params: {
    userId: string;
    currency: string;
    amount: string;
    reference?: string;
    description?: string;
  }): Promise<WalletAccount> {
    if (Number(params.amount) <= 0) {
      throw new BadRequestException('Amount must be positive');
    }

    return this.dataSource.transaction(async (manager) => {
      const account = await manager.findOne(WalletAccount, {
        where: { user: { id: params.userId }, currency: params.currency }
      });

      if (!account) {
        throw new NotFoundException('Wallet account not found');
      }

      const currentBalance = Number(account.balance);

      if (currentBalance < Number(params.amount)) {
        throw new BadRequestException('Insufficient balance');
      }

      const newBalance = (currentBalance - Number(params.amount)).toFixed(8);
      account.balance = newBalance;

      const tx = manager.create(WalletTransaction, {
        account,
        type: WalletTransactionType.DEBIT,
        amount: params.amount,
        reference: params.reference,
        description: params.description
      });

      await manager.save(tx);
      return manager.save(account);
    });
  }
}