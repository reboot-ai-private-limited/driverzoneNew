import { logger } from '../../../shared/logging/logger.js';
import type { CancellationAlert, CancellationAlertsPort } from '../domain/cancellationAlerts.port.js';

/**
 * INFRASTRUCTURE — the cancellation alerts, as waagent templates.
 *
 * Same gateway, key and sending number as the OTP and account messages. Both approved templates
 * (`customer_booking_cancelled`, `driver_booking_cancelled`) take eight positional body variables,
 * keyed `body.1`…`body.8` by `GET /v1/templates`. A key that does not match is accepted with a 200
 * and never delivered, so the mapping below is exactly the template's own numbering:
 *
 *   customer_booking_cancelled   1 booking id · 2 date & time · 3 pickup · 4 drop
 *                                5 CUSTOMER name · 6 CUSTOMER mobile · 7 driver name · 8 driver mobile
 *   driver_booking_cancelled     1 booking id · 2 date & time · 3 pickup · 4 drop
 *                                5 DRIVER name · 6 DRIVER mobile · 7 customer name · 8 customer mobile
 *
 * THE TWO TEMPLATES LIST THE PARTIES IN OPPOSITE ORDER (the customer one prints "Customer Details"
 * first, the driver one "Driver Details" first), so each needs its own mapping. Sending one order to
 * both put the driver's name under "Customer Details" on the customer-cancelled message.
 *
 * A template left unconfigured is skipped, so one alert can go live before the other.
 */

export interface CancellationTemplate {
  name: string;
  /** Exactly as approved — `en` and `en_US` are different templates. */
  languageCode: string;
}

export interface WaAgentCancellationAlertsConfig {
  apiUrl: string;
  apiKey: string;
  phoneNumberId: string;
  /** The office number the alerts go to, in E.164 with the plus. */
  recipient: string;
  customerCancelled: CancellationTemplate | undefined;
  driverCancelled: CancellationTemplate | undefined;
}

const NOT_ASSIGNED = 'Not assigned yet';
const MISSING = '-';
/** WhatsApp rejects empty variables and very long ones; addresses are the only unbounded field. */
const MAX_VARIABLE_LENGTH = 200;

/**
 * A template variable may not be empty and may not contain newlines, tabs or runs of spaces — Meta
 * refuses the message outright, which the gateway can report as a delivery failure much later.
 */
export function clean(value: string | null | undefined, fallback: string = MISSING): string {
  const flat = (value ?? '').replace(/\s+/g, ' ').trim();
  if (flat === '') return fallback;
  return flat.length > MAX_VARIABLE_LENGTH ? `${flat.slice(0, MAX_VARIABLE_LENGTH - 1)}…` : flat;
}

/** "09 Dec 2026, 10:30 am" in the zone the office works in, not the server's. */
export function formatWhen(at: Date): string {
  return at.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export type CancellationKind = 'customer' | 'driver';

export function variablesFor(
  alert: CancellationAlert,
  kind: CancellationKind = 'driver',
): Record<string, string> {
  const driverName = alert.driver === null ? NOT_ASSIGNED : clean(alert.driver.name);
  const driverPhone = alert.driver === null ? MISSING : clean(alert.driver.phone);
  const customerName = clean(alert.customer.name);
  const customerPhone = clean(alert.customer.phone);

  const parties =
    kind === 'customer'
      ? [customerName, customerPhone, driverName, driverPhone]
      : [driverName, driverPhone, customerName, customerPhone];

  return {
    'body.1': clean(alert.reference),
    'body.2': clean(formatWhen(alert.scheduledAt)),
    'body.3': clean(alert.pickupAddress),
    'body.4': clean(alert.dropAddress),
    'body.5': parties[0]!,
    'body.6': parties[1]!,
    'body.7': parties[2]!,
    'body.8': parties[3]!,
  };
}

export class WaAgentCancellationAlerts implements CancellationAlertsPort {
  constructor(
    private readonly config: WaAgentCancellationAlertsConfig,
    private readonly timeoutMs: number = 10_000,
  ) {}

  customerCancelled(alert: CancellationAlert): Promise<void> {
    return this.send('customer_cancelled', 'customer', this.config.customerCancelled, alert);
  }

  driverCancelled(alert: CancellationAlert): Promise<void> {
    return this.send('driver_cancelled', 'driver', this.config.driverCancelled, alert);
  }

  private async send(
    kind: string,
    order: CancellationKind,
    template: CancellationTemplate | undefined,
    alert: CancellationAlert,
  ): Promise<void> {
    if (template === undefined) return;

    const payload = {
      messaging_product: 'whatsapp',
      phone_number_id: this.config.phoneNumberId,
      to: this.config.recipient,
      type: 'template',
      template: {
        name: template.name,
        language: { code: template.languageCode },
        variables: variablesFor(alert, order),
      },
    };

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await fetch(this.config.apiUrl, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${this.config.apiKey}`,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      const raw: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        logger.warn(
          {
            kind,
            template: template.name,
            reference: alert.reference,
            status: response.status,
            gateway_response: raw,
          },
          'waagent rejected a cancellation alert',
        );
        return;
      }

      logger.info(
        { kind, template: template.name, reference: alert.reference },
        'cancellation alert sent over WhatsApp',
      );
    } catch (error) {
      logger.warn(
        { err: error, kind, template: template.name, reference: alert.reference },
        'cancellation alert not sent',
      );
    } finally {
      clearTimeout(timer);
    }
  }
}
