import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GiftCardSubmission } from './gift-card-submission.entity';
import { GiftCardsService } from './gift-cards.service';
import { GiftCardsController } from './gift-cards.controller';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [TypeOrmModule.forFeature([GiftCardSubmission]), UsersModule],
  providers: [GiftCardsService],
  controllers: [GiftCardsController]
})
export class GiftCardsModule {}