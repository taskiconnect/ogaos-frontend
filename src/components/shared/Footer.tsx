import { publicNavigation } from '@/lib/public-navigation'
import { Facebook, Instagram, Youtube } from 'lucide-react'
import Link from 'next/link'

const footerColumns = [
  {
    title: 'Features',
    items: [
      { label: 'Sales Record', href: '/features/sales' },
      { label: 'Debt Tracking', href: '/features/debt' },
      { label: 'Tax Calculation', href: '/features/tax' },
      { label: 'Recruitment', href: '/features/recruitment' },
      { label: 'Staff Management', href: '/features/staff' },
      { label: 'Digital Store', href: '/features/store' },
      { label: 'Business Directory', href: '/features/directory' },
    ],
  },
  {
    title: 'Explore',
    items: [...publicNavigation, { label: 'Help centre', href: '/support' }, { label: 'Become an affiliate', href: '/affiliates' }],
  },
  {
    title: 'Legal',
    items: [
      { label: 'Terms of Service', href: '/terms' },
      { label: 'Privacy Policy', href: '/privacy' },
    ],
  },
]

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
    </svg>
  )
}

function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48Z" />
    </svg>
  )
}

// Our handle is @ogaoshq on every platform.
const socialLinks = [
  { icon: Facebook, href: 'https://www.facebook.com/ogaoshq', label: 'Facebook' },
  { icon: Instagram, href: 'https://www.instagram.com/ogaoshq/', label: 'Instagram' },
  { icon: TikTokIcon, href: 'https://www.tiktok.com/@ogaoshq', label: 'TikTok' },
  { icon: XIcon, href: 'https://x.com/ogaoshq', label: 'X' },
  { icon: Youtube, href: 'https://www.youtube.com/@ogaoshq', label: 'YouTube' },
]

export function Footer() {
  return (
    <footer className="relative bg-black text-gray-400 overflow-hidden pt-16 pb-24">

      {/* Large fading "OgaOS" text – blends into black */}
      <div className="absolute inset-x-0 bottom-0 h-96 flex items-end justify-center pointer-events-none overflow-hidden">
        <p
          aria-hidden="true"
          className="text-[min(40vw,600px)] font-black tracking-tighter text-transparent bg-clip-text bg-linear-to-t from-black via-gray-900/60 to-transparent select-none"
          style={{
            lineHeight: 0.65,
            transform: 'translateY(25%)',
          }}
        >
          OgaOS
        </p>
      </div>

      <div className="relative z-10 container mx-auto px-6 lg:px-8">
        {/* Main content */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-10 lg:gap-12 mb-16">
          {/* Brand column */}
          <div className="col-span-2 md:col-span-2">
            <Link href="/" className="flex items-center mb-6">
              <img
                src="https://ik.imagekit.io/jwrqb9lqx/TaskiConnect%20Website/OgaOS%20logo.png"
                alt="OgaOS"
                className="h-9 w-auto object-contain"
              />
            </Link>

            <p className="text-gray-400 text-sm leading-relaxed max-w-xs mb-8">
              Your smart business assistant for better money tracking, debt recovery, staff
              management, and credibility building.
            </p>

            {/* Social icons with bottom-up primary blue hover */}
            <div className="flex flex-wrap gap-3">
              {socialLinks.map(({ icon: Icon, href, label }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative flex items-center justify-center w-11 h-11 rounded-lg bg-gray-900/50 hover:bg-gray-800/70 transition-colors overflow-hidden"
                  aria-label={label}
                >
                  {/* Bottom-up blue fill on hover */}
                  <div className="absolute inset-x-0 bottom-0 h-0 bg-primary/70 group-hover:h-full transition-all duration-400 ease-out" />
                  <Icon className="w-5 h-5 text-gray-400 group-hover:text-white relative z-10 transition-colors" />
                </a>
              ))}
            </div>
          </div>

          {/* Link columns */}
          {footerColumns.map((column) => (
            <div key={column.title} className="space-y-4">
              <h4 className="text-white font-semibold text-base">{column.title}</h4>
              <ul className="space-y-3">
                {column.items.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-gray-400 hover:text-white transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom copyright */}
        <div className="pt-12 mt-8 border-t border-gray-800/50 text-center md:text-left text-sm text-gray-500">
          © {new Date().getFullYear()} OgaOS. All rights reserved.
        </div>
      </div>
    </footer>
  )
}
