'use client'

import { getNigeriaLGAs, getNigeriaStates, registerUser } from '@/lib/api/auth'
import { registerSchema, SignUpFormInput } from '@/lib/validators/auth'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { HUMAN_CHECK_SITE_KEY, HumanCheck } from '@/components/auth/HumanCheck'
import { authButtonStyle } from '@/components/auth/AuthShell'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  ArrowRight,
  Building2,
  Check,
  ChevronDown,
  Globe,
  Lock,
  Mail,
  Map,
  MapPin,
  Phone,
  Search,
  Tag,
  User,
} from 'lucide-react'
import Link from 'next/link'
import { storedReferral } from '@/lib/api/affiliate'

// ─────────────────────────────────────────────────────────
// Business categories
// ─────────────────────────────────────────────────────────

const BUSINESS_CATEGORIES = [
  'Agriculture & Farming',
  'Automotive & Vehicles',
  'Beauty & Personal Care',
  'Cleaning & Laundry',
  'Construction & Real Estate',
  'Consulting & Professional Services',
  'Education & Training',
  'Electronics & Gadgets',
  'Entertainment & Events',
  'Fashion & Clothing',
  'Food & Beverages',
  'Furniture & Home Decor',
  'General Merchandise / Provisions',
  'Healthcare & Pharmacy',
  'Hotels & Hospitality',
  'ICT & Software',
  'Jewellery & Accessories',
  'Logistics & Delivery',
  'Manufacturing',
  'Media & Advertising',
  'Oil & Gas',
  'Photography & Videography',
  'Printing & Publishing',
  'Religious Organisation',
  'Repairs & Maintenance',
  'Restaurant & Catering',
  'Retail & Wholesale',
  'Security Services',
  'Skincare & Cosmetics',
  'Supermarket & Grocery',
  'Tailoring & Fashion Design',
  'Telecommunications',
  'Transport & Haulage',
  'Travel & Tourism',
  'Veterinary & Pet Services',
  'Other',
]

// ─────────────────────────────────────────────────────────
// Reusable searchable combobox
// ─────────────────────────────────────────────────────────

interface SearchableDropdownProps {
  id: string
  value: string
  placeholder: string
  options: string[]
  disabled?: boolean
  isLoading?: boolean
  onChange: (val: string) => void
}

function SearchableDropdown({
  id,
  value,
  placeholder,
  options,
  disabled = false,
  isLoading = false,
  onChange,
}: SearchableDropdownProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  const filtered = query.trim()
    ? options.filter((o) => o.toLowerCase().includes(query.toLowerCase()))
    : options

  // Close on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
        setQuery('')
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  // Focus search input when opened
  useEffect(() => {
    if (open) {
      setTimeout(() => searchRef.current?.focus(), 50)
    }
  }, [open])

  const handleSelect = (option: string) => {
    onChange(option)
    setOpen(false)
    setQuery('')
  }

  const triggerClass =
    'w-full h-11 flex items-center justify-between px-3 bg-white/5 border border-white/10 text-white rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary disabled:opacity-40 disabled:cursor-not-allowed'

  return (
    <div ref={containerRef} className="relative">
      <button
        id={id}
        type="button"
        disabled={disabled || isLoading}
        className={triggerClass}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className={value ? 'text-white' : 'text-gray-600'}>
          {isLoading ? 'Loading…' : value || placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-gray-500 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="absolute z-50 mt-1 w-full rounded-lg border border-white/10 bg-zinc-900 shadow-xl overflow-hidden">
          {/* Search input */}
          <div className="flex items-center gap-2 px-3 py-2 border-b border-white/10">
            <Search className="w-3.5 h-3.5 text-gray-500 shrink-0" />
            <input
              ref={searchRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search…"
              className="flex-1 bg-transparent text-sm text-white placeholder-gray-600 outline-none"
            />
          </div>

          {/* Options list */}
          <ul role="listbox" className="max-h-52 overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <li className="px-3 py-2 text-sm text-gray-500">No results</li>
            ) : (
              filtered.map((option) => (
                <li
                  key={option}
                  role="option"
                  aria-selected={value === option}
                  onClick={() => handleSelect(option)}
                  className="flex items-center justify-between px-3 py-2 text-sm text-white cursor-pointer hover:bg-white/10 transition-colors"
                >
                  {option}
                  {value === option && <Check className="w-3.5 h-3.5 text-primary" />}
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────
// Misc helpers
// ─────────────────────────────────────────────────────────

const inputClass =
  'pl-10 h-11 bg-white/5 border-white/10 text-white placeholder-gray-600 focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-xl transition-all'
const labelClass = 'text-xs font-medium text-gray-400 uppercase tracking-wide'

function FieldIcon({ icon: Icon }: { icon: React.ElementType }) {
  return (
    <Icon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
  )
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-xs text-red-400 mt-1">{message}</p>
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[10px] font-semibold tracking-widest text-gray-600 uppercase mb-3">
      {children}
    </p>
  )
}

// ─────────────────────────────────────────────────────────
// Main form
// ─────────────────────────────────────────────────────────

export default function RegisterForm() {
  const router = useRouter()
  const [selectedState, setSelectedState] = useState<string>('')

  const form = useForm<SignUpFormInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      first_name: '',
      last_name: '',
      phone_number: '',
      email: '',
      password: '',
      confirmPassword: '',
      business_name: '',
      business_category: '',
      street: '',
      city_town: '',
      local_government: '',
      state: '',
      country: 'Nigeria',
      referral_code: '',
    },
  })

  // An affiliate link remembered in this browser fills in the referral code.
  useEffect(() => {
    const code = storedReferral()
    if (code && !form.getValues('referral_code')) form.setValue('referral_code', code)
  }, [form])

  // States — fetched once, cached forever (static data)
  const { data: states = [], isLoading: statesLoading } = useQuery({
    queryKey: ['nigeria-states'],
    queryFn: getNigeriaStates,
    staleTime: Infinity,
    gcTime: Infinity,
  })

  // LGAs — fetched per state, cached forever
  const { data: lgas = [], isLoading: lgasLoading } = useQuery({
    queryKey: ['nigeria-lgas', selectedState],
    queryFn: () => getNigeriaLGAs(selectedState),
    enabled: !!selectedState,
    staleTime: Infinity,
    gcTime: Infinity,
  })

  const [humanToken, setHumanToken] = useState('')
  const [humanReset, setHumanReset] = useState(0)
  const onHumanToken = useCallback((t: string) => setHumanToken(t), [])

  const mutation = useMutation({
    mutationFn: async (values: SignUpFormInput) => {
      // Strip confirmPassword — backend doesn't want it
      const { confirmPassword, ...payload } = values
      return registerUser(payload, humanToken)
    },
    onSuccess: (_, variables) => {
      // registerUser now throws on any failure, so this only runs on true success.
      // Pass the email as a query param so the verify page can offer a resend button.
      router.push(`/auth/signupsuccess?email=${encodeURIComponent(variables.email)}`)
    },
    onError: (err: unknown) => {
      // Pull the message from our enriched error or fall back gracefully
      const anyErr = err as {
        response?: { data?: { message?: string; error?: string } }
        message?: string
      }
      const message =
        anyErr?.response?.data?.message ||
        anyErr?.response?.data?.error ||
        anyErr?.message ||
        'Registration failed. Please check your details.'
      toast.error(message)
      setHumanReset((n) => n + 1)
    },
  })

  const onSubmit = (data: SignUpFormInput) => {
    if (HUMAN_CHECK_SITE_KEY && !humanToken) {
      toast.error('Please complete the "Verify you are human" check.')
      return
    }
    mutation.mutate(data)
  }

  return (
    <>
      {/* Header */}
      <div className="mb-8">
        <div className="mb-5 inline-flex size-12 items-center justify-center rounded-2xl" style={authButtonStyle}>
          <Building2 className="size-5 text-white" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight">Create your account</h1>
        <p className="mt-1.5 text-sm text-gray-400">Start managing your business like an Oga. It only takes a few minutes.</p>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" noValidate>
        {/* ── Personal Information ── */}
        <section>
          <SectionLabel>Personal Information</SectionLabel>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="first_name" className={labelClass}>
                First Name *
              </Label>
              <div className="relative">
                <FieldIcon icon={User} />
                <Input
                  id="first_name"
                  {...form.register('first_name')}
                  className={inputClass}
                  placeholder="Oga"
                  autoComplete="given-name"
                />
              </div>
              <FieldError message={form.formState.errors.first_name?.message} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="last_name" className={labelClass}>
                Last Name *
              </Label>
              <div className="relative">
                <FieldIcon icon={User} />
                <Input
                  id="last_name"
                  {...form.register('last_name')}
                  className={inputClass}
                  placeholder="Tunde"
                  autoComplete="family-name"
                />
              </div>
              <FieldError message={form.formState.errors.last_name?.message} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="phone_number" className={labelClass}>
                Phone Number *
              </Label>
              <div className="relative">
                <FieldIcon icon={Phone} />
                <Input
                  id="phone_number"
                  {...form.register('phone_number')}
                  className={inputClass}
                  placeholder="+234 80X XXX XXXX"
                  autoComplete="tel"
                  inputMode="tel"
                />
              </div>
              <FieldError message={form.formState.errors.phone_number?.message} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email" className={labelClass}>
                Email *
              </Label>
              <div className="relative">
                <FieldIcon icon={Mail} />
                <Input
                  id="email"
                  {...form.register('email')}
                  type="email"
                  className={inputClass}
                  placeholder="you@business.com"
                  autoComplete="email"
                />
              </div>
              <FieldError message={form.formState.errors.email?.message} />
            </div>
          </div>
        </section>

        {/* ── Security ── */}
        <section>
          <SectionLabel>Security</SectionLabel>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="password" className={labelClass}>
                Password *
              </Label>
              <div className="relative">
                <FieldIcon icon={Lock} />
                <Input
                  id="password"
                  {...form.register('password')}
                  type="password"
                  className={inputClass}
                  placeholder="••••••••"
                  autoComplete="new-password"
                />
              </div>
              <FieldError message={form.formState.errors.password?.message} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword" className={labelClass}>
                Confirm Password *
              </Label>
              <div className="relative">
                <FieldIcon icon={Lock} />
                <Input
                  id="confirmPassword"
                  {...form.register('confirmPassword')}
                  type="password"
                  className={inputClass}
                  placeholder="••••••••"
                  autoComplete="new-password"
                />
              </div>
              <FieldError message={form.formState.errors.confirmPassword?.message} />
            </div>
          </div>
        </section>

        {/* ── Business Details ── */}
        <section>
          <SectionLabel>Business Details</SectionLabel>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="business_name" className={labelClass}>
                Business Name *
              </Label>
              <div className="relative">
                <FieldIcon icon={Building2} />
                <Input
                  id="business_name"
                  {...form.register('business_name')}
                  className={inputClass}
                  placeholder="Tunde Ventures"
                />
              </div>
              <FieldError message={form.formState.errors.business_name?.message} />
            </div>

            <div className="space-y-1.5">
              <Label className={labelClass}>Category *</Label>
              <SearchableDropdown
                id="business_category"
                value={form.watch('business_category')}
                placeholder="Select category"
                options={BUSINESS_CATEGORIES}
                onChange={(val) =>
                  form.setValue('business_category', val, { shouldValidate: true })
                }
              />
              <FieldError message={form.formState.errors.business_category?.message} />
            </div>
          </div>
        </section>

        {/* ── Business Address ── */}
        <section>
          <SectionLabel>Business Address</SectionLabel>
          <div className="space-y-4">
            {/* Street */}
            <div className="space-y-1.5">
              <Label htmlFor="street" className={labelClass}>
                Street *
              </Label>
              <div className="relative">
                <FieldIcon icon={MapPin} />
                <Input
                  id="street"
                  {...form.register('street')}
                  className={inputClass}
                  placeholder="12 Allen Avenue"
                  autoComplete="street-address"
                />
              </div>
              <FieldError message={form.formState.errors.street?.message} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* City / Town */}
              <div className="space-y-1.5">
                <Label htmlFor="city_town" className={labelClass}>
                  City / Town *
                </Label>
                <div className="relative">
                  <FieldIcon icon={Map} />
                  <Input
                    id="city_town"
                    {...form.register('city_town')}
                    className={inputClass}
                    placeholder="Ikeja"
                    autoComplete="address-level2"
                  />
                </div>
                <FieldError message={form.formState.errors.city_town?.message} />
              </div>

              {/* State — searchable dropdown via API */}
              <div className="space-y-1.5">
                <Label className={labelClass}>State *</Label>
                <SearchableDropdown
                  id="state"
                  value={form.watch('state')}
                  placeholder="Select state"
                  options={states}
                  isLoading={statesLoading}
                  onChange={(val) => {
                    setSelectedState(val)
                    form.setValue('state', val, { shouldValidate: true })
                    form.setValue('local_government', '', { shouldValidate: false })
                  }}
                />
                <FieldError message={form.formState.errors.state?.message} />
              </div>

              {/* LGA — searchable dropdown via API, depends on state */}
              <div className="space-y-1.5">
                <Label className={labelClass}>Local Government *</Label>
                <SearchableDropdown
                  id="local_government"
                  value={form.watch('local_government')}
                  placeholder={!selectedState ? 'Select state first' : 'Select LGA'}
                  options={lgas}
                  disabled={!selectedState}
                  isLoading={lgasLoading}
                  onChange={(val) =>
                    form.setValue('local_government', val, { shouldValidate: true })
                  }
                />
                <FieldError message={form.formState.errors.local_government?.message} />
              </div>

              {/* Country — pre-filled, editable */}
              <div className="space-y-1.5">
                <Label htmlFor="country" className={labelClass}>
                  Country *
                </Label>
                <div className="relative">
                  <FieldIcon icon={Globe} />
                  <Input
                    id="country"
                    {...form.register('country')}
                    className={inputClass}
                    autoComplete="country-name"
                  />
                </div>
                <FieldError message={form.formState.errors.country?.message} />
              </div>
            </div>
          </div>
        </section>

        {/* ── Referral Code — last ── */}
        <section>
          <SectionLabel>Referral</SectionLabel>
          <div className="space-y-1.5">
            <Label htmlFor="referral_code" className={labelClass}>
              Referral Code (optional)
            </Label>
            <div className="relative">
              <FieldIcon icon={Tag} />
              <Input
                id="referral_code"
                {...form.register('referral_code')}
                className={inputClass}
                placeholder="e.g. OG1234"
              />
            </div>
          </div>
        </section>

        <HumanCheck onToken={onHumanToken} resetKey={humanReset} />

        {/* Submit */}
        <Button
          type="submit"
          disabled={mutation.isPending}
          className="w-full h-12 font-semibold rounded-xl text-white shadow-lg shadow-blue-900/30 transition-all hover:opacity-90 active:scale-[0.99]"
          style={authButtonStyle}
        >
          {mutation.isPending ? 'Creating account…' : 'Create Account'}
          <ArrowRight className="ml-2 w-4 h-4" />
        </Button>

        <p className="text-center text-sm text-gray-500">
          Already have an account?{' '}
          <Link
            href="/auth/login"
            className="text-primary hover:text-primary/80 font-medium transition-colors"
          >
            Sign in
          </Link>
        </p>
      </form>
    </>
  )
}
