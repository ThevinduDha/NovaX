import { useRef, useState } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import type { ComparableListing } from '@prisma/client';
import type { Language } from '@/lib/contracts';
import { productType } from '@/lib/product-types';
import { dictionaries } from '@/i18n/dictionary';

type Comparison = {
  listing: ComparableListing;
  score: number;
  reasons: string;
};
export type Preview = { matches: Comparison[]; exchangeRate: number };
type Props = Preview & { lang: Language; t: (key: string) => string };

function ProductImage({
  listing,
  alt,
  unavailable,
}: {
  listing: ComparableListing;
  alt: string;
  unavailable: string;
}) {
  const [state, setState] = useState<
    'loading' | 'loaded' | 'fallback' | 'missing'
  >('loading');
  const fallback = state === 'fallback';
  return (
    <span className="sample-photo" data-state={state}>
      {state === 'missing' ? (
        <span>{unavailable}</span>
      ) : (
        <img
          src={
            fallback
              ? '/samples/' + listing.categoryId + '.svg'
              : listing.imagePath
          }
          loading="lazy"
          decoding="async"
          width="400"
          height="400"
          alt={fallback ? unavailable : alt}
          onLoad={() => {
            if (!fallback) setState('loaded');
          }}
          onError={() => setState(fallback ? 'missing' : 'fallback')}
        />
      )}
    </span>
  );
}

function SampleCard({
  match,
  exchangeRate,
  lang,
  t,
}: { match: Comparison } & Omit<Props, 'matches'>) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { listing: l, score, reasons } = match;
  const type = productType(l.categoryId, l.matchTitle ?? l.title);
  const product = type ? t('type.' + type) : t(l.categoryId);
  const materialKey =
    type === 'pepper'
      ? 'pepper'
      : type === 'spoon'
        ? 'coconutWood'
        : l.materials;
  const material = dictionaries[lang]['mat.' + materialKey] ?? l.materials;
  const features = reasons.split(',');
  const alternative = features.includes('alternative');
  const explanation = alternative
    ? 'alternative'
    : !features.includes('sameType')
      ? 'legacyPrice'
      : features.includes('materials')
        ? 'matchMaterial'
        : features.includes('size')
          ? 'matchSize'
          : 'sameType';
  const size =
    l.size.endsWith('cm') && parseFloat(l.size) >= 100
      ? parseFloat(l.size) / 100 + ' m'
      : l.size.replace(/(\d)([a-z])/, '$1 $2');
  const slug = l.imagePath.split('/').pop()?.split('.')[0];
  const translated = dictionaries[lang]['design.' + slug];
  const title =
    lang !== 'en' && translated ? translated : l.title.split(' – ')[0];
  const description =
    lang === 'en'
      ? l.description
      : [translated, material, product].filter(Boolean).join(' · ');
  const photo = (
    <ProductImage listing={l} alt={title} unavailable={t('imageUnavailable')} />
  );
  const prices = (
    <span className="sample-prices">
      <strong>USD {l.priceUSD.toFixed(2)}</strong>
      <span>
        Rs{' '}
        {(l.priceUSD * exchangeRate).toLocaleString('en-US', {
          maximumFractionDigits: 2,
        })}
      </span>
    </span>
  );
  const info = (
    <span className="sample-info">
      {product} · {material} · {size}
    </span>
  );
  const explanationBlock = (
    <div className={'sample-reason' + (alternative ? ' warning' : '')}>
      <span>{t(explanation)}</span>
      <b>
        {t('heuristic')} · {Math.round(score * 100)}/100
      </b>
    </div>
  );
  return (
    <article className="sample-card">
      <button
        type="button"
        className="sample-trigger"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        {photo}
        <span className="sample-body">
          <span className="sample-market">{l.marketplace}</span>
          <strong className="sample-title">{title}</strong>
          {info}
          {prices}
          <span className="sample-open">
            {t('openPreview')} <ArrowUpRight size={18} />
          </span>
        </span>
      </button>
      {explanationBlock}
      <dialog
        className="sample-dialog"
        ref={dialog}
        aria-label={t('samplePreview')}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <div>
          <div className="sample-toolbar">
            <b>{t('samplePreview')}</b>
            <button
              type="button"
              aria-label={t('closePreview')}
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </div>
          {photo}
          <div className="sample-body">
            <span className="sample-market">{l.marketplace}</span>
            <h2>
              {lang === 'en'
                ? l.title.replace(/(\d) (cm|mm|g|ml|m)$/, '$1 $2')
                : product + ' · ' + size}
            </h2>
            {prices}
            <p>{description}</p>
            <dl>
              {[
                [t('categoryId'), t(l.categoryId) + ' · ' + product],
                [t('materials'), material],
                [t('quantityLabel'), size],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            {explanationBlock}
            <details>
              <summary>{t('matchingDetails')}</summary>
              {t('matchedOn')} —{' '}
              {features
                .filter((key) => key !== 'alternative')
                .map(t)
                .join(' · ')}
            </details>
            <p className="sample-info">{t('previewNote')}</p>
          </div>
        </div>
      </dialog>
    </article>
  );
}

export default function Comparisons({ matches, ...props }: Props) {
  if (!matches.length) return null;
  return (
    <section className="sample-section">
      <p className="eyebrow">{props.t('marketSamples')}</p>
      <h2>{props.t('photoHeading')}</h2>
      <div className="sample-grid">
        {matches.map((match) => (
          <SampleCard key={match.listing.id} match={match} {...props} />
        ))}
      </div>
    </section>
  );
}
