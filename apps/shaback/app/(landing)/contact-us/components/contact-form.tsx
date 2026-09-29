'use client';

import { useState } from 'react';
import { motion } from 'motion/react';
import { Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { api } from '@/lib/axios';

interface FormState {
  name: string;
  email: string;
  subject: string;
  message: string;
  website: string; // honeypot — must stay empty
}

const EMPTY_FORM: FormState = { name: '', email: '', subject: '', message: '', website: '' };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Status = 'idle' | 'loading' | 'success' | 'error';

export function ContactForm() {
  const { t } = useTranslation('landing');
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [status, setStatus] = useState<Status>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const validate = (): boolean => {
    const next: Partial<Record<keyof FormState, string>> = {};
    if (form.name.trim().length < 2) next.name = t('contactUs.form.errors.nameMin');
    if (!EMAIL_RE.test(form.email.trim())) next.email = t('contactUs.form.errors.emailInvalid');
    if (form.subject.trim().length < 3) next.subject = t('contactUs.form.errors.subjectMin');
    if (form.message.trim().length < 10) next.message = t('contactUs.form.errors.messageMin');
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleChange = (field: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setStatus('loading');
    setErrorMessage('');

    try {
      await api.post('/api/v1/contact', form);
      setStatus('success');
      setForm(EMPTY_FORM);
    } catch (err: any) {
      setStatus('error');
      setErrorMessage(
        err?.response?.data?.detail || t('contactUs.form.errors.general')
      );
    }
  };

  if (status === 'success') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm text-center"
      >
        <CheckCircle2 className="w-14 h-14 text-green-500 mx-auto mb-4" />
        <h3 className="text-xl font-bold text-gray-900 mb-2">{t('contactUs.form.success.heading')}</h3>
        <p className="text-gray-500">{t('contactUs.form.success.message')}</p>
        <button
          onClick={() => setStatus('idle')}
          className="mt-6 text-[#e41a1c] font-medium hover:text-[#c01618]"
        >
          {t('contactUs.form.success.submitAnother')}
        </button>
      </motion.div>
    );
  }

  const inputClass = (field: keyof FormState) =>
    `w-full rounded-xl border px-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 transition-colors ${
      errors[field]
        ? 'border-red-300 focus:ring-red-200'
        : 'border-gray-200 focus:border-[#e41a1c] focus:ring-[#e41a1c]/15'
    }`;

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-6 md:p-8 border border-gray-100 shadow-sm" noValidate>
      {/* Honeypot — hidden from real users, bots that fill every field trip it */}
      <div className="absolute w-0 h-0 overflow-hidden opacity-0" aria-hidden="true">
        <label htmlFor="website">{t('contactUs.form.fields.website')}</label>
        <input
          type="text"
          id="website"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={form.website}
          onChange={handleChange('website')}
        />
      </div>

      <div className="grid sm:grid-cols-2 gap-5 mb-5">
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1.5">
            {t('contactUs.form.fields.name')}
          </label>
          <input id="name" type="text" value={form.name} onChange={handleChange('name')} className={inputClass('name')} />
          {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
        </div>
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1.5">
            {t('contactUs.form.fields.email')}
          </label>
          <input id="email" type="email" dir="ltr" value={form.email} onChange={handleChange('email')} className={inputClass('email')} />
          {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
        </div>
      </div>

      <div className="mb-5">
        <label htmlFor="subject" className="block text-sm font-medium text-gray-700 mb-1.5">
          {t('contactUs.form.fields.subject')}
        </label>
        <input id="subject" type="text" value={form.subject} onChange={handleChange('subject')} className={inputClass('subject')} />
        {errors.subject && <p className="text-red-500 text-xs mt-1">{errors.subject}</p>}
      </div>

      <div className="mb-6">
        <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-1.5">
          {t('contactUs.form.fields.message')}
        </label>
        <textarea id="message" rows={5} value={form.message} onChange={handleChange('message')} className={inputClass('message')} />
        {errors.message && <p className="text-red-500 text-xs mt-1">{errors.message}</p>}
      </div>

      {status === 'error' && (
        <div className="flex items-center gap-2 bg-red-50 text-red-600 text-sm rounded-xl px-4 py-3 mb-5">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          {errorMessage}
        </div>
      )}

      <button
        type="submit"
        disabled={status === 'loading'}
        className="w-full flex items-center justify-center gap-2 bg-[#e41a1c] hover:bg-[#c01618] disabled:opacity-60 text-white font-bold py-3.5 rounded-full transition-colors"
      >
        {status === 'loading' && <Loader2 className="w-4 h-4 animate-spin" />}
        {t('contactUs.form.submit')}
      </button>
    </form>
  );
}
