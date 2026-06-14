import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const apiKey = this.config.get<string>('apiKey', '');

    if (!apiKey) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const header = request.headers['x-api-key'];

    if (header !== apiKey) {
      throw new UnauthorizedException('Invalid API key');
    }

    return true;
  }
}
