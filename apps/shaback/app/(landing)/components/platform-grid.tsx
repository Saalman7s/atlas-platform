'use client';

import Image from 'next/image';
import { motion } from 'motion/react';
import { Check } from 'lucide-react';

interface Platform {
  id: string;
  name: string;
  description?: string;
}

interface PlatformGridProps {
  platforms: Platform[];
  showCheck?: boolean;
}

export function PlatformGrid({ platforms, showCheck = false }: PlatformGridProps) {
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4" dir="rtl">
      {platforms.map((p, i) => (
        <motion.div
          key={p.id}
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: i * 0.1 }}
          className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm hover:shadow-md transition-shadow text-center"
        >
          <div className="relative inline-block">
            <div className="w-14 h-14 rounded-2xl bg-gray-50 border border-gray-100 flex items-center justify-center mx-auto mb-3">
              <Image src={`/media/brand-logos/${p.id}.svg`} alt={p.name} width={32} height={32} className="w-8 h-8" />
            </div>
            {showCheck && (
              <div className="absolute -top-1 -right-1 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
                <Check className="w-3 h-3 text-white" />
              </div>
            )}
          </div>
          <div className="font-bold text-gray-900 text-sm mb-1">{p.name}</div>
          {p.description && (
            <p className="text-gray-400 text-xs leading-relaxed">{p.description}</p>
          )}
        </motion.div>
      ))}
    </div>
  );
}
