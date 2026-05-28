import styles from './EmptyState.module.css';

interface Props {
  message: string;
  subtext?: string;
}

export default function EmptyState({ message, subtext }: Props) {
  return (
    <div className={styles.container}>
      <div className={styles.icon}>📚</div>
      <p className={styles.message}>{message}</p>
      {subtext && <p className={styles.subtext}>{subtext}</p>}
    </div>
  );
}
