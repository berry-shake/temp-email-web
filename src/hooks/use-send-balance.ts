import { useQuery } from '@tanstack/react-query'
import { ApiError, api } from '@/lib/api'
import { useApp } from '@/store/app'

export type SendBalance = {
  send_balance: number
  /** `pending`: waiting for an admin. `revoked`: the mailbox was deleted and created again, its old permission is void. */
  send_access_status?: 'pending' | 'revoked'
  /** Default credits are only given to mailboxes linked to a user account, and this one is not linked yet */
  can_claim_send_balance?: boolean
}

const fetchSendBalance = async (): Promise<SendBalance> => {
  try {
    return await api.get<SendBalance>('/api/send_balance')
  } catch (error) {
    // Workers before upstream #1332 have no such endpoint and return the balance with the mailbox settings
    if (!(error instanceof ApiError) || error.status !== 404) throw error
    const { send_balance } = await api.get<{ send_balance?: number }>('/api/settings')
    return { send_balance: send_balance || 0 }
  }
}

/** Send balance of the current mailbox. Always checked again on mount: sending, redeeming and admins change it. */
export function useSendBalance(enabled = true) {
  const address = useApp((s) => s.addressSettings.address)
  return useQuery({
    queryKey: ['mailbox', address, 'send-balance'],
    queryFn: fetchSendBalance,
    enabled: enabled && !!address,
    refetchOnMount: 'always',
  })
}
