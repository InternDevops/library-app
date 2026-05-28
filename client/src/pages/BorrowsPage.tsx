import { useEffect, useRef, useState } from 'react';
import { borrowsApi } from '../api/client';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import type { BorrowWithDetails } from '../../../shared/src/types';
import styles from './BorrowsPage.module.css';

type Tab = 'active' | 'all';

export default function BorrowsPage() {
  const [tab, setTab] = useState<Tab>('active');
  const [borrows, setBorrows] = useState<BorrowWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [returningId, setReturningId] = useState<string | null>(null);
  // Synchronous in-flight flag (see BookDetailPage for full rationale).
  const inFlightReturnId = useRef<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      // Always fetch all borrows; filter client-side so stats are accurate across both tabs
      const data = await borrowsApi.getAll();
      setBorrows(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [tab]);

  const handleReturn = async (id: string) => {
    if (inFlightReturnId.current) return;
    inFlightReturnId.current = id;
    setReturningId(id);
    setError('');
    let succeeded = false;
    try {
      await borrowsApi.return(id);
      succeeded = true;
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to return');
    }
    // Release the button as soon as the mutation settles — load() failures
    // should not strand the button or mask the success of the return itself.
    inFlightReturnId.current = null;
    setReturningId(null);
    if (succeeded) {
      try { await load(); }
      catch { setError('Return succeeded but failed to refresh — please reload'); }
    }
  };

  const fmt = (iso: string) => new Date(iso).toLocaleDateString();

  const displayBorrows = tab === 'active'
    ? borrows.filter(b => b.status !== 'returned')
    : borrows;

  return (
    <div>
      <div className={styles.header}>
        <h1>Borrows</h1>
        <div className={styles.stats}>
          <span>{borrows.filter(b => b.status === 'active').length} active</span>
          <span className={styles.overdueStat}>{borrows.filter(b => b.status === 'overdue').length} overdue</span>
        </div>
      </div>

      <div className={styles.tabs}>
        <button className={tab === 'active' ? styles.activeTab : styles.tab} onClick={() => setTab('active')}>Active</button>
        <button className={tab === 'all' ? styles.activeTab : styles.tab} onClick={() => setTab('all')}>All History</button>
      </div>

      {error && <p className={styles.error}>{error}</p>}
      {loading ? <p className={styles.loading}>Loading…</p> : displayBorrows.length === 0 ? (
        <EmptyState message="No borrows found" />
      ) : (
        <div className={styles.tableWrap}>
          <table>
            <thead>
              <tr>
                <th>Book</th>
                <th>Member</th>
                <th>Borrowed</th>
                <th>Due</th>
                {tab === 'all' && <th>Returned</th>}
                <th>Status</th>
                {tab === 'active' && <th></th>}
              </tr>
            </thead>
            <tbody>
              {displayBorrows.map(br => (
                <tr key={br.id} className={br.status === 'overdue' ? styles.overdueRow : ''}>
                  <td className={styles.bookTitle}>{br.book.title}</td>
                  <td>{br.member.name}</td>
                  <td>{fmt(br.borrowedAt)}</td>
                  <td>{fmt(br.dueDate)}</td>
                  {tab === 'all' && <td>{br.returnedAt ? fmt(br.returnedAt) : '—'}</td>}
                  <td><Badge variant={br.status} /></td>
                  {tab === 'active' && (
                    <td>
                      <button
                        className={styles.returnBtn}
                        disabled={returningId === br.id}
                        onClick={() => handleReturn(br.id)}
                      >
                        {returningId === br.id ? 'Returning…' : 'Return'}
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
