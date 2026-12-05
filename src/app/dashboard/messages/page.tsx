import { Suspense } from 'react'
import Inbox from '@/features/messages/Inbox'

export default function Page() {
  return (
    <Suspense fallback={<p role="status" className="p-8">Loading messages…</p>}>
      <Inbox />
    </Suspense>
  )
}
