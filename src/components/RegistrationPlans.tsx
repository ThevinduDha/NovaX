import { useRef, useState, type ReactNode } from 'react';
import { ArrowRight, ShieldCheck, X } from 'lucide-react';
import { plans, type PlanId } from '@/lib/contracts';

export default function RegistrationPlans({
  t, busy, feedback, onTrial,
}: {
  t: (key: string) => string;
  busy: boolean;
  feedback: ReactNode;
  onTrial: (id: Exclude<PlanId, 'free'>) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [choice, setChoice] = useState<PlanId>('free');

  return (
    <>
      <button className="btn" onClick={() => {
        setChoice('free');
        dialog.current?.showModal();
      }}>
        {t('goHome')} <ArrowRight size={19} />
      </button>
      <dialog
        ref={dialog}
        className="registration-plans"
        aria-labelledby="plan-heading"
        onCancel={(event) => { if (busy) event.preventDefault(); }}
      >
        <div className="plan-header">
          <h2 id="plan-heading">{t('choosePlan')}</h2>
          <button disabled={busy} aria-label={t('back')} onClick={() => dialog.current?.close()}>
            <X size={21} />
          </button>
        </div>
        <p>{t('trial')}</p>
        <fieldset disabled={busy} aria-labelledby="plan-heading">
          {(Object.keys(plans) as PlanId[]).map((id) => {
            const plan = plans[id];
            return (
              <label key={id}>
                <input type="radio" name="plan" value={id} checked={choice === id}
                  onChange={() => setChoice(id)} />
                <span>
                  <span className="plan-name">
                    <strong>{t(id)}</strong>
                    <span>Rs {plan.price.toLocaleString('en-US')} {t('perMonth')}</span>
                  </span>
                  <span>{plan.limit} {t('analyses')}</span>
                  <span>{id === 'free' ? plan.tips + ' ' + t('tips') : t('allTips')}</span>
                  {id === 'premium' && <span>{t('listingGeneration')}</span>}
                </span>
              </label>
            );
          })}
        </fieldset>
        <p className="trial-note"><ShieldCheck size={17} />{t('trialBilling')}</p>
        {feedback}
        <div className="plan-actions">
          {choice !== 'free' && (
            <button className="btn" disabled={busy} onClick={() => onTrial(choice)}>
              {t(busy ? 'loading' : 'startTrial')} · {t(choice)}
            </button>
          )}
          <button className={choice === 'free' ? 'btn' : 'textbtn'} disabled={busy}
            onClick={() => location.replace('/home')}>
            {t('continueFree')} <ArrowRight size={18} />
          </button>
        </div>
      </dialog>
    </>
  );
}
