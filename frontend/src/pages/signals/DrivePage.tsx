import React, { useEffect, useMemo, useState } from 'react'
import { Input } from '../../components/ui/Input'
import { Button } from '../../components/ui/Button'
import { useToast } from '../../components/ui/use-toast'
import { useDriveRecent } from '../../features/signals/drive/hooks'
import { useLocation } from 'react-router-dom'
import type { DriveFile, Paginated } from '../../features/signals/drive/api'
import { useLanguage } from '../../providers/LanguageProvider'

function useQueryParam(name: string) {
  const { search } = useLocation()
  return useMemo(() => new URLSearchParams(search).get(name) ?? '', [search, name])
}

export const DrivePage: React.FC = () => {
  const { toast } = useToast()
  const { lang, t } = useLanguage()
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [q, setQ] = useState('')
  const projectId = useQueryParam('project_id')
  const drive = useDriveRecent(page, pageSize)

  useEffect(() => {
    if (drive.error) {
      const msg = drive.error instanceof Error ? drive.error.message : t('failed_load_files')
      toast({ title: t('drive_error_title'), description: msg, variant: 'error' })
    }
  }, [drive.error, toast])

  const rows: DriveFile[] = useMemo(() => {
    const base: DriveFile[] = (drive.data as Paginated<DriveFile> | undefined)?.items ?? []
    let items = base
    if (projectId) {
      items = items.filter((it: DriveFile) => it.name.toLowerCase().includes(projectId.toLowerCase()))
    }
    if (q) {
      const qq = q.toLowerCase()
      items = items.filter((it: DriveFile) => it.name.toLowerCase().includes(qq))
    }
    return items
  }, [drive.data, q, projectId])

  const total: number = useMemo(() => {
    return (drive.data as Paginated<DriveFile> | undefined)?.total ?? 0
  }, [drive.data])

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">{t('drive_recent')}</h1>

      <div className="flex items-center gap-2 mb-3">
        <Input placeholder={t('search_by_name')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('search_files')} />
        {projectId ? (
          <div className="text-xs opacity-80">{t('project_filter')}: {projectId}</div>
        ) : null}
      </div>

      {drive.isLoading ? (
        <div className="space-y-2">
          <div className="animate-pulse h-4 bg-gray-200/60 dark:bg-gray-800/40 rounded" />
          <div className="animate-pulse h-4 bg-gray-200/60 dark:bg-gray-800/40 rounded" />
          <div className="animate-pulse h-4 bg-gray-200/60 dark:bg-gray-800/40 rounded" />
        </div>
      ) : drive.isError ? (
        <div className="text-sm opacity-80">{t('retry_load_files')} <Button size="sm" variant="secondary" onClick={() => drive.refetch()}>{t('retry')}</Button></div>
      ) : rows.length ? (
        <div className="overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left border-b border-gray-200 dark:border-gray-800">
                <th className="py-2">{t('name')}</th>
                <th className="py-2">{t('type')}</th>
                <th className="py-2">{t('owner')}</th>
                <th className="py-2">{t('last_modified')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((f: DriveFile) => (
                <tr key={f.id} className="border-b border-gray-100 dark:border-gray-900">
                  <td className="py-2">{f.name}</td>
                  <td className="py-2">{f.type ?? '—'}</td>
                  <td className="py-2">{f.owner ?? '—'}</td>
                  <td className="py-2">{new Date(f.updated_at).toLocaleString(lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="text-sm opacity-80">{t('no_results')}</div>
      )}

      {/* Paginación */}
      <div className="mt-4 flex items-center gap-2">
        <Button size="sm" variant="secondary" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>{t('previous')}</Button>
        <span className="text-xs">{t('page')} {page}</span>
        <Button size="sm" variant="secondary" onClick={() => setPage((p) => p + 1)} disabled={page * pageSize >= total}>{t('next_page')}</Button>
        <label className="text-xs">{t('size')}
          <select className="ml-2 border rounded px-1 py-0.5 text-xs" value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))} aria-label={t('page_size')}>
            {[10, 20, 30, 50].map((n) => (<option key={n} value={n}>{n}</option>))}
          </select>
        </label>
      </div>
    </div>
  )
}
