import { Controller, Get, HttpCode, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { ProductsQueryDto } from './dto/products-query.dto';
import { ProductsService } from './products.service';

@Controller('api/v1/products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  async list(@Query() query: ProductsQueryDto) {
    return this.productsService.list(query);
  }

  /** KPX-M12 — «پیدا نشد»: send this product to the end of the missing-image list. */
  @Post(':id/skip-image')
  @HttpCode(200)
  async skipImage(@Param('id', ParseIntPipe) id: number) {
    return this.productsService.skipImage(id);
  }

  @Get(':barcode')
  async getByBarcode(@Param('barcode') barcode: string) {
    return this.productsService.findByBarcode(barcode);
  }
}
