import styles from './Badge.module.css';

type Variant = 'available' | 'borrowed' | 'overdue' | 'returned' | 'active';

interface Props {
  variant: Variant;
  label?: string;
}

const defaultLabels: Record<Variant, string> = {
  available: 'Available',
  borrowed:  'Borrowed',
  overdue:   'Overdue',
  returned:  'Returned',
  active:    'Active',
};

export default function Badge({ variant, label }: Props) {
  return (
    <span className={`${styles.badge} ${styles[variant]}`}>
      {label ?? defaultLabels[variant]}
    </span>
  );
}
