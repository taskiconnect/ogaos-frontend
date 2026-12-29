'use client'
import { getQueryClient } from '@/lib/query-client'
import { QueryClientProvider } from '@tanstack/react-query'
import { ThemeProvider } from 'next-themes'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import AuthProvider from './AuthProvider'
import { ReferralCapture } from '@/features/affiliate/ReferralCapture'
export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(getQueryClient)
  // The dashboard and the public storefront start dark and follow the person's
  // choice once they switch. Every other page (homepage, sign in, admin) stays dark.
  const pathname = usePathname() || '/'
  const themed = pathname.startsWith('/dashboard') || pathname.startsWith('/public/')
  useEffect(() => {
    document.documentElement.classList.toggle('oga-app', themed)
  }, [themed])
  return (
    <QueryClientProvider client={client}>
      <ThemeProvider
        attribute="class"
        defaultTheme="dark"
        forcedTheme={themed ? undefined : 'dark'}
        storageKey="ogaos-theme"
        enableSystem={false}
        disableTransitionOnChange
      >
        <ReferralCapture />
        <AuthProvider>{children}</AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  )
}
