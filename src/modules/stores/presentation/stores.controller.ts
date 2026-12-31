import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import type { AuthenticatedUser } from '../../auth/domain/authenticated-user';
import { GetMyStoreUseCase, UpdateMyStoreUseCase } from '../application/store.use-cases';
import { UpdateStoreDto } from './store.dto';

@Controller('stores')
@UseGuards(JwtAuthGuard)
export class StoresController {
  constructor(
    private readonly getMy: GetMyStoreUseCase,
    private readonly updateMy: UpdateMyStoreUseCase,
  ) {}
  @Get('me') me(@CurrentUser() user: AuthenticatedUser) { return this.getMy.execute(user); }
  @Patch('me') update(@CurrentUser() user: AuthenticatedUser, @Body() dto: UpdateStoreDto) {
    return this.updateMy.execute(user, dto);
  }
}
