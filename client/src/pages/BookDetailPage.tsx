import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { booksApi, membersApi, borrowsApi } from '../api/client';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import type { Book, Member, BorrowWithDetails } from '../../../shared/src/types';
import { safeColor } from '../utils/safeColor';
import styles from './BookDetailPage.module.css';

export default function BookDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [book, setBook] = useState<Book | null>(null);
  const [borrows, setBorrows] = useState<BorrowWithDetails[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [selectedMember, setSelectedMember] = useState('');
  const [borrowing, setBorrowing] = useState(false);
  const [returningId, setReturningId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  // useRef gives synchronous in-flight flags — React state updates are async,
  // so two clicks fired in the same render cycle would both see the old
  // `borrowing`/`returningId` value through their closure and both proceed.
  const inFlightBorrow = useRef(false);
  const inFlightReturnId = useRef<string | null>(null);

  const loadAll = async () => {
    if (!id) return;
    try {
      const [b, brs, ms] = await Promise.all([
        booksApi.getById(id),
        booksApi.getBorrows(id),
        membersApi.getAll(),
      ]);
      setBook(b);
      setBorrows(brs);
      setMembers(ms);
      if (ms.length > 0) setSelectedMember(ms[0].id);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAll(); }, [id]);

  const handleBorrow = async () => {
    if (!id || !selectedMember || inFlightBorrow.current) return;
    inFlightBorrow.current = true;           // synchronous — blocks immediate double-clicks
    setBorrowing(true);
    setError('');
    let succeeded = false;
    try {
      await borrowsApi.borrow({ bookId: id, memberId: selectedMember });
      succeeded = true;
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to borrow');
    }
    // Release the button as soon as the mutation settles, regardless of
    // whether the follow-up GET succeeds. Otherwise a transient load() failure
    // would strand the button in its disabled state and leave the UI showing
    // stale data with no way to retry.
    inFlightBorrow.current = false;
    setBorrowing(false);
    if (succeeded) {
      try { await loadAll(); }
      catch { setError('Borrow succeeded but failed to refresh — please reload'); }
    }
  };

  const handleReturn = async (borrowId: string) => {
    if (inFlightReturnId.current) return;
    inFlightReturnId.current = borrowId;     // synchronous — blocks immediate double-clicks
    setReturningId(borrowId);
    setError('');
    let succeeded = false;
    try {
      await borrowsApi.return(borrowId);
      succeeded = true;
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to return');
    }
    inFlightReturnId.current = null;
    setReturningId(null);
    if (succeeded) {
      try { await loadAll(); }
      catch { setError('Return succeeded but failed to refresh — please reload'); }
    }
  };

  const handleDelete = async () => {
    if (!id || !book) return;
    if (!confirm(`Delete "${book.title}"?`)) return;
    try {
      await booksApi.delete(id);
      navigate('/books');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to delete');
    }
  };

  if (loading) return <p className={styles.loading}>Loading…</p>;
  if (!book) return <p className={styles.loading}>Book not found.</p>;

  const activeBorrows = borrows.filter(b => b.status !== 'returned');
  const history = borrows.filter(b => b.status === 'returned');

  const fmt = (iso: string) => new Date(iso).toLocaleDateString();

  return (
    <div>
      <button className={styles.back} onClick={() => navigate('/books')}>← Back to Books</button>

      <div className={styles.detailCard}>
        <div className={styles.cover} style={{ background: safeColor(book.coverColor) }} />
        <div className={styles.meta}>
          <h1>{book.title}</h1>
          <p className={styles.author}>{book.author}</p>
          <div className={styles.tags}>
            <span className={styles.tag}>{book.genre}</span>
            <span className={styles.tag}>{book.publishedYear}</span>
            <span className={styles.tag}>ISBN: {book.isbn}</span>
          </div>
          <p className={styles.copies}>
            {book.availableCopies > 0
              ? <Badge variant="available" label={`${book.availableCopies} of ${book.totalCopies} available`} />
              : <Badge variant="borrowed" label={`0 of ${book.totalCopies} available`} />}
          </p>

          {book.availableCopies > 0 && members.length > 0 && (
            <div className={styles.borrowForm}>
              <select value={selectedMember} onChange={e => setSelectedMember(e.target.value)}>
                {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
              <button className={styles.borrowBtn} onClick={handleBorrow} disabled={borrowing}>
                {borrowing ? 'Borrowing…' : 'Borrow This Book'}
              </button>
            </div>
          )}

          {error && <p className={styles.error}>{error}</p>}

          <button className={styles.deleteBtn} onClick={handleDelete}>Delete Book</button>
        </div>
      </div>

      <section className={styles.section}>
        <h2>Active Borrows ({activeBorrows.length})</h2>
        {activeBorrows.length === 0 ? (
          <EmptyState message="No active borrows" />
        ) : (
          <table>
            <thead><tr><th>Member</th><th>Borrowed</th><th>Due</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {activeBorrows.map(br => (
                <tr key={br.id} className={br.status === 'overdue' ? styles.overdueRow : ''}>
                  <td>{br.member.name}</td>
                  <td>{fmt(br.borrowedAt)}</td>
                  <td>{fmt(br.dueDate)}</td>
                  <td><Badge variant={br.status} /></td>
                  <td>
                    <button
                      className={styles.returnBtn}
                      disabled={returningId === br.id}
                      onClick={() => handleReturn(br.id)}
                    >
                      {returningId === br.id ? 'Returning…' : 'Return'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {history.length > 0 && (
        <section className={styles.section}>
          <h2>Borrow History</h2>
          <table>
            <thead><tr><th>Member</th><th>Borrowed</th><th>Returned</th></tr></thead>
            <tbody>
              {history.map(br => (
                <tr key={br.id}>
                  <td>{br.member.name}</td>
                  <td>{fmt(br.borrowedAt)}</td>
                  <td>{br.returnedAt ? fmt(br.returnedAt) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
