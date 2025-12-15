import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { P2POrder } from './p2p-order.entity';
import { P2PService } from './p2p.service';
import { P2PController } from './p2p.controller';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [TypeOrmModule.forFeature([P2POrder]), UsersModule],
  providers: [P2PService],
  controllers: [P2PController]
})
export class P2PModule {}