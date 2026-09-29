'use client';

import Image from 'next/image';
import { motion } from 'motion/react';

interface FeatureSectionProps {
  number?: string;
  title: string;
  content: string;
  image: string;
  imagePosition?: 'left' | 'right';
  className?: string;
}

export function FeatureSection({
  number,
  title,
  content,
  image,
  imagePosition = 'left',
  className = '',
}: FeatureSectionProps) {
  {/* Grid order under dir="rtl": order-1 is the rightmost slot, order-2 the
      leftmost — the reverse of LTR intuition — so the mapping below is
      deliberately flipped from what it would be in an LTR layout. */}
  const imageOrder = imagePosition === 'left' ? 'md:order-2' : 'md:order-1';
  const textOrder = imagePosition === 'left' ? 'md:order-1' : 'md:order-2';

  return (
    <section className={`py-16 md:py-24 ${className}`} dir="rtl">
      <div className="container mx-auto px-4 max-w-7xl">
        <div className="grid md:grid-cols-2 gap-8 md:gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, x: imagePosition === 'left' ? -30 : 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className={`flex justify-center ${imageOrder}`}
          >
            <Image
              src={image}
              alt={title}
              width={500}
              height={400}
              className="w-full max-w-md"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className={textOrder}
          >
            {number && <div className="text-sm font-bold text-[#f07071] mb-2">{number}</div>}
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">{title}</h2>
            <p className="text-gray-500 text-base md:text-lg leading-relaxed">{content}</p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
