import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';

const clientSelect = {
  id: true,
  name: true,
  image: true,
  sortOrder: true,
  createdAt: true,
  updatedAt: true,
} as const;

@Injectable()
export class ClientsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  findAll() {
    return this.prisma.client.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      select: clientSelect,
    });
  }

  async findOne(id: number) {
    const client = await this.prisma.client.findUnique({
      where: { id },
      select: clientSelect,
    });

    if (!client) {
      throw new NotFoundException('Cliente não encontrado.');
    }

    return client;
  }

  create(dto: CreateClientDto) {
    return this.prisma.client.create({
      data: {
        name: dto.name.trim(),
        image: dto.image.trim(),
        sortOrder: dto.sortOrder ?? 0,
      },
      select: clientSelect,
    });
  }

  async update(id: number, dto: UpdateClientDto) {
    await this.findOne(id);

    const previous =
      dto.image !== undefined
        ? await this.prisma.client.findUnique({
            where: { id },
            select: { image: true },
          })
        : null;

    const client = await this.prisma.client.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.image !== undefined ? { image: dto.image.trim() } : {}),
        ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
      },
      select: clientSelect,
    });

    if (
      previous?.image &&
      dto.image &&
      previous.image !== dto.image &&
      previous.image.includes('firebasestorage.googleapis.com')
    ) {
      try {
        await this.storage.deleteFileByUrl(previous.image);
      } catch {
        // Old file cleanup is best-effort
      }
    }

    return client;
  }

  async remove(id: number) {
    const client = await this.findOne(id);

    await this.prisma.client.delete({ where: { id } });

    if (client.image.includes('firebasestorage.googleapis.com')) {
      try {
        await this.storage.deleteFileByUrl(client.image);
      } catch {
        // Best-effort cleanup
      }
    }

    return { success: true };
  }
}
