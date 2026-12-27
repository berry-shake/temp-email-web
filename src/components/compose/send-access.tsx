import { useState } from 'react'
import { useNavigate } from 'react-router'
import { ClockIcon, LinkIcon, LogInIcon, SendIcon, ShieldAlertIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/common/empty-state'
import type { SendBalance } from '@/hooks/use-send-balance'
import { bindAddressToUser } from '@/lib/api'
import { errorMessage } from '@/lib/format'
import { sanitizeHtml } from '@/lib/sanitize'
import { useApp } from '@/store/app'
import { defineMessages, useT } from '@/i18n'

const messages = defineMessages({
  zh: {
    unavailable: '当前地址暂无发信额度',
    requestTip: '发信权限和额度按邮箱地址独立管理。当前地址 {address} 暂无可用额度，请为此地址申请发信权限或联系管理员。',
    pendingTitle: '发信申请待审核',
    pendingTip: '已为 {address} 提交申请，管理员审核通过后就能发信。',
    revokedTip: '{address} 删除过，原来的发信权限已失效。可以重新申请，由管理员审核；默认额度不会重复发放。',
    bindTip: '把 {address} 绑定到你的账号，就能领取发信额度。',
    claimTip: '登录用户账号并绑定 {address}，就能领取发信额度。',
    request: '申请发信权限',
    pending: '待审核',
    bind: '绑定当前邮箱',
    loginToClaim: '登录领取额度',
    requested: '已提交发信权限申请',
    bound: '已绑定到你的账号',
    adminContact: '管理员联系方式：',
  },
  en: {
    unavailable: 'No send balance for this address',
    requestTip:
      'Send permission and balance are managed per address. {address} has no available balance. Request permission for this address or contact the admin.',
    pendingTitle: 'Request pending review',
    pendingTip: 'Send permission was requested for {address}. You can send once an admin approves it.',
    revokedTip:
      '{address} was deleted before, so its old send permission is void. You can request it again for review; default credits are not granted twice.',
    bindTip: 'Link {address} to your account to claim send credits.',
    claimTip: 'Log in to a user account and link {address} to claim send credits.',
    request: 'Request send access',
    pending: 'Pending review',
    bind: 'Link this mailbox',
    loginToClaim: 'Log in to claim',
    requested: 'Send permission requested',
    bound: 'Linked to your account',
    adminContact: 'Admin contact: ',
  },
})

/** Shown instead of the composer while an address cannot send: why, and what to do about it. */
export function SendAccess({
  address,
  balance,
  onRequest,
  onChanged,
  className,
}: {
  address: string
  balance: SendBalance
  /** Sends the permission request for this address */
  onRequest: () => Promise<unknown>
  /** Reloads the balance */
  onChanged: () => Promise<unknown>
  className?: string
}) {
  const t = useT(messages)
  const navigate = useNavigate()
  const adminContact = useApp((s) => s.openSettings.adminContact)
  const loggedIn = useApp((s) => !!s.userSettings.user_email)
  const [busy, setBusy] = useState(false)
  const pending = balance.send_access_status === 'pending'
  const claim = !!balance.can_claim_send_balance

  const run = async (action: () => Promise<unknown>, success: string) => {
    setBusy(true)
    try {
      await action()
      toast.success(success)
      await onChanged()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  const tip = pending
    ? 'pendingTip'
    : balance.send_access_status === 'revoked'
      ? 'revokedTip'
      : claim
        ? loggedIn
          ? 'bindTip'
          : 'claimTip'
        : 'requestTip'

  return (
    <EmptyState
      className={className}
      icon={pending ? <ClockIcon /> : <ShieldAlertIcon />}
      title={t(pending ? 'pendingTitle' : 'unavailable')}
      description={t(tip, { address })}
    >
      <div className="flex flex-wrap justify-center gap-2">
        {claim &&
          (loggedIn ? (
            <Button onClick={() => run(bindAddressToUser, t('bound'))} disabled={busy}>
              <LinkIcon />
              {t('bind')}
            </Button>
          ) : (
            <Button onClick={() => navigate('/user')}>
              <LogInIcon />
              {t('loginToClaim')}
            </Button>
          ))}
        <Button variant={claim ? 'outline' : 'default'} onClick={() => run(onRequest, t('requested'))} disabled={busy || pending}>
          {busy ? <Spinner /> : pending ? <ClockIcon /> : <SendIcon />}
          {t(pending ? 'pending' : 'request')}
        </Button>
      </div>
      {adminContact && (
        <p className="text-sm text-muted-foreground">
          {t('adminContact')}
          <span className="[&_a]:underline" dangerouslySetInnerHTML={{ __html: sanitizeHtml(adminContact) }} />
        </p>
      )}
    </EmptyState>
  )
}
