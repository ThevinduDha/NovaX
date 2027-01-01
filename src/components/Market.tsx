'use client';
import { useEffect, useRef, useState } from 'react';
import { Camera, Images, Trash2, TrendingUp, ArrowRight } from 'lucide-react';
import { categories, type Language } from '@/lib/contracts';
import { draft, complete, type Photo } from '@/lib/product-contract';
import type {
  PriceAnalysis,
  ComparableListing,
  AnalysisMatch,
} from '@prisma/client';
import Comparisons, { type Preview } from './Comparisons';
import { Field, Select } from './Fields';

type T = (key: string) => string;
type Form = {
  id: string;
  revision?: number;
  title: string;
  description: string;
  materials: string;
  categoryId: string;
  originalPriceLKR: string;
  productionCostLKR: string;
};
type Item = Omit<Form, 'originalPriceLKR' | 'productionCostLKR'> & {
  originalPriceLKR: number | null;
  productionCostLKR: number | null;
} & { photos: Photo[]; analyses: { id: string; revision: number }[] };
type Result = Omit<PriceAnalysis, 'snapshot'> & {
  snapshot: Form & { photos: Photo[] };
  matches: (AnalysisMatch & { listing: ComparableListing })[];
};
const blank: Form = {
  id: '',
  title: '',
  categoryId: '',
  description: '',
  materials: '',
  originalPriceLKR: '',
  productionCostLKR: '',
};
const fields = [
  'title',
  'description',
  'materials',
  'originalPriceLKR',
  'productionCostLKR',
] as const;
function values(f: Form) {
  return {
    ...f,
    originalPriceLKR:
      f.originalPriceLKR === '' ? null : Number(f.originalPriceLKR),
    productionCostLKR:
      f.productionCostLKR === '' ? null : Number(f.productionCostLKR),
  };
}
async function request(
  owner: string,
  path: string,
  method = 'GET',
  data?: unknown,
) {
  const res = await fetch('/api/' + path, {
    method,
    headers: {
      'X-Producer-Id': owner,
      ...(data && !(data instanceof FormData)
        ? { 'Content-Type': 'application/json' }
        : {}),
    },
    body: data instanceof FormData ? data : JSON.stringify(data),
  });
  const json = await res.json();
  if (!json.ok) throw Error(json.error);
  return json.data;
}
function edit(p: Item): Form {
  return {
    id: p.id,
    revision: p.revision,
    title: p.title,
    description: p.description,
    materials: p.materials,
    categoryId: p.categoryId,
    originalPriceLKR: String(p.originalPriceLKR ?? ''),
    productionCostLKR: String(p.productionCostLKR ?? ''),
  };
}
export default function Market({
  t,
  lang,
  owner,
  usage,
  setUsage,
}: {
  t: T;
  lang: Language;
  owner: string;
  usage: Record<string, number> | null;
  setUsage: (v: Record<string, number>) => void;
}) {
  const [form, set] = useState(blank),
    [items, list] = useState<Item[]>([]),
    [result, show] = useState<Result | null>(null);
  const [message, notify] = useState(''),
    [busy, wait] = useState(false),
    [errors, mark] = useState<Record<string, string>>({});
  const camera = useRef<HTMLInputElement>(null),
    gallery = useRef<HTMLInputElement>(null);
  const api = request.bind(null, owner);
  const [preview, setPreview] = useState<Preview | null>(null);
  const prefix = 'cb.product.' + owner + '.';
  const item = items.find((i) => i.id === form.id);
  async function refresh() {
    const products: Item[] = await api('products');
    list(products);
    return products;
  }
  async function run(work: () => Promise<void>) {
    wait(true);
    notify('');
    try {
      await work();
    } catch (e) {
      notify(e instanceof Error ? e.message : 'serverError');
    } finally {
      wait(false);
    }
  }
  async function sync(f: Form): Promise<Item> {
    const route = 'products/' + f.id;
    const data = { ...values(f), status: 'draft' };
    let p: Item = f.revision
      ? await api(route, 'PATCH', data)
      : await api('products', 'POST', data);
    if (
      !f.revision &&
      JSON.stringify(draft.parse(p)) !== JSON.stringify(draft.parse(data))
    )
      p = await api(route, 'PATCH', { ...data, revision: 1 });
    if (localStorage.getItem(prefix + f.id) === JSON.stringify(f))
      localStorage.removeItem(prefix + f.id);
    set((old) => (old.id === f.id ? { ...old, revision: p.revision } : old));
    list((old) => [p, ...old.filter((x) => x.id !== p.id)]);
    return p;
  }
  useEffect(() => {
    const queued = () =>
      Object.keys(localStorage)
        .filter((k) => k.startsWith(prefix))
        .map((k) => JSON.parse(localStorage.getItem(k)!) as Form);
    const pending = queued();
    if (pending.length) {
      set(pending[0]);
      notify('localDraft');
    }
    function reconnect() {
      if (!navigator.onLine) return;
      void run(async () => {
        const products = await refresh();
        const productId = new URLSearchParams(location.search).get('productId');
        const selected = products.find((p) => p.id === productId);
        if (selected) {
          set((current) => current.id ? current : edit(selected));
        }
        let failed: unknown;
        for (const f of queued()) {
          try {
            await sync(f);
            notify('synced');
          } catch (error) {
            failed = error;
          }
        }
        if (failed) throw failed;
        const id = new URLSearchParams(location.search).get('analysisId');
        if (id && !pending.length) await openResult(id);
      });
    }
    reconnect();
    window.addEventListener('online', reconnect);
    return () => window.removeEventListener('online', reconnect);
  }, [prefix]);
  async function openResult(id: string) {
    const r: Result = await api('analyses/' + encodeURIComponent(id));
    history.replaceState(null, '', '/home?analysisId=' + r.id);
    show(r);
    window.scrollTo(0, 0);
  }
  function save(check = false, files?: File[]) {
    const f = { ...form, id: form.id || crypto.randomUUID() };
    const parsed = (check ? complete : draft).safeParse(values(f));
    if (!parsed.success) {
      mark(
        Object.fromEntries(
          parsed.error.issues.map((i) => [
            i.path[0],
            String(i.path[0]).endsWith('LKR')
              ? 'badPrice'
              : i.code === 'too_big'
                ? 'tooLong'
                : 'required',
          ]),
        ),
      );
      notify('invalid');
      return;
    }
    mark({});
    set(f);
    void run(async () => {
      localStorage.setItem(prefix + f.id, JSON.stringify(f));
      if (!navigator.onLine) {
        notify('localDraft');
        return;
      }
      let p: Item;
      try {
        p = await sync(f);
      } catch (e) {
        if (e instanceof TypeError) {
          notify('localDraft');
          return;
        }
        throw e;
      }
      const route = 'products/' + p.id;
      if (files) {
        if (files.length + p.photos.length > 3) throw Error('badPhoto');
        try {
          for (const file of files) {
            const body = new FormData();
            body.append('photo', file);
            await api(route + '/photos', 'POST', body);
          }
        } finally {
          await reload(p.id);
        }
      }
      if (check) {
        const response = await api(route + '/analyse', 'POST');
        setUsage(response.usage);
        if (response.preview) {
          setPreview(response.preview);
          window.scrollTo(0, 0);
          return;
        }
        await openResult(response.analysisId);
        await refresh();
      } else notify('synced');
    });
  }
  async function reload(id: string) {
    const p: Item = await api('products/' + id);
    list((old) => [p, ...old.filter((x) => x.id !== id)]);
    set((old) => ({ ...old, revision: p.revision }));
  }
  const status = (
    <div role="status">
      {(busy || message) && (
        <div
          className={
            'notice ' + (busy || message === 'synced' ? '' : 'warning')
          }
        >
          {t(busy ? 'loading' : message)}
        </div>
      )}
    </div>
  );
  return (
    <section className="market">
      <a href="/plans" className="balance">
        <span>
          <b>{usage ? usage.remaining + ' / ' + usage.limit : '…'}</b>{' '}
          {t('left')}
        </span>
        <ArrowRight size={19} />
      </a>
      <ol className="journey">
        {['details', 'check', 'improve', 'review', 'publish'].map((key, i) => (
          <li
            key={key}
            aria-current={
              i === Number(!!result || !!preview) ? 'step' : undefined
            }
          >
            <b>{i + 1}</b>
            {t(key)}
          </li>
        ))}
      </ol>
      <fieldset disabled={busy}>
        {preview ? (
          <>
            <div role="alert" className="notice warning">
              {t('insufficient')}
            </div>
            <button className="btn secondary" onClick={() => setPreview(null)}>
              {t('back')}
            </button>
            <Comparisons lang={lang} {...preview} t={t} />
          </>
        ) : result ? (
          <>
            <Results lang={lang} r={result} t={t} />
            {status}
            <a
              className="btn"
              href={
                '/improvements/' + result.productId + '?analysisId=' + result.id
              }
            >
              {t('improveListing')} <ArrowRight size={18} />
            </a>
            <button
              className="btn secondary"
              onClick={() =>
                run(async () => {
                  await api('products/' + result.productId, 'PATCH', {
                    status: 'draft',
                  });
                  notify('synced');
                })
              }
            >
              {t('saveDraft')}
            </button>
            <button
              className="btn secondary"
              onClick={() => {
                const p = items.find((i) => i.id === result.productId);
                if (p) set(edit(p));
                show(null);
                notify('');
                history.replaceState(null, '', '/home');
                window.scrollTo(0, 0);
              }}
            >
              {t('back')}
            </button>
          </>
        ) : (
          <>
            <p>{t('basis')}</p>
            <p className="muted">{t('sample')}</p>
            {!busy && !items.length && (
              <p className="muted">{t('emptyProducts')}</p>
            )}
            {items.length > 0 && (
              <details className="card">
                <summary>
                  {t('savedProducts')} ({items.length})
                </summary>
                {items.map((p) => (
                  <div key={p.id} className="balance">
                    <button
                      onClick={() => {
                        set(edit(p));
                        notify('');
                        mark({});
                      }}
                    >
                      {p.title || t('untitled')}
                    </button>
                    {p.analyses[0] && (
                      <button
                        onClick={() => run(() => openResult(p.analyses[0].id))}
                      >
                        {t('results')}
                      </button>
                    )}
                  </div>
                ))}
                <button
                  className="btn secondary"
                  onClick={() => {
                    set(blank);
                    mark({});
                    notify('');
                  }}
                >
                  {t('newProduct')}
                </button>
              </details>
            )}
            {message === 'badPhoto' && (
              <p className="notice warning">{t(message)}</p>
            )}
            <div className="card">
              <h2>{t('photos')}</h2>
              <p className="muted">{t('guidance')}</p>
              <div className="pair">
                {item?.photos.map((p) => (
                  <div key={p.id}>
                    <img src={p.url} alt={form.title || t('photos')} />
                    <button
                      className="icontext"
                      aria-label={t('remove')}
                      onClick={() =>
                        run(async () => {
                          await api(p.url.slice(5), 'DELETE');
                          await reload(form.id);
                          notify('synced');
                        })
                      }
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))}
              </div>
              <div className="pair">
                {[camera, gallery].map((ref, i) => (
                  <div key={i}>
                    <input
                      hidden
                      ref={ref}
                      type="file"
                      capture={i ? undefined : 'environment'}
                      multiple={!!i}
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => {
                        const files = Array.from(e.target.files ?? []);
                        e.target.value = '';
                        if (files.length) save(false, files);
                      }}
                    />
                    <button
                      className="btn secondary"
                      disabled={item?.photos.length === 3}
                      onClick={() => ref.current?.click()}
                    >
                      {i ? <Images /> : <Camera />}
                      {t(i ? 'choosePhotos' : 'takePhoto')}
                    </button>
                  </div>
                ))}
              </div>
            </div>
            <div className="card">
              <h2>{t('details')}</h2>
              {fields.map((name) => (
                <div key={name}>
                  <Field
                    {...{ name, t, lang }}
                    value={form[name]}
                    error={errors[name]}
                    kind={
                      name.endsWith('LKR')
                        ? 'number'
                        : name === 'description'
                          ? 'textarea'
                          : 'text'
                    }
                    placeholder={t(name + 'Hint')}
                    onChange={(v) => set((old) => ({ ...old, [name]: v }))}
                  />
                  {name === 'title' && (
                    <Select
                      name="categoryId"
                      options={categories}
                      value={form.categoryId}
                      onChange={(v) => set({ ...form, categoryId: v })}
                      t={t}
                      error={errors.categoryId}
                    />
                  )}
                </div>
              ))}
            </div>
            {status}
            <button className="btn" onClick={() => save(true)}>
              {t('check')} <ArrowRight size={18} />
            </button>
            <button className="btn secondary" onClick={() => save()}>
              {t('saveDraft')}
            </button>
          </>
        )}
      </fieldset>
    </section>
  );
}

function Results({ r, t, lang }: { r: Result; t: T; lang: Language }) {
  const legacy = r.algorithmVersion === 'sample-v1';
  const sparse =
    r.matches.filter((m) => m.reasons.includes('sameType')).length < 4;
  const money = (n: number) =>
    'Rs ' + n.toLocaleString('en-US', { maximumFractionDigits: 2 });
  return (
    <>
      <div className="hero">
        <div className="balance">
          {r.snapshot.photos[0] && (
            <img width="72" src={r.snapshot.photos[0].url} alt="" />
          )}
          <h2>{r.snapshot.title}</h2>
        </div>
        <p>{t(sparse ? 'tentative' : 'suggested')}</p>
        <h1>{money(r.recommendedPriceLKR)}</h1>
        {money(r.lowerPriceLKR)} – {money(r.upperPriceLKR)}
      </div>
      <div className="notice">
        {t('sample')} · 1 USD = {money(r.exchangeRate)}
        {legacy || sparse ? (
          <p className="notice warning" role="alert">
            {t(legacy ? 'legacyPrice' : 'limitedPrice')}
          </p>
        ) : (
          <p>{t('quartiles')}</p>
        )}
      </div>
      <div className="card">
        <h2>{t('profit')}</h2>
        {(
          [
            'originalPriceLKR',
            'recommendedPriceLKR',
            'productionCostLKR',
            'estimatedFeeLKR',
            'estimatedShippingLKR',
            'estimatedProfitLKR',
          ] as const
        ).map((k) => (
          <div className="balance" key={k}>
            <span>
              {t(k)} {k === 'estimatedFeeLKR' && '(' + r.feeRate * 100 + '%)'}
            </span>
            <b>{money(r[k])}</b>
          </div>
        ))}
        {r.estimatedProfitLKR < 0 && (
          <p className="notice warning">{t('loss')}</p>
        )}
      </div>
      <div className="card">
        <h2 className="icontext">
          <TrendingUp />
          {t(r.demand)}
        </h2>
        <b>
          {t('monthly')} · {r.monthlySales}
        </b>
        <p>{t('demandBasis')}</p>
        <h2>
          {t('market')} · {r.recommendedMarketplace}
        </h2>
        <p>{t(r.explanation)}</p>
      </div>
      <Comparisons
        lang={lang}
        matches={r.matches}
        exchangeRate={r.exchangeRate}
        t={t}
      />
    </>
  );
}
