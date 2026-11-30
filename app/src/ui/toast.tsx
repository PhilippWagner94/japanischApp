import { useEffect, useState } from 'react';

let listener: ((m: string) => void) | null = null;
export function toast(msg: string) { if (listener) listener(msg); }

export function Toaster() {
  const [msg, setMsg] = useState('');
  const [show, setShow] = useState(false);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    listener = m => { setMsg(m); setShow(true); clearTimeout(t); t = setTimeout(() => setShow(false), 2200); };
    return () => { listener = null; clearTimeout(t); };
  }, []);
  return <div id="toast" role="status" className={show ? 'show' : ''}>{msg}</div>;
}
