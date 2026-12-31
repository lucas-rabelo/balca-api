import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsInt, IsNumber, IsOptional,
  IsString, IsUUID, Max, MaxLength, Min, ValidateNested,
} from 'class-validator';
import { CreatePublicOrderUseCase } from '../application/create-public-order.use-case';
import type { Fulfillment, Payment } from '../domain/order';

export class CreateOrderItemDto {
  @IsUUID() productId!: string;
  @IsInt() @Min(1) @Max(99) quantity!: number;
  @IsOptional() @IsArray() @ArrayMaxSize(50) @IsUUID('all', { each: true }) addonIds?: string[];
  @IsOptional() @IsString() @MaxLength(500) note?: string;
}
export class CreateOrderDto {
  @IsString() @MaxLength(255) customerName!: string;
  @IsOptional() @IsString() @MaxLength(32) customerPhone?: string;
  @IsIn(['entrega', 'retirada']) fulfillment!: Fulfillment;
  @IsOptional() @IsString() @MaxLength(500) address?: string;
  @IsIn(['Pix', 'Cartão na entrega', 'Dinheiro']) payment!: Payment;
  @IsOptional() @IsNumber() @Min(0) changeFor?: number;
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(50) @ValidateNested({ each: true }) @Type(() => CreateOrderItemDto)
  items!: CreateOrderItemDto[];
}

@Controller('public/stores/:slug/orders')
export class PublicOrdersController {
  constructor(private readonly createOrder: CreatePublicOrderUseCase) {}
  @Post()
  @HttpCode(201)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  create(@Param('slug') slug: string, @Body() dto: CreateOrderDto) {
    return this.createOrder.execute(slug, dto);
  }
}
