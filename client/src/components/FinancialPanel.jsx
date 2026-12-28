import React, { useState, useEffect, useCallback } from 'react';
import {
  DollarSign, TrendingUp, TrendingDown, Award, Percent,
  Ban, Download, Printer, RefreshCw, Calendar, Users, Layers, Clock
} from 'lucide-react';
import { sounds } from '../soundEffects';

const toLocalISO = (d = new Date()) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const addDays = (dateStr, delta) => {
  const d = new Date(`${dateStr}T12:00:00`);
  d.setDate(d.getDate() + delta);
  return toLocalISO(d);
};

const GAME_LABELS = {
  bolette: { ht: 'Bòlèt (2 Chif)', fr: 'Borlette (2 Chiffres)', color: '#38bdf8' },
  mariage: { ht: 'Maryaj', fr: 'Mariage', color: '#f59e0b' },
  loto3: { ht: 'Loto 3 Chif', fr: 'Loto 3 Chiffres', color: '#a855f7' },
  loto4: { ht: 'Loto 4 Chif', fr: 'Loto 4 Chiffres', color: '#10b981' }
};

export default function FinancialPanel({ config, lang = 'ht', currentUser }) {
  const today = toLocalISO();
  const [preset, setPreset] = useState('7d');
  const [fromDate, setFromDate] = useState(() => addDays(today, -6));
  const [toDate, setToDate] = useState(today);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const currencySymbol = data?.currencySymbol || config?.currencySymbol || '$';
  const fmt = (n) => `${currencySymbol} ${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const copy = lang === 'fr'
    ? {
        title: 'Tableau Financier Complet',
        subtitle: 'Ventes, gains, commissions, trésorerie et règlement par POS en temps réel',
        today: "Aujourd'hui",
        d7: '7 jours',
        d30: '30 jours',
        month: 'Ce mois',
        from: 'Du',
        to: 'Au',
        exportCsv: 'Exporter CSV',
        print: 'Imprimer',
        grossSales: 'Ventes Brutes',
        tickets: 'billets',
        avg: 'Moy.',
        winnings: 'Gains Générés',
        payoutRatio: 'Taux de gains',
        paidOut: 'Déjà Payés',
        pending: 'En attente',
        commissions: 'Commissions',
        netProfit: 'Bénéfice Net',
        margin: 'Marge',
        cancelled: 'Annulations',
        dailyChart: 'Évolution Quotidienne (Ventes / Gains / Net)',
        byGame: 'Répartition par Type de Jeu',
        byDraw: 'Performance par Tirage',
        byAgent: 'Règlement Financier par Agent / POS',
        draw: 'Tirage',
        sales: 'Ventes',
        net: 'Net',
        agent: 'Agent / POS',
        rate: 'Taux',
        toRemit: 'Net à Verser (Banque)',
        noData: 'Aucune donnée financière sur cette période.'
      }
    : {
        title: 'Panèl Finansye Konplè',
        subtitle: 'Vant, prim, komisyon, pwofi nèt ak balans chak POS an tan reyèl',
        today: 'Jodi a',
        d7: '7 jou',
        d30: '30 jou',
        month: 'Mwa sa a',
        from: 'Soti',
        to: 'Rive',
        exportCsv: 'Ekspòte CSV',
        print: 'Enprime',
        grossSales: 'Vant Total (Brit)',
        tickets: 'tikè',
        avg: 'Mway.',
        winnings: 'Prim Genyen',
        payoutRatio: 'To Prim',
        paidOut: 'Deja Peye',
        pending: 'An atant',
        commissions: 'Komisyon',
        netProfit: 'Benefis Nèt',
        margin: 'Maj',
        cancelled: 'Anilasyon',
        dailyChart: 'Evolisyon pa Jou (Vant / Prim / Nèt)',
        byGame: 'Repatisyon pa Kalite Jwèt',
        byDraw: 'Pèfòmans pa Tiraj',
        byAgent: 'Likidasyon Finansye pa Ajan / POS',
        draw: 'Tiraj',
        sales: 'Vant',
        net: 'Nèt',
        agent: 'Ajan / POS',
        rate: 'To',
        toRemit: 'Nèt pou Remèt (Bank)',
        noData: 'Pa gen okenn done finansye pou peryòd sa a.'
      };

  const applyPreset = (p) => {
    sounds.tap?.();
    setPreset(p);
    const now = new Date();
    const end = toLocalISO(now);
    if (p === 'today') {
      setFromDate(end);
      setToDate(end);
    } else if (p === '7d') {
      setFromDate(addDays(end, -6));
      setToDate(end);
    } else if (p === '30d') {
      setFromDate(addDays(end, -29));
      setToDate(end);
    } else if (p === 'month') {
      const start = toLocalISO(new Date(now.getFullYear(), now.getMonth(), 1));
      setFromDate(start);
      setToDate(end);
    }
  };

  const fetchFinance = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ from: fromDate, to: toDate });
      if (currentUser?.role === 'agent') {
        params.set('sellerId', currentUser.username);
        if (currentUser.posId) params.set('posId', currentUser.posId);
      } else if (currentUser?.role === 'moderator') {
        params.set('supervisorId', currentUser.id);
        if (currentUser.teamName) params.set('teamName', currentUser.teamName);
      }
      const res = await fetch(`/api/reports/finance?${params.toString()}`);
      if (!res.ok) throw new Error('Erè chajman done finansye yo');
      const json = await res.json();
      setData(json);
    } catch (e) {
      setError(e.message || 'Error');
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate, currentUser]);

  useEffect(() => {
    fetchFinance();
  }, [fetchFinance]);

  const handleExportCsv = () => {
    if (!data) return;
    sounds.tap?.();
    const rows = [
      ['Agent', 'POS', 'Tickets', 'Ventes', 'Gains', 'Payes', 'Taux %', 'Commission', 'Net a Verser'],
      ...(data.byAgent || []).map(a => [
        `"${(a.name || '').replace(/"/g, '""')}"`,
        a.posId,
        a.tickets,
        a.sales.toFixed(2),
        a.winnings.toFixed(2),
        a.paidOut.toFixed(2),
        a.commissionRate.toFixed(2),
        a.commission.toFixed(2),
        a.netToRemit.toFixed(2)
      ])
    ];
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `LOTO509_Finans_${fromDate}_${toDate}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const k = data?.kpis || {
    grossSales: 0, totalCancelled: 0, cancelledCount: 0, totalWinnings: 0,
    winningTicketsCount: 0, totalPaidOut: 0, paidTicketsCount: 0,
    totalPendingPayout: 0, totalCommissions: 0, netProfit: 0,
    profitMarginPct: 0, lossRatioPct: 0, avgTicketAmount: 0, activeTicketsCount: 0
  };

  const maxDailySales = Math.max(1, ...(data?.dailyBreakdown || []).map(d => Math.max(d.sales, d.winnings, Math.abs(d.netProfit))));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Header & Controls */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '0.85rem',
        background: 'rgba(15, 23, 42, 0.72)',
        border: '1px solid rgba(250, 204, 21, 0.25)',
        borderRadius: '14px',
        padding: '0.9rem 1.1rem'
      }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px', color: '#fef08a' }}>
            <DollarSign size={20} color="#f59e0b" />
            <span>{copy.title}</span>
          </h2>
          <p style={{ margin: '2px 0 0', fontSize: '0.78rem', opacity: 0.72 }}>{copy.subtitle}</p>
        </div>

        <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.45rem' }}>
          {[
            { id: 'today', label: copy.today },
            { id: '7d', label: copy.d7 },
            { id: '30d', label: copy.d30 },
            { id: 'month', label: copy.month }
          ].map(p => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p.id)}
              style={{
                padding: '6px 10px',
                borderRadius: '8px',
                fontSize: '0.76rem',
                fontWeight: 700,
                cursor: 'pointer',
                border: preset === p.id ? '1px solid #f59e0b' : '1px solid rgba(148, 163, 184, 0.25)',
                background: preset === p.id ? 'rgba(245, 158, 11, 0.2)' : 'rgba(15, 23, 42, 0.6)',
                color: preset === p.id ? '#fde047' : '#cbd5e1'
              }}
            >
              {p.label}
            </button>
          ))}

          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem' }}>
            <Calendar size={14} opacity={0.7} />
            <input
              type="date"
              value={fromDate}
              onChange={(e) => { setPreset('custom'); setFromDate(e.target.value); }}
              style={{ background: 'rgba(2,6,23,0.75)', border: '1px solid rgba(148,163,184,0.25)', color: '#f8fafc', borderRadius: '7px', padding: '5px 7px', fontSize: '0.75rem' }}
            />
            <span style={{ opacity: 0.6 }}>→</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => { setPreset('custom'); setToDate(e.target.value); }}
              style={{ background: 'rgba(2,6,23,0.75)', border: '1px solid rgba(148,163,184,0.25)', color: '#f8fafc', borderRadius: '7px', padding: '5px 7px', fontSize: '0.75rem' }}
            />
          </div>

          <button
            type="button"
            onClick={fetchFinance}
            title="Actualiser"
            style={{ padding: '6px 9px', borderRadius: '8px', border: '1px solid rgba(148,163,184,0.25)', background: 'rgba(15,23,42,0.7)', color: '#cbd5e1', cursor: 'pointer' }}
          >
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '6px 10px', borderRadius: '8px', border: '1px solid rgba(16,185,129,0.45)', background: 'rgba(16,185,129,0.16)', color: '#34d399', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}
          >
            <Download size={14} />
            <span>{copy.exportCsv}</span>
          </button>

          <button
            type="button"
            onClick={() => { sounds.tap?.(); setTimeout(() => window.print(), 120); }}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '6px 10px', borderRadius: '8px', border: '1px solid rgba(56,189,248,0.45)', background: 'rgba(56,189,248,0.16)', color: '#38bdf8', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}
          >
            <Printer size={14} />
            <span>{copy.print}</span>
          </button>
        </div>
      </div>

      {error && (
        <div style={{ padding: '10px 14px', borderRadius: '10px', background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.35)', color: '#fca5a5', fontSize: '0.84rem' }}>
          {error}
        </div>
      )}

      {/* 6 Primary Financial KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))', gap: '0.75rem' }}>
        <KpiCard
          icon={<DollarSign size={18} />}
          label={copy.grossSales}
          value={fmt(k.grossSales)}
          sub={`${k.activeTicketsCount} ${copy.tickets} • ${copy.avg} ${fmt(k.avgTicketAmount)}`}
          accent="#38bdf8"
        />
        <KpiCard
          icon={<Award size={18} />}
          label={copy.winnings}
          value={fmt(k.totalWinnings)}
          sub={`${k.winningTicketsCount} ${copy.tickets} • ${copy.payoutRatio}: ${k.lossRatioPct.toFixed(1)}%`}
          accent="#f59e0b"
        />
        <KpiCard
          icon={<Clock size={18} />}
          label={copy.paidOut}
          value={fmt(k.totalPaidOut)}
          sub={`${copy.pending}: ${fmt(k.totalPendingPayout)}`}
          accent="#a855f7"
        />
        <KpiCard
          icon={<Percent size={18} />}
          label={copy.commissions}
          value={fmt(k.totalCommissions)}
          sub={k.grossSales > 0 ? `${((k.totalCommissions / k.grossSales) * 100).toFixed(1)}% / Vant` : '0%'}
          accent="#facc15"
        />
        <KpiCard
          icon={k.netProfit >= 0 ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
          label={copy.netProfit}
          value={fmt(k.netProfit)}
          sub={`${copy.margin}: ${k.profitMarginPct.toFixed(1)}%`}
          accent={k.netProfit >= 0 ? '#10b981' : '#ef4444'}
          highlight
        />
        <KpiCard
          icon={<Ban size={18} />}
          label={copy.cancelled}
          value={fmt(k.totalCancelled)}
          sub={`${k.cancelledCount} ${copy.tickets}`}
          accent="#f43f5e"
        />
      </div>

      {/* Daily Chart + Game Type Breakdown */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '0.85rem' }}>
        {/* Daily Bar Chart */}
        <div style={{ background: 'rgba(15, 23, 42, 0.72)', border: '1px solid rgba(148, 163, 184, 0.16)', borderRadius: '14px', padding: '1rem' }}>
          <div style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
            <span>📊 {copy.dailyChart}</span>
            <div style={{ display: 'flex', gap: '10px', fontSize: '0.68rem', opacity: 0.85 }}>
              <span style={{ color: '#38bdf8' }}>■ {copy.sales}</span>
              <span style={{ color: '#f59e0b' }}>■ {copy.winnings}</span>
              <span style={{ color: '#10b981' }}>■ {copy.net}</span>
            </div>
          </div>

          {(data?.dailyBreakdown || []).length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', opacity: 0.6, fontSize: '0.82rem' }}>{copy.noData}</div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px', height: '180px', overflowX: 'auto', paddingBottom: '4px' }}>
              {(data.dailyBreakdown || []).map(d => (
                <div key={d.date} style={{ flex: '1 0 36px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', height: '100%', justifyContent: 'flex-end' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-end', gap: '2px', height: '145px', width: '100%', justifyContent: 'center' }}>
                    <div
                      title={`${d.date} • ${copy.sales}: ${fmt(d.sales)}`}
                      style={{ width: '9px', height: `${Math.max(4, (d.sales / maxDailySales) * 100)}%`, background: '#38bdf8', borderRadius: '4px 4px 0 0' }}
                    />
                    <div
                      title={`${d.date} • ${copy.winnings}: ${fmt(d.winnings)}`}
                      style={{ width: '9px', height: `${Math.max(2, (d.winnings / maxDailySales) * 100)}%`, background: '#f59e0b', borderRadius: '4px 4px 0 0' }}
                    />
                    <div
                      title={`${d.date} • ${copy.net}: ${fmt(d.netProfit)}`}
                      style={{ width: '9px', height: `${Math.max(3, (Math.abs(d.netProfit) / maxDailySales) * 100)}%`, background: d.netProfit >= 0 ? '#10b981' : '#ef4444', borderRadius: '4px 4px 0 0' }}
                    />
                  </div>
                  <span style={{ fontSize: '0.62rem', opacity: 0.7, whiteSpace: 'nowrap' }}>
                    {d.date.slice(5)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Game Type Breakdown */}
        <div style={{ background: 'rgba(15, 23, 42, 0.72)', border: '1px solid rgba(148, 163, 184, 0.16)', borderRadius: '14px', padding: '1rem' }}>
          <div style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Layers size={15} color="#a855f7" />
            <span>{copy.byGame}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            {(data?.byGameType || []).map(g => {
              const meta = GAME_LABELS[g.gameType] || { ht: g.gameType, fr: g.gameType, color: '#38bdf8' };
              return (
                <div key={g.gameType}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
                    <span style={{ fontWeight: 700 }}>{lang === 'fr' ? meta.fr : meta.ht}</span>
                    <span>
                      <strong>{fmt(g.sales)}</strong>{' '}
                      <span style={{ opacity: 0.65, fontSize: '0.72rem' }}>({g.pct.toFixed(1)}%)</span>
                    </span>
                  </div>
                  <div style={{ width: '100%', height: '9px', borderRadius: '999px', background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                    <div style={{ width: `${Math.min(100, g.pct)}%`, height: '100%', background: meta.color, borderRadius: '999px', transition: 'width 0.3s ease' }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Draw Performance Table */}
      <div style={{ background: 'rgba(15, 23, 42, 0.72)', border: '1px solid rgba(148, 163, 184, 0.16)', borderRadius: '14px', padding: '1rem', overflowX: 'auto' }}>
        <div style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.65rem' }}>🎯 {copy.byDraw}</div>
        {(data?.byDraw || []).length === 0 ? (
          <div style={{ padding: '1rem', textAlign: 'center', opacity: 0.6, fontSize: '0.82rem' }}>{copy.noData}</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', minWidth: '520px' }}>
            <thead>
              <tr style={{ textAlign: 'left', opacity: 0.7, borderBottom: '1px solid rgba(148,163,184,0.2)' }}>
                <th style={{ padding: '7px 8px' }}>{copy.draw}</th>
                <th style={{ padding: '7px 8px', textAlign: 'right' }}>{copy.tickets}</th>
                <th style={{ padding: '7px 8px', textAlign: 'right' }}>{copy.sales}</th>
                <th style={{ padding: '7px 8px', textAlign: 'right' }}>{copy.winnings}</th>
                <th style={{ padding: '7px 8px', textAlign: 'right' }}>{copy.net}</th>
              </tr>
            </thead>
            <tbody>
              {data.byDraw.map(d => (
                <tr key={d.drawId} style={{ borderBottom: '1px solid rgba(148,163,184,0.08)' }}>
                  <td style={{ padding: '8px', fontWeight: 700 }}>{lang === 'fr' ? d.nameFr : d.nameHt}</td>
                  <td style={{ padding: '8px', textAlign: 'right', opacity: 0.8 }}>{d.tickets}</td>
                  <td style={{ padding: '8px', textAlign: 'right', color: '#38bdf8', fontWeight: 600 }}>{fmt(d.sales)}</td>
                  <td style={{ padding: '8px', textAlign: 'right', color: '#f59e0b' }}>{fmt(d.winnings)}</td>
                  <td style={{ padding: '8px', textAlign: 'right', fontWeight: 800, color: d.netProfit >= 0 ? '#4ade80' : '#f87171' }}>{fmt(d.netProfit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Agent / POS Financial Settlement Table */}
      <div style={{ background: 'rgba(15, 23, 42, 0.72)', border: '1px solid rgba(148, 163, 184, 0.16)', borderRadius: '14px', padding: '1rem', overflowX: 'auto' }}>
        <div style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.65rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Users size={15} color="#10b981" />
          <span>{copy.byAgent}</span>
        </div>
        {(data?.byAgent || []).length === 0 ? (
          <div style={{ padding: '1rem', textAlign: 'center', opacity: 0.6, fontSize: '0.82rem' }}>{copy.noData}</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', minWidth: '680px' }}>
            <thead>
              <tr style={{ textAlign: 'left', opacity: 0.7, borderBottom: '1px solid rgba(148,163,184,0.2)' }}>
                <th style={{ padding: '7px 8px' }}>{copy.agent}</th>
                <th style={{ padding: '7px 8px', textAlign: 'right' }}>{copy.tickets}</th>
                <th style={{ padding: '7px 8px', textAlign: 'right' }}>{copy.sales}</th>
                <th style={{ padding: '7px 8px', textAlign: 'right' }}>{copy.winnings}</th>
                <th style={{ padding: '7px 8px', textAlign: 'right' }}>{copy.rate}</th>
                <th style={{ padding: '7px 8px', textAlign: 'right' }}>{copy.commissions}</th>
                <th style={{ padding: '7px 8px', textAlign: 'right' }}>{copy.toRemit}</th>
              </tr>
            </thead>
            <tbody>
              {data.byAgent.map(a => (
                <tr key={a.key} style={{ borderBottom: '1px solid rgba(148,163,184,0.08)' }}>
                  <td style={{ padding: '8px' }}>
                    <div style={{ fontWeight: 700 }}>{a.name}</div>
                    <div className="mono" style={{ fontSize: '0.68rem', color: '#38bdf8', opacity: 0.85 }}>{a.posId}</div>
                  </td>
                  <td style={{ padding: '8px', textAlign: 'right', opacity: 0.8 }}>{a.tickets}</td>
                  <td style={{ padding: '8px', textAlign: 'right', fontWeight: 600 }}>{fmt(a.sales)}</td>
                  <td style={{ padding: '8px', textAlign: 'right', color: '#f59e0b' }}>{fmt(a.winnings)}</td>
                  <td style={{ padding: '8px', textAlign: 'right', opacity: 0.8 }}>{a.commissionRate}%</td>
                  <td style={{ padding: '8px', textAlign: 'right', color: '#facc15' }}>{fmt(a.commission)}</td>
                  <td style={{ padding: '8px', textAlign: 'right', fontWeight: 800, color: a.netToRemit >= 0 ? '#4ade80' : '#f87171' }}>{fmt(a.netToRemit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function KpiCard({ icon, label, value, sub, accent, highlight }) {
  return (
    <div style={{
      background: highlight ? 'rgba(16, 185, 129, 0.08)' : 'rgba(15, 23, 42, 0.72)',
      border: `1px solid ${highlight ? accent + '66' : 'rgba(148, 163, 184, 0.16)'}`,
      borderTop: `3px solid ${accent}`,
      borderRadius: '12px',
      padding: '0.85rem 0.95rem',
      display: 'flex',
      flexDirection: 'column',
      gap: '4px'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.72rem', fontWeight: 700, opacity: 0.78, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
        <span>{label}</span>
        <span style={{ color: accent }}>{icon}</span>
      </div>
      <div style={{ fontSize: '1.25rem', fontWeight: 900, color: highlight ? accent : '#f8fafc', lineHeight: 1.2 }}>
        {value}
      </div>
      <div style={{ fontSize: '0.7rem', opacity: 0.68 }}>{sub}</div>
    </div>
  );
}
