import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  Res,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import type { Response } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { PartService } from './part.service';
import { CreatePartDto } from './dto/create-part.dto';
import { UpdatePartDto } from './dto/update-part.dto';
import { ExportPartsDto } from './dto/export-parts.dto';

@UseGuards(JwtAuthGuard)
@Controller('parts')
export class PartController {
  constructor(private readonly partService: PartService) {}

  @Get()
  findAll(
    @Query('vehicleId', ParseUUIDPipe) vehicleId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.partService.findAll(vehicleId, userId);
  }

  @Post('export/pdf')
  async exportPdf(
    @Body() dto: ExportPartsDto,
    @CurrentUser('id') userId: string,
    @Res() res: Response,
  ) {
    const { buffer, filename } = await this.partService.exportPartsPdf(
      dto,
      userId,
    );
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
  }

  @Post('export/xlsx')
  async exportXlsx(
    @Body() dto: ExportPartsDto,
    @CurrentUser('id') userId: string,
    @Res() res: Response,
  ) {
    const { buffer, filename } = await this.partService.exportPartsXlsx(
      dto,
      userId,
    );
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
  }

  @Post()
  create(@Body() dto: CreatePartDto, @CurrentUser('id') userId: string) {
    return this.partService.create(dto, userId);
  }

  @Put(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePartDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.partService.update(id, dto, userId);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.partService.remove(id, userId);
  }
}
