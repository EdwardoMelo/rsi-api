import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { CreateProjectImageDto } from './dto/create-project-image.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { UpdateProjectImageDto } from './dto/update-project-image.dto';

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  private async deleteFirebaseUrlIfNeeded(url: string) {
    if (url.includes('firebasestorage.googleapis.com')) {
      try {
        await this.storage.deleteFileByUrl(url);
      } catch {
        // Best-effort cleanup
      }
    }
  }

  findAll() {
    return this.prisma.project.findMany({
      orderBy: { conclusionDate: 'desc' },
      select: {
        id: true,
        name: true,
        description: true,
        image: true,
        conclusionDate: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async findOne(id: number) {
    const project = await this.prisma.project.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        description: true,
        image: true,
        conclusionDate: true,
        createdAt: true,
        updatedAt: true,
        images: {
          orderBy: { sortOrder: 'asc' },
          select: { id: true, url: true, sortOrder: true },
        },
        videos: {
          orderBy: { sortOrder: 'asc' },
          select: { id: true, url: true, sortOrder: true },
        },
      },
    });

    if (!project) {
      throw new NotFoundException('Projeto não encontrado.');
    }

    return project;
  }

  create(dto: CreateProjectDto) {
    return this.prisma.project.create({
      data: {
        name: dto.name.trim(),
        description: dto.description.trim(),
        image: dto.image.trim(),
        conclusionDate: new Date(dto.conclusionDate),
      },
      select: {
        id: true,
        name: true,
        description: true,
        image: true,
        conclusionDate: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async update(id: number, dto: UpdateProjectDto) {
    await this.findOne(id);

    const previous =
      dto.image !== undefined
        ? await this.prisma.project.findUnique({
            where: { id },
            select: { image: true },
          })
        : null;

    const project = await this.prisma.project.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description.trim() }
          : {}),
        ...(dto.image !== undefined ? { image: dto.image.trim() } : {}),
        ...(dto.conclusionDate !== undefined
          ? { conclusionDate: new Date(dto.conclusionDate) }
          : {}),
      },
      select: {
        id: true,
        name: true,
        description: true,
        image: true,
        conclusionDate: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (
      previous?.image &&
      dto.image &&
      previous.image !== dto.image &&
      previous.image.includes('firebasestorage.googleapis.com')
    ) {
      await this.deleteFirebaseUrlIfNeeded(previous.image);
    }

    return project;
  }

  async addImage(projectId: number, dto: CreateProjectImageDto) {
    await this.findOne(projectId);

    const maxOrder = await this.prisma.projectImage.aggregate({
      where: { projectId },
      _max: { sortOrder: true },
    });

    const nextSortOrder = (maxOrder._max.sortOrder ?? -1) + 1;

    return this.prisma.projectImage.create({
      data: {
        projectId,
        url: dto.url.trim(),
        sortOrder: dto.sortOrder ?? nextSortOrder,
      },
      select: { id: true, url: true, sortOrder: true },
    });
  }

  async updateImage(
    projectId: number,
    imageId: number,
    dto: UpdateProjectImageDto,
  ) {
    const existing = await this.prisma.projectImage.findFirst({
      where: { id: imageId, projectId },
    });

    if (!existing) {
      throw new NotFoundException('Imagem do projeto não encontrada.');
    }

    const previousUrl =
      dto.url !== undefined && dto.url !== existing.url ? existing.url : null;

    const image = await this.prisma.projectImage.update({
      where: { id: imageId },
      data: {
        ...(dto.url !== undefined ? { url: dto.url.trim() } : {}),
        ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
      },
      select: { id: true, url: true, sortOrder: true },
    });

    if (previousUrl) {
      await this.deleteFirebaseUrlIfNeeded(previousUrl);
    }

    return image;
  }

  async removeImage(projectId: number, imageId: number) {
    const image = await this.prisma.projectImage.findFirst({
      where: { id: imageId, projectId },
    });

    if (!image) {
      throw new NotFoundException('Imagem do projeto não encontrada.');
    }

    await this.prisma.projectImage.delete({ where: { id: imageId } });
    await this.deleteFirebaseUrlIfNeeded(image.url);

    return { success: true };
  }

  async remove(id: number) {
    const project = await this.findOne(id);

    await this.prisma.project.delete({ where: { id } });

    await this.deleteFirebaseUrlIfNeeded(project.image);

    for (const image of project.images) {
      await this.deleteFirebaseUrlIfNeeded(image.url);
    }

    for (const video of project.videos) {
      await this.deleteFirebaseUrlIfNeeded(video.url);
    }

    return { success: true };
  }
}
