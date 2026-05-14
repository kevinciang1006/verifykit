import { useState, type ChangeEvent } from 'react'
import { useSubmitDocument } from '../hooks/use-submit-document'
import { Button } from './primitives/button'
import { Card } from './primitives/card'
import styles from '../styles/components.module.css'
import type { DocumentResult } from '../types'

interface Props {
  sessionId: string
  onAdvance: (document: DocumentResult) => void
  onAudit: (type: 'document.uploaded' | 'document.verified' | 'document.retry', data: Record<string, unknown>) => void
}

export function DocumentStep({ sessionId, onAdvance, onAudit }: Props) {
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const mutation = useSubmitDocument(sessionId)

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const next = e.target.files?.[0] ?? null
    setFile(next)
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPreviewUrl(next ? URL.createObjectURL(next) : null)
  }

  const submit = () => {
    if (!file) return
    onAudit('document.uploaded', { fileName: file.name })
    mutation.mutate(
      { fileName: file.name },
      {
        onSuccess: (doc) => {
          onAudit('document.verified', { documentType: doc.documentType, documentNumber: doc.documentNumber })
          onAdvance(doc)
        },
      },
    )
  }

  const retry = () => {
    onAudit('document.retry', { fileName: file?.name ?? null })
    mutation.reset()
    submit()
  }

  return (
    <Card>
      <h2 className={styles.heading}>Upload your ID</h2>
      <p className={styles.subheading}>Take a clear photo of the front of your driver&apos;s licence, passport, or national ID.</p>
      <label className={styles.label} htmlFor="vk-doc-file">ID document</label>
      <input id="vk-doc-file" type="file" accept="image/*" onChange={onFile} aria-label="Upload ID document" />
      {previewUrl && (
        <div style={{ marginTop: 12 }}>
          <img src={previewUrl} alt="Document preview" className={styles.preview} style={{ maxHeight: 220 }} />
        </div>
      )}
      {mutation.isError && (
        <div className={styles.error} role="alert">
          <strong>Upload failed</strong>
          <span>{mutation.error.message}</span>
          <Button onClick={retry}>Retry</Button>
        </div>
      )}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
        <Button onClick={submit} disabled={!file || mutation.isPending}>
          {mutation.isPending ? <><span className={styles.spinner} aria-hidden="true" />&nbsp;Verifying…</> : 'Continue'}
        </Button>
      </div>
    </Card>
  )
}
