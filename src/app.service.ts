import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AppService {
  constructor(private readonly config: ConfigService) {}

  getHealth() {
    return {
      status: 'ok',
      service: 'rsi-eng-api',
      environment: this.config.get<string>('nodeEnv'),
      timestamp: new Date().toISOString(),
    };
  }
}
