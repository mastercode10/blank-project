import { Controller, Get, Post, Body, Query, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { P2PService } from './p2p.service';
import { CreateP2POrderDto } from './dto/create-order.dto';
import { UsersService } from '../users/users.service';

@Controller('p2p')
@UseGuards(AuthGuard('jwt'))
export class P2PController {
  constructor(
    private readonly p2pService: P2PService,
    private readonly usersService: UsersService
  ) {}

  @Post('orders')
  async createOrder(@Request() req: any, @Body() dto: CreateP2POrderDto) {
    const userId = req.user.userId;
    const user = await this.usersService.findById(userId);
    if (!user) {
      // Should not happen if JWT is valid, but guard anyway
      throw new Error('User not found');
    }

    const order = await this.p2pService.createOrder(user, dto);
    return { order };
  }

  @Get('orders')
  async listOpenOrders(
    @Query('baseCurrency') baseCurrency?: string,
    @Query('quoteCurrency') quoteCurrency?: string
  ) {
    const orders = await this.p2pService.listOpenOrders({
      baseCurrency,
      quoteCurrency
    });
    return { orders };
  }
}