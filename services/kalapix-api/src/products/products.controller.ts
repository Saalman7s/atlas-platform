import { Controller, Get, Param, Query } from '@nestjs/common';
import { ProductsQueryDto } from './dto/products-query.dto';
import { ProductsService } from './products.service';

@Controller('api/v1/products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  async list(@Query() query: ProductsQueryDto) {
    return this.productsService.list(query);
  }

  @Get(':barcode')
  async getByBarcode(@Param('barcode') barcode: string) {
    return this.productsService.findByBarcode(barcode);
  }
}
