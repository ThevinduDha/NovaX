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
function LocationSelect({ name, value, options, onChange, t }: SelectProps) {
  const [query, setQuery] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const open = query !== null;
  const matches = options.filter((id) =>
    t(id).toLowerCase().includes(query?.trim().toLowerCase() ?? ''),
  );
  const listId = name + '-options';
  const selected = matches[active];
  function show() {
    setQuery('');
    setActive(Math.max(0, options.indexOf(value)));
  }
  function choose(id: string) {
    if (id !== value) onChange(id);
    setQuery(null);
  }
  useEffect(() => {
    if (open && selected) {
      document.getElementById(listId + '-' + selected)?.scrollIntoView({ block: 'nearest' });
    }
  }, [open, selected, listId]);

  return (
    <div className="location-select">
      <input
        id={name}
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && selected ? listId + '-' + selected : undefined}
        disabled={!options.length}
        placeholder={t(open ? 'search' : 'select')}
        value={query ?? (value ? t(value) : '')}
        onFocus={show}
        onClick={() => { if (!open) show(); }}
        onBlur={() => setQuery(null)}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
        }}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            if (!open) show();
            else if (matches.length) {
              const delta = e.key === 'ArrowDown' ? 1 : -1;
              setActive((active + delta + matches.length) % matches.length);
            }
          } else if (open && e.key === 'Enter') {
            e.preventDefault();
            if (selected) choose(selected);
          } else if (e.key === 'Escape') setQuery(null);
        }}
      />
      {open && (
        <div className="location-options" id={listId} role="listbox" aria-label={t(name)}>
          {matches.map((id) => (
            <div
              key={id}
              id={listId + '-' + id}
              role="option"
              aria-selected={id === value}
              className={id === selected ? 'active' : ''}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(id)}
            >
              {t(id)}
            </div>
          ))}
          {!matches.length && <div role="status">{t('noMatches')}</div>}
        </div>
      )}
    </div>
  );
}

type SelectProps = {
  name: string;
  value: string;
  options: readonly string[];
  onChange: (v: string) => void;
  t: T;
  error?: string;
  searchable?: boolean;
};

export function Select(props: SelectProps) {
  const { name, value, options, onChange, t, error, searchable } = props;
  return (
    <div className="field">
      <label htmlFor={name}>
        {t(name)} ({t('required')})
      </label>
      {searchable ? (
        <LocationSelect {...props} />
      ) : (
        <select id={name} value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">{t('select')}</option>
          {options.map((v) => (
            <option key={v} value={v}>
              {t(v === 'home' ? 'homeProducer' : v)}
            </option>
          ))}
        </select>
      )}
      {error && <p className="error">{t(error)}</p>}
    </div>
  );
}
