import { Injectable, NgZone, ChangeDetectorRef } from '@angular/core';
import { ProfileStats } from '../models/profile-stats';

export interface StatDiffs {
  level: number;
  distanceWalked: number;
  pokemonCaught: number;
  pokestopsVisited: number;
  totalXp: number;
  stardust?: number;
}

export interface DailyAverages {
  level: number;
  distanceWalked: number;
  pokemonCaught: number;
  pokestopsVisited: number;
  totalXp: number;
  stardust?: number;
}

export interface CalculationResult {
  statDiffs: StatDiffs | null;
  dailyAverages: DailyAverages | null;
  diffDays: number;
}

@Injectable({
  providedIn: 'root',
})
export class StatsCalculatorService {

  getPrevStardustVal(
    previousStats: any,
    userHistory: any[] | null,
    currentStatId: number | null,
    currentStardust: number | null | undefined
  ): number | null {
    let rawVal: number | null = null;

    if (previousStats) {
      if (previousStats.stardust != null) rawVal = Number(previousStats.stardust);
      else if (previousStats.previousStardust != null) rawVal = Number(previousStats.previousStardust);
    }

    if (rawVal === null && userHistory && userHistory.length > 0) {
      const pastRows = userHistory.filter((r: any) => r.id !== currentStatId);
      const rowWithStardust = pastRows.find((r: any) => r.stardust != null);
      if (rowWithStardust) rawVal = Number(rowWithStardust.stardust);
    }

    // Safe correction for leading-1 artifact on previous stardust:
    // If previous stardust is in [10M, 20M) and the current stardust is smaller,
    // or the uncorrected difference represents an impossible large drop but
    // the corrected difference is small/reasonable, strip the leading 1.
    if (rawVal != null && rawVal >= 10_000_000 && rawVal < 20_000_000 && currentStardust != null) {
      const uncorrectedDiff = currentStardust - rawVal;
      const correctedPrev = rawVal - 10_000_000;
      const correctedDiff = currentStardust - correctedPrev;
      if (uncorrectedDiff < -1_000_000 && correctedDiff >= -1_000_000 && correctedDiff <= 1_000_000) {
        rawVal = correctedPrev;
      }
    }

    return rawVal;
  }

  correctCurrentStardust(stats: ProfileStats, prevStardust: number | null): void {
    if (
      stats.stardust != null &&
      stats.stardust >= 10_000_000 &&
      prevStardust != null &&
      prevStardust < 10_000_000
    ) {
      const correctedDust = stats.stardust - 10_000_000;
      const diffWithCorrection = correctedDust - prevStardust;
      const originalDiff = stats.stardust - prevStardust;
      if (originalDiff >= 9_000_000 && diffWithCorrection >= -1_000_000 && diffWithCorrection <= 1_000_000) {
        stats.stardust = correctedDust;
      }
    }
  }

  calculate(
    stats: ProfileStats | null,
    previousStats: any,
    userHistory: any[] | null,
    currentStatId: number | null,
    screenshotDate: Date | null,
    isStardustOnlyUpload: boolean
  ): CalculationResult {
    const hasPastHistory = !!previousStats || (userHistory && userHistory.length > 0);
    if (!stats || !hasPastHistory) {
      return { statDiffs: null, dailyAverages: null, diffDays: 0 };
    }

    const prevStardust = this.getPrevStardustVal(previousStats, userHistory, currentStatId, stats.stardust);
    this.correctCurrentStardust(stats, prevStardust);

    const now = screenshotDate ? screenshotDate.getTime() : Date.now();
    const prevCreatedAt = previousStats?.created_at || (userHistory && userHistory.length > 0 ? userHistory.find((r: any) => r.id !== currentStatId)?.created_at : null);
    const prevDate = prevCreatedAt ? new Date(prevCreatedAt).getTime() : now;
    const diffDays = Math.max((now - prevDate) / (1000 * 60 * 60 * 24), 0);

    // Stardust-only uploads
    if (isStardustOnlyUpload) {
      if (stats.stardust != null && prevStardust != null) {
        const stardustDiff = stats.stardust - prevStardust;
        if (stardustDiff !== 0) {
          const statDiffs: StatDiffs = { level: 0, distanceWalked: 0, pokemonCaught: 0, pokestopsVisited: 0, totalXp: 0, stardust: stardustDiff };
          const dailyAverages: DailyAverages | null = diffDays >= 1
            ? { level: 0, distanceWalked: 0, pokemonCaught: 0, pokestopsVisited: 0, totalXp: 0, stardust: stardustDiff / diffDays }
            : null;
          return { statDiffs, dailyAverages, diffDays };
        }
      }
      return { statDiffs: null, dailyAverages: null, diffDays: 0 };
    }

    const getPrevValue = (dbField: string): number => {
      if (previousStats && previousStats[dbField] != null) {
        return Number(previousStats[dbField]) || 0;
      }
      if (userHistory && userHistory.length > 0) {
        const pastRows = userHistory.filter((r: any) => r.id !== currentStatId);
        const row = pastRows.find((r: any) => r[dbField] != null);
        if (row) return Number(row[dbField]) || 0;
      }
      return 0;
    };

    const diffs: StatDiffs = {
      level: (stats.level || 0) - getPrevValue('level'),
      distanceWalked: (stats.distanceWalked || 0) - getPrevValue('distance_walked'),
      pokemonCaught: (stats.pokemonCaught || 0) - getPrevValue('caught'),
      pokestopsVisited: (stats.pokestopsVisited || 0) - getPrevValue('stop_visited'),
      totalXp: (stats.totalXp || 0) - getPrevValue('total_xp'),
    };

    if (stats.stardust !== null && stats.stardust !== undefined && prevStardust !== null) {
      diffs.stardust = (stats.stardust || 0) - prevStardust;
    }

    const hasChange =
      diffs.level !== 0 ||
      diffs.distanceWalked !== 0 ||
      diffs.pokemonCaught !== 0 ||
      diffs.pokestopsVisited !== 0 ||
      diffs.totalXp !== 0 ||
      (diffs.stardust !== undefined && diffs.stardust !== 0);

    if (!hasChange) {
      return { statDiffs: null, dailyAverages: null, diffDays: 0 };
    }

    const dailyAverages: DailyAverages | null = diffDays >= 1
      ? {
          level: diffs.level / diffDays,
          distanceWalked: diffs.distanceWalked / diffDays,
          pokemonCaught: diffs.pokemonCaught / diffDays,
          pokestopsVisited: diffs.pokestopsVisited / diffDays,
          totalXp: diffs.totalXp / diffDays,
          stardust: diffs.stardust !== undefined ? diffs.stardust / diffDays : undefined,
        }
      : null;

    return { statDiffs: diffs, dailyAverages, diffDays };
  }

  animateStats(
    stats: ProfileStats,
    displayStats: ProfileStats,
    previousStats: any,
    userHistory: any[] | null,
    currentStatId: number | null,
    ngZone: NgZone,
    cdr: ChangeDetectorRef,
    onComplete?: () => void
  ): void {
    const getPrevNum = (field: string): number => {
      if (previousStats && previousStats[field] != null) {
        return Number(previousStats[field]) || 0;
      }
      if (userHistory && userHistory.length > 0) {
        const pastRows = userHistory.filter((r: any) => r.id !== currentStatId);
        const row = pastRows.find((r: any) => r[field] != null);
        if (row) return Number(row[field]) || 0;
      }
      return 0;
    };

    let startStardust = getPrevNum('stardust');
    if (startStardust === 0 && previousStats?.previousStardust != null) {
      startStardust = Number(previousStats.previousStardust) || 0;
    }

    if (startStardust >= 10_000_000 && startStardust < 20_000_000 && stats.stardust != null) {
      const targetStardust = Number(stats.stardust) || 0;
      const uncorrectedDiff = targetStardust - startStardust;
      const correctedStart = startStardust - 10_000_000;
      const correctedDiff = targetStardust - correctedStart;
      if (uncorrectedDiff < -1_000_000 && correctedDiff >= -1_000_000 && correctedDiff <= 1_000_000) {
        startStardust = correctedStart;
      }
    }

    const startObj = {
      level: getPrevNum('level'),
      distanceWalked: getPrevNum('distance_walked'),
      pokemonCaught: getPrevNum('caught'),
      pokestopsVisited: getPrevNum('stop_visited'),
      totalXp: getPrevNum('total_xp'),
      stardust: startStardust,
    };

    const targetObj = {
      level: Number(stats.level) || 0,
      distanceWalked: Number(stats.distanceWalked) || 0,
      pokemonCaught: Number(stats.pokemonCaught) || 0,
      pokestopsVisited: Number(stats.pokestopsVisited) || 0,
      totalXp: Number(stats.totalXp) || 0,
      stardust: Number(stats.stardust) || 0,
    };

    if (stats.level !== null) displayStats.level = startObj.level;
    if (stats.distanceWalked !== null) displayStats.distanceWalked = startObj.distanceWalked;
    if (stats.pokemonCaught !== null) displayStats.pokemonCaught = startObj.pokemonCaught;
    if (stats.pokestopsVisited !== null) displayStats.pokestopsVisited = startObj.pokestopsVisited;
    if (stats.totalXp !== null) displayStats.totalXp = startObj.totalXp;
    if (stats.stardust !== null) displayStats.stardust = startObj.stardust;

    const duration = 1500;
    const startTime = performance.now();
    const easeOutQuad = (x: number): number => 1 - (1 - x) * (1 - x);

    ngZone.runOutsideAngular(() => {
      const animate = (currentTime: number) => {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const easedProgress = easeOutQuad(progress);

        if (displayStats) {
          if (stats.level !== null) displayStats.level = Math.round(startObj.level + (targetObj.level - startObj.level) * easedProgress);
          if (stats.distanceWalked !== null) displayStats.distanceWalked = startObj.distanceWalked + (targetObj.distanceWalked - startObj.distanceWalked) * easedProgress;
          if (stats.pokemonCaught !== null) displayStats.pokemonCaught = Math.round(startObj.pokemonCaught + (targetObj.pokemonCaught - startObj.pokemonCaught) * easedProgress);
          if (stats.pokestopsVisited !== null) displayStats.pokestopsVisited = Math.round(startObj.pokestopsVisited + (targetObj.pokestopsVisited - startObj.pokestopsVisited) * easedProgress);
          if (stats.totalXp !== null) displayStats.totalXp = Math.round(startObj.totalXp + (targetObj.totalXp - startObj.totalXp) * easedProgress);
          if (stats.stardust !== null) displayStats.stardust = Math.round(startObj.stardust + (targetObj.stardust - startObj.stardust) * easedProgress);

          cdr.detectChanges();
        }

        if (progress < 1) {
          requestAnimationFrame(animate);
        } else {
          ngZone.run(() => {
            if (displayStats && stats) {
              if (stats.level !== null) displayStats.level = targetObj.level;
              if (stats.distanceWalked !== null) displayStats.distanceWalked = targetObj.distanceWalked;
              if (stats.pokemonCaught !== null) displayStats.pokemonCaught = targetObj.pokemonCaught;
              if (stats.pokestopsVisited !== null) displayStats.pokestopsVisited = targetObj.pokestopsVisited;
              if (stats.totalXp !== null) displayStats.totalXp = targetObj.totalXp;
              if (stats.stardust !== null) displayStats.stardust = targetObj.stardust;
            }
            cdr.detectChanges();
            if (onComplete) onComplete();
          });
        }
      };

      requestAnimationFrame(animate);
    });
  }
}
