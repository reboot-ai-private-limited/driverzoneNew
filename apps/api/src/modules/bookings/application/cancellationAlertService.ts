import { logger } from '../../../shared/logging/logger.js';
import type { IdentityPublicContract } from '../../identity/identity.public.js';
import type { Booking } from '../domain/booking.entity.js';
import type { CancellationAlert, CancellationAlertsPort } from '../domain/cancellationAlerts.port.js';

/**
 * APPLICATION — tells the office a trip was cancelled, with the names and numbers it needs.
 *
 * A booking carries ids, not people, so the customer and driver are resolved here through the
 * identity contract rather than by the use cases that cancel. THIS NEVER THROWS: it runs after the
 * cancellation has already committed, and nothing about an alert may make that look like a failure.
 * It is also not awaited by the callers' critical path beyond the lookup — the port swallows its own
 * gateway errors.
 */
export class CancellationAlertService {
  constructor(
    private readonly identity: Pick<IdentityPublicContract, 'customerContactsByIds' | 'driverCardsByIds'>,
    private readonly alerts: CancellationAlertsPort,
  ) {}

  async customerCancelled(booking: Booking): Promise<void> {
    await this.run('customer', booking, (alert) => this.alerts.customerCancelled(alert));
  }

  async driverCancelled(booking: Booking): Promise<void> {
    await this.run('driver', booking, (alert) => this.alerts.driverCancelled(alert));
  }

  private async run(
    kind: 'customer' | 'driver',
    booking: Booking,
    send: (alert: CancellationAlert) => Promise<void>,
  ): Promise<void> {
    try {
      const [customers, drivers] = await Promise.all([
        this.identity.customerContactsByIds([booking.customerId]),
        booking.driverId === null
          ? Promise.resolve(new Map())
          : this.identity.driverCardsByIds([booking.driverId]),
      ]);

      const customer = customers.get(booking.customerId);
      const driver = booking.driverId === null ? undefined : drivers.get(booking.driverId);

      await send({
        reference: booking.reference,
        scheduledAt: booking.scheduledAt,
        pickupAddress: booking.pickupAddress,
        dropAddress: booking.dropAddress,
        customer: { name: customer?.fullName ?? null, phone: customer?.phone ?? null },
        driver:
          booking.driverId === null
            ? null
            : { name: driver?.fullName ?? null, phone: driver?.phone ?? null },
      });
    } catch (error) {
      logger.warn(
        { err: error, bookingId: booking.id, kind },
        'could not send the cancellation alert',
      );
    }
  }
}
