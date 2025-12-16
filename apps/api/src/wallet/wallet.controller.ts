import { Controller, Get, Post, Body, UseGuards, Request, Query } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { WalletService } from './wallet.service';

@ApiTags('Wallet')
@ApiBearerAuth('access-token')
@Controller('wallet')
@UseGuards(AuthGuard('jwt'))
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Get('accounts')
  async getAccounts(@Request() req: any) {
    const userId = req.user.userId;
    const accounts = await this.walletService.getAccountsForUser(userId);
    return { accounts };
  }

  @Get('transactions')
  async getTransactions(
    @Request() req: any,
    @Query('currency') currency?: string
  ) {
    const userId = req.user.userId;
    const transactions = await this.walletService.getTransactionsForUser(
      userId,
      currency
    );
    return { transactions };
  }

  // Development/test endpoint to credit an account manually.
  @Post('test-credit')
  async testCredit(
    @Request() req: any,
    @Body()
    body: {
      currency: string;
      amount: string;
      reference?: string;
      description?: string;
    }
  ) {
    const userId = req.user.userId;
    const account = await this.walletService.creditAccount({
      userId,
      currency: body.currency,
      amount: body.amount,
      reference: body.reference,
      description: body.description
    });
    return { account };
  }
}