/**
 * PORT — the WhatsApp alert the office receives when a trip is cancelled by a customer or a driver.
 *
 * **NEVER REJECTS.** A cancellation has already happened by the time this runs; a gateway outage
 * must not turn it into an error for the person who cancelled. Adapters swallow and log.
 *
 * The alert is addressed to the OFFICE, not to the customer or driver — the approved templates read
 * "Please review the cancellation and update the booking status accordingly". The two parties are
 * told through the push notifications the use cases already send.
 */
export interface CancellationAlert {
  reference: string;
  /** When the trip was due to start. */
  scheduledAt: Date;
  pickupAddress: string;
  dropAddress: string;
  customer: { name: string | null; phone: string | null };
  /** Null when the customer cancelled before any driver was assigned. */
  driver: { name: string | null; phone: string | null } | null;
}

export interface CancellationAlertsPort {
  customerCancelled(alert: CancellationAlert): Promise<void>;
  driverCancelled(alert: CancellationAlert): Promise<void>;
}
