import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { P2POrder, P2POrderStatus } from './p2p-order.entity';
import { CreateP2POrderDto } from './dto/create-order.dto';
import { User } from '../users/user.entity';

@Injectable()
export class P2PService {
  constructor(
    @InjectRepository(P2POrder)
    private readonly ordersRepository: Repository<P2POrder>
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
}