import {
  IsBoolean, IsEmail, IsIn, IsNumber, IsOptional, IsString, Matches, MaxLength, Min,
} from 'class-validator';
import { PLAN_NAMES, STORE_STATUSES, type PlanName, type StoreStatus } from '../domain/store';

/** Campos editaveis da loja (dinheiro em reais). Usado por admin e lojista. */
export class UpdateStoreDto {
  @IsOptional() @IsString() @MaxLength(255) name?: string;
  @IsOptional() @IsString() @MaxLength(120) segment?: string;
  @IsOptional() @IsString() @MaxLength(500) tagline?: string;
  @IsOptional() @IsString() @MaxLength(255) ownerName?: string;
  @IsOptional() @IsEmail() @MaxLength(255) email?: string;
  @IsOptional() @IsString() @Matches(/^\d{10,15}$/, { message: 'whatsapp deve conter apenas dígitos com DDI+DDD' }) whatsapp?: string;
  @IsOptional() @IsIn(PLAN_NAMES) plan?: PlanName;
  @IsOptional() @IsIn(STORE_STATUSES) status?: StoreStatus;
  @IsOptional() @IsString() @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { message: 'slug inválido' }) @MaxLength(120) slug?: string;
  @IsOptional() @IsBoolean() open?: boolean;
  @IsOptional() @IsString() @Matches(/^#[0-9a-fA-F]{6}$/, { message: 'color deve ser hex #rrggbb' }) color?: string;
  @IsOptional() @IsString() @MaxLength(1000) cover?: string;
  @IsOptional() @IsString() @MaxLength(500) address?: string;
  @IsOptional() @IsString() @MaxLength(255) hours?: string;
  @IsOptional() @IsString() @MaxLength(500) promo?: string;
  @IsOptional() @IsNumber() @Min(0) deliveryFee?: number;
  @IsOptional() @IsString() @MaxLength(120) deliveryTime?: string;
  @IsOptional() @IsNumber() @Min(0) minOrder?: number;
  @IsOptional() @IsNumber() @Min(0) freeDeliveryAbove?: number | null;
}
