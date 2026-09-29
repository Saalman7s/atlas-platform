// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/security/security-log/components/security-log.tsx
'use client';

import { SecurityLogTableCard } from './security-log-table-card';
import { useSecurityLog } from './use-security-log';

const SecurityLog = () => {
  const {
    table,
    filteredData,
    searchQuery,
    setSearchQuery,
    loading,
    error,
    selectedSeverities,
    severityCounts,
    handleSeverityChange,
  } = useSecurityLog();

  return (
    <SecurityLogTableCard
      table={table}
      recordCount={filteredData?.length || 0}
      searchQuery={searchQuery}
      setSearchQuery={setSearchQuery}
      loading={loading}
      error={error}
      selectedSeverities={selectedSeverities}
      severityCounts={severityCounts}
      onSeverityChange={handleSeverityChange}
    />
  );
};

export { SecurityLog };
