'use client';

import { ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AdaptiveSheet } from '@/components/common/adaptive-sheet';
import { LiveChatTab } from './tabs/live-chat-tab';
import { MyTicketsTab } from './tabs/my-tickets-tab';

interface ChatSheetProps {
  trigger: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function ChatSheet({ trigger, open, onOpenChange }: ChatSheetProps) {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<string>('chat');

  return (
    <AdaptiveSheet
      trigger={trigger}
      open={open}
      onOpenChange={onOpenChange}
      title={t('support.chatSheet.title')}
      desktopClassName="sm:w-[500px]"
    >
      <div className="flex grow flex-col overflow-hidden p-6">
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="flex-1 flex flex-col mt-4"
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="chat">{t('support.chatSheet.chatTab')}</TabsTrigger>
            <TabsTrigger value="tickets">{t('support.chatSheet.ticketsTab')}</TabsTrigger>
          </TabsList>

          <TabsContent value="chat" className="flex-1 mt-4 data-[state=active]:flex data-[state=active]:flex-col">
            <LiveChatTab />
          </TabsContent>

          <TabsContent value="tickets" className="flex-1 mt-4 data-[state=active]:flex data-[state=active]:flex-col">
            <MyTicketsTab />
          </TabsContent>
        </Tabs>
      </div>
    </AdaptiveSheet>
  );
}
