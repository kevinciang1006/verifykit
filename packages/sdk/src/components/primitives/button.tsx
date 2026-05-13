import type { ButtonHTMLAttributes } from 'react'
import styles from '../../styles/components.module.css'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary'
}

export function Button({ variant = 'primary', className, ...rest }: ButtonProps) {
  const cls = [styles.button, variant === 'secondary' ? styles.buttonSecondary : '', className ?? ''].filter(Boolean).join(' ')
  return <button {...rest} className={cls} />
}
