import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FundingRequest } from './funding-request.entity';
import { FundingService } from './funding.service';
import { FundingController } from './funding.controller';
import { WalletModule } from '../wallet/wallet.module';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [TypeOrmModule.forFeature([FundingRequest]), WalletModule, UsersModule],
  providers: [FundingService],
  controllers: [FundingController]
})
export class FundingModule {}