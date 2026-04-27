// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/page.tsx
'use client';

import { useContract } from '../components/contract-context';
import ContractProfile from '../components/contract-profile';

export default function Page() {
  const { contract, isLoading } = useContract();

  return <ContractProfile contract={contract} isLoading={isLoading} />;
}
