import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

// ============ ACCOUNT HOOKS ============

export function useAccount() {
  return useQuery({
    queryKey: ['account'],
    queryFn: async () => {
      const res = await fetch('/api/user-management/account');
      if (!res.ok) throw new Error('Failed to fetch account');
      return res.json();
    },
  });
}

export function usePricingPlans() {
  return useQuery({
    queryKey: ['pricing-plans'],
    queryFn: async () => {
      const res = await fetch('/api/plans');
      if (!res.ok) throw new Error('Failed to fetch pricing plans');
      return res.json();
    },
  });
}

export function useUpdateAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { name?: string; phone?: string | null }) => {
      const res = await fetch('/api/user-management/account', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'خطا در به‌روزرسانی');
      return json;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['account'] });
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: async (data: { currentPassword: string; newPassword: string; confirmPassword: string }) => {
      const res = await fetch('/api/auth/change-password-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'خطا در تغییر رمز عبور');
      return json;
    },
  });
}

// ============ SITES HOOKS ============

export function useSites() {
  return useQuery({
    queryKey: ['sites'],
    queryFn: async () => {
      const res = await fetch('/api/sites');
      if (!res.ok) throw new Error('Failed to fetch sites');
      return res.json();
    },
  });
}

export function useSite(id: string | null) {
  return useQuery({
    queryKey: ['site', id],
    queryFn: async () => {
      const res = await fetch(`/api/sites/${id}`);
      if (!res.ok) throw new Error('Failed to fetch site');
      return res.json();
    },
    enabled: !!id,
  });
}

export function useCreateSite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      subdomain: string;
      domain?: string;
      language?: string;
    }) => {
      const res = await fetch('/api/sites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'خطا در ساخت سایت');
      return json;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sites'] });
    },
  });
}

// نمایش یک‌باره‌ی اطلاعات ورود ادمین وردپرس - هر بار فراخوانی، نتیجه‌ی متفاوت
// ممکنه بده (اولین بار password واقعی، بارهای بعد null)، پس mutation درسته
// نه query کش‌شونده
export function useSiteCredentials() {
  return useMutation({
    mutationFn: async (siteId: string) => {
      const res = await fetch(`/api/sites/${siteId}/credentials`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'خطا در دریافت اطلاعات ورود');
      return json as {
        success: boolean;
        username: string | null;
        password: string | null;
        alreadyViewed: boolean;
        message?: string;
      };
    },
  });
}

export function useUpdateSite(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      userId?: string;
      status?: 'ACTIVE' | 'SUSPENDED' | 'DELETED';
      domain?: string | null;
      sslEnabled?: boolean;
      litespeedCache?: boolean;
      wpVersion?: string;
    }) => {
      const res = await fetch(`/api/sites/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'خطا در بروزرسانی سایت');

      return json;
    },

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sites'] });
      queryClient.invalidateQueries({ queryKey: ['site', id] });
    },
  });
}


export function useDeleteSite(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/sites/${id}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'خطا در حذف سایت');
      return json;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sites'] });
    },
  });
}

// ============ DOMAINS HOOKS ============

export function useCheckDomain(domain: string | null) {
  return useQuery({
    queryKey: ['domain-check', domain],
    queryFn: async () => {
      const res = await fetch(`/api/domains/check?domain=${domain}`);
      if (!res.ok) throw new Error('Failed to check domain');
      return res.json();
    },
    enabled: !!domain && domain.length > 2,
  });
}

export function useRegisterDomain() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { domain: string; years?: number }) => {
      const res = await fetch('/api/domains/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to register domain');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['domains'] });
    },
  });
}

export function useGetWHOIS(domain: string | null) {
  return useQuery({
    queryKey: ['whois', domain],
    queryFn: async () => {
      const res = await fetch(`/api/domains/whois?domain=${domain}`);
      if (!res.ok) throw new Error('Failed to get WHOIS');
      return res.json();
    },
    enabled: !!domain,
  });
}

export function useDomains() {
  return useQuery({
    queryKey: ['domains'],
    queryFn: async () => {
      const res = await fetch('/api/domains');
      if (!res.ok) throw new Error('Failed to fetch domains');
      return res.json();
    },
  });
}

// ============ FILES HOOKS ============

export function useFileList(siteId: string | null, path: string = '/') {
  return useQuery({
    queryKey: ['files', siteId, path],
    queryFn: async () => {
      const res = await fetch(
        `/api/files/list?siteId=${siteId}&path=${encodeURIComponent(path)}`,
      );
      if (!res.ok) throw new Error('Failed to list files');
      return res.json();
    },
    enabled: !!siteId,
  });
}

export function useReadFile(siteId: string | null, path: string | null) {
  return useQuery({
    queryKey: ['file', siteId, path],
    queryFn: async () => {
      const res = await fetch(
        `/api/files/read?siteId=${siteId}&path=${encodeURIComponent(path || '')}`,
      );
      if (!res.ok) throw new Error('Failed to read file');
      return res.json();
    },
    enabled: !!siteId && !!path,
  });
}

export function useWriteFile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { siteId: string; path: string; content: string }) => {
      const res = await fetch('/api/files/write', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to write file');
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['file', variables.siteId, variables.path] });
    },
  });
}

export function useDeleteFile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { siteId: string; path: string }) => {
      const res = await fetch('/api/files/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to delete file');
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['files', variables.siteId] });
    },
  });
}

// ============ MARKETPLACE HOOKS ============

export function usePlugins(search?: string) {
  return useQuery({
    queryKey: ['plugins', search],
    queryFn: async () => {
      const url = `/api/marketplace/plugins${search ? `?search=${search}` : ''}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch plugins');
      return res.json();
    },
  });
}

export function useDesignPackages() {
  return useQuery({
    queryKey: ['design-packages'],
    queryFn: async () => {
      const res = await fetch('/api/marketplace/design');
      if (!res.ok) throw new Error('Failed to fetch design packages');
      return res.json();
    },
  });
}

export function useCreateDesignOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { packageId: string; siteId?: string }) => {
      const res = await fetch('/api/marketplace/design', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to create order');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['design-orders'] });
    },
  });
}

// ============ BACKUPS HOOKS ============

export function useBackups(siteId: string | null) {
  return useQuery({
    queryKey: ['backups', siteId],
    queryFn: async () => {
      const res = await fetch(`/api/backups?siteId=${siteId}`);
      if (!res.ok) throw new Error('Failed to fetch backups');
      return res.json();
    },
    enabled: !!siteId,
  });
}

export function useCreateBackup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { siteId: string; type?: string }) => {
      const res = await fetch('/api/backups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to create backup');
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['backups', variables.siteId] });
    },
  });
}

export function useRestoreBackup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { backupId: string; siteId: string }) => {
      const res = await fetch('/api/backups/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to restore backup');
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['site', variables.siteId] });
    },
  });
}

// ============ MONITORING HOOKS ============

export function useSiteMonitoring(siteId: string | null) {
  return useQuery({
    queryKey: ['monitoring', siteId],
    queryFn: async () => {
      const res = await fetch(`/api/monitoring/site?siteId=${siteId}`);
      if (!res.ok) throw new Error('Failed to fetch monitoring data');
      return res.json();
    },
    enabled: !!siteId,
    refetchInterval: 30000, // Refetch every 30 seconds
  });
}

export function useDashboardOverview() {
  return useQuery({
    queryKey: ['dashboard-overview'],
    queryFn: async () => {
      const res = await fetch('/api/dashboard/overview');
      if (!res.ok) throw new Error('Failed to fetch dashboard overview');
      return res.json();
    },
    refetchInterval: 60000,
  });
}

// ============ SMS HOOKS ============

export function useSMSTemplates() {
  return useQuery({
    queryKey: ['sms-templates'],
    queryFn: async () => {
      const res = await fetch('/api/sms');
      if (!res.ok) throw new Error('Failed to fetch templates');
      return res.json();
    },
  });
}

export function useSendSMS() {
  return useMutation({
    mutationFn: async (data: {
      phoneNumber: string;
      message?: string;
      templateId?: string;
      variables?: Record<string, string>;
    }) => {
      const res = await fetch('/api/sms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to send SMS');
      return res.json();
    },
  });
}

// ============ CUSTOM DOMAIN (ArvanCloud CDN) HOOKS ============

export type CdnStatus =
  | 'NOT_CONNECTED'
  | 'CDN_REGISTERED'
  | 'CDN_ACTIVE'
  | 'ORIGIN_CONFIGURED'
  | 'LIVE'
  | 'FAILED';

export interface CustomDomainConnection {
  id: string;
  domain: string;
  cdnStatus: CdnStatus;
  nsRecords: string[] | null;
  currentNs: string[] | null;
  dnsCloud: boolean | null;
  cdnCheckedAt: string | null;
  cdnFailureReason: string | null;
}

// در حالت‌های میانی (نه LIVE، نه FAILED) هر بار GET خودش یک قدم state machine
// را جلو می‌برد (سمت سرور)، پس polling دوره‌ای هم UI را به‌روز نگه می‌دارد و هم
// پیشرفت واقعی اتصال را trigger می‌کند - نیازی به cron جدا در کلاینت نیست.
export function useCustomDomainConnection(siteId: string | null) {
  return useQuery({
    queryKey: ['custom-domain', siteId],
    queryFn: async () => {
      const res = await fetch(`/api/sites/${siteId}/custom-domain`);
      if (!res.ok) throw new Error('خطا در دریافت وضعیت اتصال دامنه');
      return res.json() as Promise<{ connection: CustomDomainConnection | null }>;
    },
    enabled: !!siteId,
    refetchInterval: (query) => {
      const status = query.state.data?.connection?.cdnStatus;
      if (!status || status === 'LIVE' || status === 'FAILED') return false;
      return 15000;
    },
  });
}

export function useStartCustomDomain(siteId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (domain: string) => {
      const res = await fetch(`/api/sites/${siteId}/custom-domain`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'خطا در شروع اتصال دامنه');
      return json;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['custom-domain', siteId] });
    },
  });
}

// ============ AI SITE BUILDER HOOKS ============

export function useSiteTemplates() {
  return useQuery({
    queryKey: ['ai-site-templates'],
    queryFn: async () => {
      const res = await fetch('/api/ai-site/templates');
      if (!res.ok) throw new Error('Failed to fetch site templates');
      return res.json();
    },
  });
}

export function useSiteBuilds(siteId: string | null) {
  return useQuery({
    queryKey: ['ai-site-builds', siteId],
    queryFn: async () => {
      const res = await fetch(`/api/ai-site/builds?siteId=${siteId}`);
      if (!res.ok) throw new Error('Failed to fetch site builds');
      return res.json();
    },
    enabled: !!siteId,
    // ساخت واقعی (SSH + نصب قالب/افزونه) چند دقیقه طول می‌کشد؛ تا وقتی آخرین
    // ساخت RUNNING است هر ۳ ثانیه دوباره بخوان، بعد از تمام‌شدن polling بایست.
    refetchInterval: (query) => {
      const builds = query.state.data?.builds as Array<{ status: string }> | undefined;
      return builds?.[0]?.status === 'RUNNING' ? 3000 : false;
    },
  });
}

export function useCreateSiteBuild() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { siteId: string; templateId: string }) => {
      const res = await fetch('/api/ai-site/builds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'خطا در شروع ساخت سایت');
      return json;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['ai-site-builds', variables.siteId] });
    },
  });
}
