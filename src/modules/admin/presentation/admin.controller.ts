import {
  Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards,
} from '@nestjs/common';
import {
  IsEmail, IsIn, IsOptional, IsString, Matches, MaxLength, MinLength,
} from 'class-validator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { PLAN_NAMES, type PlanName } from '../../stores/domain/store';
import { UpdateStoreDto } from '../../stores/presentation/store.dto';
import {
  CreateAdminStoreUseCase, GetAdminStoreUseCase, ListAdminStoresUseCase, UpdateAdminStoreUseCase,
} from '../application/admin-stores.use-cases';

export class CreateAdminStoreDto {
  @IsString() @MaxLength(255) name!: string;
  @IsString() @MaxLength(255) ownerName!: string;
  @IsEmail() @MaxLength(255) email!: string;
  @IsString() @MinLength(8) @MaxLength(200) password!: string;
  @IsString() @Matches(/^\d{10,15}$/, { message: 'whatsapp deve conter apenas dígitos com DDI+DDD' }) whatsapp!: string;
  @IsString() @MaxLength(120) segment!: string;
  @IsIn(PLAN_NAMES) plan!: PlanName;
  @IsOptional() @IsString() @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { message: 'slug inválido' }) @MaxLength(120) slug?: string;
  @IsOptional() @IsString() @Matches(/^#[0-9a-fA-F]{6}$/, { message: 'color deve ser hex #rrggbb' }) color?: string;
}

/** Somente admin L&E. Lojista recebe 403; sem sessao, 401. */
@Controller('admin/stores')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
export class AdminStoresController {
  constructor(
    private readonly list: ListAdminStoresUseCase,
    private readonly create: CreateAdminStoreUseCase,
    private readonly getOne: GetAdminStoreUseCase,
    private readonly update: UpdateAdminStoreUseCase,
  ) {}
  @Get() findAll() { return this.list.execute(); }
  @Post() createOne(@Body() dto: CreateAdminStoreDto) { return this.create.execute(dto); }
  @Get(':id') findOne(@Param('id', ParseUUIDPipe) id: string) { return this.getOne.execute(id); }
  @Patch(':id') updateOne(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateStoreDto) {
    return this.update.execute(id, dto);
  }
}
