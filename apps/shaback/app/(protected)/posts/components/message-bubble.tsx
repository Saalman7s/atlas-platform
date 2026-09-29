'use client';

import { cn } from '@/lib/utils';
import { sanitizeHtml } from '@/components/common/sanitize-html';

interface IMessageBubbleProps {
  content: string;
  className?: string;
}

const MessageBubble = ({ content, className }: IMessageBubbleProps) => {
  const sanitizedHtml = sanitizeHtml(content);

  return (
    <div className={cn('flex flex-col items-start', className)}>
      <div className="relative max-w-xs lg:max-w-md bg-white dark:bg-[#181818] rounded-xl rounded-br-md px-4 py-3 shadow-md dark:shadow-lg border border-slate-200 dark:border-slate-700">
        {/* متن بالون پیام */}
        <div
          className="text-sm text-gray-900 dark:text-white [&_ul]:list-disc [&_ol]:list-decimal [&_li]:ms-6 [&_li]:my-1 [&_a]:text-primary [&_a]:underline break-words"
          dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
        />

        {/* دم بالون (tail) */}
        <div className="absolute -bottom-1 -right-2 w-4 h-4 bg-white dark:bg-[#181818] border-r border-b border-slate-200 dark:border-slate-700 rounded-full" />
      </div>
    </div>
  );
};

export { MessageBubble };
