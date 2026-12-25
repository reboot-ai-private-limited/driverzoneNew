import mongoose from 'mongoose';
import { afterEach, describe, expect, it } from 'vitest';
import { MongoDriverPool } from '../src/modules/dispatch/infrastructure/mongoDriverPool.js';

/**
 * How old a driver's last position may be before a wave stops ringing them.
 *
 * The pool reads `mongoose.models['Driver']`, so a stand-in model captures the filter it sends to
 * Mongo without needing a database.
 */
describe('MongoDriverPool position age', () => {
  const NOW = new Date('2026-12-25T10:00:00Z');
  const realModel = mongoose.models['Driver'];

  afterEach(() => {
    if (realModel === undefined) delete mongoose.models['Driver'];
    else mongoose.models['Driver'] = realModel;
  });

  async function oldestAcceptedFix(): Promise<Date> {
    let filter: { lastLocationAt: { $gt: Date } } | undefined;
    mongoose.models['Driver'] = {
      aggregate: (stages: { $geoNear?: { query: typeof filter } }[]) => {
        filter = stages[0]?.$geoNear?.query;
        return Promise.resolve([]);
      },
    } as unknown as (typeof mongoose.models)[string];

    await new MongoDriverPool().findEligible({
      pickup: { lat: 26.7271, lng: 88.3953 },
      radiusMetres: 3000,
      excludeDriverIds: [],
      requireHillVerified: false,
      carCategory: null,
      vehicleType: null,
      maxNegativeBalancePaise: 500_000,
      now: NOW,
    } as Parameters<MongoDriverPool['findEligible']>[0]);

    if (filter === undefined) throw new Error('the pool never queried');
    return filter.lastLocationAt.$gt;
  }

  const minutesAgo = (n: number): Date => new Date(NOW.getTime() - n * 60_000);

  it('still rings a driver parked for 90 minutes, whose app sends nothing until they move', async () => {
    expect(minutesAgo(90) > (await oldestAcceptedFix())).toBe(true);
  });

  it('does not ring a driver silent for more than two hours', async () => {
    expect(minutesAgo(121) > (await oldestAcceptedFix())).toBe(false);
  });
});
