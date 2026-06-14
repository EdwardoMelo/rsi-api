import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiKeyGuard } from '../common/guards/api-key.guard';
import { DeleteStorageDto } from './dto/delete-storage.dto';
import { StorageService } from './storage.service';

@Controller('storage')
@UseGuards(ApiKeyGuard)
export class StorageController {
  constructor(private readonly storageService: StorageService) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async upload(
    @UploadedFile() file: Express.Multer.File,
    @Body('path') path?: string,
  ) {
    if (!file) {
      throw new BadRequestException('file is required');
    }

    if (!path?.trim()) {
      throw new BadRequestException('path is required');
    }

    const url = await this.storageService.uploadFile(
      path.trim(),
      file.buffer,
      file.mimetype,
    );

    return { url };
  }

  @Delete()
  async delete(@Body() dto: DeleteStorageDto) {
    if (dto.url) {
      await this.storageService.deleteFileByUrl(dto.url);
    } else if (dto.path) {
      await this.storageService.deleteFileByPath(dto.path);
    } else {
      throw new BadRequestException('url or path is required');
    }

    return { success: true };
  }
}
