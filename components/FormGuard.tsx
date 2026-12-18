'use client'

import { useRef } from 'react'

export const HONEYPOT_NAME = '_hp'

/**
 * A field real people never see and never fill. Bots that parse the DOM and
 * complete every input give themselves away by putting something in it.
 */
export function HoneypotField() {
  return (
    <input
      type="text"
      name={HONEYPOT_NAME}
      autoComplete="off"
      tabIndex={-1}
      aria-hidden="true"
      style={{
        position: 'absolute',
        left: '-9999px',
        opacity: 0,
        pointerEvents: 'none',
        height: 0,
        width: 0,
      }}
    />
  )
}

/**
 * Phrases typical of agencies and vendors pitching their own services
 * (marketing, SEO, web, lead-gen). Deliberately PHRASES, not single words:
 * a genuine customer can easily write "I found you on your website" or
 * "we need a digital readout", and those must never be blocked.
 *
 * Keep in sync with supabase-block-vendor-leads.sql (the database-level backstop).
 */
export const VENDOR_PITCH_PATTERNS: RegExp[] = [
  /\bseo\b/i,
  /search engine optimi[sz]ation/i,
  /\bppc\b/i,
  /google (ads|ranking|rankings|my business)/i,
  /(first|top) page of google/i,
  /rank(ing)? (higher|#?1|number one)/i,
  /\bbacklinks?\b/i,
  /digital marketing/i,
  /(marketing|advertising|creative|branding|seo|web|digital|lead[- ]?gen(eration)?) agency/i,
  /(seo|web design|digital marketing|lead[- ]?gen(eration)?) (services|company|specialists?|solutions)/i,
  /web ?(site)? ?(design|development|developer|redesign)/i,
  /(redesign|revamp|rebuild|refresh|improve|audit) (your|the) (website|site|web ?presence|online presence)/i,
  /(build|create|design|develop) (you |your |a )?(new )?(website|web ?site|app|mobile app)/i,
  /social media (management|marketing|services|growth|content)/i,
  /content (marketing|creation|writing|strategy)/i,
  /(generate|generating|boost|increase|grow) (more )?(your )?(leads|enquiries|inquiries|traffic|sales pipeline)/i,
  /lead[- ]?generation/i,
  /(cold|outbound) (email|outreach|calling)/i,
  /appointment[- ]?setting/i,
  /guest post/i,
  /\b(ai|artificial intelligence) (automation|agency|agents?|chat ?bots?|consult\w*|receptionist|voice|workflows?|integration|solutions|services|tools?|transformation|implementation|powered (service|solution)s?)\b/i,
  /(automate|streamline|supercharge) (your )?(business|workflow|operations|sales|outreach|customer (service|support))/i,
  /\bchat ?bots?\b/i,
  /(offer|offering|provide|providing) (you )?(our )?(marketing|seo|web|digital|design|lead)/i,
]

/** True if the text reads like a marketing/web/lead-gen vendor soliciting business. */
export function looksLikeVendorPitch(...texts: Array<string | null | undefined | FormDataEntryValue>): boolean {
  const haystack = texts.filter((t): t is string => typeof t === 'string').join(' \n ')
  if (!haystack.trim()) return false
  return VENDOR_PITCH_PATTERNS.some((re) => re.test(haystack))
}

/** Convenience: run the vendor-pitch check over every text field of a form. */
export function formLooksLikeVendorPitch(form: HTMLFormElement | null): boolean {
  if (!form) return false
  const fd = new FormData(form)
  const values: string[] = []
  fd.forEach((v, k) => { if (k !== HONEYPOT_NAME && typeof v === 'string') values.push(v) })
  return looksLikeVendorPitch(...values)
}

/**
 * Returns a check for automated submissions: the honeypot was filled, the
 * form was completed faster than a person physically could, or the message
 * is a marketing/web/lead-gen vendor pitch rather than a customer enquiry.
 *
 * Callers should treat a positive result as a silent success — showing the
 * usual confirmation gives the bot no signal that it was caught.
 */
export function useSpamGuard(minSeconds = 3) {
  const mountedAt = useRef(Date.now())

  return function isSpam(form: HTMLFormElement | null) {
    if (!form) return false
    if (new FormData(form).get(HONEYPOT_NAME)) return true
    if (Date.now() - mountedAt.current < minSeconds * 1000) return true
    if (formLooksLikeVendorPitch(form)) return true
    return false
  }
}
