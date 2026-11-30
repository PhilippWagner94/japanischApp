import { useReducer } from 'react';
import { useNavigate } from 'react-router-dom';
import { pct } from '../core/util';

export const Bar = ({ f }: { f: number }) => <div className="mbar"><i style={{ width: pct(f) + '%' }} /></div>;
export function Ring({ frac, label, sub }: { frac: number; label: string; sub: string }) {
  const r = 42, c = 2 * Math.PI * r, f = Math.min(1, frac);
  return <div className="ring"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r={r} className="bg" />
    <circle cx="50" cy="50" r={r} className="fg" style={{ strokeDasharray: c, strokeDashoffset: c * (1 - f) }} /></svg>
    <div className="rl"><b>{label}</b><small>{sub}</small></div></div>;
}
export function Back({ to }: { to: string }) {
  const nav = useNavigate();
  return <div className="back"><button className="btn ghost" onClick={() => nav(to)}>‹ Zurück</button></div>;
}
export function Action({ ico, title, sub, onClick, hot }: { ico: string; title: string; sub?: string; onClick: () => void; hot?: boolean }) {
  return <button className={'card action' + (hot ? ' hot' : '')} onClick={onClick}><span className="ico">{ico}</span><div><b>{title}</b>{sub && <small>{sub}</small>}</div></button>;
}
export const useRefresh = () => useReducer((x: number) => x + 1, 0)[1];
