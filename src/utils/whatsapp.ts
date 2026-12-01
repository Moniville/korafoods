import { formatNairaFromKobo } from './currency';

export function buildWhatsAppUrl(phoneDigits: string, message: string): string {
  const cleaned = phoneDigits.replace(/[^\d]/g, '');
  const target = cleaned || '2348005672026';
  return `https://wa.me/${target}?text=${encodeURIComponent(message)}`;
}

export function buildOrderWhatsAppMessage(params: {
  orderReference: string;
  orderStatus: string;
  totalKobo: number;
  outstandingKobo: number;
  fulfilmentType: string;
}): string {
  const lines = [
    `Hello KORA Kitchen,`,
    `I am following up on order ${params.orderReference}.`,
    `Status: ${params.orderStatus} (${params.fulfilmentType})`,
    `Total: ${formatNairaFromKobo(params.totalKobo)}`,
  ];
  if (params.outstandingKobo > 0) {
    lines.push(`Balance on delivery: ${formatNairaFromKobo(params.outstandingKobo)}`);
  }
  return lines.join('\n');
}

export function buildCateringWhatsAppMessage(params: {
  enquiryReference?: string;
  eventType?: string;
  guestBand?: string;
}): string {
  if (params.enquiryReference) {
    return `Hello KORA Catering Team,\nI submitted catering enquiry ${params.enquiryReference} (${params.eventType ?? 'Event'}, ${params.guestBand ?? ''}) and would love to discuss menu options.`;
  }
  return `Hello KORA Catering Team,\nI would like to enquire about catering packages for an upcoming event in Port Harcourt.`;
}
