import {
  Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards,
} from '@nestjs/common';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize, IsArray, IsBoolean, IsInt, IsNumber, IsOptional, IsString,
  IsUUID, MaxLength, Min, ValidateNested,
} from 'class-validator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { StoreAccessGuard } from '../../../common/guards/store-access.guard';
import {
  CreateCategoryUseCase, CreateProductUseCase, DeleteCategoryUseCase, DeleteProductUseCase,
  GetPublicStoreUseCase, ListCategoriesUseCase, ListProductsUseCase,
  UpdateCategoryUseCase, UpdateProductUseCase,
} from '../application/catalog.use-cases';

export class CreateCategoryDto {
  @IsString() @MaxLength(255) name!: string;
  @IsOptional() @IsInt() @Min(0) position?: number;
}
export class UpdateCategoryDto {
  @IsOptional() @IsString() @MaxLength(255) name?: string;
  @IsOptional() @IsInt() @Min(0) position?: number;
}
export class AddonDto {
  @IsOptional() @IsString() @MaxLength(64) id?: string;
  @IsString() @MaxLength(255) name!: string;
  @IsNumber() @Min(0) price!: number;
}
export class CreateProductDto {
  @IsString() @MaxLength(255) name!: string;
  @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @IsNumber() @Min(0) price!: number;
  @IsOptional() @IsNumber() @Min(0) oldPrice?: number | null;
  @IsUUID() categoryId!: string;
  @IsOptional() @IsString() @MaxLength(1000) image?: string;
  @IsOptional() @IsString() @MaxLength(120) tag?: string | null;
  @IsOptional() @IsBoolean() active?: boolean;
  @IsOptional() @IsArray() @ArrayMaxSize(50) @ValidateNested({ each: true }) @Type(() => AddonDto)
  addons?: AddonDto[];
}
export class UpdateProductDto {
  @IsOptional() @IsString() @MaxLength(255) name?: string;
  @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @IsOptional() @IsNumber() @Min(0) price?: number;
  @IsOptional() @IsNumber() @Min(0) oldPrice?: number | null;
  @IsOptional() @IsUUID() categoryId?: string;
  @IsOptional() @IsString() @MaxLength(1000) image?: string;
  @IsOptional() @IsString() @MaxLength(120) tag?: string | null;
  @IsOptional() @IsBoolean() active?: boolean;
  @IsOptional() @IsArray() @ArrayMaxSize(50) @ValidateNested({ each: true }) @Type(() => AddonDto)
  addons?: AddonDto[];
}

/** Admin: qualquer loja. Lojista: so a propria (StoreAccessGuard, senao 403). */
@Controller('stores/:storeId/categories')
@UseGuards(JwtAuthGuard, StoreAccessGuard)
export class CategoriesController {
  constructor(
    private readonly list: ListCategoriesUseCase, private readonly create: CreateCategoryUseCase,
    private readonly update: UpdateCategoryUseCase, private readonly remove: DeleteCategoryUseCase,
  ) {}
  @Get() findAll(@Param('storeId', ParseUUIDPipe) storeId: string) { return this.list.execute(storeId); }
  @Post() createOne(@Param('storeId', ParseUUIDPipe) storeId: string, @Body() dto: CreateCategoryDto) {
    return this.create.execute(storeId, dto);
  }
  @Patch(':id') updateOne(
    @Param('storeId', ParseUUIDPipe) storeId: string,
    @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateCategoryDto,
  ) { return this.update.execute(storeId, id, dto); }
  @Delete(':id') deleteOne(
    @Param('storeId', ParseUUIDPipe) storeId: string, @Param('id', ParseUUIDPipe) id: string,
  ) { return this.remove.execute(storeId, id); }
}

@Controller('stores/:storeId/products')
@UseGuards(JwtAuthGuard, StoreAccessGuard)
export class ProductsController {
  constructor(
    private readonly list: ListProductsUseCase, private readonly create: CreateProductUseCase,
    private readonly update: UpdateProductUseCase, private readonly remove: DeleteProductUseCase,
  ) {}
  @Get() findAll(@Param('storeId', ParseUUIDPipe) storeId: string) { return this.list.execute(storeId); }
  @Post() createOne(@Param('storeId', ParseUUIDPipe) storeId: string, @Body() dto: CreateProductDto) {
    return this.create.execute(storeId, dto);
  }
  @Patch(':id') updateOne(
    @Param('storeId', ParseUUIDPipe) storeId: string,
    @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateProductDto,
  ) { return this.update.execute(storeId, id, dto); }
  @Delete(':id') deleteOne(
    @Param('storeId', ParseUUIDPipe) storeId: string, @Param('id', ParseUUIDPipe) id: string,
  ) { return this.remove.execute(storeId, id); }
}

@Controller('public/stores')
export class PublicStoresController {
  constructor(private readonly getPublicStore: GetPublicStoreUseCase) {}
  @Get(':slug') findOne(@Param('slug') slug: string) { return this.getPublicStore.execute(slug); }
}
