import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as XLSX from 'xlsx';
import { PrismaService } from '../prisma/prisma.service';
import { PdfService } from '../pdf/pdf.service';
import { CreatePartDto } from './dto/create-part.dto';
import { UpdatePartDto } from './dto/update-part.dto';
import { ExportPartsDto } from './dto/export-parts.dto';

@Injectable()
export class PartService {
  constructor(
    private prisma: PrismaService,
    private pdfService: PdfService,
  ) {}

  async findAll(vehicleId: string, userId: string) {
    // Verify vehicle belongs to user
    await this.verifyVehicle(vehicleId, userId);
    // Закончившиеся запчасти (0 шт.) не показываем на складе
    return this.prisma.part.findMany({
      where: { vehicleId, quantity: { gt: 0 } },
      orderBy: { name: 'asc' },
    });
  }

  async create(dto: CreatePartDto, userId: string) {
    await this.verifyVehicle(dto.vehicleId, userId);
    return this.prisma.part.create({
      data: {
        name: dto.name,
        article: dto.article,
        location: dto.location,
        quantity: dto.quantity,
        price: dto.price,
        vehicleId: dto.vehicleId,
      },
    });
  }

  async update(id: string, dto: UpdatePartDto, userId: string) {
    const part = await this.findOneOwned(id, userId);
    return this.prisma.part.update({
      where: { id: part.id },
      data: dto,
    });
  }

  async remove(id: string, userId: string) {
    const part = await this.findOneOwned(id, userId);
    return this.prisma.part.delete({ where: { id: part.id } });
  }

  async deductStock(
    items: { partId: string; quantity: number }[],
    userId: string,
    tx?: Prisma.TransactionClient,
  ) {
    const db = tx ?? this.prisma;
    for (const item of items) {
      const part = await db.part.findFirst({
        where: { id: item.partId, vehicle: { userId } },
      });
      if (!part) throw new NotFoundException('Part not found');
      if (part.quantity < item.quantity) {
        throw new BadRequestException(
          `Недостаточно "${part.name}" на складе: есть ${part.quantity}, нужно ${item.quantity}`,
        );
      }
    }
    // All checks passed, deduct
    for (const item of items) {
      await db.part.update({
        where: { id: item.partId },
        data: { quantity: { decrement: item.quantity } },
      });
    }
  }

  async exportPartsPdf(dto: ExportPartsDto, userId: string) {
    const vehicle = await this.prisma.vehicle.findFirst({
      where: { id: dto.vehicleId, userId },
      include: { user: { select: { name: true, email: true } } },
    });
    if (!vehicle) throw new NotFoundException('Vehicle not found');

    const buffer = await this.pdfService.generatePartsListPdf(
      vehicle,
      vehicle.user,
      dto.items,
      { includeLocation: dto.includeLocation },
    );

    const slug = `${vehicle.brand}_${vehicle.model}`
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .slice(0, 40);
    const date = new Date().toISOString().slice(0, 10);
    return {
      buffer,
      filename: `parts_${slug}_${date}.pdf`,
    };
  }

  async exportPartsXlsx(dto: ExportPartsDto, userId: string) {
    const vehicle = await this.verifyVehicle(dto.vehicleId, userId);

    const rows = dto.items.map((item, idx) => {
      const base: Record<string, string | number> = {
        '№': idx + 1,
        Название: item.name,
        Артикул: item.article || '',
        Количество: item.quantity,
      };
      if (dto.includeLocation) {
        base['Место хранения'] = item.location || '';
      }
      return base;
    });

    const worksheet = XLSX.utils.json_to_sheet(rows);
    worksheet['!cols'] = dto.includeLocation
      ? [{ wch: 5 }, { wch: 38 }, { wch: 22 }, { wch: 14 }, { wch: 24 }]
      : [{ wch: 5 }, { wch: 42 }, { wch: 24 }, { wch: 14 }];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Запчасти');
    const buffer = XLSX.write(workbook, {
      type: 'buffer',
      bookType: 'xlsx',
    }) as Buffer;

    const slug = `${vehicle.brand}_${vehicle.model}`
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .slice(0, 40);
    const date = new Date().toISOString().slice(0, 10);
    return {
      buffer,
      filename: `parts_${slug}_${date}.xlsx`,
    };
  }

  private async verifyVehicle(vehicleId: string, userId: string) {
    const vehicle = await this.prisma.vehicle.findFirst({
      where: { id: vehicleId, userId },
    });
    if (!vehicle) throw new NotFoundException('Vehicle not found');
    return vehicle;
  }

  private async findOneOwned(id: string, userId: string) {
    const part = await this.prisma.part.findFirst({
      where: { id, vehicle: { userId } },
    });
    if (!part) throw new NotFoundException('Part not found');
    return part;
  }
}
