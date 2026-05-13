import type { InputHTMLAttributes } from 'react'
import styles from '../../styles/components.module.css'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
}

export function Input({ label, id, className, ...rest }: InputProps) {
  const inputId = id ?? `vk-input-${label.toLowerCase().replace(/\s+/g, '-')}`
  return (
    <div>
      <label htmlFor={inputId} className={styles.label}>{label}</label>
      <input {...rest} id={inputId} className={[styles.input, className ?? ''].filter(Boolean).join(' ')} />
    </div>
  )
}
