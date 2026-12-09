import { EventManagePage } from '@/features/events/EventsDashboard'

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <EventManagePage id={id} />
}
