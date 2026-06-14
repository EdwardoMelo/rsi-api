import { Module } from '@nestjs/common';
import { StorageModule } from '../storage/storage.module';
import { ClientsController } from './clients.controller';
import { ClientsService } from './clients.service';

@Module({
  imports: [StorageModule],
  controllers: [ClientsController],
  providers: [ClientsService],
})
export class ClientsModule {}
