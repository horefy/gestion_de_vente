'use client';

import React from 'react';
import { t } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { FileDown } from 'lucide-react';

// ============================================
// TYPES
// ============================================
export interface InvoiceItem {
  name: string;
  variantName?: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface InvoiceData {
  orderNumber: string;
  date: string;
  customerName: string;
  items: InvoiceItem[];
  subtotal: number;
  shippingCost: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  paymentMethod: string;
  shippingAddress?: string;
}

interface InvoiceDownloadProps {
  order: InvoiceData;
  language: 'fr' | 'en';
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  className?: string;
}

// ============================================
// CURRENCY FORMATTER
// ============================================
function formatInvoiceCurrency(amount: number, lang: 'fr' | 'en'): string {
  const formatted = new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
  return lang === 'fr' ? `${formatted} Ar` : `${formatted} MGA`;
}

// ============================================
// COMPONENT
// ============================================
export default function InvoiceDownload({
  order,
  language,
  variant = 'outline',
  size = 'sm',
  className = '',
}: InvoiceDownloadProps) {
  const handleDownloadInvoice = () => {
    const lang = language;

    const formatPrice = (amount: number) => formatInvoiceCurrency(amount, lang);

    // Parse shipping address
    let addressObj: Record<string, string> = {};
    try {
      addressObj = JSON.parse(order.shippingAddress || '{}');
    } catch {
      addressObj = { street: order.shippingAddress || '' };
    }

    const addressLines = addressObj.street
      ? [
          addressObj.street,
          [addressObj.city, addressObj.state, addressObj.zipCode].filter(Boolean).join(', '),
          addressObj.country,
          addressObj.phone ? `📞 ${addressObj.phone}` : '',
        ].filter(Boolean)
      : [order.shippingAddress || ''];

    // Build the HTML invoice content for the print window
    const invoiceHTML = `
<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${t('invoice.title', lang)} - ${order.orderNumber}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      color: #1a1a1a;
      background: #fff;
      padding: 40px;
      max-width: 800px;
      margin: 0 auto;
    }
    .invoice-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 32px;
      padding-bottom: 20px;
      border-bottom: 2px solid #10b981;
    }
    .brand h1 {
      font-size: 28px;
      font-weight: 800;
      margin-bottom: 4px;
    }
    .brand h1 .green { color: #10b981; }
    .brand h1 .dark { color: #1a1a1a; }
    .brand p {
      font-size: 12px;
      color: #666;
      margin-top: 2px;
    }
    .invoice-badge {
      text-align: right;
    }
    .invoice-badge .label {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 1.5px;
      color: #888;
      margin-bottom: 4px;
    }
    .invoice-badge .number {
      font-size: 16px;
      font-weight: 700;
      color: #10b981;
      font-family: monospace;
    }
    .info-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
      margin-bottom: 28px;
    }
    .info-block h3 {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 1px;
      color: #888;
      margin-bottom: 8px;
    }
    .info-block p {
      font-size: 13px;
      line-height: 1.6;
      color: #333;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 24px;
    }
    thead th {
      background: #f7f7f7;
      padding: 10px 12px;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #666;
      text-align: left;
      border-bottom: 2px solid #e5e5e5;
    }
    thead th:last-child,
    thead th:nth-child(3),
    thead th:nth-child(4) {
      text-align: right;
    }
    tbody td {
      padding: 10px 12px;
      font-size: 13px;
      border-bottom: 1px solid #f0f0f0;
      color: #333;
    }
    tbody td:last-child,
    tbody td:nth-child(3),
    tbody td:nth-child(4) {
      text-align: right;
    }
    tbody tr:last-child td {
      border-bottom: none;
    }
    .item-name {
      font-weight: 600;
    }
    .item-variant {
      font-size: 11px;
      color: #888;
    }
    .summary {
      display: flex;
      justify-content: flex-end;
    }
    .summary-table {
      width: 280px;
    }
    .summary-row {
      display: flex;
      justify-content: space-between;
      padding: 6px 0;
      font-size: 13px;
      color: #555;
    }
    .summary-row.total {
      font-size: 16px;
      font-weight: 800;
      color: #1a1a1a;
      border-top: 2px solid #10b981;
      padding-top: 10px;
      margin-top: 4px;
    }
    .summary-row.discount {
      color: #10b981;
    }
    .summary-row .value {
      font-weight: 600;
    }
    .footer {
      margin-top: 40px;
      padding-top: 20px;
      border-top: 1px solid #e5e5e5;
      text-align: center;
    }
    .footer .thank-you {
      font-size: 14px;
      font-weight: 600;
      color: #10b981;
      margin-bottom: 6px;
    }
    .footer .powered {
      font-size: 11px;
      color: #999;
    }
    @media print {
      body { padding: 20px; }
      @page { margin: 15mm; }
    }
  </style>
</head>
<body>
  <div class="invoice-header">
    <div class="brand">
      <h1><span class="green">Market</span><span class="dark">Zone</span></h1>
      <p>${t('invoice.poweredBy', lang)}</p>
    </div>
    <div class="invoice-badge">
      <div class="label">${t('invoice.title', lang)}</div>
      <div class="number">${order.orderNumber}</div>
    </div>
  </div>

  <div class="info-grid">
    <div class="info-block">
      <h3>${t('invoice.invoiceNumber', lang)}</h3>
      <p style="font-family:monospace; font-weight:600; color:#10b981;">${order.orderNumber}</p>
      <h3 style="margin-top:12px;">${t('invoice.date', lang)}</h3>
      <p>${new Date(order.date).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
    </div>
    <div class="info-block">
      <h3>${t('invoice.customer', lang)}</h3>
      <p>${order.customerName}</p>
      ${order.shippingAddress ? `<h3 style="margin-top:12px;">${t('invoice.shippingAddress', lang)}</h3><p>${addressLines.join('<br/>')}</p>` : ''}
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>${t('invoice.description', lang)}</th>
        <th>${t('invoice.quantity', lang)}</th>
        <th>${t('invoice.unitPrice', lang)}</th>
        <th>${t('invoice.amount', lang)}</th>
      </tr>
    </thead>
    <tbody>
      ${order.items.map(item => `
        <tr>
          <td>
            <div class="item-name">${item.name}</div>
            ${item.variantName ? `<div class="item-variant">${item.variantName}</div>` : ''}
          </td>
          <td style="text-align:center;">${item.quantity}</td>
          <td>${formatPrice(item.unitPrice)}</td>
          <td>${formatPrice(item.totalPrice)}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>

  <div class="summary">
    <div class="summary-table">
      <div class="summary-row">
        <span>${t('invoice.subtotal', lang)}</span>
        <span class="value">${formatPrice(order.subtotal)}</span>
      </div>
      <div class="summary-row">
        <span>${t('invoice.shipping', lang)}</span>
        <span class="value">${order.shippingCost === 0 ? t('invoice.free', lang) : formatPrice(order.shippingCost)}</span>
      </div>
      <div class="summary-row">
        <span>${t('invoice.tax', lang)}</span>
        <span class="value">${formatPrice(order.taxAmount)}</span>
      </div>
      ${order.discountAmount > 0 ? `
      <div class="summary-row discount">
        <span>${t('invoice.discount', lang)}</span>
        <span class="value">-${formatPrice(order.discountAmount)}</span>
      </div>` : ''}
      <div class="summary-row total">
        <span>${t('invoice.total', lang)}</span>
        <span>${formatPrice(order.totalAmount)}</span>
      </div>
    </div>
  </div>

  <div style="margin-top:20px; font-size:12px; color:#666;">
    <strong>${t('invoice.paymentMethod', lang)}:</strong> ${order.paymentMethod}
  </div>

  <div class="footer">
    <div class="thank-you">${t('invoice.thankYou', lang)}</div>
    <div class="powered">${t('invoice.poweredBy', lang)}</div>
  </div>
</body>
</html>`;

    // Open a new window and write the invoice HTML
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(invoiceHTML);
      printWindow.document.close();
      // Wait for content to load then trigger print
      printWindow.onload = () => {
        setTimeout(() => {
          printWindow.print();
        }, 300);
      };
    }
  };

  return (
    <Button
      variant={variant}
      size={size}
      className={`text-emerald-600 border-emerald-200 hover:bg-emerald-50 ${className}`}
      onClick={handleDownloadInvoice}
    >
      <FileDown className="size-4 mr-1.5" />
      {t('invoice.download', language)}
    </Button>
  );
}
