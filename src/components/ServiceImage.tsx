import { Shirt } from 'lucide-react';
import { useState } from 'react';
import { ASSET_IMAGES } from '../lib/images.ts';
import type { ServiceId } from '../types/freshdrop.ts';

interface ServiceImageProps {
  serviceId: ServiceId;
  serviceName: string;
}

export function ServiceImage({ serviceId, serviceName }: ServiceImageProps) {
  const [failed, setFailed] = useState(false);
  const src = ASSET_IMAGES.services[serviceId];

  if (!src || failed) {
    return (
      <div className="relative flex aspect-[4/3] w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-emerald-50 via-slate-50 to-slate-100 p-6">
        <div className="grid grid-cols-3 gap-2 opacity-20" aria-hidden="true">
          <div className="h-10 w-10 rounded-md border border-emerald-700" />
          <div className="h-10 w-10 rounded-md bg-emerald-600/30" />
          <div className="h-10 w-10 rounded-md border border-slate-400" />
        </div>
        <div className="mt-3 flex flex-col items-center text-center">
          <Shirt className="h-8 w-8 text-emerald-700" aria-hidden="true" />
          <span className="mt-2 font-display text-sm font-semibold text-slate-800">{serviceName}</span>
          <span className="mt-0.5 text-xs text-slate-500">Wash cycle &amp; crisp steam press</span>
        </div>
      </div>
    );
  }

  return (
    <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
      <img
        src={src}
        alt={`${serviceName} garment care at FreshDrop Laundry`}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
    </div>
  );
}
