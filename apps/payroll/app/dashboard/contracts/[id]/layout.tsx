'use client'
// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/public-profile/profiles/default/page.tsx

import { Fragment, use } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { MoveRight } from 'lucide-react'
import {
  Button,
} from '@atlas/ui'
import { Container } from '@/components/common/container'
import { Navbar, NavbarActions } from '@/partials/navbar/navbar'
import { ContractPageMenu } from './components/contract-page-menu'
import ContractHero from './components/contract-hero'
import { ContractProvider } from './components/contract-context'

export default function ContractLayout({
  params,
  children,
}: {
  params: Promise<{ id: string }>
  children: React.ReactNode
}) {
  const { id } = use(params)
  const router = useRouter()

  const { data: contractData, isLoading } = useQuery({
    queryKey: ['payroll-contract', id],
    queryFn: async () => {
      const response = await fetch(`/api/payroll-contracts/${id}`)

      if (response.status === 404) {
        router.push('/dashboard/contracts')
      }

      if (!response.ok) {
        const { error } = await response.json()
        throw new Error(error)
      }

      return response.json()
    },
    staleTime: Infinity,
    gcTime: 1000 * 60 * 60,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: 1,
  })

  const contract = contractData?.data

  return (
    <ContractProvider contract={contract} isLoading={isLoading}>
      <ContractHero contract={contract} isLoading={isLoading} />
      <Container>
        <Navbar>
          <ContractPageMenu contractId={id} />
          <NavbarActions>
            <Button asChild variant="outline">
              <Link href="/dashboard/contracts">
                <MoveRight />
                بازگشت به لیست
              </Link>
            </Button>
          </NavbarActions>
        </Navbar>
        {children}
      </Container>
    </ContractProvider>
  )
}
