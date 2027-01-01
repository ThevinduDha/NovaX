'use client';
import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  LockKeyhole,
  Package,
  ArrowRight,
} from 'lucide-react';
import { languages, type Language } from '@/lib/contracts';
import { translate } from '@/i18n/dictionary';
import {
  calculate,
  priceSchema,
  type Dashboard,
  type Edit,
  type Workspace,
  type PublishedListing,
} from '@/lib/listing-contract';
import { productType } from '@/lib/product-types';
import type { Photo } from '@/lib/product-contract';

type T = (key: string) => string;
export type Handoff = { productId: string; analysisId: string };
type Props = {
  lang: Language;
  handoff?: Handoff;
  listing?: PublishedListing;
  preview?: boolean;
};
const rs = (v: number) =>
  'Rs ' + v.toLocaleString('en-US', { maximumFractionDigits: 2 });
const date = (iso: string, lang: Language) =>
  new Date(iso).toLocaleString(lang + '-LK', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
const url = (p: Handoff) =>
  '/improvements/' + p.productId + '?analysisId=' + p.analysisId;
async function request<T>(
  path: string,
  method = 'GET',
  data?: unknown,
): Promise<T> {
  const res = await fetch('/api/' + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  const json = await res.json();
  if (!json.ok) throw Error(json.error);
  return json.data;
}
function Journey({ step, t }: { step: number; t: T }) {
  return (
    <ol className="journey">
      {['details', 'check', 'improve', 'review', 'publish'].map((k, i) => (
        <li key={k} aria-current={i + 1 === step ? 'step' : undefined}>
          <b>{i + 1 < step ? '✓' : i + 1}</b>
          {t(k)}
        </li>
      ))}
    </ol>
  );
}
function Thumb({ photo }: { photo?: Photo | null }) {
  return photo ? (
    <img className="listing-thumb" src={photo.url} alt="" />
  ) : (
    <Package className="listing-thumb" aria-hidden />
  );
}
function Photos({ photos, title }: { photos: Photo[]; title: string }) {
  return (
    <div className="listing-photos">
      {photos.map((p) => (
        <img key={p.id} src={p.url} alt={title} />
      ))}
    </div>
  );
}
function PreviewLink({ row, t }: { row: PublishedListing; t: T }) {
  return (
    <a
      className="btn secondary"
      href={'/m/' + row.marketplace.toLowerCase() + '/' + row.listingId}
      target="_blank"
      rel="noopener noreferrer"
    >
      {t('marketPreview')} <ExternalLink size={18} />
    </a>
  );
}
function Published({
  row,
  t,
  preview,
  lang,
}: {
  row: PublishedListing;
  t: T;
  preview: boolean;
  lang: Language;
}) {
  return (
    <>
      {preview ? (
        <div className="notice warning">{t('previewBanner')}</div>
      ) : (
        <>
          <Journey step={5} t={t} />
          <h1 className="icontext">
            <CheckCircle2 />
            {t('publishedOk')}
          </h1>
          <div className="notice">{t('simulation')}</div>
        </>
      )}
      <article className="card">
        <div className="listing-line">
          <b>{row.marketplace}</b>
          <span className="tag">✓ {t('liveStatus')}</span>
        </div>
        <Photos photos={row.photos} title={row.title} />
        <p>{t(row.categoryId)}</p>
        <h2 lang={row.language}>{row.title}</h2>
        <div className="listing-price">{rs(row.finalPriceLKR)}</div>
        <p>USD {(row.finalPriceLKR / row.exchangeRate).toFixed(2)}</p>
        <b>
          {row.producerName} · {row.town}
        </b>
        <p className="whitespace-pre-line" lang={row.language}>
          {row.description}
        </p>
        <div lang={row.language}>
          {row.tags
            .split(',')
            .filter((x) => x.trim())
            .map((tag, i) => (
              <span className="tag" key={i}>
                {tag.trim()}
              </span>
            ))}
        </div>
        {!preview && (
          <p>
            {t('approvedByYou')} · {date(row.approvedAt, lang)}
          </p>
        )}
      </article>
      {!preview && <PreviewLink row={row} t={t} />}
      <a className="btn" href="/listings">
        {t('listings')}
      </a>
    </>
  );
}
function List({ data, t, lang }: { data: Dashboard; t: T; lang: Language }) {
  const [saved, setSaved] = useState(false);
  return (
    <>
      <h1>{t('listings')}</h1>
      <div className="pair">
        {[false, true].map((tab) => (
          <button
            key={String(tab)}
            className={'btn ' + (saved === tab ? '' : 'secondary')}
            aria-pressed={saved === tab}
            onClick={() => setSaved(tab)}
          >
            {t(tab ? 'savedTab' : 'listedTab')} (
            {tab ? data.saved.length : data.listed.length})
          </button>
        ))}
      </div>
      {!saved && <p className="notice">{t('simulation')}</p>}
      {!(saved ? data.saved : data.listed).length && (
        <div className="card">
          {t(saved ? 'emptySaved' : 'emptyListed')}
          <a href="/home" className="btn secondary">
            {t('home')}
          </a>
        </div>
      )}
      {saved
        ? data.saved.map((row) => (
            <article className="card" key={row.analysisId ?? row.productId}>
              <div className="listing-summary">
                <Thumb photo={row.photo} />
                <div>
                  <h2>{row.title || t('untitled')}</h2>
                  {t('step')} {row.step} ·{' '}
                  {t(
                    ['details', 'check', 'improve', 'review'][row.step - 1],
                  )}
                </div>
              </div>
              <p>{date(row.updatedAt, lang)}</p>
              {row.stale && (
                <p className="notice warning">{t('analysisChanged')}</p>
              )}
              <a
                className="btn"
                href={
                  row.analysisId === null
                    ? '/home?productId=' + row.productId
                    : row.stale ? '/home' : url(row)
                }
              >
                {t(row.stale ? 'home' : 'resumeListing')}
              </a>
            </article>
          ))
        : data.listed.map((row) => (
            <article className="card" key={row.listingId}>
              <div className="listing-summary">
                <Thumb photo={row.photo} />
                <div>
                  <h2>{row.title}</h2>
                  {t(row.categoryId)} · {row.producerName}
                </div>
              </div>
              <div className="listing-line">
                <b>{rs(row.finalPriceLKR)}</b>
                {row.marketplace}
                <span className="tag">✓ {t('liveStatus')}</span>
              </div>
              <div className="listing-line"><span>{t('soldCount')}</span><strong>{row.soldCount ?? 0}</strong></div>
              <div className="listing-line"><span>{t('totalEarned')}</span><strong>Rs {(row.totalEarned ?? 0).toLocaleString()}</strong></div>
              {(row.pendingEarnings ?? 0) > 0 && <div className="listing-line"><span>{t('pendingPayment')}</span><strong>Rs {row.pendingEarnings?.toLocaleString()}</strong></div>}
              <a className="btn" href={'/listings/' + row.listingId}>
                {t('viewListing')}
              </a>
              <PreviewLink row={row} t={t} />
            </article>
          ))}
    </>
  );
}

function Editor({ initial, t }: { initial: Workspace; t: T }) {
  const { product: p, rules, maker, canGenerate } = initial;
  const [form, set] = useState(initial.form),
    [mode, setMode] = useState(initial.generationMode);
  const [busy, wait] = useState(false),
    [notice, notify] = useState('');
  const [custom, setCustom] = useState(String(form.finalPriceLKR));
  const type = productType(p.categoryId, p.title, p.description);
  const update = (data: Partial<Edit>) => {
    set({ ...form, ...data });
    notify('');
  };
  const totals = calculate(p, form, rules);
  const valid = priceSchema.safeParse(totals.price).success;
  const review = form.step === 4;
  const selected = rules.filter((r) =>
    form.accepted.some((a) => a.ruleId === r.id),
  );
  const base = 'listing-drafts/' + p.analysisId;
  async function save(next: Edit, action = 'save') {
    const price = calculate(p, next, rules).price;
    if (!priceSchema.safeParse(price).success) {
      notify('badPrice');
      return;
    }
    if (
      action === 'publish' &&
      (!next.title.trim() ||
        !next.description.trim() ||
        !next.tags.split(',').some((s) => s.trim()))
    ) {
      notify('listingInvalid');
      return;
    }
    wait(true);
    notify('');
    try {
      const generate = action === 'generate';
      const data = await request<Workspace>(
        base + (generate ? '/generate' : ''),
        generate ? 'POST' : 'PATCH',
        { ...next, finalPriceLKR: price },
      );
      set(data.form);
      setMode(data.generationMode);
      if (action === 'publish') {
        const row = await request<{ listingId: string }>(
          base + '/publish',
          'POST',
          { approve: true, version: data.form.version },
        );
        location.assign('/listings/' + row.listingId);
        return;
      }
      notify('saved');
      if (next.step !== form.step || generate) window.scrollTo(0, 0);
    } catch (e) {
      notify((e as Error).message);
    } finally {
      wait(false);
    }
  }
  const feedback = (
    <div role="status">
      {(busy || notice) && (
        <p
          className={'notice ' + (busy || notice === 'saved' ? '' : 'warning')}
        >
          {t(busy ? 'loading' : notice)}
        </p>
      )}
    </div>
  );
  const line = (key: string, n: number) => (
    <div className="listing-line">
      <span>{t(key)}</span>
      <b>{rs(n)}</b>
    </div>
  );
  return (
    <>
      <Journey step={form.step} t={t} />
      <h1>{t(review ? 'review' : 'ways')}</h1>
      <fieldset disabled={busy}>
        <div className="card">
          {review && <Photos photos={p.photos} title={p.title} />}
          <div className="listing-summary">
            {!review && <Thumb photo={p.photos[0]} />}
            <div>
              <h2>{p.title}</h2>
              {t(p.categoryId)} {type && ' · ' + t('type.' + type)}
            </div>
          </div>
          {review ? (
            <>
              <p>
                {maker.name} · {maker.town}
              </p>
              <b>{t('acceptedTips')}</b>
              {selected.length ? (
                selected.map((r) => (
                  <p key={r.id}>
                    ✓ {t(r.titleKey)}{' '}
                    {form.accepted.find((x) => x.ruleId === r.id)?.detail}
                  </p>
                ))
              ) : (
                <p>{t('noTips')}</p>
              )}
            </>
          ) : (
            <>
              {line('marketPrice', p.recommendedPriceLKR)}
              <p>
                {rs(p.lowerPriceLKR)} – {rs(p.upperPriceLKR)}
              </p>
            </>
          )}
        </div>
        {!review && (
          <>
            <p className="notice">{t('estimates')}</p>
            {rules.map((rule) => {
              const accepted = form.accepted.find((a) => a.ruleId === rule.id);
              const remaining = form.accepted.filter(
                (a) => a.ruleId !== rule.id,
              );
              return (
                <article className="card" key={rule.id}>
                  <h2>{t(rule.titleKey)}</h2>
                  {rule.locked ? (
                    <div className="listing-line">
                      <span className="icontext">
                        <LockKeyhole size={18} />
                        {t('locked')}
                      </span>
                      <a className="textbtn" href="/plans">
                        {t('upgrade')}
                      </a>
                    </div>
                  ) : (
                    <>
                      <p>{t(rule.explanationKey)}</p>
                      {line('extraCost', rule.costLKR)}
                      {line('uplift', rule.upliftLKR)}
                      <div className="pair">
                        <button
                          className="btn"
                          aria-pressed={!!accepted}
                          disabled={!!accepted}
                          onClick={() =>
                            save({
                              ...form,
                              accepted: [
                                ...remaining,
                                { ruleId: rule.id, detail: '' },
                              ],
                            })
                          }
                        >
                          {t(accepted ? 'acceptedTip' : 'acceptTip')}
                        </button>
                        <button
                          className="btn secondary"
                          onClick={(e) => {
                            if (accepted)
                              void save({ ...form, accepted: remaining });
                            else
                              e.currentTarget
                                .closest('article')
                                ?.nextElementSibling?.scrollIntoView({
                                  block: 'center',
                                });
                          }}
                        >
                          {t('skip')}
                        </button>
                      </div>
                      {accepted && (
                        <label className="field">
                          {t('confirmedDetail')}
                          <textarea
                            maxLength={600}
                            value={accepted.detail}
                            onChange={(e) =>
                              update({
                                accepted: form.accepted.map((a) =>
                                  a === accepted
                                    ? { ...a, detail: e.target.value }
                                    : a,
                                ),
                              })
                            }
                          />
                        </label>
                      )}
                    </>
                  )}
                </article>
              );
            })}
          </>
        )}
        {review && (
          <div className="card">
            <label className="field">
              {t('listingLanguage')}
              <select
                value={form.language}
                onChange={(e) =>
                  update({ language: e.target.value as Language })
                }
              >
                {languages.map((l) => (
                  <option key={l} value={l}>
                    {{ en: 'English', si: 'සිංහල', ta: 'தமிழ்' }[l]}
                  </option>
                ))}
              </select>
            </label>
            <span className="tag">
              {t(mode === 'mock' ? 'mockMode' : 'manualMode')}
            </span>
            {canGenerate ? (
              <>
                <p>
                  {t('mockMode')} · {t('mockHelp')}
                </p>
                <button
                  className="btn secondary"
                  onClick={() => save(form, 'generate')}
                >
                  {t('generateCopy')}
                </button>
              </>
            ) : (
              <>
                <p>{t('manualHelp')}</p>
                <a href="/plans" className="textbtn">
                  {t('upgrade')}
                </a>
              </>
            )}
            <label className="field">
              {t('listingTitle')}
              <input
                lang={form.language}
                maxLength={240}
                value={form.title}
                onChange={(e) => update({ title: e.target.value })}
              />
            </label>
            <label className="field">
              {t('listingText')}
              <textarea
                rows={8}
                lang={form.language}
                maxLength={10000}
                value={form.description}
                onChange={(e) => update({ description: e.target.value })}
              />
            </label>
            <label className="field">
              {t('searchTags')}
              <textarea
                lang={form.language}
                maxLength={1000}
                value={form.tags}
                onChange={(e) => update({ tags: e.target.value })}
              />
            </label>
          </div>
        )}
        <div className="card">
          <h2>{t('finalPriceHeading')}</h2>
          {line('originalPriceLKR', p.originalPriceLKR)}
          {line('marketPrice', p.recommendedPriceLKR)}
          {line('extraCost', totals.cost)}
          {line('uplift', totals.uplift)}
          {line('systemPrice', totals.suggested)}
          {(['system', 'original', 'custom'] as const).map((m) => (
            <label className="choice" key={m}>
              <input
                type="radio"
                name="pricing"
                checked={form.priceMode === m}
                onChange={() =>
                  update({ priceMode: m, finalPriceLKR: Number(custom) })
                }
              />
              {t('price.' + m)}
            </label>
          ))}
          <label className="field">
            {t('finalPrice')}
            <input
              type="number"
              inputMode="decimal"
              min=".01"
              step=".01"
              value={form.priceMode === 'custom' ? custom : totals.price}
              onChange={(e) => {
                setCustom(e.target.value);
                update({
                  priceMode: 'custom',
                  finalPriceLKR: Number(e.target.value),
                });
              }}
            />
          </label>
          <label className="field">
            {t('channel')}
            <select
              value={form.marketplace}
              onChange={(e) =>
                update({ marketplace: e.target.value as Edit['marketplace'] })
              }
            >
              <option>Etsy</option>
              <option>eBay</option>
            </select>
          </label>
          {!valid ? (
            <p role="alert" className="error">
              {t('badPrice')}
            </p>
          ) : (
            <>
              <div className="listing-price">
                {rs(totals.price)} · USD {totals.usd.toFixed(2)}
              </div>
              <p>
                {t('estimates')} 1 USD = {rs(p.exchangeRate)}
              </p>
              {line('productionCostLKR', p.productionCostLKR)}
              {line('extraCost', totals.cost)}
              {line('estimatedFeeLKR', totals.fee)}
              {line('estimatedShippingLKR', p.estimatedShippingLKR)}
              {line('estimatedProfitLKR', totals.profit)}
              {totals.profit < 0 && (
                <div className="notice warning">{t('loss')}</div>
              )}
            </>
          )}
        </div>
        {review && (
          <div className="notice">
            {t('approveNote')} {t('simulation')}
          </div>
        )}
        {feedback}
        <button
          className="btn"
          disabled={!valid}
          onClick={() =>
            review ? save(form, 'publish') : save({ ...form, step: 4 })
          }
        >
          {t(review ? 'approvePublish' : 'review')}
          <ArrowRight size={18} />
        </button>
        <button className="btn secondary" onClick={() => save(form)}>
          {t('saveDraft')}
        </button>
        {review ? (
          <button
            className="btn secondary"
            onClick={() => save({ ...form, step: 3 })}
          >
            {t('back')}
          </button>
        ) : (
          <a
            className="btn secondary"
            href={'/home?analysisId=' + p.analysisId}
          >
            {t('back')}
          </a>
        )}
      </fieldset>
    </>
  );
}

export default function Listings({
  lang,
  handoff,
  listing,
  preview = false,
}: Props) {
  const t: T = (k) => translate(lang, k);
  const [workspace, setWorkspace] = useState<Workspace | null>(null),
    [data, setData] = useState<Dashboard | null>(null),
    [error, setError] = useState('');
  useEffect(() => {
    if (listing) return;
    let active = true;
    async function load() {
      if (handoff) {
        const value = await request<Workspace>(
          'listing-drafts',
          'POST',
          handoff,
        );
        if (!active) return;
        if (value.listingId) location.replace('/listings/' + value.listingId);
        else setWorkspace(value);
      } else {
        const rows = await request<Dashboard>('listings');
        if (active) setData(rows);
      }
    }
    load().catch((e) => {
      if (active) setError(e.message);
    });
    return () => {
      active = false;
    };
  }, [handoff, listing]);
  return (
    <section className="listing-flow">
      {listing ? (
        <Published row={listing} preview={preview} t={t} lang={lang} />
      ) : error ? (
        <>
          <p role="alert" className="notice warning">
            {t(error)}
          </p>
          <a className="btn" href="/home">
            {t('home')}
          </a>
        </>
      ) : workspace ? (
        <Editor initial={workspace} t={t} />
      ) : data ? (
        <List data={data} t={t} lang={lang} />
      ) : (
        <p role="status">{t('loading')}</p>
      )}
    </section>
  );
}
