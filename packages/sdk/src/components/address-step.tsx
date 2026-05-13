import { useState, type FormEvent } from 'react'
import { useSubmitAddress } from '../hooks/use-submit-address'
import { Button } from './primitives/button'
import { Card } from './primitives/card'
import { Input } from './primitives/input'
import styles from '../styles/components.module.css'
import type { AddressResult } from '../types'

interface Props {
  sessionId: string
  onAdvance: (address: AddressResult) => void
  onAudit: (type: 'address.submitted' | 'address.retry', data: Record<string, unknown>) => void
}

export function AddressStep({ sessionId, onAdvance, onAudit }: Props) {
  const [country, setCountry] = useState('ID')
  const [line1, setLine1] = useState('Jl. Sudirman No. 28')
  const [city, setCity] = useState('Jakarta')
  const [postalCode, setPostalCode] = useState('12190')
  const mutation = useSubmitAddress(sessionId)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    onAudit('address.submitted', { country, city })
    mutation.mutate({ country, line1, city, postalCode }, { onSuccess: (a) => onAdvance(a) })
  }

  const retry = () => {
    onAudit('address.retry', {})
    mutation.reset()
    mutation.mutate({ country, line1, city, postalCode }, { onSuccess: (a) => onAdvance(a) })
  }

  return (
    <Card>
      <h2 className={styles.heading}>Confirm your address</h2>
      <p className={styles.subheading}>We cross-check this against your ID record.</p>
      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Input label="Country" value={country} onChange={(e) => setCountry(e.target.value)} required maxLength={2} />
        <Input label="Address line 1" value={line1} onChange={(e) => setLine1(e.target.value)} required />
        <Input label="City" value={city} onChange={(e) => setCity(e.target.value)} required />
        <Input label="Postal code" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} required />
        {mutation.isError && (
          <div className={styles.error} role="alert">
            <strong>Lookup failed</strong>
            <span>{mutation.error.message}</span>
            <Button type="button" onClick={retry}>Retry</Button>
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? <><span className={styles.spinner} aria-hidden="true" />&nbsp;Checking…</> : 'Submit'}
          </Button>
        </div>
      </form>
    </Card>
  )
}
