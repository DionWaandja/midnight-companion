import type { Channel } from '../types'

/** Keep only the digits of a phone number (with country code, no plus sign). */
export function digitsOnly(phone: string): string {
  return phone.replace(/[^\d]/g, '')
}

/** One-tap calling, with the country code kept as +digits. */
export function telHref(phone: string): string {
  return `tel:+${digitsOnly(phone)}`
}

/** WhatsApp click-to-chat link with the message filled in. The user presses send. */
export function whatsappHref(phone: string, message: string): string {
  return `https://wa.me/${digitsOnly(phone)}?text=${encodeURIComponent(message)}`
}

/** SMS link with the message filled in. `?&body=` works on iOS and Android. */
export function smsHref(phone: string, message: string): string {
  return `sms:+${digitsOnly(phone)}?&body=${encodeURIComponent(message)}`
}

export function wishHref(channel: Channel, phone: string, message: string): string {
  return channel === 'whatsapp' ? whatsappHref(phone, message) : smsHref(phone, message)
}

/** Google Maps link for a coordinate pair. */
export function mapsCoordsHref(lat: number, lon: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat.toFixed(5)},${lon.toFixed(5)}`
}

/** Google Maps link for a typed place. */
export function mapsPlaceHref(place: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`
}
