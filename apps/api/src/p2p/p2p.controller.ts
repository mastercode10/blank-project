import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Request,
  UseGuards
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { P2PService } from './p2p.service';
import { CreateP2POrderDto } from './dto/create-order.dto';
import { MatchOrderDto } from './dto/match-order.dto';
import { UsersService } from '../users/users.service';

@ApiTags('P2P')
@ApiBearerAuth('access-token')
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

  @Post('orders/:id/match')
  async matchOrder(
    @Request() req: any,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: MatchOrderDto
  ) {
    const userId = req.user.userId;
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    const trade = await this.p2pService.matchOrder({
      orderId: id,
      taker: user,
      amount: dto.amount
    });

    return { trade };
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