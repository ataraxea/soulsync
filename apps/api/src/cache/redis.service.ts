import {
  Injectable,
  Logger,
  OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);

  readonly client: Redis;

  constructor(config: ConfigService) {
    this.client = new Redis(
      config.getOrThrow<string>('REDIS_URL'),
      {
        lazyConnect: true,
        maxRetriesPerRequest: 1,
        connectTimeout: 5000,
        commandTimeout: 5000,
      },
    );

    this.client.on('error', () => {
      this.logger.warn('Redis connection error');
    });
  }

  onModuleDestroy(): void {
    this.client.disconnect();
  }
}