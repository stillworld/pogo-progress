import { TestBed } from '@angular/core/testing';
import { StatsCalculatorService } from './stats-calculator.service';
import { ProfileStats } from '../models/profile-stats';

describe('StatsCalculatorService', () => {
  let service: StatsCalculatorService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(StatsCalculatorService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should return empty calculation result when stats or history is missing', () => {
    const res = service.calculate(null, null, null, null, null, false);
    expect(res.statDiffs).toBeNull();
    expect(res.dailyAverages).toBeNull();
    expect(res.diffDays).toBe(0);
  });

  it('should calculate stat diffs correctly between current and previous stats', () => {
    const currentStats: ProfileStats = {
      level: 40,
      distanceWalked: 100,
      distanceUnit: 'km',
      pokemonCaught: 500,
      pokestopsVisited: 200,
      totalXp: 1000000,
      stardust: 50000,
      username: 'Trainer',
    };
    const previousStats = {
      level: 39,
      distance_walked: 80,
      caught: 400,
      stop_visited: 150,
      total_xp: 800000,
      stardust: 40000,
      created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    };

    const res = service.calculate(currentStats, previousStats, null, null, new Date(), false);
    expect(res.statDiffs).toEqual({
      level: 1,
      distanceWalked: 20,
      pokemonCaught: 100,
      pokestopsVisited: 50,
      totalXp: 200000,
      stardust: 10000,
    });
    expect(res.diffDays).toBeGreaterThanOrEqual(1.9);
    expect(res.dailyAverages).not.toBeNull();
  });

  it('should handle stardust leading-1 artifact correction correctly', () => {
    const currentStats: ProfileStats = {
      level: null,
      distanceWalked: null,
      distanceUnit: null,
      pokemonCaught: null,
      pokestopsVisited: null,
      totalXp: null,
      stardust: 15343876,
      username: 'Trainer',
    };
    service.correctCurrentStardust(currentStats, 5343551);
    expect(currentStats.stardust).toBe(5343876);
  });
});
