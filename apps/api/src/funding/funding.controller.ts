import { Controller, Get, Post, Body, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { FundingService } from './funding.service';
import { UsersService } from '../users/users.service';
import { CreateDepositDto } from './dto/create-deposit.dto';
import { CreateWithdrawDto } from './dto/create-withdraw.dto';
import { FundingType } from './funding-request.entity';

@ApiTags('Funding')
@ApiBearerAuth('access-token')
@Controller('funding')
@UseGuards(AuthGuard('jwt'))
export class FundingController {
  constructor(
    private readonly fundingService: FundingService,
    private readonly usersService: UsersService
  ) {}

  @Post('deposit')
  async deposit(@Request() req: any, @Body() dto: CreateDepositDto) {
    const userId = req.user.userId;
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    const funding = await this.fundingService.createDeposit(user, dto);
    return { funding };
  }

  @Post('withdraw')
  async withdraw(@Request() req: any, @Body() dto: CreateWithdrawDto) {
    const userId = req.user.userId;
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    const funding = await this.fundingService.createWithdraw(user, dto);
    return { funding };
  }

  @Get('my-deposits')
  async myDeposits(@Request() req: any) {
    const userId = req.user.userId;
    const deposits = await this.fundingService.listForUser(userId, FundingType.DEPOSIT);
    return { deposits };
  }

  @Get('my-withdrawals')
  async myWithdrawals(@Request() req: any) {
    const userId = req.user.userId;
    const withdrawals = await this.fundingService.listForUser(
      userId,
      FundingType.WITHDRAWAL
    );
    return { withdrawals };
  }
}