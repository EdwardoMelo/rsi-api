import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { CreateFeedbackDto } from './dto/create-feedback.dto';
import { UpdateFeedbackDto } from './dto/update-feedback.dto';

const feedbackSelect = {
  id: true,
  name: true,
  company: true,
  description: true,
  image: true,
  sortOrder: true,
  createdAt: true,
  updatedAt: true,
} as const;

@Injectable()
export class FeedbacksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  findAll() {
    return this.prisma.feedback.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      select: feedbackSelect,
    });
  }

  async findOne(id: number) {
    const feedback = await this.prisma.feedback.findUnique({
      where: { id },
      select: feedbackSelect,
    });

    if (!feedback) {
      throw new NotFoundException('Depoimento não encontrado.');
    }

    return feedback;
  }

  create(dto: CreateFeedbackDto) {
    return this.prisma.feedback.create({
      data: {
        name: dto.name.trim(),
        company: dto.company?.trim() ?? '',
        description: dto.description.trim(),
        image: dto.image.trim(),
        sortOrder: dto.sortOrder ?? 0,
      },
      select: feedbackSelect,
    });
  }

  async update(id: number, dto: UpdateFeedbackDto) {
    await this.findOne(id);

    const previous =
      dto.image !== undefined
        ? await this.prisma.feedback.findUnique({
            where: { id },
            select: { image: true },
          })
        : null;

    const feedback = await this.prisma.feedback.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.company !== undefined ? { company: dto.company.trim() } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description.trim() }
          : {}),
        ...(dto.image !== undefined ? { image: dto.image.trim() } : {}),
        ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
      },
      select: feedbackSelect,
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
        // Best-effort cleanup
      }
    }

    return feedback;
  }

  async remove(id: number) {
    const feedback = await this.findOne(id);

    await this.prisma.feedback.delete({ where: { id } });

    if (feedback.image.includes('firebasestorage.googleapis.com')) {
      try {
        await this.storage.deleteFileByUrl(feedback.image);
      } catch {
        // Best-effort cleanup
      }
    }

    return { success: true };
  }
}
