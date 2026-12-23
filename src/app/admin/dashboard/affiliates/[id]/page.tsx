'use client'
import { use } from 'react'
import { AdminAffiliateDetailPage } from '@/features/affiliate/Admin'

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  return <AdminAffiliateDetailPage id={id} />
}
