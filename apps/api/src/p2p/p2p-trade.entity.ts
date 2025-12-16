import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn
} from 'typeorm';
import { User } from '../users/user.entity';
import { P2POrder } from './p2p-order.entity';

export enum P2PTradeStatus {
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

@Entity({ name: 'p2p_trades' })
export class P2PTrade {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => P2POrder, { eager: true })
  order: P2POrder;

  @ManyToOne(() => User, { eager: true })
  maker: User;

  @ManyToOne(() => User, { eager: true })
  taker: User;

  @Column()
  baseCurrency: string;

  @Column()
  quoteCurrency: string;

  @Column({ type: 'decimal', precision: 20, scale: 8 })
  baseAmount: string;

  @Column({ type: 'decimal', precision: 20, scale: 8 })
  quoteAmount: string;

  @Column({ type: 'enum', enum: P2PTradeStatus, default: P2PTradeStatus.COMPLETED })
  status: P2PTradeStatus;

  @CreateDateColumn()
  createdAt: Date;
}