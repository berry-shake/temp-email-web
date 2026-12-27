import { readJson } from '@/store/storage'
import type { ComposeDraft } from '@/store/compose'

/** Subject, body and format saved for reuse. Kept in this browser only (same keys and shape as the upstream frontend). */
export type MailTemplate = Pick<ComposeDraft, 'subject' | 'content' | 'contentType'> & { name: string }

const storageKey = (scope: string) => `sendMailTemplates:${scope}`

/** Each mailbox has its own templates; the id keeps them apart from a later mailbox with the same address. */
export const mailboxTemplates = (addressId: number) => `mailbox:${addressId}`
export const ADMIN_TEMPLATES = 'admin'

export const readTemplates = (scope: string): MailTemplate[] => {
  const list = readJson<unknown>(localStorage, storageKey(scope), [])
  return Array.isArray(list) ? list.filter((item) => typeof item?.name === 'string') : []
}

/** Throws when the browser storage is full or unavailable, so the user is not told a template was saved when it was not. */
export const writeTemplates = (scope: string, templates: MailTemplate[]) =>
  localStorage.setItem(storageKey(scope), JSON.stringify(templates))

export const deleteTemplates = (scope: string) => localStorage.removeItem(storageKey(scope))
