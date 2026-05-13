import type { ReactNode } from 'react'
import styles from '../../styles/components.module.css'

export function Card({ children }: { children: ReactNode }) {
  return <div className={styles.card}>{children}</div>
}
