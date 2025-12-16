import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn
} from 'typeorm';
import { User } from '../users/user.entity';

export enum GiftCardStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED'
}

@Entity({ name: 'gift_card_submissions' })
export class GiftCardSubmission {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { eager: true })
  user: User;

  @Column()
  vendor: string;

  @Column()
  brand: string;

  @Column({ nullable: true })
  country?: string;

  @Column({ type: 'decimal', precision: 20, scale: 2 })
  faceValue: string;

  @Column()
  faceCurrency: string;

  @Column()
  payoutCurrency: string;

  @Column({ type: 'decimal', precision: 20, scale: 2 })
  payoutAmount: string;

  @Column({ type: 'decimal', precision: 5, scale: 2 })
  discountRate: string;

  @Column({ type: 'enum', enum: GiftCardStatus, default: GiftCardStatus.PENDING })
  status: GiftCardStatus;

  @Column({ nullable: true })
  codeMasked?: string;

  @Column({ nullable: true })
  notes?: string;

  @CreateDateColumn()
  createdAt: Date;
}