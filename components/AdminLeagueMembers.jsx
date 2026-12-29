import { useEffect, useState } from 'react';

export default function AdminLeagueMembers({ disabled, onMessage, onError, initialData }) {
  const [data, setData] = useState(initialData ?? null);
  const [loading, setLoading] = useState(!initialData);
  const [busy, setBusy] = useState('');

  useEffect(() => {
    if (initialData) {
      setData(initialData);
      setLoading(false);
    }
  }, [initialData]);

  async function loadMembers() {
    setLoading(true);
    onError('');
    try {
      const res = await fetch('/api/admin/members', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load league members');
      setData(json);
    } catch (err) {
      onError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function updateMember(body, busyKey) {
    setBusy(busyKey);
    onError('');
    onMessage('');
    try {
      const res = await fetch('/api/admin/members', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Update failed');
      onMessage(json.message || 'Updated.');
      await loadMembers();
    } catch (err) {
      onError(err.message);
    } finally {
      setBusy('');
    }
  }

  if (loading && !data) {
    return (
      <div className="surface-card mt-6 p-4 text-sm text-zinc-400">Loading league members…</div>
    );
  }

  const { members = [], adminCount = 0, participatingCount = 0, registeredCount = 0, scheduleLocked = false } =
    data || {};

  return (
    <div className="surface-card mt-6 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-white">League members</h2>
          <p className="mt-2 text-sm text-zinc-400">
            Grant admin access and choose which teams join the head-to-head season.
          </p>
          <p className="mt-2 text-xs text-zinc-500">
            {registeredCount} registered · {participatingCount} selected for H2H · {adminCount} admin
            {adminCount !== 1 ? 's' : ''}
          </p>
        </div>
        <button type="button" disabled={disabled || loading} onClick={loadMembers} className="btn-ghost text-sm">
          Refresh
        </button>
      </div>

      {scheduleLocked && (
        <p className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          H2H schedule is live — reset the tournament before changing team participation.
        </p>
      )}

      <div className="mt-4 table-scroll rounded-lg border border-white/10">
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase text-zinc-500">
            <tr>
              <th className="px-3 py-2">Team</th>
              <th className="px-3 py-2">Manager</th>
              <th className="px-3 py-2 text-center">H2H</th>
              <th className="px-3 py-2 text-center">Admin</th>
            </tr>
          </thead>
          <tbody>
            {members.map((member) => {
              const adminBusy = busy === `admin-${member.userId}`;
              const teamBusy = busy === `team-${member.teamId}`;
              return (
                <tr key={member.teamId} className="border-t border-white/5">
                  <td className="px-3 py-2 font-medium text-zinc-100">{member.teamName}</td>
                  <td className="px-3 py-2 text-zinc-400">{member.email || '—'}</td>
                  <td className="px-3 py-2 text-center">
                    <button
                      type="button"
                      disabled={disabled || scheduleLocked || teamBusy || !member.userId}
                      onClick={() =>
                        updateMember(
                          {
                            action: 'setParticipating',
                            teamId: member.teamId,
                            participating: !member.participating,
                          },
                          `team-${member.teamId}`
                        )
                      }
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        member.participating
                          ? 'border border-accent-500/40 bg-accent-500/10 text-accent-300'
                          : 'border border-white/10 bg-surface-950 text-zinc-500'
                      }`}
                    >
                      {teamBusy ? '…' : member.participating ? 'In season' : 'Excluded'}
                    </button>
                  </td>
                  <td className="px-3 py-2 text-center">
                    {member.userId ? (
                      <button
                        type="button"
                        disabled={disabled || adminBusy}
                        onClick={() =>
                          updateMember(
                            {
                              action: 'setAdmin',
                              userId: member.userId,
                              isAdmin: !member.isAdmin,
                            },
                            `admin-${member.userId}`
                          )
                        }
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          member.isAdmin
                            ? 'border border-accent-500/40 bg-accent-500/10 text-accent-300'
                            : 'border border-white/10 bg-surface-950 text-zinc-500'
                        }`}
                      >
                        {adminBusy ? '…' : member.isAdmin ? 'Admin' : 'Member'}
                      </button>
                    ) : (
                      <span className="text-xs text-zinc-600">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ul className="mt-4 list-inside list-disc space-y-1 text-xs text-zinc-500">
        <li>At least two teams must stay selected before generating the H2H schedule.</li>
        <li>
          Teams that sign up after the schedule is generated start as Excluded. To add them, reset the tournament,
          include them here, then generate a new schedule.
        </li>
        <li>Removing admin from the last admin account is blocked.</li>
        <li>Demoted admins lose admin access on their next request (log out/in to refresh the navbar badge).</li>
      </ul>
    </div>
  );
}
