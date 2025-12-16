import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { P2POrder, P2POrderSide, P2POrderStatus } from './p2p-order.entity';
import { CreateP2POrderDto } from './dto/create-order.dto';
import { MatchOrderDto } from './dto/match-order.dto';
import { User } from '../users/user.entity';
import { P2PTrade, P2PTradeStatus } from './p2p-trade.entity';
import { WalletAccount } from '../wallet/wallet-account.entity';
import { WalletTransaction, WalletTransactionType } from '../wallet/wallet-transaction.entity';

@Injectable()
export class P2PService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(P2POrder)
    private readonly ordersRepository: Repository<P2POrder>,
    @InjectRepository(P2PTrade)
    private readonly tradesRepository: Repository<P2PTrade>
  ) {}

  async createOrder(user: User, dto: CreateP2POrderDto): Promise<P2POrder> {
    const order = this.ordersRepository.create({
      user,
      side: dto.side,
      baseCurrency: dto.baseCurrency,
      quoteCurrency: dto.quoteCurrency,
      price: dto.price,
      minAmount: dto.minAmount,
      maxAmount: dto.maxAmount,
      paymentMethods: dto.paymentMethods,
      status: P2POrderStatus.OPEN
    });

    return this.ordersRepository.save(order);
  }

  async listOpenOrders(filter?: {
    baseCurrency?: string;
    quoteCurrency?: string;
  }): Promise<P2POrder[]> {
    const qb = this.ordersRepository
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.user', 'user')
      .where('order.status = :status', { status: P2POrderStatus.OPEN });

    if (filter?.baseCurrency) {
      qb.andWhere('order.baseCurrency = :baseCurrency', {
        baseCurrency: filter.baseCurrency
      });
    }

    if (filter?.quoteCurrency) {
      qb.andWhere('order.quoteCurrency = :quoteCurrency', {
        quoteCurrency: filter.quoteCurrency
      });
    }

    qb.orderBy('order.createdAt', 'DESC');

    return qb.getMany();
  }

  async matchOrder(params: {
    orderId: string;
    taker: User;
    amount: string;
  }): Promise<P2PTrade> {
    const amount = Number(params.amount);
    if (amount <= 0) {
      throw new BadRequestException('Amount must be positive');
    }

    return this.dataSource.transaction(async (manager) => {
      const order = await manager.findOne(P2POrder, {
        where: { id: params.orderId },
        relations: ['user']
      });

      if (!order || order.status !== P2POrderStatus.OPEN) {
        throw new NotFoundException('Order not found or not open');
      }

      const price = Number(order.price);
      const minAmount = Number(order.minAmount);
      const maxAmount = Number(order.maxAmount);

      if (amount < minAmount || amount > maxAmount) {
        throw new BadRequestException('Amount out of bounds for this order');
      }

      const quoteAmount = amount * price;

      const maker = order.user;
      const taker = params.taker;

      const makerBase = await manager.findOne(WalletAccount, {
        where: { user: { id: maker.id }, currency: order.baseCurrency }
      });
      const makerQuote = await manager.findOne(WalletAccount, {
        where: { user: { id: maker.id }, currency: order.quoteCurrency }
      });
      const takerBase = await manager.findOne(WalletAccount, {
        where: { user: { id: taker.id }, currency: order.baseCurrency }
      });
      const takerQuote = await manager.findOne(WalletAccount, {
        where: { user: { id: taker.id }, currency: order.quoteCurrency }
      });

      if (!makerBase || !makerQuote || !takerBase || !takerQuote) {
        throw new NotFoundException('Required wallet accounts not found');
      }

      const base = amount;
      const quote = quoteAmount;

      if (order.side === P2POrderSide.SELL) {
        // Maker sells base; taker buys base.
        if (Number(makerBase.balance) < base) {
          throw new BadRequestException('Maker has insufficient base balance');
        }
        if (Number(takerQuote.balance) < quote) {
          throw new BadRequestException('Taker has insufficient quote balance');
        }

        makerBase.balance = (Number(makerBase.balance) - base).toFixed(8);
        takerBase.balance = (Number(takerBase.balance) + base).toFixed(8);

        takerQuote.balance = (Number(takerQuote.balance) - quote).toFixed(8);
        makerQuote.balance = (Number(makerQuote.balance) + quote).toFixed(8);
      } else {
        // Maker buys base; taker sells base.
        if (Number(makerQuote.balance) < quote) {
          throw new BadRequestException('Maker has insufficient quote balance');
        }
        if (Number(takerBase.balance) < base) {
          throw new BadRequestException('Taker has insufficient base balance');
        }

        takerBase.balance = (Number(takerBase.balance) - base).toFixed(8);
        makerBase.balance = (Number(makerBase.balance) + base).toFixed(8);

        makerQuote.balance = (Number(makerQuote.balance) - quote).toFixed(8);
        takerQuote.balance = (Number(takerQuote.balance) + quote).toFixed(8);
      }

      const txs: WalletTransaction[] = [];

      const pushTx = (
        account: WalletAccount,
        type: WalletTransactionType,
        amt: number,
        reference: string,
        description: string
      ) => {
        const tx = manager.create(WalletTransaction, {
          account,
          type,
          amount: amt.toFixed(8),
          reference,
          description
        });
        txs.push(tx);
      };

      const reference = `p2p:${order.id}`;

      if (order.side === P2POrderSide.SELL) {
        pushTx(makerBase, WalletTransactionType.DEBIT, base, reference, 'P2P sell base');
        pushTx(takerBase, WalletTransactionType.CREDIT, base, reference, 'P2P buy base');
        pushTx(takerQuote, WalletTransactionType.DEBIT, quote, reference, 'P2P pay quote');
        pushTx(
          makerQuote,
          WalletTransactionType.CREDIT,
          quote,
          reference,
          'P2P receive quote'
        );
      } else {
        pushTx(takerBase, WalletTransactionType.DEBIT, base, reference, 'P2P sell base');
        pushTx(makerBase, WalletTransactionType.CREDIT, base, reference, 'P2P buy base');
        pushTx(makerQuote, WalletTransactionType.DEBIT, quote, reference, 'P2P pay quote');
        pushTx(
          takerQuote,
          WalletTransactionType.CREDIT,
          quote,
          reference,
          'P2P receive quote'
        );
      }

      order.status = P2POrderStatus.CLOSED;

      const trade = manager.create(P2PTrade, {
        order,
        maker,
        taker,
        baseCurrency: order.baseCurrency,
        quoteCurrency: order.quoteCurrency,
        baseAmount: base.toFixed(8),
        quoteAmount: quote.toFixed(8),
        status: P2PTradeStatus.COMPLETED
      });

      await manager.save([makerBase, makerQuote, takerBase, takerQuote]);
      await manager.save(txs);
      const savedTrade = await manager.save(trade);
      await manager.save(order);

      return savedTrade;
    });
  }
}