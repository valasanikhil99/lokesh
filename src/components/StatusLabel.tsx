import { CheckCircle2, Clock, Loader2, Truck, XCircle } from 'lucide-react';
import type { OrderStatus } from '../types/freshdrop.ts';

interface StatusLabelProps {
  status: OrderStatus | string;
}

export function StatusLabel({ status }: StatusLabelProps) {
  switch (status) {
    case 'Confirmed':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 whitespace-nowrap">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
          <span>Confirmed</span>
        </span>
      );
    case 'Completed':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 whitespace-nowrap">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
          <span>Completed</span>
        </span>
      );
    case 'Processing':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-800 whitespace-nowrap">
          <Loader2 className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
          <span>Processing</span>
        </span>
      );
    case 'Pickup':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 whitespace-nowrap">
          <Truck className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
          <span>Pickup</span>
        </span>
      );
    case 'Cancelled':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-800 whitespace-nowrap">
          <XCircle className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
          <span>Cancelled</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 whitespace-nowrap">
          <Clock className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
          <span>{status}</span>
        </span>
      );
  }
}
