import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from 'typeorm';
import { User } from '../users/user.entity';

export enum P2POrderSide {
  BUY = 'BUY',
  SELL = 'SELL'
}

export enum P2POrderStatus {
  OPEN = 'OPEN',
  CLOSED = 'CLOSED',
  CANCELLED = 'CANCELLED'
}

@Entity({ name: 'p2p_orders' })
export class P2POrder {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { eager: true })
  user: User;

  @Column({ type: 'enum', enum: P2POrderSide })
  side: P2POrderSide;

  @Column()
  baseCurrency: string;

  @Column()
  quoteCurrency: string;

  // price in quoteCurrency per 1 unit of baseCurrency
  @Column({ type: 'decimal', precision: 20, scale: 8 })
  price: string;

  @Column({ type: 'decimal', precision: 20, scale: 8 })
  minAmount: string;

  @Column({ type: 'decimal', precision: 20, scale: 8 })
  maxAmount: string;

  @Column({ type: 'text', nullable: true })
  paymentMethods?: string;

  @Column({ type: 'enum', enum: P2POrderStatus, default: P2POrderStatus.OPEN })
  status: P2POrderStatus;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}