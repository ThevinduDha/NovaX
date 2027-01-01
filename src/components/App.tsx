'use client';
import {Field,Select} from './Fields';
import Listings,{type Handoff} from './Listings';
import type {PublishedListing} from '@/lib/listing-contract';
import Market from './Market';
import HomeDashboard from './HomeDashboard';
import RegistrationPlans from './RegistrationPlans';
import {useEffect,useState} from 'react';
import {ArrowRight,ArrowLeft,Check,Globe2,Home,Package,ShoppingBag,Wallet,UserRound,ChevronRight,ShieldCheck,Leaf,Bell,LogOut,CheckCircle2} from 'lucide-react';
import OrderCenter from './OrderCenter';
import PaymentCenter from './PaymentCenter';
import NotificationCenter from './NotificationCenter';
import {categories,producerTypes,provinceDistricts,plans,languages,Language} from '@/lib/contracts';
import {contactSchema,profileSchema,payoutSchema} from '@/lib/validation';
import {translate} from '@/i18n/dictionary';
type Data=Record<string,any>;
type T=(key:string)=>string;
const blankProfile={fullName:'',businessName:'',producerType:'individual',craftStory:'',whatsapp:'',villageTown:'',postalCode:'',districtId:'',provinceId:'',dispatchAddress:'',experience:0,cooperativeName:'',preferredLanguage:'en',categories:[]};
const blankContact={email:'',phone:'',password:'',confirmPassword:''};
const blankPayout={accountHolder:'',bankName:'',branchName:'',accountNumber:'',nic:'',businessRegistrationNumber:''};
const stepNames=['producer','contact','location','craft','payout'];
const navs=[['home',Home],['listings',Package],['orders',ShoppingBag],['payments',Wallet],['profile',UserRound]] as const;
const langNames={en:'English',si:'සිංහල',ta:'தமிழ்'};
function Brand(){return <div className="brand"><span className="mark"><Leaf size={23}/></span>CeylonBridge.lk</div>}
async function request(path:string,method='GET',body?:unknown){const res=await fetch('/api/'+path,{method,headers:{'Content-Type':'application/json'},...(body!==undefined?{body:JSON.stringify(body)}:{})});return res.json();}
export default function App({route,initialUser,handoff,listing,orderId}:{route:string;initialUser:Data|null;handoff?:Handoff;listing?:PublishedListing;orderId?:string}){
 const [lang,setLang]=useState<Language>((initialUser?.profile?.preferredLanguage as Language)||'en'),[user,setUser]=useState(initialUser),[step,setStep]=useState(0),[profile,setProfile]=useState<Data>(initialUser?.profile?{...initialUser.profile,categories:initialUser.profile.categories.map((x:Data)=>x.categoryId)}:blankProfile),[contact,setContact]=useState<Data>({...blankContact,email:initialUser?.email||'',phone:initialUser?.phone||''}),[payout,setPayout]=useState<Data>({...blankPayout,...initialUser?.payout}),[consent,setConsent]=useState(false),[errors,setErrors]=useState<Data>({}),[message,setMessage]=useState(''),[success,setSuccess]=useState(false),[busy,setBusy]=useState(false),[show,setShow]=useState(false),[offline,setOffline]=useState(false),[identifier,setIdentifier]=useState(''),[usage,setUsage]=useState<Data|null>(null),[edit,setEdit]=useState(''),[registered,setRegistered]=useState(false),[unread,setUnread]=useState(0);
 const t:T=(k)=>translate(lang,k);
 useEffect(()=>{const stored=localStorage.getItem('cb_lang') as Language;if(!initialUser&&languages.includes(stored))setLang(stored);const update=()=>setOffline(!navigator.onLine);update();window.addEventListener('online',update);window.addEventListener('offline',update);return()=>{window.removeEventListener('online',update);window.removeEventListener('offline',update)}},[initialUser]);
 useEffect(()=>{document.documentElement.lang=lang},[lang]);
 useEffect(()=>{if(initialUser)request('usage').then(r=>{if(r.ok)setUsage(r.data)}).catch(()=>{})},[initialUser]);
 useEffect(()=>{if(!initialUser)return;const load=()=>request('notifications/unread').then(r=>r.ok&&setUnread(r.data.count)).catch(()=>{});load();const timer=window.setInterval(load,15000);return()=>window.clearInterval(timer)},[initialUser]);
 async function choose(l:Language){setLang(l);localStorage.setItem('cb_lang',l);setProfile(p=>({...p,preferredLanguage:l}));if(user)try{const r=await request('profile/language','PATCH',{language:l});if(!r.ok)setMessage(r.error)}catch{setMessage('serverError')}}
 const clear=()=>{setErrors({});setMessage('');setSuccess(false)};
 const update=(section:'profile'|'contact'|'payout',key:string,value:any)=>{const setter=section==='profile'?setProfile:section==='contact'?setContact:setPayout;setter(p=>({...p,[key]:value,...(key==='provinceId'?{districtId:''}:{})}));setErrors(e=>({...e,[key]:undefined}))};
 const f=(name:string,section:'profile'|'contact'|'payout'='profile',opts:Partial<React.ComponentProps<typeof Field>>={})=><Field key={name} name={name} value={(section==='profile'?profile:section==='contact'?contact:payout)[name]} onChange={v=>update(section,name,v)} t={t} lang={lang} error={errors[name]} {...opts} voice={route==='registration'||route==='profile'?false:opts.voice}/>;
 const select=(name:string,options:readonly string[],searchable=false)=><Select name={name} value={profile[name]} options={options} onChange={v=>update('profile',name,v)} t={t} error={errors[name]} searchable={searchable}/>;
 const sectionFields=(n:number)=>{
  if(n===0)return <>{f('fullName','profile',{voice:true})}{f('businessName','profile',{optional:true,voice:true})}{select('producerType',producerTypes)}{f('craftStory','profile',{optional:true,kind:'textarea',voice:true})}</>;
  if(n===1)return <>{f('phone','contact',{placeholder:'+94 771234567',kind:'tel'})}{f('whatsapp','profile',{optional:true,kind:'tel'})}{f('email','contact',{kind:'email',placeholder:'name@example.com'})}{route==='registration'&&<>{f('password','contact',{kind:'password',show})}{f('confirmPassword','contact',{kind:'password',show})}<button className="textbtn" onClick={()=>setShow(!show)}>{t(show?'hide':'show')}</button></>}</>;
  if(n===2)return <>{f('villageTown','profile',{voice:true})}{f('postalCode','profile',{placeholder:'00100'})}{select('provinceId',Object.keys(provinceDistricts),true)}{select('districtId',(provinceDistricts as Record<string,readonly string[]>)[profile.provinceId]??[],true)}{f('dispatchAddress','profile',{kind:'textarea',voice:true})}</>;
  if(n===3)return <><label>{t('categories')} ({t('required')})</label>{categories.map(c=><label key={c} className={'choice '+(profile.categories.includes(c)?'selected':'')}><input type="checkbox" checked={profile.categories.includes(c)} onChange={e=>update('profile','categories',e.target.checked?[...profile.categories,c]:profile.categories.filter((v:string)=>v!==c))}/>{t(c)}</label>)}{errors.categories&&<p className="error">{t(errors.categories)}</p>}{f('experience','profile',{kind:'number'})}{profile.producerType==='cooperative'&&f('cooperativeName','profile',{voice:true})}</>;
  return <><div className="notice warning">{t('simulated')}</div>{f('accountHolder','payout',{optional:true})}{f('bankName','payout',{optional:true})}{f('branchName','payout',{optional:true})}{f('accountNumber','payout',{optional:true,placeholder:user?.payout?.hasAccount?t('stored'):undefined})}{f('nic','payout',{optional:true,placeholder:user?.payout?.hasNIC?t('stored'):'123456789V'})}{f('businessRegistrationNumber','payout',{optional:true,placeholder:user?.payout?.hasBusinessNumber?t('stored'):undefined})}{route==='registration'&&<><button className="textbtn" onClick={()=>setPayout(blankPayout)}>{t('skip')}</button><details className="card"><summary>{t('terms')}</summary><p>{t('termsText')}</p></details><label className="choice"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/>{t('consent')}</label>{errors.consent&&<p className="error">{t(errors.consent)}</p>}</>}</>;
 };
 function validateStep(n:number){
  const keys=[['fullName','businessName','producerType','craftStory'],['phone','email','password','confirmPassword','whatsapp'],['villageTown','postalCode','provinceId','districtId','dispatchAddress'],['categories','experience','cooperativeName'],Object.keys(blankPayout)];
  const results=[profileSchema.safeParse({...profile,preferredLanguage:lang}),...(n===1?[contactSchema.safeParse(contact)]:[]),...(n===4?[payoutSchema.safeParse(payout)]:[])];
  const es:Data={};for(const result of results)if(!result.success)for(const issue of result.error.issues)if(keys[n].includes(String(issue.path[0])))es[String(issue.path[0])]=issue.message;
  if(n===4&&!consent)es.consent='consentRequired';setErrors(es);return Object.keys(es).length===0;
 }
 async function action(path:string,method:string,body:unknown,after:(d:any)=>void){
  clear();setBusy(true);try{const r=await request(path,method,body);if(r.ok)after(r.data);else{setMessage(r.error);setErrors(Object.fromEntries((r.fields??[]).map((x:Data)=>[x.path.split('.').at(-1),x.message])));if(route==='registration'&&r.fields?.length){const k=r.fields[0].path.split('.').at(-1);const groups=[['fullName','businessName','producerType','craftStory'],['phone','email','password','confirmPassword','whatsapp'],['villageTown','postalCode','provinceId','districtId','dispatchAddress'],['categories','experience','cooperativeName']];const s=groups.findIndex(g=>g.includes(k));if(s>=0)setStep(s);}}}catch{setMessage(offline?'offline':'serverError')}finally{setBusy(false)}
 }
 const messageUI=<>{message&&<div role="alert" className="notice warning">{t(message)}</div>}{success&&<div role="status" className="notice">{t('saved')}</div>}</>;
 const header=<header className="header"><Brand/>{user&&!registered&&<a href="/notifications" aria-label={t('notification')} title={t('notification')} className="icontext notification-bell"><Bell size={21}/>{unread>0&&<span className="unread-count">{unread>9?'9+':unread}</span>}<span className="sr-only">{t('notification')}</span></a>}<select aria-label={t('language')} className="toplang" value={lang} onChange={e=>choose(e.target.value as Language)}>{languages.map(l=><option value={l} key={l}>{langNames[l]}</option>)}</select></header>;
 const nav=!!user&&!registered&&!['registration','welcome','login','plans'].includes(route);
 if(route==='welcome'&&!user)return <div className="welcome-screen"><div className="welcome-media" role="img" aria-label={t('welcomeImageAlt')}/><div className="welcome-shade"/><div className="welcome-content"><div className="welcome-topline"><Brand/></div><div className="welcome-copy"><p className="welcome-kicker">{t('welcomeKicker')}</p><h1>{t('welcomeHeadline')}</h1><p>{t('welcomeDescription')}</p><a href="/registration" className="welcome-cta">{t('getStarted')}<ArrowRight size={19}/></a><a href="/login" className="welcome-login">{t('alreadyAccount')} <strong>{t('login')}</strong></a><div className="welcome-language-links" aria-label={t('language')}>{languages.map(l=><button type="button" key={l} className={lang===l?'active':''} onClick={()=>choose(l)}>{langNames[l]}</button>)}</div></div></div></div>;
 let main:React.ReactNode;
 if(route==='welcome')main=<><div className="hero"><Globe2 size={63}/><h1>{t('tagline')}</h1></div><h2>{t('language')}</h2>{languages.map(l=><button className={'lang '+(l===lang?'selected':'')} key={l} onClick={()=>choose(l)}><strong>{langNames[l]}</strong>{l===lang&&<Check size={21}/>}</button>)}<a href="/registration" className="btn">{t('signup')}<ArrowRight size={19}/></a><a href="/login" className="btn secondary">{t('login')}</a></>;
 else if(route==='login')main=<><a href="/" className="textbtn icontext"><ArrowLeft size={18}/>{t('back')}</a><h1>{t('login')}</h1><div className="card"><Field name="identifier" value={identifier} onChange={setIdentifier} t={t} lang={lang}/>{f('password','contact',{kind:'password',show})}<button className="textbtn" onClick={()=>setShow(!show)}>{t(show?'hide':'show')}</button>{messageUI}<button className="btn" disabled={busy||offline} onClick={()=>action('auth/login','POST',{identifier,password:contact.password},()=>location.assign('/home'))}>{t(busy?'loading':'login')}</button></div><a href="/registration" className="btn secondary">{t('signup')}</a></>;
 else if(registered)main=<>
  <div className="hero">
   <CheckCircle2 size={58}/>
    <h1>{t('welcome')}, {profile.fullName}!</h1>
  </div>
  <RegistrationPlans t={t} busy={busy} feedback={messageUI}
   onTrial={planId=>action('plans/trial','POST',{planId},()=>location.replace('/home'))}
  />
 </>;
 else if(route==='registration')main=<><div className="eyebrow">{t('signup')} · {t('step')} {step+1} {t('of')} 5</div><div className="steps">{stepNames.map((s,i)=><button className={'step '+(i===step?'active':'')} key={s} aria-label={t(s)} disabled={i>step} onClick={()=>{clear();setStep(i)}}>{i<step?<Check size={18} style={{margin:'auto'}}/>:i+1}</button>)}</div><h1>{t(stepNames[step])}</h1><div className="card">{sectionFields(step)}{messageUI}</div><button className="btn" disabled={busy||offline} onClick={()=>{clear();if(!validateStep(step))return;if(step<4){setStep(step+1);window.scrollTo(0,0)}else action('auth/register','POST',{profile:{...profile,preferredLanguage:lang},contact,payout,consent},d=>{setUser(d);setRegistered(true);window.scrollTo(0,0)})}}>{t(busy?'loading':step===4?'finish':'next')}<ArrowRight size={19}/></button>{step===0?<a href="/" className="btn secondary">{t('back')}</a>:<button className="btn secondary" onClick={()=>{clear();setStep(step-1)}}>{t('back')}</button>}</>;
 else if(route==='profile')main=<><h1>{t('profile')}</h1><div className="card profile-banner"><div className="avatar">{(profile.fullName||'?').charAt(0)}</div><div><h2>{profile.fullName}</h2><p className="muted">{profile.villageTown}</p><span className="tag">{t(usage?.plan??'free')}</span></div></div>{messageUI}{edit?<div className="card"><h2>{t(edit)}</h2>{sectionFields(stepNames.indexOf(edit))}<button disabled={busy||offline} className="btn" onClick={()=>action(edit==='payout'?'profile/payout':'profile','PATCH',edit==='payout'?payout:{profile:{...profile,preferredLanguage:lang},email:contact.email,phone:contact.phone},d=>{setUser(d);setEdit('');setSuccess(true);setPayout({...blankPayout,...d.payout})})}>{t('save')}</button><button className="btn secondary" onClick={()=>{setEdit('');clear();setProfile({...user?.profile,categories:user?.profile?.categories.map((x:Data)=>x.categoryId)});setContact({...blankContact,email:user?.email,phone:user?.phone});setPayout({...blankPayout,...user?.payout})}}>{t('back')}</button></div>:<div className="card">{stepNames.map(s=><button className="sectionlink" key={s} onClick={()=>{clear();setEdit(s)}}>{t(s)}<ChevronRight size={19}/></button>)}<a href="/plans" className="sectionlink">{t('plans')}<ChevronRight size={19}/></a></div>}<button className="btn secondary" onClick={()=>action('auth/logout','POST',{},()=>location.assign('/'))}><LogOut size={18}/>{t('logout')}</button></>;
 else if(route==='plans')main=<>
  <div className="plans-heading">
   <a href="/profile" aria-label={t('back')}><ArrowLeft size={23} aria-hidden="true"/></a>
   <h1>{t('plans')}</h1>
  </div>
  <p>{t('trial')}</p><div className="notice">{t('trialBilling')}</div>{messageUI}{Object.entries(plans).map(([id,p])=><div className="card" key={id}><h2>{t(id)}</h2>{usage?.plan===id&&<span className="tag">{t('current')}</span>}<div className="price">Rs {p.price.toLocaleString()} {t('perMonth')}</div><p>{p.limit} {t('analyses')}</p><p>✓ {t('estimate')}</p><p>✓ {id==='free'?'3 '+t('tips'):t('allTips')}</p>{id==='premium'&&<p>✓ {t('listingGeneration')}</p>}{id!=='free'&&usage?.plan!==id&&<button className="btn" disabled={busy||!!user?.subscription?.trialStartedAt} onClick={()=>action('plans/trial','POST',{planId:id},async d=>{setUser(d);setSuccess(true);const r=await request('usage');if(r.ok)setUsage(r.data)})}>{t('startTrial')}</button>}</div>)}<a href="/profile" className="btn secondary">{t('skip')}</a></>;
 else if(route==='home'&&user?.role==='PRODUCER')main=<><HomeDashboard t={t} profile={profile} usage={usage}/>{messageUI}</>;
 else if(route==='market'&&user?.role==='PRODUCER')main=<Market lang={lang} t={t} owner={user.id} usage={usage} setUsage={setUsage}/>;
 else if(['improvements','listings','m'].includes(route))main=<Listings lang={lang} handoff={handoff} listing={listing} preview={route==='m'}/>;
 else if(route==='orders')main=<OrderCenter lang={lang} t={t} user={user} orderId={orderId}/>;
 else if(route==='payments')main=<PaymentCenter t={t}/>;
 else if(route==='notifications')main=<NotificationCenter t={t}/>;
 else main=<><h1>{route==='home'?t('welcome')+', '+profile.fullName:t(route)}</h1><div className="notice">{t('placeholder')}</div></>;
 return <div className="shell">{header}<main className={'content '+(!nav?'public':'')}>{offline&&<div className="notice warning">{t('offline')}</div>}{main}</main>{nav&&<nav className="nav" aria-label="Navigation">{navs.map(([n,Icon])=><a key={n} href={'/'+n} className={route===n?'active':''}><Icon size={23}/><span>{t(n)}</span></a>)}</nav>}</div>
}
