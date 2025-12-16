import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HealthModule } from './health/health.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { WalletModule } from './wallet/wallet.module';
import { P2PModule } from './p2p/p2p.module';
import { GiftCardsModule } from './gift-cards/gift-cards.module';
import { FundingModule } from './funding/funding.module';
import { ActivityModule } from './activity/activity.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432', 10),
      username: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
      database: process.env.DB_NAME || 'fintech',
      autoLoadEntities: true,
      synchronize: true
    }),
    HealthModule,
    UsersModule,
    AuthModule,
    WalletModule,
    P2PModule,
    GiftCardsModule,
    FundingModule,
    ActivityModule
  ]
})
export class AppModule {}