import { useState, useEffect, useRef } from 'react';
import { Mic } from 'lucide-react';
import type { Language } from '@/lib/contracts';
type T = (key: string) => string;
function Voice({
  t,
  lang,
  onText,
}: {
  t: T;
  lang: Language;
  onText: (x: string) => void;
}) {
  const [supported, setSupported] = useState(false),
    [listening, setListening] = useState(false),
    [error, setError] = useState(false);
  const ref = useRef<any>(null);
  useEffect(() => {
    setSupported(
      !!(
        (window as any).SpeechRecognition ||
        (window as any).webkitSpeechRecognition
      ),
    );
    return () => ref.current?.abort?.();
  }, []);
  if (!supported) return <p className="subtle muted">{t('micUnavailable')}</p>;
  const start = () => {
    try {
      const Cls =
        (window as any).SpeechRecognition ||
        (window as any).webkitSpeechRecognition;
      const r = new Cls();
      ref.current = r;
      r.lang = { en: 'en-US', si: 'si-LK', ta: 'ta-LK' }[lang];
      r.onresult = (e: any) => onText(e.results[0][0].transcript);
      r.onend = () => setListening(false);
      r.onerror = () => {
        setListening(false);
        setError(true);
      };
      r.start();
      setListening(true);
      setError(false);
    } catch {
      setError(true);
      setListening(false);
    }
  };
  return (
    <>
      <button
        type="button"
        className="mic icontext"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          start();
        }}
        onPointerUp={() => ref.current?.stop()}
        onPointerCancel={() => ref.current?.stop()}
        onKeyDown={(e) => {
          if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
            e.preventDefault();
            start();
          }
        }}
        onKeyUp={(e) => {
          if (e.key === ' ' || e.key === 'Enter') ref.current?.stop();
        }}
      >
        <Mic size={18} />
        {t(listening ? 'recording' : 'mic')}
      </button>
      {error && <p className="error">{t('micUnavailable')}</p>}
    </>
  );
}
export function Field({
  name,
  value,
  onChange,
  t,
  lang,
  error,
  optional = false,
  kind = 'text',
  voice = false,
  placeholder,
  show,
}: {
  name: string;
  value: any;
  onChange: (v: any) => void;
  t: T;
  lang: Language;
  error?: string;
  optional?: boolean;
  kind?: string;
  voice?: boolean;
  placeholder?: string;
  show?: boolean;
}) {
  return (
    <div className="field">
      <label htmlFor={name}>
        {t(name)}{' '}
        <span className="muted">({t(optional ? 'optional' : 'required')})</span>
      </label>
      {kind === 'textarea' ? (
        <textarea
          id={name}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
        />
      ) : (
        <input
          id={name}
          value={value ?? ''}
          onChange={(e) =>
            onChange(
              ['phone', 'whatsapp', 'postalCode', 'accountNumber'].includes(
                name,
              )
                ? e.target.value.replace(/[^\d+]/g, '')
                : e.target.value,
            )
          }
          type={show ? 'text' : kind}
          placeholder={placeholder}
          autoComplete={kind === 'password' ? 'new-password' : undefined}
          inputMode={
            ['phone', 'whatsapp', 'postalCode', 'accountNumber'].includes(name)
              ? 'numeric'
              : undefined
          }
        />
      )}{' '}
      {voice && <Voice t={t} lang={lang} onText={onChange} />}{' '}
      {error && (
        <div className="error" role="alert">
          {t(error)}
        </div>
      )}
    </div>
  );
}
export function Select({
  name,
  value,
  options,
  onChange,
  t,
  error,
  searchable = false,
}: {
  name: string;
  value: string;
  options: readonly string[];
  onChange: (v: string) => void;
  t: T;
  error?: string;
  searchable?: boolean;
}) {
  const [q, setQ] = useState('');
  return (
    <div className="field">
      <label htmlFor={name}>
        {t(name)} ({t('required')})
      </label>
      {searchable && (
        <input
          aria-label={t('search') + ' ' + t(name)}
          placeholder={t('search')}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={{ marginBottom: 7 }}
        />
      )}
      <select
        id={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">{t('select')}</option>
        {options
          .filter(
            (v) => v === value || t(v).toLowerCase().includes(q.toLowerCase()),
          )
          .map((v) => (
            <option key={v} value={v}>
              {t(v === 'home' ? 'homeProducer' : v)}
            </option>
          ))}
      </select>
      {error && <p className="error">{t(error)}</p>}
    </div>
  );
}
