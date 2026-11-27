import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, BarChart3, Monitor, RefreshCw, Smartphone } from 'lucide-react';
import { fetchAnalyticsSummary } from '../analytics.js';

export default function AnalyticsDashboard({ onExit }) {
  const [days, setDays] = useState(14);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const token = new URLSearchParams(window.location.search).get('token') || '';
      const res = await fetchAnalyticsSummary(days, token);
      setData(res);
    } catch (err) {
      setError(err.message || 'Erro ao carregar analytics.');
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    load();
  }, [load]);

  const maxFunnel = data?.funnel?.reduce((m, item) => Math.max(m, item.sessions), 1) || 1;

  return (
    <div className="mx-auto min-h-[100dvh] w-full max-w-2xl px-4 py-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-ink/15 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-ink bg-white shadow-editorialSm">
            <BarChart3 className="h-5 w-5 text-ink" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-black leading-none text-ink">
              PLUMB Analytics
            </h1>
            <p className="mt-0.5 text-xs font-semibold text-inkMuted">
              Métricas anónimas self-hosted (SQLite · sem cookies)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="rounded-xl border-2 border-ink bg-white px-2.5 py-1.5 text-xs font-bold text-ink"
          >
            <option value={7}>Últimos 7 dias</option>
            <option value={14}>Últimos 14 dias</option>
            <option value={30}>Últimos 30 dias</option>
          </select>

          <button
            type="button"
            onClick={load}
            className="btn-editorial-light flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs"
            title="Atualizar"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={onExit}
            className="btn-editorial flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Jogo</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-2xl border-2 border-rose-700 bg-rose-50 p-4 text-sm font-semibold text-rose-800">
          {error}
        </div>
      )}

      {data && (
        <div className="mt-5 space-y-5">
          {/* KPI Grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <KpiCard label="DAU Hoje" value={data.kpis.dau_today} />
            <KpiCard label={`Únicos (${days}d)`} value={data.kpis.unique_players} />
            <KpiCard label="Conclusão" value={`${data.kpis.completion_rate_pct}%`} />
            <KpiCard label="Partilhas" value={`${data.kpis.share_rate_pct}%`} />
            <KpiCard label="Recorrentes" value={data.kpis.returning_players} />
            <KpiCard label="Tempo / Ronda" value={`${data.kpis.avg_round_seconds}s`} />
            <KpiCard label="Média / Ronda" value={`${data.kpis.avg_round_score}/100`} />
            <KpiCard label="Acerto Gema 💎" value={`${data.kpis.gem_hit_rate_pct}%`} />
          </div>

          {/* Mobile vs Desktop Split */}
          <div className="rounded-2xl border-2 border-ink bg-white p-4 shadow-editorialSm">
            <h2 className="font-display text-base font-extrabold text-ink">
              Dispositivos (Mobile vs Desktop)
            </h2>
            <div className="mt-3 flex h-7 w-full overflow-hidden rounded-full border-2 border-ink bg-paper">
              <div
                style={{ width: `${data.devices.mobile_pct}%` }}
                className="flex items-center justify-center bg-amber-300 font-mono text-[11px] font-extrabold text-ink transition-all"
              >
                {data.devices.mobile_pct > 12 && `${data.devices.mobile_pct}%`}
              </div>
              <div
                style={{ width: `${data.devices.desktop_pct}%` }}
                className="flex items-center justify-center bg-sky-300 font-mono text-[11px] font-extrabold text-ink transition-all"
              >
                {data.devices.desktop_pct > 12 && `${data.devices.desktop_pct}%`}
              </div>
            </div>
            <div className="mt-2 flex items-center justify-between text-xs font-bold text-inkMuted">
              <span className="inline-flex items-center gap-1.5">
                <Smartphone className="h-3.5 w-3.5 text-ink" />
                Mobile: <strong className="text-ink">{data.devices.mobile}</strong> ({data.devices.mobile_pct}%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Monitor className="h-3.5 w-3.5 text-ink" />
                Desktop: <strong className="text-ink">{data.devices.desktop}</strong> ({data.devices.desktop_pct}%)
              </span>
            </div>
          </div>

          {/* Round Funnel */}
          <div className="rounded-2xl border-2 border-ink bg-white p-4 shadow-editorialSm">
            <h2 className="font-display text-base font-extrabold text-ink">
              Funil de Progresso (Ronda 1 → Partilha)
            </h2>
            <div className="mt-3 space-y-2">
              {data.funnel.map((step) => {
                const widthPct = maxFunnel > 0 ? Math.round((step.sessions / maxFunnel) * 100) : 0;
                return (
                  <div key={step.key} className="flex items-center gap-3">
                    <span className="w-20 shrink-0 text-xs font-bold text-ink">{step.stage}</span>
                    <div className="h-5 flex-1 overflow-hidden rounded-full border border-ink/25 bg-paper">
                      <div
                        style={{ width: `${widthPct}%` }}
                        className="h-full rounded-full bg-ink transition-all duration-300"
                      />
                    </div>
                    <span className="w-10 shrink-0 text-right font-mono text-xs font-extrabold text-ink tabular-nums">
                      {step.sessions}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Daily Timeline */}
          <div className="rounded-2xl border-2 border-ink bg-white p-4 shadow-editorialSm">
            <h2 className="font-display text-base font-extrabold text-ink">Atividade Diária</h2>
            {data.timeline.length === 0 ? (
              <p className="mt-2 text-xs font-medium text-inkMuted">
                Ainda sem eventos registados nesta janela. Joga uma ronda para ver os dados em tempo real!
              </p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b-2 border-ink/10 text-[10px] font-bold uppercase tracking-wider text-inkMuted">
                      <th className="py-1.5">Dia</th>
                      <th className="py-1.5 text-right">Jogadores</th>
                      <th className="py-1.5 text-right">Completos</th>
                      <th className="py-1.5 text-right">Partilhas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink/10 font-mono">
                    {data.timeline.map((row) => (
                      <tr key={row.day}>
                        <td className="py-2 font-bold text-ink">{row.day}</td>
                        <td className="py-2 text-right tabular-nums">{row.players}</td>
                        <td className="py-2 text-right tabular-nums">{row.completions}</td>
                        <td className="py-2 text-right tabular-nums">{row.shares}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function KpiCard({ label, value }) {
  return (
    <div className="rounded-2xl border-2 border-ink bg-white p-3 shadow-editorialSm">
      <div className="font-mono text-2xl font-extrabold leading-none text-ink tabular-nums">
        {value}
      </div>
      <div className="mt-1 text-[10px] font-bold uppercase tracking-wider text-inkMuted">
        {label}
      </div>
    </div>
  );
}
