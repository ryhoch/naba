"use client";

import { useState, useEffect, useCallback } from "react";
import ImageUpload from "@/components/ImageUpload";
import { toYouTubeEmbed } from "@/lib/youtube";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Team {
  id: string;
  name: string;
  abbreviation: string | null;
  logoUrl: string | null;
  division: string | null;
  wins: number;
  losses: number;
}

interface Player {
  id: string;
  name: string;
  teamId: string;
  position: string | null;
  jerseyNumber: number | null;
  headshotUrl: string | null;
  isActive: boolean;
  isSubstitute: boolean;
  seasonPPG: number | null;
  team: { id: string; name: string; abbreviation: string | null };
}

interface Game {
  id: string;
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number | null;
  awayScore: number | null;
  playedAt: string | null;
  status: string;
  week: number | null;
  season: string;
  homeTeam: Team;
  awayTeam: Team;
}

interface Post {
  id: string;
  title: string;
  content: string;
  excerpt: string;
  imageUrl: string | null;
  videoUrl: string | null;
  authorName: string;
  published: boolean;
  createdAt: string;
}

interface VideoConfig {
  id: string;
  type: string;
  title: string;
  url: string;
  sortOrder: number;
  createdAt: string;
}

interface StatEntry {
  id: string;
  playerId: string;
  points: number;
  rebounds: number;
  assists: number;
  blocks: number;
  offRebounds: number;
  defRebounds: number;
  fgMade: number;
  fgAttempted: number;
  twoPointMade: number;
  twoPointAttempted: number;
  steals: number;
  dunks: number;
  airballs: number;
  player: { id: string; name: string; teamId: string };
}

interface StatRow {
  points: number;
  rebounds: number;
  assists: number;
  blocks: number;
  offRebounds: number;
  defRebounds: number;
  fgMade: number;
  fgAttempted: number;
  twoPointMade: number;
  twoPointAttempted: number;
  steals: number;
  dunks: number;
  airballs: number;
}

// ─── Shared primitives ────────────────────────────────────────────────────────

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-muted text-[11px] font-heading tracking-widest mb-1">
        {label}
      </label>
      {children}
    </div>
  );
}

const inputCls =
  "w-full bg-[#0d0f14] border border-[#1e2230] text-white text-sm rounded px-3 py-2 focus:outline-none focus:border-[#C8102E] transition-colors";

function StatusMsg({ msg }: { msg: string | null }) {
  if (!msg) return null;
  const isErr = msg.startsWith("Error");
  return (
    <p className={`text-sm mt-3 ${isErr ? "text-red-400" : "text-green-400"}`}>{msg}</p>
  );
}

function SubmitBtn({ loading, label }: { loading: boolean; label: string }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="bg-[#C8102E] text-white font-heading font-bold text-sm px-5 py-2 rounded hover:bg-[#a50d25] transition-colors disabled:opacity-50"
    >
      {loading ? "Saving…" : label}
    </button>
  );
}

function ActionBtn({
  onClick,
  label,
  color = "blue",
}: {
  onClick: () => void;
  label: string;
  color?: "blue" | "red" | "gray";
}) {
  const cls =
    color === "red"
      ? "text-red-400 hover:text-red-300"
      : color === "gray"
      ? "text-muted hover:text-white"
      : "text-[#1B4FA8] hover:text-white";
  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-xs font-heading font-semibold transition-colors ${cls}`}
    >
      {label}
    </button>
  );
}

// ─── Tab 1: Teams ─────────────────────────────────────────────────────────────

function TeamsTab() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [form, setForm] = useState({ name: "", abbreviation: "", logoUrl: "", division: "A" });
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ name: "", abbreviation: "", logoUrl: "", division: "A" });
  const [editMsg, setEditMsg] = useState<string | null>(null);

  const fetchTeams = useCallback(async () => {
    const res = await fetch("/api/teams");
    if (res.ok) setTeams(await res.json());
  }, []);

  useEffect(() => { fetchTeams(); }, [fetchTeams]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setMsg(null);
    try {
      const res = await fetch("/api/admin/teams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: form.name, abbreviation: form.abbreviation, logoUrl: form.logoUrl || undefined, division: form.division }),
      });
      if (!res.ok) {
        const d = await res.json();
        setMsg("Error: " + (d.error?.formErrors?.[0] ?? d.error ?? "Failed"));
      } else {
        setMsg("Team created.");
        setForm({ name: "", abbreviation: "", logoUrl: "", division: "A" });
        fetchTeams();
      }
    } finally { setLoading(false); }
  }

  function startEdit(t: Team) {
    setEditingId(t.id);
    setEditForm({ name: t.name, abbreviation: t.abbreviation ?? "", logoUrl: t.logoUrl ?? "", division: t.division ?? "A" });
    setEditMsg(null);
  }

  async function handleUpdate(id: string) {
    setLoading(true); setEditMsg(null);
    try {
      const res = await fetch(`/api/admin/teams/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editForm.name, abbreviation: editForm.abbreviation, logoUrl: editForm.logoUrl || null, division: editForm.division }),
      });
      if (!res.ok) {
        const d = await res.json();
        setEditMsg("Error: " + (d.error ?? "Failed"));
      } else {
        setEditingId(null);
        fetchTeams();
      }
    } finally { setLoading(false); }
  }

  async function handleDelete(id: string, name: string) {
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return;
    const res = await fetch(`/api/admin/teams/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const d = await res.json();
      alert(d.error ?? "Failed to delete");
    } else { fetchTeams(); }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreate} className="space-y-4">
        <h2 className="font-heading font-bold text-white text-lg">Add Team</h2>
        <div className="grid grid-cols-2 gap-4">
          <Field label="TEAM NAME">
            <input className={inputCls} value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} required />
          </Field>
          <Field label="ABBREVIATION">
            <input className={inputCls} value={form.abbreviation} onChange={(e) => setForm(f => ({ ...f, abbreviation: e.target.value.toUpperCase().slice(0, 5) }))} maxLength={5} required />
          </Field>
        </div>
        <Field label="DIVISION">
          <select className={inputCls} value={form.division} onChange={(e) => setForm(f => ({ ...f, division: e.target.value }))}>
            <option value="A">Division A</option>
            <option value="B">Division B</option>
          </select>
        </Field>
        <ImageUpload label="Team Logo" value={form.logoUrl} onChange={(url) => setForm(f => ({ ...f, logoUrl: url }))} />
        <SubmitBtn loading={loading} label="Create Team" />
        <StatusMsg msg={msg} />
      </form>

      <div>
        <p className="espn-section-header mb-3">Existing Teams</p>
        {teams.length === 0 ? (
          <p className="text-muted text-sm">No teams yet.</p>
        ) : (
          <div className="space-y-1">
            {teams.map((t) =>
              editingId === t.id ? (
                <div key={t.id} className="bg-[#0d0f14] rounded p-3 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="NAME">
                      <input className={inputCls} value={editForm.name} onChange={(e) => setEditForm(f => ({ ...f, name: e.target.value }))} />
                    </Field>
                    <Field label="ABBR">
                      <input className={inputCls} value={editForm.abbreviation} onChange={(e) => setEditForm(f => ({ ...f, abbreviation: e.target.value.toUpperCase().slice(0, 5) }))} maxLength={5} />
                    </Field>
                  </div>
                  <Field label="DIVISION">
                    <select className={inputCls} value={editForm.division} onChange={(e) => setEditForm(f => ({ ...f, division: e.target.value }))}>
                      <option value="A">Division A</option>
                      <option value="B">Division B</option>
                    </select>
                  </Field>
                  <ImageUpload label="Logo" value={editForm.logoUrl} onChange={(url) => setEditForm(f => ({ ...f, logoUrl: url }))} />
                  <div className="flex gap-2">
                    <button type="button" onClick={() => handleUpdate(t.id)} className="bg-[#C8102E] text-white font-heading font-bold text-sm px-4 py-1.5 rounded hover:bg-[#a50d25] transition-colors">Save</button>
                    <button type="button" onClick={() => setEditingId(null)} className="bg-[#1e2230] text-muted font-heading font-bold text-sm px-4 py-1.5 rounded hover:text-white transition-colors">Cancel</button>
                  </div>
                  <StatusMsg msg={editMsg} />
                </div>
              ) : (
                <div key={t.id} className="flex items-center justify-between px-3 py-2 bg-[#0d0f14] rounded text-sm">
                  <div className="flex items-center gap-2">
                    {t.logoUrl && <img src={t.logoUrl} alt={t.name} className="w-5 h-5 rounded-full object-cover" />}
                    <span className="text-white font-heading font-semibold">{t.name}</span>
                    <span className="text-muted text-xs bg-[#1e2230] px-1.5 py-0.5 rounded">Div {t.division ?? "?"}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-muted text-xs">{t.wins}W – {t.losses}L</span>
                    <ActionBtn onClick={() => startEdit(t)} label="Edit" />
                    <ActionBtn onClick={() => handleDelete(t.id, t.name)} label="×" color="red" />
                  </div>
                </div>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Tab 2: Players ───────────────────────────────────────────────────────────

const POSITIONS = ["PG", "SG", "SF", "PF", "C", "G", "F"];

const EMPTY_PLAYER = { name: "", teamId: "", position: "", jerseyNumber: "", headshotUrl: "", isSubstitute: false };

function PlayersTab() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [form, setForm] = useState(EMPTY_PLAYER);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState(EMPTY_PLAYER);
  const [editMsg, setEditMsg] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    const [tr, pr] = await Promise.all([fetch("/api/teams"), fetch("/api/admin/players")]);
    if (tr.ok) setTeams(await tr.json());
    if (pr.ok) setPlayers(await pr.json());
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setMsg(null);
    try {
      const res = await fetch("/api/admin/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          teamId: form.teamId,
          position: form.position || undefined,
          jerseyNumber: form.jerseyNumber ? parseInt(form.jerseyNumber) : undefined,
          headshotUrl: form.headshotUrl || undefined,
          isSubstitute: form.isSubstitute,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        setMsg("Error: " + (d.error?.formErrors?.[0] ?? d.error ?? "Failed"));
      } else {
        setMsg("Player created.");
        setForm(EMPTY_PLAYER);
        fetchAll();
      }
    } finally { setLoading(false); }
  }

  function startEdit(p: Player) {
    setEditingId(p.id);
    setEditForm({ name: p.name, teamId: p.teamId, position: p.position ?? "", jerseyNumber: p.jerseyNumber?.toString() ?? "", headshotUrl: p.headshotUrl ?? "", isSubstitute: p.isSubstitute });
    setEditMsg(null);
  }

  async function handleUpdate(id: string) {
    setLoading(true); setEditMsg(null);
    try {
      const res = await fetch(`/api/admin/players/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editForm.name,
          teamId: editForm.teamId || undefined,
          position: editForm.position || null,
          jerseyNumber: editForm.jerseyNumber ? parseInt(editForm.jerseyNumber) : null,
          headshotUrl: editForm.headshotUrl || null,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        setEditMsg("Error: " + (d.error ?? "Failed"));
      } else {
        setEditingId(null);
        fetchAll();
      }
    } finally { setLoading(false); }
  }

  async function handleDelete(id: string, name: string) {
    if (!window.confirm(`Delete "${name}" and all their stats? This cannot be undone.`)) return;
    const res = await fetch(`/api/admin/players/${id}`, { method: "DELETE" });
    if (!res.ok) alert((await res.json()).error ?? "Failed to delete");
    else fetchAll();
  }

  const byTeam = teams.map((t) => ({ team: t, players: players.filter((p) => p.teamId === t.id) })).filter((g) => g.players.length > 0);

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreate} className="space-y-4">
        <h2 className="font-heading font-bold text-white text-lg">Add Player</h2>
        <Field label="PLAYER NAME">
          <input className={inputCls} value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} required />
        </Field>
        <Field label="TEAM">
          <select className={inputCls} value={form.teamId} onChange={(e) => setForm(f => ({ ...f, teamId: e.target.value }))} required>
            <option value="">Select team…</option>
            {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="POSITION">
            <select className={inputCls} value={form.position} onChange={(e) => setForm(f => ({ ...f, position: e.target.value }))}>
              <option value="">—</option>
              {POSITIONS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </Field>
          <Field label="JERSEY #">
            <input className={inputCls} type="number" min={0} max={99} value={form.jerseyNumber} onChange={(e) => setForm(f => ({ ...f, jerseyNumber: e.target.value }))} />
          </Field>
        </div>
        <ImageUpload label="Player Headshot (optional)" value={form.headshotUrl} onChange={(url) => setForm(f => ({ ...f, headshotUrl: url }))} />
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={form.isSubstitute}
            onChange={(e) => setForm(f => ({ ...f, isSubstitute: e.target.checked }))}
            className="accent-[#C8102E] w-3.5 h-3.5"
          />
          <span className="text-muted text-sm font-heading">Substitute player</span>
        </label>
        <SubmitBtn loading={loading} label="Add Player" />
        <StatusMsg msg={msg} />
      </form>

      <div>
        <p className="espn-section-header mb-3">All Players</p>
        {byTeam.length === 0 ? (
          <p className="text-muted text-sm">No players yet.</p>
        ) : (
          <div className="space-y-4">
            {byTeam.map(({ team, players: ps }) => (
              <div key={team.id}>
                <p className="text-muted text-[11px] font-heading tracking-widest mb-1">{team.name}</p>
                <div className="space-y-1">
                  {ps.map((p) =>
                    editingId === p.id ? (
                      <div key={p.id} className="bg-[#0d0f14] rounded p-3 space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                          <Field label="NAME">
                            <input className={inputCls} value={editForm.name} onChange={(e) => setEditForm(f => ({ ...f, name: e.target.value }))} />
                          </Field>
                          <Field label="TEAM">
                            <select className={inputCls} value={editForm.teamId} onChange={(e) => setEditForm(f => ({ ...f, teamId: e.target.value }))}>
                              {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                            </select>
                          </Field>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <Field label="POSITION">
                            <select className={inputCls} value={editForm.position} onChange={(e) => setEditForm(f => ({ ...f, position: e.target.value }))}>
                              <option value="">—</option>
                              {POSITIONS.map((pos) => <option key={pos} value={pos}>{pos}</option>)}
                            </select>
                          </Field>
                          <Field label="JERSEY #">
                            <input className={inputCls} type="number" min={0} max={99} value={editForm.jerseyNumber} onChange={(e) => setEditForm(f => ({ ...f, jerseyNumber: e.target.value }))} />
                          </Field>
                        </div>
                        <ImageUpload label="Headshot" value={editForm.headshotUrl} onChange={(url) => setEditForm(f => ({ ...f, headshotUrl: url }))} />
                        <div className="flex gap-2">
                          <button type="button" onClick={() => handleUpdate(p.id)} className="bg-[#C8102E] text-white font-heading font-bold text-sm px-4 py-1.5 rounded hover:bg-[#a50d25] transition-colors">Save</button>
                          <button type="button" onClick={() => setEditingId(null)} className="bg-[#1e2230] text-muted font-heading font-bold text-sm px-4 py-1.5 rounded hover:text-white transition-colors">Cancel</button>
                        </div>
                        <StatusMsg msg={editMsg} />
                      </div>
                    ) : (
                      <div key={p.id} className="flex items-center gap-3 px-3 py-1.5 bg-[#0d0f14] rounded text-sm">
                        {p.headshotUrl ? (
                          <img src={p.headshotUrl} alt={p.name} className="w-6 h-6 rounded-full object-cover shrink-0" />
                        ) : (
                          <div className="w-6 h-6 rounded-full bg-[#1e2230] flex items-center justify-center text-[9px] font-heading font-bold text-white shrink-0">
                            {p.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <span className="text-muted text-xs w-6 text-right shrink-0">
                          {p.jerseyNumber !== null ? `#${p.jerseyNumber}` : "—"}
                        </span>
                        <span className="text-white flex-1">{p.name}</span>
                        {p.isSubstitute && (
                          <span className="text-[#C8102E] text-[10px] font-heading font-bold bg-[#C8102E]/10 px-1.5 py-0.5 rounded border border-[#C8102E]/20">SUB</span>
                        )}
                        <span className="text-muted text-xs">{p.position ?? "—"}</span>
                        <ActionBtn onClick={() => startEdit(p)} label="Edit" />
                        <ActionBtn onClick={() => handleDelete(p.id, p.name)} label="×" color="red" />
                      </div>
                    )
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Tab 3: Schedule Game ─────────────────────────────────────────────────────

function ScheduleTab() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [games, setGames] = useState<Game[]>([]);
  const [form, setForm] = useState({ homeTeamId: "", awayTeamId: "", playedAt: "", week: "", season: "Season VI" });
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ homeTeamId: "", awayTeamId: "", playedAt: "", week: "" });
  const [editMsg, setEditMsg] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    const [tr, gr] = await Promise.all([fetch("/api/teams"), fetch("/api/games?status=SCHEDULED")]);
    if (tr.ok) setTeams(await tr.json());
    if (gr.ok) setGames(await gr.json());
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setMsg(null);
    try {
      const res = await fetch("/api/admin/games", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ homeTeamId: form.homeTeamId, awayTeamId: form.awayTeamId, status: "SCHEDULED", playedAt: form.playedAt || undefined, week: form.week ? parseInt(form.week) : undefined, season: form.season }),
      });
      if (!res.ok) {
        const d = await res.json();
        setMsg("Error: " + (d.error?.formErrors?.[0] ?? d.error ?? "Failed"));
      } else {
        setMsg("Game scheduled.");
        setForm({ homeTeamId: "", awayTeamId: "", playedAt: "", week: "", season: "Season VI" });
        fetchAll();
      }
    } finally { setLoading(false); }
  }

  function startEdit(g: Game) {
    setEditingId(g.id);
    setEditForm({ homeTeamId: g.homeTeamId, awayTeamId: g.awayTeamId, playedAt: g.playedAt ? g.playedAt.slice(0, 16) : "", week: g.week?.toString() ?? "" });
    setEditMsg(null);
  }

  async function handleUpdate(id: string) {
    setLoading(true); setEditMsg(null);
    try {
      const res = await fetch(`/api/admin/games/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ homeTeamId: editForm.homeTeamId || undefined, awayTeamId: editForm.awayTeamId || undefined, playedAt: editForm.playedAt || null, week: editForm.week ? parseInt(editForm.week) : null }),
      });
      if (!res.ok) {
        const d = await res.json();
        setEditMsg("Error: " + (d.error ?? "Failed"));
      } else {
        setEditingId(null);
        fetchAll();
      }
    } finally { setLoading(false); }
  }

  async function handleDelete(id: string) {
    if (!window.confirm("Delete this game?")) return;
    const res = await fetch(`/api/admin/games/${id}`, { method: "DELETE" });
    if (!res.ok) alert((await res.json()).error ?? "Failed to delete");
    else fetchAll();
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreate} className="space-y-4">
        <h2 className="font-heading font-bold text-white text-lg">Schedule Game</h2>
        <Field label="HOME TEAM">
          <select className={inputCls} value={form.homeTeamId} onChange={(e) => setForm(f => ({ ...f, homeTeamId: e.target.value }))} required>
            <option value="">Select team…</option>
            {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </Field>
        <Field label="AWAY TEAM">
          <select className={inputCls} value={form.awayTeamId} onChange={(e) => setForm(f => ({ ...f, awayTeamId: e.target.value }))} required>
            <option value="">Select team…</option>
            {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="DATE & TIME">
            <input className={inputCls} type="datetime-local" value={form.playedAt} onChange={(e) => setForm(f => ({ ...f, playedAt: e.target.value }))} />
          </Field>
          <Field label="WEEK">
            <input className={inputCls} type="number" min={1} value={form.week} onChange={(e) => setForm(f => ({ ...f, week: e.target.value }))} />
          </Field>
        </div>
        <Field label="SEASON">
          <input className={inputCls} value={form.season} onChange={(e) => setForm(f => ({ ...f, season: e.target.value }))} />
        </Field>
        <SubmitBtn loading={loading} label="Schedule Game" />
        <StatusMsg msg={msg} />
      </form>

      <div>
        <p className="espn-section-header mb-3">Upcoming Games</p>
        {games.length === 0 ? (
          <p className="text-muted text-sm">No scheduled games.</p>
        ) : (
          <div className="space-y-1">
            {games.map((g) =>
              editingId === g.id ? (
                <div key={g.id} className="bg-[#0d0f14] rounded p-3 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="HOME TEAM">
                      <select className={inputCls} value={editForm.homeTeamId} onChange={(e) => setEditForm(f => ({ ...f, homeTeamId: e.target.value }))}>
                        {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                      </select>
                    </Field>
                    <Field label="AWAY TEAM">
                      <select className={inputCls} value={editForm.awayTeamId} onChange={(e) => setEditForm(f => ({ ...f, awayTeamId: e.target.value }))}>
                        {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                      </select>
                    </Field>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="DATE & TIME">
                      <input className={inputCls} type="datetime-local" value={editForm.playedAt} onChange={(e) => setEditForm(f => ({ ...f, playedAt: e.target.value }))} />
                    </Field>
                    <Field label="WEEK">
                      <input className={inputCls} type="number" min={1} value={editForm.week} onChange={(e) => setEditForm(f => ({ ...f, week: e.target.value }))} />
                    </Field>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => handleUpdate(g.id)} className="bg-[#C8102E] text-white font-heading font-bold text-sm px-4 py-1.5 rounded hover:bg-[#a50d25] transition-colors">Save</button>
                    <button type="button" onClick={() => setEditingId(null)} className="bg-[#1e2230] text-muted font-heading font-bold text-sm px-4 py-1.5 rounded hover:text-white transition-colors">Cancel</button>
                  </div>
                  <StatusMsg msg={editMsg} />
                </div>
              ) : (
                <div key={g.id} className="flex items-center justify-between px-3 py-2 bg-[#0d0f14] rounded text-sm">
                  <span className="text-white font-heading">
                    {g.awayTeam.name} @ {g.homeTeam.name}
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="text-muted text-xs">
                      {g.playedAt ? new Date(g.playedAt).toLocaleDateString() : g.week ? `Week ${g.week}` : "TBD"}
                    </span>
                    <ActionBtn onClick={() => startEdit(g)} label="Edit" />
                    <ActionBtn onClick={() => handleDelete(g.id)} label="×" color="red" />
                  </div>
                </div>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Tab 4: Enter Score ───────────────────────────────────────────────────────

function ScoresTab() {
  const [scheduledGames, setScheduledGames] = useState<Game[]>([]);
  const [finalGames, setFinalGames] = useState<Game[]>([]);
  const [gameId, setGameId] = useState("");
  const [homeScore, setHomeScore] = useState("");
  const [awayScore, setAwayScore] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [correctHome, setCorrectHome] = useState("");
  const [correctAway, setCorrectAway] = useState("");
  const [editMsg, setEditMsg] = useState<string | null>(null);

  const fetchGames = useCallback(async () => {
    const [sr, fr] = await Promise.all([fetch("/api/games?status=SCHEDULED"), fetch("/api/games?status=FINAL")]);
    if (sr.ok) setScheduledGames(await sr.json());
    if (fr.ok) setFinalGames(await fr.json());
  }, []);

  useEffect(() => { fetchGames(); }, [fetchGames]);

  const selected = scheduledGames.find((g) => g.id === gameId);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setMsg(null);
    try {
      const res = await fetch("/api/admin/games", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gameId, homeScore: parseInt(homeScore), awayScore: parseInt(awayScore), status: "FINAL" }),
      });
      if (!res.ok) {
        const d = await res.json();
        setMsg("Error: " + (d.error?.formErrors?.[0] ?? d.error ?? "Failed"));
      } else {
        setMsg("Score entered.");
        setGameId(""); setHomeScore(""); setAwayScore("");
        fetchGames();
      }
    } finally { setLoading(false); }
  }

  function startCorrect(g: Game) {
    setEditingId(g.id);
    setCorrectHome(g.homeScore?.toString() ?? "");
    setCorrectAway(g.awayScore?.toString() ?? "");
    setEditMsg(null);
  }

  async function handleCorrect(id: string) {
    setLoading(true); setEditMsg(null);
    try {
      const res = await fetch(`/api/admin/games/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ homeScore: parseInt(correctHome), awayScore: parseInt(correctAway) }),
      });
      if (!res.ok) {
        const d = await res.json();
        setEditMsg("Error: " + (d.error ?? "Failed"));
      } else {
        setEditingId(null);
        fetchGames();
      }
    } finally { setLoading(false); }
  }

  async function handleDeleteScore(g: Game) {
    if (!confirm(`Delete the score for ${g.awayTeam.name} @ ${g.homeTeam.name}? This reverts the game to scheduled.`)) return;
    setLoading(true); setMsg(null);
    try {
      const res = await fetch(`/api/admin/games/${g.id}/score`, { method: "DELETE" });
      if (!res.ok) {
        const d = await res.json();
        setMsg("Error: " + (d.error ?? "Failed to delete score"));
      } else {
        fetchGames();
      }
    } finally { setLoading(false); }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="space-y-4">
        <h2 className="font-heading font-bold text-white text-lg">Enter Score</h2>
        <Field label="GAME">
          <select className={inputCls} value={gameId} onChange={(e) => setGameId(e.target.value)} required>
            <option value="">Select scheduled game…</option>
            {scheduledGames.map((g) => (
              <option key={g.id} value={g.id}>
                {g.awayTeam.name} @ {g.homeTeam.name}{g.week ? ` — Week ${g.week}` : ""}
              </option>
            ))}
          </select>
        </Field>
        {selected && (
          <div className="grid grid-cols-2 gap-4">
            <Field label={`${selected.awayTeam.name} (AWAY)`}>
              <input className={inputCls} type="number" min={0} value={awayScore} onChange={(e) => setAwayScore(e.target.value)} required />
            </Field>
            <Field label={`${selected.homeTeam.name} (HOME)`}>
              <input className={inputCls} type="number" min={0} value={homeScore} onChange={(e) => setHomeScore(e.target.value)} required />
            </Field>
          </div>
        )}
        <SubmitBtn loading={loading} label="Save Score" />
        <StatusMsg msg={msg} />
      </form>

      <div>
        <p className="espn-section-header mb-3">Correct Final Score</p>
        {finalGames.length === 0 ? (
          <p className="text-muted text-sm">No final games yet.</p>
        ) : (
          <div className="space-y-1">
            {finalGames.map((g) =>
              editingId === g.id ? (
                <div key={g.id} className="bg-[#0d0f14] rounded p-3 space-y-3">
                  <p className="text-white text-sm font-heading font-semibold">
                    {g.awayTeam.name} @ {g.homeTeam.name}
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label={`${g.awayTeam.name} (AWAY)`}>
                      <input className={inputCls} type="number" min={0} value={correctAway} onChange={(e) => setCorrectAway(e.target.value)} />
                    </Field>
                    <Field label={`${g.homeTeam.name} (HOME)`}>
                      <input className={inputCls} type="number" min={0} value={correctHome} onChange={(e) => setCorrectHome(e.target.value)} />
                    </Field>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => handleCorrect(g.id)} className="bg-[#C8102E] text-white font-heading font-bold text-sm px-4 py-1.5 rounded hover:bg-[#a50d25] transition-colors">Save</button>
                    <button type="button" onClick={() => setEditingId(null)} className="bg-[#1e2230] text-muted font-heading font-bold text-sm px-4 py-1.5 rounded hover:text-white transition-colors">Cancel</button>
                  </div>
                  <StatusMsg msg={editMsg} />
                </div>
              ) : (
                <div key={g.id} className="flex items-center justify-between px-3 py-2 bg-[#0d0f14] rounded text-sm">
                  <span className="text-white font-heading">
                    {g.awayTeam.name} {g.awayScore} – {g.homeScore} {g.homeTeam.name}
                  </span>
                  <div className="flex gap-2">
                    <ActionBtn onClick={() => startCorrect(g)} label="Edit Score" />
                    <ActionBtn onClick={() => handleDeleteScore(g)} label="Delete Score" color="red" />
                  </div>
                </div>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Tab 5: Log Stats ─────────────────────────────────────────────────────────

function StatsTab() {
  const [games, setGames] = useState<Game[]>([]);
  const [allPlayers, setAllPlayers] = useState<Player[]>([]);
  const [gameId, setGameId] = useState("");
  const [stats, setStats] = useState<Record<string, StatRow>>({});
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const [editStatsGameId, setEditStatsGameId] = useState<string | null>(null);
  const [editGameStats, setEditGameStats] = useState<StatEntry[]>([]);
  const [editStatValues, setEditStatValues] = useState<Record<string, StatRow>>({});
  const [editStatsLoading, setEditStatsLoading] = useState(false);
  const [editStatsMsg, setEditStatsMsg] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    const [gr, pr] = await Promise.all([fetch("/api/games?status=FINAL"), fetch("/api/admin/players")]);
    if (gr.ok) setGames(await gr.json());
    if (pr.ok) setAllPlayers(await pr.json());
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  function handleGameSelect(id: string) {
    setGameId(id);
    setMsg(null);
    if (!id) { setStats({}); return; }
    const game = games.find((g) => g.id === id);
    if (!game) return;
    const gamePlayers = allPlayers.filter((p) => p.teamId === game.homeTeamId || p.teamId === game.awayTeamId);
    const initial: Record<string, StatRow> = {};
    gamePlayers.forEach((p) => { initial[p.id] = { points: 0, rebounds: 0, assists: 0, blocks: 0, offRebounds: 0, defRebounds: 0, fgMade: 0, fgAttempted: 0, twoPointMade: 0, twoPointAttempted: 0, steals: 0, dunks: 0, airballs: 0 }; });
    setStats(initial);
  }

  function updateStat(playerId: string, field: keyof StatRow, value: string) {
    setStats((prev) => ({ ...prev, [playerId]: { ...prev[playerId], [field]: parseInt(value) || 0 } }));
  }

  const selectedGame = games.find((g) => g.id === gameId);
  const gamePlayers = selectedGame ? allPlayers.filter((p) => p.teamId === selectedGame.homeTeamId || p.teamId === selectedGame.awayTeamId) : [];
  const homeTeamPlayers = selectedGame ? gamePlayers.filter((p) => p.teamId === selectedGame.homeTeamId) : [];
  const awayTeamPlayers = selectedGame ? gamePlayers.filter((p) => p.teamId === selectedGame.awayTeamId) : [];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setMsg(null);
    try {
      const statEntries = Object.entries(stats).map(([playerId, s]) => ({ playerId, ...s }));
      const res = await fetch("/api/admin/stats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gameId, stats: statEntries }),
      });
      if (!res.ok) {
        const d = await res.json();
        setMsg("Error: " + (d.error?.formErrors?.[0] ?? d.error ?? "Failed"));
      } else { setMsg("Stats saved successfully."); }
    } finally { setLoading(false); }
  }

  async function loadGameStats(gId: string) {
    setEditStatsMsg(null);
    const res = await fetch(`/api/games/${gId}`);
    if (!res.ok) return;
    const data = await res.json();
    setEditStatsGameId(gId);
    setEditGameStats(data.playerStats ?? []);
    const initial: Record<string, StatRow> = {};
    for (const s of data.playerStats ?? []) {
      initial[s.id] = { points: s.points, rebounds: s.rebounds, assists: s.assists, blocks: s.blocks, offRebounds: s.offRebounds ?? 0, defRebounds: s.defRebounds ?? 0, fgMade: s.fgMade ?? 0, fgAttempted: s.fgAttempted ?? 0, twoPointMade: s.twoPointMade ?? 0, twoPointAttempted: s.twoPointAttempted ?? 0, steals: s.steals ?? 0, dunks: s.dunks ?? 0, airballs: s.airballs ?? 0 };
    }
    setEditStatValues(initial);
  }

  async function saveAllStats() {
    setEditStatsLoading(true); setEditStatsMsg(null);
    try {
      await Promise.all(
        Object.entries(editStatValues).map(([statId, row]) =>
          fetch(`/api/admin/stats/${statId}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(row),
          })
        )
      );
      setEditStatsMsg("Stats updated.");
    } finally { setEditStatsLoading(false); }
  }

  const editingGame = editStatsGameId ? games.find((g) => g.id === editStatsGameId) : null;

  return (
    <div className="space-y-6">
      <h2 className="font-heading font-bold text-white text-lg">Log Stats</h2>
      <Field label="SELECT FINAL GAME">
        <select className={inputCls} value={gameId} onChange={(e) => handleGameSelect(e.target.value)}>
          <option value="">Select game…</option>
          {games.map((g) => (
            <option key={g.id} value={g.id}>
              {g.awayTeam.name} @ {g.homeTeam.name}{g.week ? ` — Week ${g.week}` : ""} ({g.awayScore ?? "?"} – {g.homeScore ?? "?"})
            </option>
          ))}
        </select>
      </Field>

      {selectedGame && gamePlayers.length === 0 && (
        <p className="text-muted text-sm">No players found for these teams.</p>
      )}

      {selectedGame && gamePlayers.length > 0 && (
        <form onSubmit={handleSubmit}>
          {[
            { label: selectedGame.awayTeam.name + " (Away)", players: awayTeamPlayers },
            { label: selectedGame.homeTeam.name + " (Home)", players: homeTeamPlayers },
          ].map(({ label, players: ps }) => (
            <div key={label} className="mb-6">
              <p className="espn-section-header mb-2">{label}</p>
              <div className="space-y-2 overflow-x-auto">
                <div className="grid grid-cols-[minmax(110px,1fr)_48px_48px_48px_48px_48px_48px_48px_48px_48px_48px_48px_48px_48px] gap-1.5 text-[10px] text-muted font-heading tracking-widest px-1 min-w-[860px]">
                  <span>PLAYER</span>
                  <span className="text-center">PTS</span>
                  <span className="text-center">REB</span>
                  <span className="text-center">AST</span>
                  <span className="text-center">BLK</span>
                  <span className="text-center">OREB</span>
                  <span className="text-center">DREB</span>
                  <span className="text-center">FGM</span>
                  <span className="text-center">FGA</span>
                  <span className="text-center">2PM</span>
                  <span className="text-center">2PA</span>
                  <span className="text-center">STL</span>
                  <span className="text-center">DUN</span>
                  <span className="text-center">AIR</span>
                </div>
                {ps.map((p) => (
                  <div key={p.id} className="grid grid-cols-[minmax(110px,1fr)_48px_48px_48px_48px_48px_48px_48px_48px_48px_48px_48px_48px_48px] gap-1.5 items-center min-w-[860px]">
                    <span className="text-white text-sm font-body truncate">{p.name}</span>
                    {(["points", "rebounds", "assists", "blocks", "offRebounds", "defRebounds", "fgMade", "fgAttempted", "twoPointMade", "twoPointAttempted", "steals", "dunks", "airballs"] as const).map((field) => (
                      <input
                        key={field}
                        type="number"
                        min={0}
                        value={stats[p.id]?.[field] ?? 0}
                        onChange={(e) => updateStat(p.id, field, e.target.value)}
                        className="bg-[#0d0f14] border border-[#1e2230] text-white text-sm rounded px-1 py-1 text-center focus:outline-none focus:border-[#C8102E] w-full"
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          ))}
          <SubmitBtn loading={loading} label="Save All Stats" />
          <StatusMsg msg={msg} />
        </form>
      )}

      {/* Edit existing stats */}
      <div>
        <p className="espn-section-header mb-3">View / Edit Stats</p>
        {games.length === 0 ? (
          <p className="text-muted text-sm">No final games yet.</p>
        ) : (
          <div className="space-y-1 mb-4">
            {games.map((g) => (
              <div key={g.id} className="flex items-center justify-between px-3 py-2 bg-[#0d0f14] rounded text-sm">
                <span className="text-white font-heading">
                  {g.awayTeam.name} @ {g.homeTeam.name}{g.week ? ` — Week ${g.week}` : ""}
                </span>
                <ActionBtn
                  onClick={() => editStatsGameId === g.id ? setEditStatsGameId(null) : loadGameStats(g.id)}
                  label={editStatsGameId === g.id ? "Close" : "Edit Stats"}
                />
              </div>
            ))}
          </div>
        )}

        {editingGame && editGameStats.length > 0 && (
          <div className="bg-[#0d0f14] rounded p-4 space-y-3">
            <p className="text-white font-heading font-semibold text-sm">
              {editingGame.awayTeam.name} @ {editingGame.homeTeam.name}
            </p>
            <div className="space-y-2 overflow-x-auto">
              <div className="grid grid-cols-[minmax(110px,1fr)_48px_48px_48px_48px_48px_48px_48px_48px_48px_48px_48px_48px_48px] gap-1.5 text-[10px] text-muted font-heading tracking-widest px-1 min-w-[860px]">
                <span>PLAYER</span>
                <span className="text-center">PTS</span>
                <span className="text-center">REB</span>
                <span className="text-center">AST</span>
                <span className="text-center">BLK</span>
                <span className="text-center">OREB</span>
                <span className="text-center">DREB</span>
                <span className="text-center">FGM</span>
                <span className="text-center">FGA</span>
                <span className="text-center">2PM</span>
                <span className="text-center">2PA</span>
                <span className="text-center">STL</span>
                <span className="text-center">DUN</span>
                <span className="text-center">AIR</span>
              </div>
              {editGameStats.map((s) => (
                <div key={s.id} className="grid grid-cols-[minmax(110px,1fr)_48px_48px_48px_48px_48px_48px_48px_48px_48px_48px_48px_48px_48px] gap-1.5 items-center min-w-[860px]">
                  <span className="text-white text-sm font-body truncate">{s.player.name}</span>
                  {(["points", "rebounds", "assists", "blocks", "offRebounds", "defRebounds", "fgMade", "fgAttempted", "twoPointMade", "twoPointAttempted", "steals", "dunks", "airballs"] as const).map((field) => (
                    <input
                      key={field}
                      type="number"
                      min={0}
                      value={editStatValues[s.id]?.[field] ?? s[field]}
                      onChange={(e) => setEditStatValues((prev) => ({ ...prev, [s.id]: { ...prev[s.id], [field]: parseInt(e.target.value) || 0 } }))}
                      className="bg-[#16191f] border border-[#1e2230] text-white text-sm rounded px-1 py-1 text-center focus:outline-none focus:border-[#C8102E] w-full"
                    />
                  ))}
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={saveAllStats} disabled={editStatsLoading} className="bg-[#C8102E] text-white font-heading font-bold text-sm px-4 py-1.5 rounded hover:bg-[#a50d25] transition-colors disabled:opacity-50">
                {editStatsLoading ? "Saving…" : "Save All"}
              </button>
            </div>
            <StatusMsg msg={editStatsMsg} />
          </div>
        )}
        {editingGame && editGameStats.length === 0 && (
          <p className="text-muted text-sm px-3">No stats logged for this game yet.</p>
        )}
      </div>
    </div>
  );
}

// ─── Tab 6: Posts ─────────────────────────────────────────────────────────────

const EMPTY_POST = { title: "", authorName: "NABA Staff", excerpt: "", imageUrl: "", videoUrl: "", content: "" };

function PostsTab() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [form, setForm] = useState(EMPTY_POST);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState(EMPTY_POST);
  const [editMsg, setEditMsg] = useState<string | null>(null);

  const fetchPosts = useCallback(async () => {
    const res = await fetch("/api/posts");
    if (res.ok) setPosts(await res.json());
  }, []);

  useEffect(() => { fetchPosts(); }, [fetchPosts]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setMsg(null);
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: form.title, authorName: form.authorName, excerpt: form.excerpt, imageUrl: form.imageUrl || undefined, videoUrl: form.videoUrl ? toYouTubeEmbed(form.videoUrl) : undefined, content: form.content }),
      });
      if (!res.ok) {
        const d = await res.json();
        setMsg("Error: " + (d.error?.formErrors?.[0] ?? d.error ?? "Failed"));
      } else {
        setMsg("Post published.");
        setForm(EMPTY_POST);
        fetchPosts();
      }
    } finally { setLoading(false); }
  }

  function startEdit(p: Post) {
    setEditingId(p.id);
    setEditForm({ title: p.title, authorName: p.authorName, excerpt: p.excerpt, imageUrl: p.imageUrl ?? "", videoUrl: p.videoUrl ?? "", content: p.content });
    setEditMsg(null);
  }

  async function handleUpdate(id: string) {
    setLoading(true); setEditMsg(null);
    try {
      const res = await fetch(`/api/posts/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: editForm.title, authorName: editForm.authorName, excerpt: editForm.excerpt, imageUrl: editForm.imageUrl || null, videoUrl: editForm.videoUrl ? toYouTubeEmbed(editForm.videoUrl) : null, content: editForm.content }),
      });
      if (!res.ok) {
        const d = await res.json();
        setEditMsg("Error: " + (d.error ?? "Failed"));
      } else {
        setEditingId(null);
        fetchPosts();
      }
    } finally { setLoading(false); }
  }

  async function handleDelete(id: string, title: string) {
    if (!window.confirm(`Delete "${title}"?`)) return;
    const res = await fetch(`/api/posts/${id}`, { method: "DELETE" });
    if (!res.ok) alert((await res.json()).error ?? "Failed to delete");
    else fetchPosts();
  }

  function PostForm({ f, setF, onSubmit, submitLabel }: {
    f: typeof EMPTY_POST;
    setF: (fn: (prev: typeof EMPTY_POST) => typeof EMPTY_POST) => void;
    onSubmit: (e: React.FormEvent) => void;
    submitLabel: string;
  }) {
    return (
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="TITLE">
          <input className={inputCls} value={f.title} onChange={(e) => setF(p => ({ ...p, title: e.target.value }))} required />
        </Field>
        <Field label="AUTHOR NAME">
          <input className={inputCls} value={f.authorName} onChange={(e) => setF(p => ({ ...p, authorName: e.target.value }))} />
        </Field>
        <Field label="EXCERPT (MAX 200 CHARS)">
          <textarea className={inputCls + " resize-none"} rows={3} maxLength={200} value={f.excerpt} onChange={(e) => setF(p => ({ ...p, excerpt: e.target.value }))} required />
          <p className="text-muted text-[10px] mt-1">{f.excerpt.length}/200</p>
        </Field>
        <ImageUpload label="Post Image" value={f.imageUrl} onChange={(url) => setF(p => ({ ...p, imageUrl: url }))} />
        <Field label="YOUTUBE URL">
          <input className={inputCls} placeholder="https://youtu.be/…" value={f.videoUrl} onChange={(e) => setF(p => ({ ...p, videoUrl: e.target.value }))} />
        </Field>
        <Field label="CONTENT">
          <textarea className={inputCls + " resize-y"} rows={8} value={f.content} onChange={(e) => setF(p => ({ ...p, content: e.target.value }))} required />
        </Field>
        <SubmitBtn loading={loading} label={submitLabel} />
      </form>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="font-heading font-bold text-white text-lg">New Post</h2>
      <PostForm f={form} setF={setForm} onSubmit={handleCreate} submitLabel="Publish Post" />
      <StatusMsg msg={msg} />

      <div>
        <p className="espn-section-header mb-3">Published Posts</p>
        {posts.length === 0 ? (
          <p className="text-muted text-sm">No posts yet.</p>
        ) : (
          <div className="space-y-2">
            {posts.map((p) =>
              editingId === p.id ? (
                <div key={p.id} className="bg-[#0d0f14] rounded p-4 space-y-4">
                  <PostForm f={editForm} setF={setEditForm} onSubmit={(e) => { e.preventDefault(); handleUpdate(p.id); }} submitLabel="Save Changes" />
                  <button type="button" onClick={() => setEditingId(null)} className="bg-[#1e2230] text-muted font-heading font-bold text-sm px-4 py-1.5 rounded hover:text-white transition-colors">Cancel</button>
                  <StatusMsg msg={editMsg} />
                </div>
              ) : (
                <div key={p.id} className="flex items-center justify-between px-3 py-2 bg-[#0d0f14] rounded text-sm">
                  <span className="text-white">{p.title}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-muted text-xs">{new Date(p.createdAt).toLocaleDateString()}</span>
                    <ActionBtn onClick={() => startEdit(p)} label="Edit" />
                    <ActionBtn onClick={() => handleDelete(p.id, p.title)} label="×" color="red" />
                  </div>
                </div>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Tab 7: Videos ────────────────────────────────────────────────────────────

function VideosTab() {
  const [videos, setVideos] = useState<VideoConfig[]>([]);
  const [featTitle, setFeatTitle] = useState("");
  const [featUrl, setFeatUrl] = useState("");
  const [hlTitle, setHlTitle] = useState("");
  const [hlUrl, setHlUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const fetchVideos = useCallback(async () => {
    const res = await fetch("/api/videos");
    if (res.ok) setVideos(await res.json());
  }, []);

  useEffect(() => { fetchVideos(); }, [fetchVideos]);

  const featured = videos.find((v) => v.type === "featured");
  const highlights = videos.filter((v) => v.type === "highlight");

  async function handleSetFeatured(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setMsg(null);
    try {
      for (const v of videos.filter((v) => v.type === "featured")) {
        await fetch(`/api/videos/${v.id}`, { method: "DELETE" });
      }
      const res = await fetch("/api/videos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "featured", title: featTitle, url: featUrl, sortOrder: 0 }),
      });
      if (!res.ok) {
        const d = await res.json();
        setMsg("Error: " + (d.error ?? "Failed"));
      } else {
        setMsg("Featured video set.");
        setFeatTitle(""); setFeatUrl("");
        fetchVideos();
      }
    } finally { setLoading(false); }
  }

  async function handleAddHighlight(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setMsg(null);
    try {
      const res = await fetch("/api/videos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "highlight", title: hlTitle, url: hlUrl, sortOrder: highlights.length }),
      });
      if (!res.ok) {
        const d = await res.json();
        setMsg("Error: " + (d.error ?? "Failed"));
      } else {
        setMsg("Highlight added.");
        setHlTitle(""); setHlUrl("");
        fetchVideos();
      }
    } finally { setLoading(false); }
  }

  async function deleteVideo(id: string) {
    await fetch(`/api/videos/${id}`, { method: "DELETE" });
    fetchVideos();
  }

  return (
    <div className="space-y-8">
      {/* Featured Video */}
      <div>
        <h2 className="font-heading font-bold text-white text-lg mb-4">Featured Video</h2>
        {featured && (
          <div className="bg-[#0d0f14] rounded p-3 mb-4 flex items-center justify-between">
            <div>
              <p className="text-white text-sm font-heading font-semibold">{featured.title}</p>
              <p className="text-muted text-[10px] mt-0.5 truncate max-w-xs">{featured.url}</p>
            </div>
            <ActionBtn onClick={() => deleteVideo(featured.id)} label="Remove" color="red" />
          </div>
        )}
        <form onSubmit={handleSetFeatured} className="space-y-3">
          <Field label="TITLE">
            <input className={inputCls} value={featTitle} onChange={(e) => setFeatTitle(e.target.value)} required />
          </Field>
          <Field label="YOUTUBE URL (ANY FORMAT)">
            <input className={inputCls} placeholder="https://youtu.be/… or youtube.com/watch?v=…" value={featUrl} onChange={(e) => setFeatUrl(e.target.value)} required />
          </Field>
          <SubmitBtn loading={loading} label="Set as Featured" />
        </form>
      </div>

      {/* Highlights Playlist */}
      <div>
        <h2 className="font-heading font-bold text-white text-lg mb-4">Highlights Playlist</h2>
        {highlights.length === 0 ? (
          <p className="text-muted text-sm mb-4">No highlights yet.</p>
        ) : (
          <div className="space-y-1 mb-4">
            {highlights.map((v) => (
              <div key={v.id} className="flex items-center justify-between px-3 py-2 bg-[#0d0f14] rounded text-sm">
                <span className="text-white font-heading font-semibold">{v.title}</span>
                <ActionBtn onClick={() => deleteVideo(v.id)} label="×" color="red" />
              </div>
            ))}
          </div>
        )}
        <form onSubmit={handleAddHighlight} className="space-y-3">
          <Field label="TITLE">
            <input className={inputCls} value={hlTitle} onChange={(e) => setHlTitle(e.target.value)} required />
          </Field>
          <Field label="YOUTUBE URL (ANY FORMAT)">
            <input className={inputCls} placeholder="https://youtu.be/…" value={hlUrl} onChange={(e) => setHlUrl(e.target.value)} required />
          </Field>
          <SubmitBtn loading={loading} label="Add to Playlist" />
        </form>
      </div>

      <StatusMsg msg={msg} />
    </div>
  );
}

// ─── Tab 10: Site Settings ───────────────────────────────────────────────────

function SiteSettingsTab() {
  const [values, setValues] = useState({
    social_x: "",
    social_youtube: "",
    social_instagram: "",
    social_tiktok: "",
  });
  const [msgs, setMsgs] = useState<Record<string, string>>({});

  useEffect(() => {
    const keys = ["social_x", "social_youtube", "social_instagram", "social_tiktok"];
    Promise.all(
      keys.map((k) =>
        fetch(`/api/settings?key=${k}`)
          .then((r) => r.ok ? r.json() : null)
          .then((d) => [k, d?.value ?? ""] as const)
      )
    ).then((entries) => setValues(Object.fromEntries(entries) as typeof values));
  }, []);

  async function save(key: string) {
    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, value: values[key as keyof typeof values] }),
    });
    setMsgs((m) => ({ ...m, [key]: res.ok ? "Saved." : "Error saving." }));
    setTimeout(() => setMsgs((m) => ({ ...m, [key]: "" })), 2000);
  }

  const FIELDS = [
    { key: "social_x", label: "X / Twitter", placeholder: "https://x.com/naba..." },
    { key: "social_youtube", label: "YouTube", placeholder: "https://youtube.com/..." },
    { key: "social_instagram", label: "Instagram", placeholder: "https://instagram.com/..." },
    { key: "social_tiktok", label: "TikTok", placeholder: "https://tiktok.com/..." },
  ] as const;

  return (
    <div className="space-y-6">
      <h2 className="font-heading font-bold text-white text-lg">Social Media Links</h2>
      <p className="text-muted text-xs">Links appear as icons in the homepage banner. Leave blank to hide.</p>
      <div className="space-y-4">
        {FIELDS.map(({ key, label, placeholder }) => (
          <div key={key}>
            <label className="block text-muted text-[11px] font-heading tracking-widest mb-1">{label.toUpperCase()}</label>
            <div className="flex gap-2">
              <input
                className={inputCls + " flex-1"}
                value={values[key]}
                onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
                placeholder={placeholder}
              />
              <button
                type="button"
                onClick={() => save(key)}
                className="bg-[#1B4FA8] text-white font-heading font-bold text-sm px-4 py-2 rounded hover:bg-[#163d87] transition-colors"
              >
                Save
              </button>
            </div>
            {msgs[key] && (
              <p className={`text-xs mt-1 ${msgs[key].startsWith("Error") ? "text-red-400" : "text-green-400"}`}>
                {msgs[key]}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Tab 9: Playoffs ──────────────────────────────────────────────────────────

interface PlayoffTeam {
  id: string;
  name: string;
  abbreviation: string | null;
  logoUrl: string | null;
  division: string;
  wins: number;
  losses: number;
}

interface PlayoffSeriesAdmin {
  id: string;
  round: number;
  seriesIndex: number;
  seriesType: string;
  team1Id: string | null;
  team2Id: string | null;
  team1Seed: number | null;
  team2Seed: number | null;
  team1Wins: number;
  team2Wins: number;
  winnerId: string | null;
  team1: PlayoffTeam | null;
  team2: PlayoffTeam | null;
}

const ROUND_LABELS: Record<number, string> = {
  1: "Play-In",
  2: "Quarterfinals",
  3: "Division Finals",
  4: "Championship",
};

function PlayoffsTab() {
  const [series, setSeries] = useState<PlayoffSeriesAdmin[]>([]);
  const [teams, setTeams] = useState<PlayoffTeam[]>([]);
  const [initLoading, setInitLoading] = useState(false);
  const [initMsg, setInitMsg] = useState<string | null>(null);
  const [gameInputs, setGameInputs] = useState<Record<string, { t1: string; t2: string }>>({});
  const [gameLoading, setGameLoading] = useState<string | null>(null);
  const [gameMsg, setGameMsg] = useState<Record<string, string>>({});

  const fetchAll = useCallback(async () => {
    const [sr, tr] = await Promise.all([fetch("/api/playoffs"), fetch("/api/teams")]);
    if (sr.ok) setSeries(await sr.json());
    if (tr.ok) setTeams(await tr.json());
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  async function handleInit() {
    if (!window.confirm("Initialize the Season VI bracket from current standings?")) return;
    setInitLoading(true); setInitMsg(null);
    try {
      const res = await fetch("/api/admin/playoffs/init", { method: "POST" });
      const d = await res.json();
      if (!res.ok) setInitMsg("Error: " + (d.error ?? "Failed"));
      else { setInitMsg("Bracket initialized!"); fetchAll(); }
    } finally { setInitLoading(false); }
  }

  async function submitGame(seriesId: string) {
    const inp = gameInputs[seriesId];
    if (!inp?.t1 || !inp?.t2) return;
    setGameLoading(seriesId);
    try {
      const res = await fetch(`/api/admin/playoffs/series/${seriesId}/game`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ team1Score: parseInt(inp.t1), team2Score: parseInt(inp.t2) }),
      });
      const d = await res.json();
      if (!res.ok) {
        setGameMsg((m) => ({ ...m, [seriesId]: "Error: " + (d.error ?? "Failed") }));
      } else {
        setGameMsg((m) => ({ ...m, [seriesId]: "Game recorded." }));
        setGameInputs((g) => ({ ...g, [seriesId]: { t1: "", t2: "" } }));
        fetchAll();
      }
    } finally { setGameLoading(null); }
  }

  const hasBracket = series.length > 0;
  const byRound: Record<number, PlayoffSeriesAdmin[]> = {};
  for (const s of series) {
    if (!byRound[s.round]) byRound[s.round] = [];
    byRound[s.round].push(s);
  }
  const rounds = Object.keys(byRound).map(Number).sort((a, b) => a - b);

  return (
    <div className="space-y-8">
      {/* Section A: Bracket Setup */}
      <div>
        <h2 className="font-heading font-bold text-white text-lg mb-4">Bracket Setup</h2>
        {hasBracket ? (
          <p className="text-yellow-400 text-sm bg-yellow-400/10 border border-yellow-400/20 rounded px-4 py-2">
            Bracket already initialized for Season VI.
          </p>
        ) : (
          <div className="space-y-3">
            <p className="text-muted text-sm">
              Seeds teams 1–5 per division from current W/L standings and creates the 9-series bracket.
            </p>
            <button
              type="button"
              onClick={handleInit}
              disabled={initLoading}
              className="bg-[#1B4FA8] text-white font-heading font-bold text-sm px-5 py-2 rounded hover:bg-[#1640891] transition-colors disabled:opacity-50"
            >
              {initLoading ? "Initializing…" : "Initialize Season VI Bracket"}
            </button>
            <StatusMsg msg={initMsg} />
          </div>
        )}
      </div>

      {/* Section B: Enter Results */}
      {hasBracket && (
        <div>
          <h2 className="font-heading font-bold text-white text-lg mb-4">Enter Playoff Results</h2>
          <div className="space-y-6">
            {rounds.map((round) => (
              <div key={round}>
                <p className="espn-section-header mb-3">{ROUND_LABELS[round] ?? `Round ${round}`}</p>
                <div className="space-y-2">
                  {byRound[round].map((s) => {
                    const t1 = s.team1?.name ?? "TBD";
                    const t2 = s.team2?.name ?? "TBD";
                    const isComplete = !!s.winnerId;
                    const inp = gameInputs[s.id] ?? { t1: "", t2: "" };
                    const msg = gameMsg[s.id];
                    const canEnter = s.team1Id && s.team2Id && !isComplete;
                    return (
                      <div key={s.id} className="bg-[#0d0f14] rounded p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-white text-sm font-heading font-semibold">
                              {t1} vs {t2}
                            </span>
                            <span className="text-muted text-xs bg-[#1e2230] px-2 py-0.5 rounded">
                              {s.seriesType}
                            </span>
                            {(s.team1Wins > 0 || s.team2Wins > 0) && (
                              <span className="text-[#1B4FA8] text-xs font-heading font-bold">
                                {s.team1Wins}–{s.team2Wins}
                              </span>
                            )}
                          </div>
                          {isComplete && (
                            <span className="text-green-400 text-xs font-heading font-semibold">
                              FINAL
                            </span>
                          )}
                        </div>
                        {canEnter && (
                          <div className="flex items-end gap-2 flex-wrap">
                            <div>
                              <label className="block text-muted text-[10px] font-heading tracking-widest mb-1">
                                {t1}
                              </label>
                              <input
                                type="number"
                                min={0}
                                value={inp.t1}
                                onChange={(e) => setGameInputs((g) => ({ ...g, [s.id]: { ...inp, t1: e.target.value } }))}
                                className="w-16 bg-[#16191f] border border-[#1e2230] text-white text-sm rounded px-2 py-1 text-center focus:outline-none focus:border-[#C8102E]"
                              />
                            </div>
                            <div>
                              <label className="block text-muted text-[10px] font-heading tracking-widest mb-1">
                                {t2}
                              </label>
                              <input
                                type="number"
                                min={0}
                                value={inp.t2}
                                onChange={(e) => setGameInputs((g) => ({ ...g, [s.id]: { ...inp, t2: e.target.value } }))}
                                className="w-16 bg-[#16191f] border border-[#1e2230] text-white text-sm rounded px-2 py-1 text-center focus:outline-none focus:border-[#C8102E]"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => submitGame(s.id)}
                              disabled={gameLoading === s.id}
                              className="bg-[#C8102E] text-white font-heading font-bold text-sm px-3 py-1.5 rounded hover:bg-[#a50d25] transition-colors disabled:opacity-50"
                            >
                              {gameLoading === s.id ? "…" : "Record Game"}
                            </button>
                          </div>
                        )}
                        {!canEnter && !isComplete && (
                          <p className="text-muted text-xs italic">Waiting for teams to be determined</p>
                        )}
                        {msg && (
                          <p className={`text-xs ${msg.startsWith("Error") ? "text-red-400" : "text-green-400"}`}>
                            {msg}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Admin page ───────────────────────────────────────────────────────────────

type TabId = "teams" | "players" | "schedule" | "scores" | "stats" | "posts" | "videos" | "playoffs" | "site-settings";

const TABS: { id: TabId; label: string }[] = [
  { id: "teams", label: "Teams" },
  { id: "players", label: "Players" },
  { id: "schedule", label: "Schedule Game" },
  { id: "scores", label: "Enter Score" },
  { id: "stats", label: "Log Stats" },
  { id: "posts", label: "Posts" },
  { id: "videos", label: "Videos" },
  { id: "playoffs", label: "Playoffs" },
  { id: "site-settings", label: "Site Settings" },
];

export default function AdminPage() {
  const [tab, setTab] = useState<TabId>("teams");
  const [authed, setAuthed] = useState(false);
  const [pw, setPw] = useState("");
  const [loginError, setLoginError] = useState("");
  const handleLogin = async () => {
    setLoginError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: pw }),
      });
      if (res.ok) { setPw(""); setAuthed(true); }
      else setLoginError("Invalid password");
    } catch {
      setLoginError("Network error");
    }
  };

  if (!authed) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="espn-card p-8 w-80 space-y-4">
          <h1 className="font-heading font-black text-white text-xl">ADMIN LOGIN</h1>
          <input
            type="password"
            className="w-full bg-[#0d0f14] border border-[#1e2230] text-white text-sm rounded px-3 py-2 focus:outline-none focus:border-[#C8102E]"
            placeholder="Password"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleLogin();
            }}
          />
          <button
            onClick={handleLogin}
            className="w-full bg-[#C8102E] text-white font-heading font-bold text-sm py-2 rounded hover:bg-[#a50d25] transition-colors"
          >
            Enter
          </button>
          {loginError && <p className="text-red-400 text-xs mt-2 text-center">{loginError}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="font-heading font-black text-white text-3xl tracking-wide">ADMIN</h1>
          <p className="text-muted text-sm mt-1">NABA Season VI Data Entry</p>
        </div>

        <div className="flex flex-wrap gap-1 mb-6">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 text-sm font-heading font-semibold rounded transition-colors ${
                tab === t.id
                  ? "bg-[#C8102E] text-white"
                  : "bg-[#16191f] text-muted hover:text-white border border-[#1e2230]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="espn-card p-6">
          {tab === "teams" && <TeamsTab />}
          {tab === "players" && <PlayersTab />}
          {tab === "schedule" && <ScheduleTab />}
          {tab === "scores" && <ScoresTab />}
          {tab === "stats" && <StatsTab />}
          {tab === "posts" && <PostsTab />}
          {tab === "videos" && <VideosTab />}
          {tab === "playoffs" && <PlayoffsTab />}
          {tab === "site-settings" && <SiteSettingsTab />}
        </div>
      </div>
    </div>
  );
}
