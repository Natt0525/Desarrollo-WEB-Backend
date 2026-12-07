import { describe, expect, it, vi } from 'vitest';
import { DatabaseHealthController } from './database-health.controller.js';

describe('DatabaseHealthController', () => {
  it('reports the selected database and server version', async () => {
    const query = vi.fn().mockResolvedValue([
      { databaseName: 'bdtecnico', serverVersion: '10.4.32-MariaDB' },
    ]);
    const controller = new DatabaseHealthController({ query } as never);

    await expect(controller.checkDatabase()).resolves.toEqual({
      status: 'ok',
      database: 'bdtecnico',
      serverVersion: '10.4.32-MariaDB',
    });
    expect(query).toHaveBeenCalledOnce();
  });
});
