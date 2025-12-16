import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FundingRequest } from '../funding/funding-request.entity';
import { WalletTransaction } from '../wallet/wallet-transaction.entity';
import { P2PTrade } from '../p2p/p2p-trade.entity';

export enum ActivityKind {
  FUNDING = 'FUNDING',
  WALLET_TRANSACTION = 'WALLET_TRANSACTION',
  P2P_TRADE = 'P2P_TRADE'
}

export type ActivityItem = {
  id: string;
  kind: ActivityKind;
  createdAt: Date;
  // free-form payload for UI
  payload: any;
};

@Injectable()
export class ActivityService {
  constructor(
    @InjectRepository(FundingRequest)
    private readonly fundingRepository: Repository<FundingRequest>,
    @InjectRepository(WalletTransaction)
    private readonly txRepository: Repository<WalletTransaction>,
    @InjectRepository(P2PTrade)
    private readonly tradeRepository: Repository<P2PTrade>
  ) {}

  async getActivityForUser(userId: string, limit = 50): Promise<ActivityItem[]> {
    const take = Math.min(Math.max(limit, 1), 200);

    const [funding, txs, trades] = await Promise.all([
      this.fundingRepository.find({
        where: { user: { id: userId } },
        order: { createdAt: 'DESC' },
        take
      }),
      this.txRepository.find({
        where: {
          account: {
            user: { id: userId }
          }
        },
        relations: ['account'],
        order: { createdAt: 'DESC' },
        take
      }),
      this.tradeRepository
        .createQueryBuilder('trade')
        .leftJoinAndSelect('trade.maker', 'maker')
        .leftJoinAndSelect('trade.taker', 'taker')
        .leftJoinAndSelect('trade.order', 'order')
        .where('maker.id = :userId OR taker.id = :userId', { userId })
        .orderBy('trade.createdAt', 'DESC')
        .take(take)
        .getMany()
    ]);

    const items: ActivityItem[] = [];

    for (const f of funding) {
      items.push({
        id: `funding:${f.id}`,
        kind: ActivityKind.FUNDING,
        createdAt: f.createdAt,
        payload: {
          id: f.id,
          type: f.type,
          status: f.status,
          currency: f.currency,
          amount: f.amount,
          method: f.method,
          createdAt: f.createdAt
        }
      });
    }

    for (const t of txs) {
      items.push({
        id: `tx:${t.id}`,
        kind: ActivityKind.WALLET_TRANSACTION,
        createdAt: t.createdAt,
        payload: {
          id: t.id,
          type: t.type,
          currency: t.account?.currency,
          amount: t.amount,
          reference: t.reference,
          description: t.description,
          createdAt: t.createdAt
        }
      });
    }

    for (const trade of trades) {
      items.push({
        id: `trade:${trade.id}`,
        kind: ActivityKind.P2P_TRADE,
        createdAt: trade.createdAt,
        payload: {
          id: trade.id,
          baseCurrency: trade.baseCurrency,
          quoteCurrency: trade.quoteCurrency,
          baseAmount: trade.baseAmount,
          quoteAmount: trade.quoteAmount,
          status: trade.status,
          orderId: trade.order?.id,
          makerId: trade.maker?.id,
          takerId: trade.taker?.id,
          createdAt: trade.createdAt
        }
      });
    }

    items.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    return items.slice(0, take);
  }
}