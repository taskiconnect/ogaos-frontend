import { CheckInPage } from '@/features/events/CheckInPage'

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <CheckInPage id={id} />
}
