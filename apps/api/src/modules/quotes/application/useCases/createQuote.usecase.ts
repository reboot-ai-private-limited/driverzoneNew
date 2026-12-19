import type { Direction, UnavailableResult } from '@driverzone/contracts';
import { AppError } from '@/shared/errors/AppError.js';
import { logger } from '@/shared/logging/logger.js';
import type { LatLng } from '@driverzone/geo';
import type { SettingsReadContract } from '../../../settings/settings.public.js';
import { rupeesToPaise } from '../../../settings/settings.public.js';
import { type PackageLookupContract, driverAmountFor } from '../../../packages/packages.public.js';
import type { ZoneResolutionContract } from '../../../zones/zones.public.js';
import {
  computeIncityFare,
  computeOutstationFare,
  computeOutstationVariantFare,
  oneWayDrivingDays,
  roundTripDays,
  type FareConfig,
  type PickupZoneFare,
} from '../../../pricing/pricing.public.js';
import { QUOTE_TTL_MS, type Quote, type QuoteSource } from '../../domain/quote.entity.js';
import type { NewQuote, QuoteRepositoryPort } from '../../domain/quoteRepository.port.js';
import type { RoadDistancePort } from '../../domain/roadDistance.port.js';

export interface CreateQuoteInput {
  customerId: string;
  pickup: LatLng;
  drop: LatLng;
  /** Omitted means now. The SERVER decides, so a device with a wrong clock cannot book backwards. */
  scheduledAt?: Date | undefined;
  direction?: Direction | undefined;
  /**
   * When the customer comes back. OUTSTATION ROUND TRIPS ONLY — a price input, not a note.
   *
   * The band fare is a day rate, so the days between this and `scheduledAt` multiply it. Absent,
   * or the same IST day, prices exactly as every quote did before this field existed.
   */
  returnAt?: Date | undefined;
  /** Omitted (or `true`) keeps the INSURANCE line on; `false` prices the trip without it. */
  insurance?: boolean | undefined;
}

export interface QuotedTrip {
  available: true;
  quotes: Quote[];
  distanceKm: number | null;
  outstationHoursPerDay: number | null;
}

export type CreateQuoteResult = QuotedTrip | UnavailableResult;

/**
 * Prices a trip.
 *
 * The orchestration this module exists for: resolve both points to zones, measure the road, ask
 * `packages` which single product applies, and run the arithmetic in `pricing`. Each of those is
 * somebody else's decision — this use case is deliberately the only place that knows the order.
 *
 * "WE CANNOT SERVE THIS" IS NOT AN ERROR. An unserved pickup point, no package for a distance, no
 * road between the points — all return a 200 with `available: false` and a customer-safe message,
 * so they stay out of the error dashboards and the app can render a helpful screen instead of a
 * generic failure.
 */
export class CreateQuoteUseCase {
  constructor(
    private readonly zones: ZoneResolutionContract,
    private readonly packages: PackageLookupContract,
    private readonly settings: SettingsReadContract,
    private readonly distance: RoadDistancePort,
    private readonly repo: QuoteRepositoryPort,
  ) {}

  async execute(input: CreateQuoteInput): Promise<CreateQuoteResult> {
    const now = new Date();
    const scheduledAt = input.scheduledAt ?? now;

    // ── 1. The pickup point has to be somewhere we serve ────────────────────────────────────
    const from = await this.zones.resolveAt(input.pickup);
    if (from.pickup === null) {
      return {
        available: false,
        reason: 'ZONE_NO_PICKUP_COVERAGE',
        message: 'We do not pick up from this location yet.',
      };
    }

    // ── 2. What the destination is ──────────────────────────────────────────────────────────
    const to = await this.zones.resolveAt(input.drop);
    const toSameCityZone = from.city !== null && to.city !== null && from.city.id === to.city.id;

    // ── 3. Exactly one product — and the road distance, but only if it turns out to matter ──
    //
    // Road distance is a paid API call (docs/decision-log.md §road distance), and an in-city
    // trip never uses it: `packages` matches in-city on the city zone alone, in-city outranks
    // outstation unconditionally, and the quote row stores `distanceKm: null`. So try the
    // in-city match FIRST with a placeholder distance, and only reach for the router when that
    // does not land an in-city product.
    const tripBase = {
      ...(from.city === null ? {} : { fromCityZoneId: from.city.id }),
      toSameCityZone,
      toHillZone: to.hill !== null,
      ...(input.direction === undefined ? {} : { direction: input.direction }),
    };

    let distanceKm: number | null = null;
    let match: Awaited<ReturnType<PackageLookupContract['resolveForTrip']>> | null = null;

    if (from.city !== null && toSameCityZone) {
      const attempt = await this.packages.resolveForTrip({ ...tripBase, distanceKm: 0 });
      if (attempt.available && attempt.match.type === 'INCITY') match = attempt;
    }

    if (match === null) {
      distanceKm = await this.distance.roadDistanceKm(input.pickup, input.drop);
      if (distanceKm === null) {
        return {
          available: false,
          reason: 'ROUTE_NOT_FOUND',
          message: 'We could not find a driving route between these two points.',
        };
      }

      match = await this.packages.resolveForTrip({ ...tripBase, distanceKm });

      /*
       * A TRIP BETWEEN TWO POINTS IN ONE CITY THAT DID NOT PRICE AS IN-CITY.
       *
       * In-city outranks outstation unconditionally, so reaching here with `toSameCityZone` true
       * is never the ladder disagreeing — it is that the city has no in-city package with an
       * active variant, and a customer is being quoted a long-distance band for a trip across
       * town. That is a configuration fault, and it was completely silent.
       *
       * THE SECOND LOOKUP IS ONLY ON THE FAULT. The hot path keeps the plain `resolveForTrip`
       * above; `explainForTrip` re-runs the identical ladder purely to find out WHICH of the two
       * in-city failures happened, which is the one thing the log has to say to be actionable.
       * That costs a query on a path that should never be taken and nothing at all on the one
       * every quote uses.
       *
       * WARN, not an error, and the quote still goes out: a band fare is a real price, and
       * refusing to sell the trip would be worse for the customer than selling them the wrong
       * product. Somebody has to notice, which is what this is for.
       */
      if (toSameCityZone && match.available && match.match.type === 'OUTSTATION') {
        const { trace } = await this.packages.explainForTrip({ ...tripBase, distanceKm });
        logger.warn(
          {
            cityZoneId: trace.cityZoneId,
            cityName: from.city?.name ?? null,
            reason: trace.incityRejected,
            incityCandidates: trace.incityCandidates,
            distanceKm,
          },
          'a trip within one city priced as outstation — no sellable incity package for that city',
        );
      }
    }

    if (!match.available) {
      return { available: false, reason: match.code, message: match.message };
    }

    // ── 5. The arithmetic ───────────────────────────────────────────────────────────────────
    const snapshot = await this.settings.snapshot();
    const config: FareConfig = {
      earlyMorningWindow: snapshot['pricing.early_morning_window'],
      earlyMorningChargePaise: rupeesToPaise(snapshot['pricing.early_morning_charge']),
      lateNightWindow: snapshot['pricing.late_night_window'],
      lateNightChargePaise: rupeesToPaise(snapshot['pricing.late_night_charge']),
      // `false` prices the trip with no INSURANCE line at all — `computeFare` already treats 0
      // as "no line", the same convention every other optional charge here uses.
      insuranceChargePaise:
        input.insurance === false ? 0 : rupeesToPaise(snapshot['pricing.insurance_charge']),
      taxBps: snapshot['pricing.tax_bps'],
    };

    const pickupZone: PickupZoneFare = {
      name: from.pickup.name,
      chargeType: from.pickup.pickupChargeType ?? 'FREE',
      chargePaise: from.pickup.pickupChargePaise,
      defaultChargePaise: rupeesToPaise(snapshot['pickup.default_charge']),
    };

    const expiresAt = new Date(now.getTime() + QUOTE_TTL_MS);

    const baseSource = {
      pickupZoneId: from.pickup.id,
      pickupZoneName: from.pickup.name,
      cityZoneId: from.city?.id ?? null,
      cityName: from.city?.name ?? null,
    };

    const common = {
      customerId: input.customerId,
      pickup: { lat: input.pickup.lat, lng: input.pickup.lng },
      drop: { lat: input.drop.lat, lng: input.drop.lng },
      scheduledAt,
      expiresAt,
    };

    if (match.match.type === 'INCITY') {
      const { package: pkg, variants } = match.match;

      /*
       * ONE ROW PER VARIANT. The customer picks a duration from the fare card, so every duration
       * on offer needs its own quote id — the alternative, one quote plus a variant id at booking
       * time, would let the client choose a variant the price was not computed for.
       */
      const quotes = variants.map((variant): NewQuote => {
        const source: QuoteSource = {
          ...baseSource,
          packageId: pkg.id,
          packageName: pkg.name,
          variantId: variant.id,
          variantLabel: variant.label,
          terrain: null,
        };

        return {
          ...common,
          serviceType: 'INCITY',
          direction: null,
          // An in-city trip has no return leg and no day rate. Nothing to record.
          returnAt: null,
          distanceKm: null,
          includedMinutes: variant.includedMinutes,
          source,
          fare: computeIncityFare(
            {
              variantLabel: variant.label,
              baseFarePaise: variant.baseFarePaise,
              driverAmountPaise: variant.driverAmountPaise,
              pickupZone,
              scheduledAt,
            },
            config,
          ),
        };
      });

      return {
        available: true,
        quotes: await this.repo.createMany(quotes),
        distanceKm: null,
        outstationHoursPerDay: null,
      };
    }

    // An OUTSTATION match can only have come from the second `resolveForTrip` above, which runs
    // only after `distanceKm` was measured to a number — so it is never null here.
    const { package: pkg, farePaise, direction } = match.match;

    /*
     * HOW MANY DAYS THE BAND FARE IS BEING CHARGED FOR.
     *
     * A ROUND_TRIP spans the larger of the calendar days between `scheduledAt` and `returnAt` and
     * the hours out divided into `outstation.hours_per_day` days — so a 12-hour same-day return is
     * two days, not one, when a day is sold on ten hours.
     * A ONE_WAY trip scales forward days by the route's travel duration in 10-hour increments,
     * and adds extra days for driver return travel when the drive is long (or exceeds 8h on day 1).
     */
    let days = 1;
    let extraDays = 0;

    if (direction === 'ROUND_TRIP' && input.returnAt !== undefined) {
      days = roundTripDays(scheduledAt, input.returnAt, snapshot['outstation.hours_per_day']);
    } else if (direction === 'ONE_WAY') {
      const minutes = await this.distance.travelDurationMinutes(input.pickup, input.drop);
      if (minutes !== null) {
        const hoursPerDay = snapshot['outstation.hours_per_day'];
        ({ forwardDays: days, extraDays } = oneWayDrivingDays(minutes / 60, hoursPerDay));
      }
      // `minutes === null` (route measured for distance but not for duration) leaves days at 1,
      // extraDays at 0 — today's single-day price, rather than failing a quote whose distance was
      // already measured successfully.
    }

    /*
     * REFUSED, NOT CLAMPED. Clamping to the cap would charge for fifteen days and still send the
     * driver away for thirty — the same error, pointed at the driver instead of the customer. A
     * trip longer than this is a conversation with ops, and the message says so.
     */
    const maxDays = snapshot['outstation.max_trip_days'];
    if (days > maxDays) {
      throw AppError.badRequest(
        `We can only book an outstation trip up to ${String(maxDays)} days. Please contact support for a longer journey.`,
      );
    }
    const source: QuoteSource = {
      ...baseSource,
      packageId: pkg.id,
      packageName: pkg.name,
      variantId: null,
      variantLabel: null,
      terrain: pkg.terrain,
    };

    const quote: NewQuote = {
      ...common,
      serviceType: 'OUTSTATION',
      direction,
      /*
       * Only when it actually priced something. A `returnAt` that arrived on a ONE_WAY was ignored
       * by the arithmetic above, and storing it would leave a record implying a return leg that
       * was never quoted or paid for.
       */
      returnAt: direction === 'ROUND_TRIP' ? (input.returnAt ?? null) : null,
      distanceKm,
      includedMinutes: null,
      source,
      fare: computeOutstationFare(
        {
          packageName: pkg.name,
          terrain: pkg.terrain,
          direction,
          farePaise,
          days,
          extraDays,
          driverAmountPaise: driverAmountFor(pkg, direction) ?? 0,
          pickupZone,
          scheduledAt,
        },
        config,
      ),
    };

    const variantQuotes: NewQuote[] = (match.match.variants ?? []).map((variant): NewQuote => {
      const variantSource: QuoteSource = {
        ...baseSource,
        packageId: pkg.id,
        packageName: pkg.name,
        variantId: variant.id,
        variantLabel: variant.label,
        terrain: pkg.terrain,
      };

      return {
        ...common,
        serviceType: 'OUTSTATION',
        direction: null,
        returnAt: null,
        distanceKm,
        includedMinutes: variant.includedMinutes,
        source: variantSource,
        fare: computeOutstationVariantFare(
          {
            variantLabel: variant.label,
            baseFarePaise: variant.baseFarePaise,
            driverAmountPaise: variant.driverAmountPaise,
            pickupZone,
            scheduledAt,
          },
          config,
        ),
      };
    });

    return {
      available: true,
      quotes: await this.repo.createMany([quote, ...variantQuotes]),
      distanceKm,
      // Display-only policy text. Carried on the response so the fare card can state it; nothing
      // in the arithmetic above reads it.
      outstationHoursPerDay: snapshot['outstation.hours_per_day'],
    };
  }
}
