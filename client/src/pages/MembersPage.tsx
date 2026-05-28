import { useEffect, useState } from 'react';
import { membersApi } from '../api/client';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import EmptyState from '../components/ui/EmptyState';
import type { Member, BorrowWithDetails, CreateMemberDto } from '../../../shared/src/types';
import styles from './MembersPage.module.css';

export default function MembersPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [memberBorrows, setMemberBorrows] = useState<Record<string, BorrowWithDetails[]>>({});

  const load = async () => {
    try {
      setMembers(await membersApi.getAll());
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const toggleExpand = async (id: string) => {
    if (expanded === id) { setExpanded(null); return; }
    setExpanded(id);
    if (!memberBorrows[id]) {
      const brs = await membersApi.getBorrows(id);
      setMemberBorrows(prev => ({ ...prev, [id]: brs }));
    }
  };

  const handleAdd = async (dto: CreateMemberDto) => {
    await membersApi.create(dto);
    setShowAdd(false);
    load();
  };

  const fmt = (iso: string) => new Date(iso).toLocaleDateString();

  return (
    <div>
      <div className={styles.header}>
        <h1>Members</h1>
        <button className={styles.addBtn} onClick={() => setShowAdd(true)}>+ Add Member</button>
      </div>

      {error && <p className={styles.error}>{error}</p>}
      {loading ? <p className={styles.loading}>Loading…</p> : members.length === 0 ? (
        <EmptyState message="No members yet" subtext="Register the first library member." />
      ) : (
        <div className={styles.tableWrap}>
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Member Since</th>
                <th>Active Borrows</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {members.map(m => (
                <>
                  <tr key={m.id}>
                    <td className={styles.name}>{m.name}</td>
                    <td className={styles.email}>{m.email}</td>
                    <td>{fmt(m.memberSince)}</td>
                    <td>
                      {m.activeBorrows > 0
                        ? <Badge variant="borrowed" label={`${m.activeBorrows} active`} />
                        : <span className={styles.none}>—</span>}
                    </td>
                    <td>
                      <button className={styles.expandBtn} onClick={() => toggleExpand(m.id)}>
                        {expanded === m.id ? 'Hide' : 'View Borrows'}
                      </button>
                    </td>
                  </tr>
                  {expanded === m.id && (
                    <tr key={`${m.id}-exp`}>
                      <td colSpan={5} className={styles.expandedCell}>
                        <MemberBorrows borrows={memberBorrows[m.id]} />
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal isOpen={showAdd} onClose={() => setShowAdd(false)} title="Add New Member">
        <MemberForm onSubmit={handleAdd} onCancel={() => setShowAdd(false)} />
      </Modal>
    </div>
  );
}

function MemberBorrows({ borrows }: { borrows?: BorrowWithDetails[] }) {
  if (!borrows) return <p className={styles.subLoading}>Loading…</p>;
  if (borrows.length === 0) return <p className={styles.subEmpty}>No borrow history.</p>;
  const fmt = (iso: string) => new Date(iso).toLocaleDateString();
  return (
    <table className={styles.subTable}>
      <thead><tr><th>Book</th><th>Borrowed</th><th>Due</th><th>Status</th></tr></thead>
      <tbody>
        {borrows.map(br => (
          <tr key={br.id} className={br.status === 'overdue' ? styles.overdueRow : ''}>
            <td>{br.book.title}</td>
            <td>{fmt(br.borrowedAt)}</td>
            <td>{fmt(br.dueDate)}</td>
            <td><Badge variant={br.status} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function MemberForm({ onSubmit, onCancel }: { onSubmit: (dto: CreateMemberDto) => Promise<void>; onCancel: () => void }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true); setErr('');
    try { await onSubmit({ name, email }); }
    catch (e: unknown) { setErr(e instanceof Error ? e.message : 'Failed'); setSaving(false); }
  };

  return (
    <form onSubmit={submit}>
      <div className={styles.formField}><label>Name<input required value={name} onChange={e => setName(e.target.value)} /></label></div>
      <div className={styles.formField}><label>Email<input required type="email" value={email} onChange={e => setEmail(e.target.value)} /></label></div>
      {err && <p className={styles.error}>{err}</p>}
      <div className={styles.formActions}>
        <button type="button" className={styles.cancelBtn} onClick={onCancel}>Cancel</button>
        <button type="submit" className={styles.addBtn} disabled={saving}>{saving ? 'Saving…' : 'Add Member'}</button>
      </div>
    </form>
  );
}
