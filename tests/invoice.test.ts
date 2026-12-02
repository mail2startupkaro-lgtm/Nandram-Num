import { describe, expect, it } from 'vitest';
import { buildInvoiceHtml, renderInvoicePdf } from '@/lib/billing/invoice';
import type { Payment } from '@/lib/db/schema';
import type { SellerSettings } from '@/lib/admin/settings';
import { DEFAULT_BRANDING } from '@/lib/pdf/themes';

const basePayment: Payment = {
  id: 'pay-row-1',
  userId: 'user-1',
  planCode: 'SVC_SIGNATURE',
  profileId: null,
  currency: 'INR',
  listPricePaise: 247_500,
  discountPaise: 200_000,
  couponCode: 'FESTIVE',
  taxablePaise: 40_254,
  cgstPaise: 3_623,
  sgstPaise: 3_623,
  igstPaise: 0,
  amountPaise: 47_500,
  billingName: 'Sharda Dhruw',
  billingState: 'Chhattisgarh',
  gstin: null,
  status: 'paid',
  gatewayOrderId: 'order_test_001',
  gatewayPaymentId: 'cf_pay_001',
  invoiceNumber: 'INV/2026-27/00005',
  paidAt: new Date('2026-11-29T08:15:00Z'),
  createdAt: new Date('2026-11-29T08:14:00Z'),
};

const seller: SellerSettings = {
  legalName: 'Acharya Nandram Numerology',
  gstin: '08ABCDE1234F1Z5',
  address: 'Jaipur, Rajasthan 302001',
  state: 'Rajasthan',
  stateCode: '08',
  sac: '999799',
  email: 'support@mynumerologist.com',
  phone: '+91 98765 43210',
  invoicePrefix: 'INV',
};

const buyer = { name: 'Sharda Dhruw', email: 'sharda@example.com', phone: '+919876543210' };

describe('invoice design, CTA and Other Services', () => {
  it('renders Tax Invoice with GST breakdown, CTA, and 6 Other Services excluding the purchased one', () => {
    const html = buildInvoiceHtml(basePayment, buyer, 'Signature Analysis & Correction', seller, DEFAULT_BRANDING);
    expect(html).toContain('Tax Invoice');
    expect(html).toContain('INV/2026-27/00005');
    expect(html).toContain('CGST (9%)');
    expect(html).toContain('SGST (9%)');
    expect(html).toContain('Continue Your Numerology Journey');
    expect(html).toContain('Other Services You May Like');
    expect(html).toContain('Book Next Service');
    expect(html).toContain('Sankalp 365 (Annual Suite)');
    expect(html).toContain('Sankalp 365 · Annual Suite');
    expect(html).toContain('Complete Life Report by Acharya Nandram');
    expect(html).not.toContain('<h4>Signature Analysis &amp; Correction</h4>');
  });

  it('keeps USD invoices completely free of rupee symbols while showing USD service pricing', () => {
    const usdPay: Payment = {
      ...basePayment,
      planCode: 'SINGLE',
      currency: 'USD',
      amountPaise: 1_900,
      taxablePaise: 1_900,
      cgstPaise: 0,
      sgstPaise: 0,
      igstPaise: 0,
      discountPaise: 0,
      couponCode: null,
      billingState: 'Outside India',
    };
    const html = buildInvoiceHtml(usdPay, buyer, 'Single Report', seller, DEFAULT_BRANDING);
    expect(html).toContain('$19');
    expect(html).not.toContain('₹');
    expect(html).toContain('Book Next Service');
  });

  it('renders the full redesigned invoice PDF onto a single A4 page', async () => {
    const out = await renderInvoicePdf(basePayment, buyer, 'Signature Analysis & Correction', seller);
    expect(out.pageCount).toBe(1);
    expect(out.pdf.length).toBeGreaterThan(5000);
  }, 60_000);
});
