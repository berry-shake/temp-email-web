import { useNavigate } from 'react-router'
import { CoinsIcon, ShieldAlertIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { AddressText } from '@/components/common/address-text'
import { EmptyState } from '@/components/common/empty-state'
import { RouteFallback } from '@/components/common/route-fallback'
import { ComposeForm } from '@/components/compose/compose-form'
import { SendAccess } from '@/components/compose/send-access'
import { useSendBalance } from '@/hooks/use-send-balance'
import { decodeAddressToken } from '@/lib/address-token'
import { api } from '@/lib/api'
import { errorMessage } from '@/lib/format'
import { mailboxTemplates } from '@/lib/mail-templates'
import { useApp } from '@/store/app'
import { useAuth } from '@/store/auth'
import { defineMessages, useT } from '@/i18n'

const messages = defineMessages({
  zh: {
    balance: '剩余发信额度 {n}',
    balanceFailed: '没能读取发信额度',
    retry: '重试',
    sentTip: '请查看发件箱，如果发送失败，请检查额度或稍后重试。',
  },
  en: {
    balance: '{n} sends left',
    balanceFailed: 'Could not load the send balance',
    retry: 'Try again',
    sentTip: 'Check your sent box. If it failed, check your balance or try again later.',
  },
})

/** `/compose` — write a mail from the current address. */
export default function ComposePage() {
  const t = useT(messages)
  const navigate = useNavigate()
  const address = useApp((s) => s.addressSettings.address)
  const addressId = useAuth((s) => decodeAddressToken(s.jwt)?.address_id)
  const balance = useSendBalance()

  if (!balance.data) {
    if (!balance.isError || balance.isFetching) return <RouteFallback />
    return (
      <EmptyState className="h-full" icon={<ShieldAlertIcon />} title={t('balanceFailed')} description={errorMessage(balance.error)}>
        <Button variant="outline" onClick={() => balance.refetch()}>
          {t('retry')}
        </Button>
      </EmptyState>
    )
  }

  const { send_balance } = balance.data
  if (send_balance <= 0) {
    return (
      <SendAccess
        className="h-full"
        address={address}
        balance={balance.data}
        onRequest={() => api.post('/api/request_send_mail_access', {})}
        onChanged={balance.refetch}
      />
    )
  }

  return (
    <ComposeForm
      fromSlot={
        <div className="flex min-w-0 flex-1 items-center gap-2 py-2">
          {/* phones: wrap the address instead of cutting it, and show the balance as a bare number */}
          <AddressText value={address} className="min-w-0 font-mono text-sm font-medium" />
          <Badge variant="secondary" className="shrink-0 gap-1" title={t('balance', { n: send_balance })}>
            <CoinsIcon className="size-3" />
            <span className="sm:hidden">{send_balance}</span>
            <span className="hidden sm:inline">{t('balance', { n: send_balance })}</span>
          </Badge>
        </div>
      }
      templates={addressId ? { scope: mailboxTemplates(addressId), address } : undefined}
      onSend={(payload) => api.post('/api/send_mail', payload)}
      sentHint={t('sentTip')}
      onSent={() => navigate('/sent')}
    />
  )
}
