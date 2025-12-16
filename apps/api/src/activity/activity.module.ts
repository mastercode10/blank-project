import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivityService } from './activity.service';
import { ActivityController } from './activity.controller';
import { FundingRequest } from '../funding/funding-request.entity';
import { WalletTransaction } from '../wallet/wallet-transaction.entity';
import { P2PTrade } from '../p2p/p2p-trade.entity';

@Module({
  imports: [TypeOrmModule.forFeature([FundingRequest, WalletTransaction, P2PTrade])],
  providers: [ActivityService],
  controllers: [ActivityController]
})
export class ActivityModule {}