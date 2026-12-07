import { Controller, Get } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

type DatabaseInformation = {
  databaseName: string;
  serverVersion: string;
};

@Controller('health')
export class DatabaseHealthController {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  @Get('database')
  async checkDatabase() {
    const rows = await this.dataSource.query<DatabaseInformation[]>(
      'SELECT DATABASE() AS databaseName, VERSION() AS serverVersion',
    );
    const information = rows[0];

    return {
      status: 'ok',
      database: information?.databaseName ?? null,
      serverVersion: information?.serverVersion ?? null,
    };
  }
}
