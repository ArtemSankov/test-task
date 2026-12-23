import { Injectable } from '@nestjs/common';
import type { MonthlyStats } from './entities/monthly-stats.entity.js';
import { StatsRepository } from './stats.repository.js';

@Injectable()
export class StatsService {
  constructor(private readonly stats: StatsRepository) {}

  getMonthlyStats(userId: number): Promise<MonthlyStats[]> {
    return this.stats.findMonthlyByUser(userId);
  }
}
