'use client';

import Link from 'next/link';
import { motion } from 'motion/react';
import { Mail, MessageCircle, HelpCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function ContactInfoCards() {
  const { t } = useTranslation('landing');

  const cards = [
    {
      icon: <Mail className="w-6 h-6" />,
      iconKey: 'email',
      titleKey: 'contactUs.infoCards.email.title',
      lines: ['support@shaback.ir', 'info@shaback.ir'],
    },
    {
      icon: <MessageCircle className="w-6 h-6" />,
      iconKey: 'social',
      titleKey: 'contactUs.infoCards.social.title',
      linesKeys: ['contactUs.infoCards.social.eitaa', 'contactUs.infoCards.social.rubika', 'contactUs.infoCards.social.telegram'],
    },
    {
      icon: <HelpCircle className="w-6 h-6" />,
      iconKey: 'faq',
      titleKey: 'contactUs.infoCards.faq.title',
      descriptionKey: 'contactUs.infoCards.faq.description',
      link: { href: '/about-us', textKey: 'contactUs.infoCards.faq.linkText' },
    },
  ];

  return (
    <section className="py-16 md:py-24 bg-white" dir="rtl">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {cards.map((c, i) => (
            <motion.div
              key={c.iconKey}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="bg-gray-50 rounded-2xl p-6 border border-gray-100 text-center"
            >
              <div className="w-12 h-12 bg-[#fde8e8] text-[#e41a1c] rounded-xl flex items-center justify-center mx-auto mb-4">
                {c.icon}
              </div>
              <h3 className="font-bold text-gray-900 mb-2">{t(c.titleKey)}</h3>
              {c.lines && c.lines.map((line) => (
                <p key={line} className="text-gray-500 text-sm">{line}</p>
              ))}
              {c.linesKeys && c.linesKeys.map((lineKey) => (
                <p key={lineKey} className="text-gray-500 text-sm">{t(lineKey)}</p>
              ))}
              {c.descriptionKey && (
                <p className="text-gray-500 text-sm">{t(c.descriptionKey)}</p>
              )}
              {c.link && (
                <Link href={c.link.href} className="inline-block mt-3 text-[#e41a1c] text-sm font-medium hover:text-[#c01618]">
                  {t(c.link.textKey)}
                </Link>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
