'use client';

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Inbox, Loader2, Plus } from 'lucide-react';
import { TicketDetail } from './ticket-detail';
import { CreateTicketForm } from './create-ticket-form';

interface Ticket {
  id: string;
  subject: string;
  description: string;
  status: 'open' | 'answered' | 'closed';
  priority: 'low' | 'normal' | 'high' | 'urgent';
  created_at: string;
  updated_at: string;
}

export function MyTicketsTab() {
  const { t } = useTranslation();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTicket, setSelectedTicket] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);

  useEffect(() => {
    loadTickets();
  }, []);

  const loadTickets = async () => {
    setLoading(true);
    try {
      const response = await api.get('/api/v1/support-tickets/tickets', {
        params: { page: 1, page_size: 50 }
      });
      setTickets(response.data.items || []);
    } catch (error) {
      console.error('Failed to load tickets:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { variant: any; label: string }> = {
      open: { variant: 'info', label: t('support.status.open') },
      answered: { variant: 'success', label: t('support.status.answered') },
      closed: { variant: 'gray', label: t('support.status.closed') },
    };
    const config = variants[status] || variants.open;
    return <Badge variant={config.variant} appearance="light">{config.label}</Badge>;
  };

  const getPriorityBadge = (priority: string) => {
    const variants: Record<string, { variant: any; label: string }> = {
      low: { variant: 'gray', label: t('support.priority.low') },
      normal: { variant: 'info', label: t('support.priority.normal') },
      high: { variant: 'warning', label: t('support.priority.high') },
      urgent: { variant: 'destructive', label: t('support.priority.urgent') },
    };
    const config = variants[priority] || variants.normal;
    return <Badge variant={config.variant} appearance="outline" size="sm">{config.label}</Badge>;
  };

  if (selectedTicket) {
    return (
      <TicketDetail
        ticketId={selectedTicket}
        onBack={() => {
          setSelectedTicket(null);
          loadTickets();
        }}
      />
    );
  }

  if (showCreateForm) {
    return (
      <CreateTicketForm
        onSuccess={() => {
          setShowCreateForm(false);
          loadTickets();
        }}
        onCancel={() => setShowCreateForm(false)}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4 h-full">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">{t('support.myTickets.heading')}</h3>
        <Button size="sm" onClick={() => setShowCreateForm(true)}>
          <Plus className="w-4 h-4 mr-2" />
          {t('support.myTickets.newButton')}
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      ) : tickets.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 gap-4">
            <Inbox className="w-16 h-16 text-muted-foreground" />
            <div className="text-center">
              <h3 className="text-lg font-semibold mb-2">{t('support.myTickets.emptyHeading')}</h3>
              <p className="text-muted-foreground mb-4">
                {t('support.myTickets.emptyDescription')}
              </p>
            </div>
            <Button onClick={() => setShowCreateForm(true)}>
              {t('support.myTickets.createFirstButton')}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-2 overflow-y-auto">
          {tickets.map((ticket) => (
            <Card
              key={ticket.id}
              className="cursor-pointer hover:border-primary transition-colors"
              onClick={() => setSelectedTicket(ticket.id)}
            >
              <CardContent className="py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      {getStatusBadge(ticket.status)}
                      {getPriorityBadge(ticket.priority)}
                    </div>
                    <h4 className="font-semibold mb-1 truncate">{ticket.subject}</h4>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {ticket.description}
                    </p>
                    <p className="text-xs text-muted-foreground mt-2">
                      {new Date(ticket.created_at).toLocaleDateString('fa-IR')}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
