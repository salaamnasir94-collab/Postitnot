import { useState } from "react";
import * as Icons from "lucide-react";
import { callStarCenter, type StarCenterData } from "@/starCenter";
import { WEAPONS, ROOMS } from "@/data";
import { playSound } from "@/sound";

interface Props {
  onClose: () => void;
}

export function StarCenterModal({ onClose }: Props) {
  const [pin, setPin] = useState("");
  const [data, setData] = useState<StarCenterData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleUnlock = async () => {
    if (!pin.trim() || busy) return;
    setBusy(true);
    setError(null);
    const result = await callStarCenter(pin.trim());
    setBusy(false);
    if (result.ok && result.data) {
      setData(result.data);
      playSound("reward");
    } else {
      setError("Access denied. That PIN doesn't match.");
      playSound("flag");
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
      <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl border border-amber-500/30 bg-[#0d0d14] shadow-2xl">
        <div className="sticky top-0 bg-[#0d0d14]/95 backdrop-blur border-b border-white/10 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center">
              <Icons.Star className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <h2 className="text-white font-bold text-lg">Star Center</h2>
              <p className="text-white/40 text-xs">Owner-only analytics</p>
            </div>
          </div>
          <button onClick={() => { playSound("click"); onClose(); }} className="text-white/40 hover:text-white">
            <Icons.X className="w-5 h-5" />
          </button>
        </div>

        {!data ? (
          <div className="p-8">
            <div className="max-w-xs mx-auto text-center">
              <Icons.Lock className="w-10 h-10 text-amber-400 mx-auto mb-4" />
              <p className="text-white/70 text-sm mb-4">
                Enter your owner PIN to view app analytics, revenue, rankings,
                and feedback.
              </p>
              <input
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Owner PIN"
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white text-center text-lg tracking-widest outline-none focus:border-amber-400/50 mb-3"
                onKeyDown={(e) => e.key === "Enter" && handleUnlock()}
              />
              <button
                onClick={handleUnlock}
                disabled={busy || !pin.trim()}
                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold transition disabled:opacity-50"
              >
                {busy ? "Verifying..." : "Unlock Star Center"}
              </button>
              {error && <p className="text-red-400 text-sm mt-3">{error}</p>}
            </div>
          </div>
        ) : (
          <StarCenterBody data={data} />
        )}
      </div>
    </div>
  );
}

function StarCenterBody({ data }: { data: StarCenterData }) {
  const t = data.totals;

  return (
    <div className="p-6 space-y-6">
      {/* Top totals */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Stat icon="Download" label="Downloads" value={t.installs} />
        <Stat icon="Share2" label="Shares" value={t.shares} />
        <Stat icon="Gift" label="Rewards Given" value={t.rewards} />
        <Stat icon="DollarSign" label="Revenue" value={`$${(t.revenue_cents / 100).toFixed(2)}`} />
      </div>

      {/* Downloads by day table */}
      <Section title="Downloads by Day">
        <DataTable
          headers={["Date", "Total", "iOS", "Android", "Web"]}
          rows={data.downloads_by_day.slice(0, 14).map((d) => [
            new Date(d.day).toLocaleDateString(),
            String(d.count),
            String(d.ios),
            String(d.android),
            String(d.web),
          ])}
          empty="No downloads recorded yet"
        />
      </Section>

      {/* Geo */}
      <Section title="Where Your Users Are">
        <DataTable
          headers={["Country", "State/Region", "City", "Continent", "Downloads"]}
          rows={data.downloads_by_geo.slice(0, 20).map((g) => [
            g.country ?? "—",
            g.region ?? "—",
            g.city ?? "—",
            g.continent ?? "—",
            String(g.count),
          ])}
          empty="No geo data yet (fills in as people install)"
        />
      </Section>

      {/* Rankings */}
      <div className="grid sm:grid-cols-3 gap-4">
        <Section title="Top Weapons (Purchases)">
          <RankingList
            items={data.weapon_ranking.map((w) => ({
              label: WEAPONS.find((x) => x.id === w.item_id)?.name ?? w.item_id,
              count: w.purchases,
              revenue: w.revenue_cents,
            }))}
            empty="No weapon purchases yet"
          />
        </Section>
        <Section title="Top Rooms (Purchases)">
          <RankingList
            items={data.room_ranking.map((r) => ({
              label: ROOMS.find((x) => x.id === r.item_id)?.name ?? r.item_id,
              count: r.purchases,
              revenue: r.revenue_cents,
            }))}
            empty="No room purchases yet"
          />
        </Section>
        <Section title="Top Ammo Packs">
          <RankingList
            items={data.ammo_ranking.map((a) => ({
              label: a.item_id,
              count: a.purchases,
              revenue: a.revenue_cents,
            }))}
            empty="No ammo purchases yet"
          />
        </Section>
      </div>

      {/* Rage durations */}
      <Section title="Rage Sessions">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat icon="Repeat" label="Total Rounds" value={data.rage_durations.rounds} />
          <Stat icon="Clock" label="Total Rage Time" value={formatDuration(data.rage_durations.total_seconds)} />
          <Stat icon="Clock" label="Avg Per Round" value={formatDuration(data.rage_durations.avg_seconds)} />
          <Stat icon="Clock" label="Longest Round" value={formatDuration(data.rage_durations.max_seconds)} />
        </div>
      </Section>

      {/* Shares / rewards by day */}
      <div className="grid sm:grid-cols-2 gap-4">
        <Section title="Shares by Day">
          <DataTable
            headers={["Date", "Shares"]}
            rows={data.shares_by_day.slice(0, 10).map((s) => [
              new Date(s.day).toLocaleDateString(),
              String(s.count),
            ])}
            empty="No shares yet"
          />
        </Section>
        <Section title="Rewards by Day">
          <DataTable
            headers={["Date", "Given", "Ammo"]}
            rows={data.rewards_by_day.slice(0, 10).map((r) => [
              new Date(r.day).toLocaleDateString(),
              String(r.count),
              String(r.ammo),
            ])}
            empty="No rewards given yet"
          />
        </Section>
      </div>

      {/* Demographics */}
      <Section title="Demographics (self-identified)">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <p className="text-white/50 text-xs mb-2">Gender identity (from feedback)</p>
            {data.demographics.gender.length === 0 ? (
              <p className="text-white/30 text-xs">No self-identified data yet</p>
            ) : (
              <div className="space-y-1.5">
                {data.demographics.gender.map((g) => (
                  <div key={g.gender} className="flex items-center gap-2">
                    <span className="text-white/70 text-sm w-20">{g.gender}</span>
                    <div className="flex-1 h-2 rounded bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-amber-400"
                        style={{
                          width: `${(g.count / Math.max(1, data.demographics.gender[0].count)) * 100}%`,
                        }}
                      />
                    </div>
                    <span className="text-white/50 text-xs w-8 text-right">{g.count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div>
            <p className="text-white/50 text-xs mb-2">By country</p>
            {data.demographics.by_geo.length === 0 ? (
              <p className="text-white/30 text-xs">No geo data yet</p>
            ) : (
              <div className="space-y-1.5">
                {data.demographics.by_geo.slice(0, 6).map((g) => (
                  <div key={g.country} className="flex items-center gap-2">
                    <span className="text-white/70 text-sm w-12">{g.country}</span>
                    <div className="flex-1 h-2 rounded bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-blue-400"
                        style={{
                          width: `${(g.count / Math.max(1, data.demographics.by_geo[0].count)) * 100}%`,
                        }}
                      />
                    </div>
                    <span className="text-white/50 text-xs w-8 text-right">{g.count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </Section>

      {/* Feedback */}
      <Section title={`User Feedback (${data.totals.feedback} total, ${data.demographics.email_opt_in} shared email)`}>
        {data.recent_feedback.length === 0 ? (
          <p className="text-white/30 text-sm">No feedback submitted yet</p>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {data.recent_feedback.map((f, i) => (
              <div key={i} className="rounded-lg bg-white/5 border border-white/10 p-3">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  {f.rating != null && (
                    <span className="text-amber-400 text-xs">
                      {"★".repeat(f.rating)}{"☆".repeat(5 - f.rating)}
                    </span>
                  )}
                  {f.category && (
                    <span className="px-1.5 py-0.5 rounded bg-white/10 text-white/60 text-[10px]">
                      {f.category}
                    </span>
                  )}
                  {f.gender && (
                    <span className="px-1.5 py-0.5 rounded bg-white/10 text-white/60 text-[10px]">
                      {f.gender}
                    </span>
                  )}
                  {f.email && (
                    <span className="text-white/40 text-[10px]">{f.email}</span>
                  )}
                  <span className="text-white/30 text-[10px] ml-auto">
                    {new Date(f.created_at).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-white/80 text-sm">{f.message}</p>
              </div>
            ))}
          </div>
        )}
      </Section>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: string; label: string; value: number | string }) {
  const Icon = (Icons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[icon] ?? Icons.Circle;
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-3">
      <div className="flex items-center gap-2 text-white/50 text-xs mb-1">
        <Icon className="w-3.5 h-3.5" />
        {label}
      </div>
      <div className="text-white font-bold text-xl">{value}</div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-white/80 text-sm font-semibold mb-3">{title}</h3>
      {children}
    </div>
  );
}

function DataTable({ headers, rows, empty }: { headers: string[]; rows: string[][]; empty: string }) {
  if (rows.length === 0) {
    return <p className="text-white/30 text-xs">{empty}</p>;
  }
  return (
    <div className="overflow-x-auto rounded-xl border border-white/10">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-white/5">
            {headers.map((h) => (
              <th key={h} className="px-3 py-2 text-left text-white/50 text-xs font-medium">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-t border-white/5">
              {row.map((cell, j) => (
                <td key={j} className="px-3 py-2 text-white/80">{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RankingList({ items, empty }: { items: { label: string; count: number; revenue: number }[]; empty: string }) {
  if (items.length === 0) {
    return <p className="text-white/30 text-xs">{empty}</p>;
  }
  const max = items[0].count;
  return (
    <div className="space-y-1.5">
      {items.map((item, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="text-white/50 text-[10px] w-4">{i + 1}.</span>
          <span className="text-white/80 text-xs flex-1 truncate">{item.label}</span>
          <div className="h-2 rounded bg-white/10 overflow-hidden w-12">
            <div
              className="h-full bg-green-400"
              style={{ width: `${(item.count / max) * 100}%` }}
            />
          </div>
          <span className="text-white/50 text-xs w-6 text-right">{item.count}</span>
        </div>
      ))}
    </div>
  );
}

function formatDuration(seconds: number): string {
  const s = Math.round(seconds);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}m ${rem}s`;
}
