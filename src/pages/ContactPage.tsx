import { CheckCircle2, Clock, Mail, MapPin, Phone } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { StoreSettings } from '../types/freshdrop.ts';

interface ContactPageProps {
  settings: StoreSettings;
}

const SERVICE_ZONES = [
  'Korlagunta & Main Road',
  'SV Nagar & Padmavathi Park',
  'Balaji Colony & Air Bypass Road',
  'Tiruchanoor Road',
  'Renigunta Road & APSRTC Bus Stand',
  'MR Palli & Leela Mahal Circle',
];

export function ContactPage({ settings }: ContactPageProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('Pickup & Service Inquiry');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ticketId, setTicketId] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not send message.');
      setTicketId(data.ticket.id);
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit inquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-slate-50/50 py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-emerald-700">Contact &amp; Support</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-900">
            Korlagunta Laundry Hub, Tirupati
          </h1>
          <p className="mt-2 text-base text-slate-600">
            Reach our operations desk for urgent garment care instructions, GST corporate accounts, or
            pickup coordination.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                <div>
                  <p className="font-display text-sm font-semibold text-slate-900">{settings.hubName}</p>
                  <p className="mt-1 text-sm text-slate-600">{settings.hubAddress}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                <div>
                  <p className="font-display text-sm font-semibold text-slate-900">Hub Desk Phone</p>
                  <p className="mt-1 font-mono text-sm text-slate-700">{settings.hubPhone}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                <div>
                  <p className="font-display text-sm font-semibold text-slate-900">Support Email</p>
                  <p className="mt-1 text-sm text-slate-700">{settings.hubEmail}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                <div>
                  <p className="font-display text-sm font-semibold text-slate-900">Operating Hours</p>
                  <p className="mt-1 text-sm text-slate-700">{settings.operatingHours}</p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="font-display text-sm font-bold text-slate-900">
                Tirupati Rapido Pickup Coverage
              </h2>
              <ul className="mt-3 grid grid-cols-1 gap-2 text-xs text-slate-600 sm:grid-cols-2">
                {SERVICE_ZONES.map((zone) => (
                  <li key={zone} className="rounded-md border border-slate-100 bg-slate-50 px-3 py-2">
                    {zone}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
              <h2 className="font-display text-xl font-bold text-slate-900">Send a Support Message</h2>
              <p className="mt-1 text-sm text-slate-600">
                Messages route directly to our Korlagunta Hub administrator queue.
              </p>

              {ticketId && (
                <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">Support Ticket Logged ({ticketId})</p>
                    <p className="mt-0.5 text-xs">Our Korlagunta desk team will call you back shortly.</p>
                  </div>
                </div>
              )}

              {error && (
                <div role="alert" className="mt-5 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-name" className="block text-sm font-medium text-slate-900">
                      Your Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Full name"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-phone" className="block text-sm font-medium text-slate-900">
                      Mobile Number
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98480 00000"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-subject" className="block text-sm font-medium text-slate-900">
                    Topic
                  </label>
                  <select
                    id="contact-subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  >
                    <option value="Pickup & Service Inquiry">Pickup &amp; Service Inquiry</option>
                    <option value="Existing Order Assistance">Existing Order Assistance</option>
                    <option value="GST Invoice / Corporate Billing">GST Invoice / Corporate Billing</option>
                    <option value="Delicate Garment Consultation">Delicate Garment Consultation</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="contact-msg" className="block text-sm font-medium text-slate-900">
                    Message
                  </label>
                  <textarea
                    id="contact-msg"
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share your order ID, neighborhood, or garment question..."
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Submitting...' : 'Submit Message'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
