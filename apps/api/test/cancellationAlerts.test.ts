import { describe, expect, it } from 'vitest';
import {
  clean,
  variablesFor,
} from '../src/modules/bookings/infrastructure/cancellationAlerts.waagent.js';
import type { CancellationAlert } from '../src/modules/bookings/domain/cancellationAlerts.port.js';

const alert: CancellationAlert = {
  reference: 'DZ-1001',
  scheduledAt: new Date('2026-12-09T05:00:00.000Z'),
  pickupAddress: 'Siliguri Junction',
  dropAddress: 'Bagdogra Airport',
  customer: { name: 'Asha', phone: '+919000000002' },
  driver: { name: 'Ravi', phone: '+919000000001' },
};

describe('cancellation alert variables', () => {
  it('driver template: driver details first, then customer', () => {
    const v = variablesFor(alert, 'driver');
    expect(v['body.1']).toBe('DZ-1001');
    expect(v['body.2']).toMatch(/09 Dec 2026/);
    expect(v['body.3']).toBe('Siliguri Junction');
    expect(v['body.4']).toBe('Bagdogra Airport');
    expect(v['body.5']).toBe('Ravi');
    expect(v['body.6']).toBe('+919000000001');
    expect(v['body.7']).toBe('Asha');
    expect(v['body.8']).toBe('+919000000002');
  });

  it('customer template: customer details first, then driver', () => {
    const v = variablesFor(alert, 'customer');
    expect(v['body.5']).toBe('Asha');
    expect(v['body.6']).toBe('+919000000002');
    expect(v['body.7']).toBe('Ravi');
    expect(v['body.8']).toBe('+919000000001');
  });

  it('formats the time in IST', () => {
    // 05:00 UTC is 10:30 in India.
    expect(variablesFor(alert)['body.2']).toMatch(/10:30/);
  });

  it('never sends an empty variable when the driver was not assigned', () => {
    const v = variablesFor({ ...alert, driver: null }, 'driver');
    expect(v['body.5']).toBe('Not assigned yet');
    expect(v['body.6']).toBe('-');
    expect(variablesFor({ ...alert, driver: null }, 'customer')['body.7']).toBe('Not assigned yet');
    for (const value of Object.values(v)) expect(value).not.toBe('');
  });

  it('flattens newlines and falls back for blanks', () => {
    expect(clean('Line one\n\n  line   two')).toBe('Line one line two');
    expect(clean('   ')).toBe('-');
    expect(clean(null)).toBe('-');
  });

  it('truncates very long addresses', () => {
    expect(clean('x'.repeat(500)).length).toBeLessThanOrEqual(200);
  });
});
