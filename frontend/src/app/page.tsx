import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { LeadersClient } from "@/components/LeadersClient";
import { VideoSection } from "@/components/VideoSection";
import TeamLogo from "@/components/TeamLogo";
import { format } from "date-fns";

export const dynamic = "force-dynamic";

async function getSocialLinks() {
  const keys = ["social_x", "social_youtube", "social_instagram", "social_tiktok"];
  const settings = await Promise.all(
    keys.map((k) =>
      prisma.siteSetting.findUnique({ where: { key: k } }).then((s) => [k, s?.value ?? ""] as const)
    )
  );
  return Object.fromEntries(settings) as Record<string, string>;
}

async function getData() {
  const [teams, finalGames, scheduledGames, allStats, posts] = await Promise.all([
    prisma.team.findMany({
      orderBy: [{ wins: "desc" }, { losses: "asc" }],
    }),
    prisma.game.findMany({
      where: { status: "FINAL" },
      include: {
        homeTeam: { select: { id: true, name: true, logoUrl: true } },
        awayTeam: { select: { id: true, name: true, logoUrl: true } },
      },
      orderBy: { playedAt: "desc" },
      take: 8,
    }),
    prisma.game.findMany({
      where: { status: "SCHEDULED" },
      include: {
        homeTeam: { select: { id: true, name: true, logoUrl: true } },
        awayTeam: { select: { id: true, name: true, logoUrl: true } },
      },
      orderBy: { playedAt: "asc" },
      take: 3,
    }),
    prisma.playerGameStat.findMany({
      include: {
        player: {
          select: {
            id: true,
            name: true,
            teamId: true,
            team: {
              select: { id: true, name: true },
            },
          },
        },
      },
    }),
    prisma.post.findMany({
      where: { published: true },
      orderBy: { createdAt: "desc" },
      take: 3,
    }),
  ]);

  const playerMap = new Map<
    string,
    {
      id: string;
      name: string;
      team: { id: string; name: string };
      pts: number[];
      reb: number[];
      ast: number[];
      blk: number[];
    }
  >();

  for (const s of allStats) {
    if (!playerMap.has(s.playerId)) {
      playerMap.set(s.playerId, {
        id: s.player.id,
        name: s.player.name,
        team: s.player.team,
        pts: [],
        reb: [],
        ast: [],
        blk: [],
      });
    }
    const p = playerMap.get(s.playerId)!;
    p.pts.push(s.points);
    p.reb.push(s.rebounds);
    p.ast.push(s.assists);
    p.blk.push(s.blocks);
  }

  const avg = (arr: number[]) =>
    arr.length > 0
      ? Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10
      : 0;

  const players = Array.from(playerMap.values()).map((p) => ({
    id: p.id,
    name: p.name,
    team: { id: p.team.id, name: p.team.name },
    ppg: avg(p.pts),
    rpg: avg(p.reb),
    apg: avg(p.ast),
    bpg: avg(p.blk),
  }));

  const top5 = (field: "ppg" | "rpg" | "apg" | "bpg") =>
    [...players].sort((a, b) => b[field] - a[field]).slice(0, 5);

  const leaders = {
    scoring: top5("ppg"),
    rebounding: top5("rpg"),
    assists: top5("apg"),
    blocks: top5("bpg"),
  };

  return { teams, finalGames, scheduledGames, leaders, posts };
}

export default async function HomePage() {
  const [{ teams, finalGames, scheduledGames, leaders, posts }, socialLinks] = await Promise.all([
    getData(),
    getSocialLinks(),
  ]);

  const today = format(new Date(), "EEE, MMM d yyyy").toUpperCase();
  const recentGames = finalGames.slice(0, 5);

  const divATeams = teams.filter((t) => (t.division ?? "A") === "A");
  const divBTeams = teams.filter((t) => t.division === "B");

  return (
    <div>
      {/* Hero strip */}
      <div className="bg-[#C8102E] h-8 flex items-center px-6 justify-between">
        <span className="text-white font-heading text-[11px] tracking-widest font-bold">
          NABA SEASON VI — NOW IN PROGRESS
        </span>
        <div className="flex items-center gap-4">
          {/* Social icons */}
          <div className="flex items-center gap-4">
            {socialLinks.social_x && (
              <a href={socialLinks.social_x} target="_blank" rel="noopener noreferrer" className="text-white/70 hover:text-white transition-opacity">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-label="X / Twitter">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.73-8.835L1.254 2.25H8.08l4.259 5.63zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
            )}
            {socialLinks.social_youtube && (
              <a href={socialLinks.social_youtube} target="_blank" rel="noopener noreferrer" className="text-white/70 hover:text-white transition-opacity">
                <svg width="20" height="16" viewBox="0 0 24 24" fill="currentColor" aria-label="YouTube">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                </svg>
              </a>
            )}
            {socialLinks.social_instagram && (
              <a href={socialLinks.social_instagram} target="_blank" rel="noopener noreferrer" className="text-white/70 hover:text-white transition-opacity">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-label="Instagram">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                </svg>
              </a>
            )}
            {socialLinks.social_tiktok && (
              <a href={socialLinks.social_tiktok} target="_blank" rel="noopener noreferrer" className="text-white/70 hover:text-white transition-opacity">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-label="TikTok">
                  <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07z" />
                </svg>
              </a>
            )}
          </div>
          <span className="text-white/70 text-[11px] font-heading">{today}</span>
        </div>
      </div>

      {/* Video section */}
      <VideoSection />

      {/* Scores ticker */}
      {finalGames.length > 0 && (
        <div className="bg-[#080808] border-b border-[#1e2230] py-2 px-4 flex gap-4 overflow-x-auto scrollbar-hide items-center mt-4">
          <span className="espn-section-header mr-2 shrink-0">SCORES</span>
          {finalGames.map((g) => {
            const homeWon = (g.homeScore ?? 0) > (g.awayScore ?? 0);
            return (
              <Link
                key={g.id}
                href={`/games/${g.id}`}
                className="bg-[#16191f] rounded px-3 py-1.5 flex items-center gap-1.5 shrink-0 text-xs font-body hover:bg-[#1c2029] transition-colors"
              >
                <TeamLogo logoUrl={g.awayTeam.logoUrl} name={g.awayTeam.name} size={14} />
                <span className={`font-heading font-bold text-xs ${!homeWon ? "text-white" : "text-muted"}`}>
                  {g.awayTeam.name}
                </span>
                <span className={`font-heading font-black text-sm ml-1 ${!homeWon ? "text-white" : "text-muted"}`}>
                  {g.awayScore}
                </span>
                <span className="text-muted text-[10px]">–</span>
                <span className={`font-heading font-black text-sm ${homeWon ? "text-white" : "text-muted"}`}>
                  {g.homeScore}
                </span>
                <TeamLogo logoUrl={g.homeTeam.logoUrl} name={g.homeTeam.name} size={14} />
                <span className={`font-heading font-bold text-xs ${homeWon ? "text-white" : "text-muted"}`}>
                  {g.homeTeam.name}
                </span>
              </Link>
            );
          })}
        </div>
      )}

      {/* Main grid */}
      <div className="mt-4 px-4 grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left column */}
        <div className="lg:col-span-2 space-y-6">
          {/* League Leaders */}
          <div>
            <p className="espn-section-header mb-3">League Leaders</p>
            <div className="espn-card p-4">
              <LeadersClient leaders={leaders} />
            </div>
          </div>

          {/* Recent Games */}
          {recentGames.length > 0 && (
            <div>
              <p className="espn-section-header mb-3">Recent Games</p>
              <div className="space-y-2">
                {recentGames.map((g) => {
                  const homeWon = (g.homeScore ?? 0) > (g.awayScore ?? 0);
                  return (
                    <Link
                      key={g.id}
                      href={`/games/${g.id}`}
                      className="espn-card p-3 block hover:bg-[#1c2029] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-muted text-[10px]">
                          {g.playedAt
                            ? format(new Date(g.playedAt), "MMM d, yyyy")
                            : "—"}
                          {g.week ? ` · Week ${g.week}` : ""}
                        </span>
                        <span className="bg-[#1e2230] text-muted text-[9px] px-1.5 py-0.5 rounded font-heading font-bold tracking-widest">
                          FINAL
                        </span>
                      </div>
                      {/* Away */}
                      <div className="flex items-center gap-2 py-1">
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${!homeWon ? "bg-green-400" : "bg-red-500"}`} />
                        <TeamLogo logoUrl={g.awayTeam.logoUrl} name={g.awayTeam.name} size={16} />
                        <span className={`font-heading font-semibold text-sm flex-1 ${!homeWon ? "text-white" : "text-muted"}`}>
                          {g.awayTeam.name}
                        </span>
                        <span className={`font-heading font-black text-lg ${!homeWon ? "text-white" : "text-muted"}`}>
                          {g.awayScore}
                        </span>
                      </div>
                      <div className="border-t border-[#1e2230]/30" />
                      {/* Home */}
                      <div className="flex items-center gap-2 py-1">
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${homeWon ? "bg-green-400" : "bg-red-500"}`} />
                        <TeamLogo logoUrl={g.homeTeam.logoUrl} name={g.homeTeam.name} size={16} />
                        <span className={`font-heading font-semibold text-sm flex-1 ${homeWon ? "text-white" : "text-muted"}`}>
                          {g.homeTeam.name}
                        </span>
                        <span className={`font-heading font-black text-lg ${homeWon ? "text-white" : "text-muted"}`}>
                          {g.homeScore}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {/* Standings with divisions */}
          <div>
            <p className="espn-section-header mb-3">Standings</p>
            <div className="espn-card overflow-hidden">
              <div className="grid grid-cols-[1fr_auto_auto_auto] bg-[#0d0f14] text-[9px] uppercase tracking-widest text-muted px-3 py-2 gap-x-2">
                <span>TEAM</span>
                <span className="w-6 text-center">W</span>
                <span className="w-6 text-center">L</span>
                <span className="w-10 text-right">PCT</span>
              </div>

              {/* DIV A */}
              {divATeams.length > 0 && (
                <>
                  <div className="px-3 py-1 bg-[#0a0c10] border-t border-[#1e2230]/40">
                    <span className="text-[9px] uppercase tracking-widest text-muted/50 font-heading">
                      DIV A
                    </span>
                  </div>
                  {divATeams.map((t, i) => {
                    const gp = t.wins + t.losses;
                    const pct = gp > 0 ? (t.wins / gp).toFixed(3).replace(/^0/, "") : ".000";
                    const rankCls = i === 0 ? "espn-rank-gold" : i === 1 ? "espn-rank-silver" : i === 2 ? "espn-rank-bronze" : "espn-rank-plain";
                    return (
                      <Link key={t.id} href={`/teams/${t.id}`} className="grid grid-cols-[1fr_auto_auto_auto] items-center px-3 py-2 border-t border-[#1e2230]/40 hover:bg-[#1c2029] transition-colors gap-x-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className={`w-5 h-5 rounded text-[9px] font-heading font-bold flex items-center justify-center shrink-0 ${rankCls}`}>
                            {i + 1}
                          </span>
                          <TeamLogo logoUrl={t.logoUrl} name={t.name} size={20} />
                          <span className="font-heading font-semibold text-sm text-white truncate">{t.name}</span>
                        </div>
                        <span className="w-6 text-center text-green-400 font-bold text-sm">{t.wins}</span>
                        <span className="w-6 text-center text-red-400 font-bold text-sm">{t.losses}</span>
                        <span className="w-10 text-right text-muted text-xs">{pct}</span>
                      </Link>
                    );
                  })}
                </>
              )}

              {/* DIV B */}
              {divBTeams.length > 0 && (
                <>
                  <div className="px-3 py-1 bg-[#0a0c10] border-t border-dashed border-[#1e2230]">
                    <span className="text-[9px] uppercase tracking-widest text-muted/50 font-heading">
                      DIV B
                    </span>
                  </div>
                  {divBTeams.map((t, i) => {
                    const gp = t.wins + t.losses;
                    const pct = gp > 0 ? (t.wins / gp).toFixed(3).replace(/^0/, "") : ".000";
                    const rankCls = i === 0 ? "espn-rank-gold" : i === 1 ? "espn-rank-silver" : i === 2 ? "espn-rank-bronze" : "espn-rank-plain";
                    return (
                      <Link key={t.id} href={`/teams/${t.id}`} className="grid grid-cols-[1fr_auto_auto_auto] items-center px-3 py-2 border-t border-[#1e2230]/40 hover:bg-[#1c2029] transition-colors gap-x-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className={`w-5 h-5 rounded text-[9px] font-heading font-bold flex items-center justify-center shrink-0 ${rankCls}`}>
                            {i + 1}
                          </span>
                          <TeamLogo logoUrl={t.logoUrl} name={t.name} size={20} />
                          <span className="font-heading font-semibold text-sm text-white truncate">{t.name}</span>
                        </div>
                        <span className="w-6 text-center text-green-400 font-bold text-sm">{t.wins}</span>
                        <span className="w-6 text-center text-red-400 font-bold text-sm">{t.losses}</span>
                        <span className="w-10 text-right text-muted text-xs">{pct}</span>
                      </Link>
                    );
                  })}
                </>
              )}

              {teams.length === 0 && (
                <p className="text-muted text-xs py-4 text-center">No teams yet</p>
              )}
            </div>
          </div>

          {/* Upcoming */}
          {scheduledGames.length > 0 && (
            <div>
              <p className="espn-section-header mb-3">Upcoming</p>
              <div className="space-y-2">
                {scheduledGames.map((g) => (
                  <div key={g.id} className="espn-card p-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <TeamLogo logoUrl={g.awayTeam.logoUrl} name={g.awayTeam.name} size={16} />
                      <span className="font-heading font-bold text-sm text-white">{g.awayTeam.name}</span>
                      <span className="text-muted text-xs">vs</span>
                      <TeamLogo logoUrl={g.homeTeam.logoUrl} name={g.homeTeam.name} size={16} />
                      <span className="font-heading font-bold text-sm text-white">{g.homeTeam.name}</span>
                    </div>
                    <div className="text-muted text-[10px] mt-1">
                      {g.playedAt
                        ? format(new Date(g.playedAt), "EEE, MMM d · h:mm a")
                        : g.week
                        ? `Week ${g.week}`
                        : "TBD"}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* NABA News */}
      <div className="max-w-7xl mx-auto px-4 mt-8 mb-8">
        <p className="espn-section-header mb-4">NABA NEWS</p>
        {posts.length === 0 ? (
          <p className="text-muted text-sm">No posts yet</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {posts.map((post) => (
              <Link
                key={post.id}
                href={`/posts/${post.id}`}
                className="espn-card overflow-hidden hover:bg-[#1c2029] transition-colors cursor-pointer group block"
              >
                <div className="h-40 overflow-hidden">
                  {post.imageUrl ? (
                    <img src={post.imageUrl} alt={post.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-[#0d0f14] flex items-center justify-center">
                      <span className="font-heading text-4xl font-black text-[#7a8599]/20">NABA</span>
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <p className="text-muted text-[10px] font-heading tracking-widest mb-1">
                    {format(new Date(post.createdAt), "MMM d, yyyy").toUpperCase()}
                  </p>
                  <p className="font-heading font-bold text-white text-base leading-tight mb-2 group-hover:text-[#C8102E] transition-colors">
                    {post.title}
                  </p>
                  <p className="text-muted text-xs font-body line-clamp-3">{post.excerpt}</p>
                  <p className="text-muted text-[10px] mt-3 pt-3 border-t border-[#1e2230]">
                    {post.authorName}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
