import { useState } from 'react'
import { FileTextIcon, SaveIcon, Trash2Icon } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { confirm } from '@/components/common/confirm'
import { readTemplates, writeTemplates, type MailTemplate } from '@/lib/mail-templates'
import type { ComposeDraft } from '@/store/compose'
import { defineMessages, useT } from '@/i18n'

const messages = defineMessages({
  zh: {
    title: '邮件模板',
    button: '模板',
    description: '保存主题、正文和格式，只存在当前浏览器里。',
    descriptionFor: '保存主题、正文和格式，只存在当前浏览器里，仅供 {address} 使用。',
    name: '模板名称',
    saveCurrent: '存为模板',
    emptyDraft: '先写好主题或正文，就能在这里存成模板。',
    empty: '还没有模板',
    use: '使用',
    deleteTemplate: '删除模板 {name}',
    deleteConfirm: '删除模板「{name}」？',
    overwriteConfirm: '已有模板「{name}」，用当前内容覆盖？',
    overwrite: '覆盖',
    templateSaved: '模板已保存',
    applied: '已套用模板「{name}」',
    storageError: '没能保存，浏览器的存储空间可能已满',
    noSubject: '（无主题）',
    text: '纯文本',
    html: 'HTML',
    rich: '富文本',
  },
  en: {
    title: 'Mail templates',
    button: 'Templates',
    description: 'Save the subject, body and format. Kept in this browser only.',
    descriptionFor: 'Save the subject, body and format. Kept in this browser only, for {address}.',
    name: 'Template name',
    saveCurrent: 'Save as template',
    emptyDraft: 'Write a subject or body first, then save it here as a template.',
    empty: 'No templates yet',
    use: 'Use',
    deleteTemplate: 'Delete template {name}',
    deleteConfirm: 'Delete the template “{name}”?',
    overwriteConfirm: 'A template named “{name}” exists. Replace it with the current content?',
    overwrite: 'Replace',
    templateSaved: 'Template saved',
    applied: 'Applied the template “{name}”',
    storageError: 'Could not save. The browser storage may be full',
    noSubject: '(no subject)',
    text: 'Plain text',
    html: 'HTML',
    rich: 'Rich text',
  },
})

const hasText = (draft: ComposeDraft) => !!draft.subject.trim() || !!draft.content.trim()

/** "Templates" button of the composer: save the current draft as a template, or fill the draft from one. */
export function MailTemplates({
  scope,
  address,
  draft,
  onApply,
  disabled,
}: {
  scope: string
  address?: string
  draft: ComposeDraft
  /** Replaces the whole draft */
  onApply: (draft: ComposeDraft) => void
  disabled?: boolean
}) {
  const t = useT(messages)
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [templates, setTemplates] = useState<MailTemplate[]>([])

  const onOpenChange = (next: boolean) => {
    if (next) {
      setTemplates(readTemplates(scope))
      setName('')
    }
    setOpen(next)
  }

  /** Works on what is stored now, which another tab may have changed since the dialog was opened */
  const update = (change: (current: MailTemplate[]) => MailTemplate[]) => {
    try {
      const next = change(readTemplates(scope))
      writeTemplates(scope, next)
      setTemplates(next)
      return true
    } catch {
      toast.error(t('storageError'))
      return false
    }
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    const target = name.trim()
    if (!target) return
    const exists = readTemplates(scope).some((item) => item.name === target)
    if (exists && !(await confirm({ title: t('overwriteConfirm', { name: target }), confirmText: t('overwrite') }))) return
    const { subject, content, contentType } = draft
    if (update((current) => [...current.filter((item) => item.name !== target), { name: target, subject, content, contentType }])) {
      setName('')
      toast.success(t('templateSaved'))
    }
  }

  const remove = async (target: string) => {
    if (!(await confirm({ title: t('deleteConfirm', { name: target }), description: t('irreversible'), destructive: true, confirmText: t('delete') }))) return
    if (update((current) => current.filter((item) => item.name !== target))) toast.success(t('deleted'))
  }

  const apply = ({ name: applied, subject, content, contentType }: MailTemplate) => {
    const previous = draft
    onApply({ ...draft, subject, content, contentType })
    setOpen(false)
    toast(t('applied', { name: applied }), {
      id: 'compose-template',
      action: hasText(previous) ? { label: t('undo'), onClick: () => onApply(previous) } : undefined,
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" disabled={disabled}>
          <FileTextIcon />
          {t('button')}
        </Button>
      </DialogTrigger>
      <DialogContent className="grid-cols-[minmax(0,1fr)] sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('title')}</DialogTitle>
          <DialogDescription className="[overflow-wrap:anywhere]">
            {address ? t('descriptionFor', { address }) : t('description')}
          </DialogDescription>
        </DialogHeader>
        {hasText(draft) ? (
          <form onSubmit={save} className="flex gap-2">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('name')} aria-label={t('name')} maxLength={100} />
            <Button type="submit" disabled={!name.trim()}>
              <SaveIcon />
              {t('saveCurrent')}
            </Button>
          </form>
        ) : (
          <p className="text-sm text-muted-foreground">{t('emptyDraft')}</p>
        )}
        {templates.length === 0 ? (
          <p className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">{t('empty')}</p>
        ) : (
          <ul className="max-h-[45vh] divide-y overflow-y-auto rounded-lg border">
            {templates.map((item) => (
              <li key={item.name} className="flex items-center gap-2 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium" title={item.name}>
                    {item.name}
                  </div>
                  <div className="truncate text-xs text-muted-foreground" title={item.subject}>
                    {t(item.contentType)} · {item.subject || t('noSubject')}
                  </div>
                </div>
                <Button variant="outline" size="sm" onClick={() => apply(item)}>
                  {t('use')}
                </Button>
                <Button variant="ghost" size="icon-sm" onClick={() => remove(item.name)} aria-label={t('deleteTemplate', { name: item.name })}>
                  <Trash2Icon className="text-destructive" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  )
}
