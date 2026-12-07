import { Test } from '@nestjs/testing';
import { ServiceUnavailableException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../database/prisma.service.js';
import { HealthController } from './health.controller.js';

describe('HealthController', () => {
  let controller: HealthController;
  const queryRaw = vi.fn();

  beforeEach(async () => {
    queryRaw.mockReset();

    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: PrismaService,
          useValue: {
            $queryRaw: queryRaw,
          },
        },
      ],
    }).compile();

    controller = moduleRef.get(HealthController);
  });

  it('returns healthy status when database is available', async () => {
    queryRaw.mockResolvedValue([{ result: 1 }]);

    const result = await controller.check();

    expect(result.status).toBe('ok');
    expect(result.database).toBe('up');
    expect(queryRaw).toHaveBeenCalledOnce();
  });

  it('returns service unavailable when database is down', async () => {
    queryRaw.mockRejectedValue(new Error('Connection failed'));

    await expect(controller.check()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});
