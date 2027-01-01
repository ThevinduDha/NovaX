import {listingApi} from '@/lib/listings';
import {products} from '@/lib/products';
import {NextRequest,NextResponse} from 'next/server';
import bcrypt from 'bcryptjs';
import {db} from '@/lib/db';
import {createSession,getCurrentUser,requireAuth,logout} from '@/lib/auth';
import {registrationSchema,profileSchema,payoutSchema} from '@/lib/validation';
import {normalizePhone,languages,plans,monthKey} from '@/lib/contracts';
import {protect} from '@/lib/payout';
import {getMonthlyUsage} from '@/lib/usage';
import {ZodError} from 'zod';
import {orderInputSchema,trackingSchema,listOrders,getOrder,createSimulatedOrder,packOrder,handoverOrder,shipOrder,deliverOrder,sendPayment,saveTracking,paymentSummary,notifications,listEligibleListings,markRead,markAllRead} from '@/lib/orders';
import {ensureDemoData} from '@/lib/demo-data';
export const runtime='nodejs';
type Ctx={params:Promise<{action:string[]}>};
const ok=(data:unknown={})=>NextResponse.json({ok:true,data});
const fail=(error:string,status=400,fields?:unknown)=>NextResponse.json({ok:false,error,fields},{status});
function payoutData(p:ReturnType<typeof payoutSchema.parse>){return {accountHolder:p.accountHolder,bankName:p.bankName,branchName:p.branchName,...(p.accountNumber?{protectedAccountNumber:protect(p.accountNumber)}:{}),...(p.nic?{protectedNIC:protect(p.nic)}:{}),...(p.businessRegistrationNumber?{protectedBusinessRegistrationNumber:protect(p.businessRegistrationNumber)}:{})};}
const attempts=new Map<string,{start:number,count:number}>();
function limited(key:string){const now=Date.now();const old=attempts.get(key);if(!old||now-old.start>600000){attempts.set(key,{start:now,count:1});return false;}old.count++;return old.count>10;}
async function handle(req:NextRequest,ctx:Ctx){
 const action=(await ctx.params).action.join('/');
 try{
  if(req.method!=='GET'){const origin=req.headers.get('origin');if(origin&&origin!==process.env.APP_ORIGIN){let allowed=false;try{allowed=new URL(origin).host===req.headers.get('host')}catch{}if(!allowed)return fail('forbidden',403);}}
  if(action==='auth/register'&&req.method==='POST'){
   const d=registrationSchema.parse(await req.json());
   if(limited('r:'+d.contact.email))return fail('rateLimit',429);
   if(await db.user.findFirst({where:{OR:[{email:d.contact.email},{phone:d.contact.phone}]}}))return fail('duplicate',409);
   const {categories,...profile}=d.profile;
   const passwordHash=await bcrypt.hash(d.contact.password,12);
   const pd=payoutData(d.payout);
   const user=await db.user.create({data:{email:d.contact.email,phone:d.contact.phone,passwordHash,profile:{create:{...profile,consentTimestamp:new Date(),categories:{create:categories.map(categoryId=>({categoryId}))}}},subscription:{create:{}},usage:{create:{usageMonth:monthKey()}},...(Object.values(pd).some(Boolean)?{payout:{create:pd}}:{})}});
   await ensureDemoData(user.id);await createSession(user.id);return ok(await getCurrentUser());
  }
  if(action==='auth/login'&&req.method==='POST'){
   const {identifier,password}=await req.json();
   if(typeof identifier!=='string'||typeof password!=='string'||password.length>72)return fail('loginInvalid',401);
   const key=identifier.includes('@')?identifier.trim().toLowerCase():normalizePhone(identifier);
   if(limited('l:'+key))return fail('rateLimit',429);
   const user=await db.user.findFirst({where:{OR:[{email:key},{phone:key}]}});
   if(!user||!await bcrypt.compare(password,user.passwordHash))return fail('loginInvalid',401);
   if(user.role==='PRODUCER')await ensureDemoData(user.id);
   await createSession(user.id);return ok(await getCurrentUser());
  }
  if(action==='auth/me'&&req.method==='GET')return ok(await getCurrentUser());
  if(action==='auth/logout'&&req.method==='POST'){await logout();return ok();}
  if(['listing-drafts','listings','m'].includes(action.split('/')[0]))return ok(await listingApi(req,action));
  const user=await requireAuth();
  if(action==='orders/reviewer/listings'&&req.method==='GET')return ok(await listEligibleListings());
  if(action==='orders/reviewer/create'&&req.method==='POST')return ok(await createSimulatedOrder(orderInputSchema.parse(await req.json())));
  if(action==='orders'&&req.method==='GET'){if(user.role==='PRODUCER')await ensureDemoData(user.id);return ok(await listOrders(user.id));}
  if(action.startsWith('orders/')&&req.method==='GET')return ok(await getOrder(user.role==='REVIEWER'?'*':user.id,action.split('/')[1]));
  if(action.match(/^orders\/[^/]+\/(pack|handover|ship|deliver|pay|tracking)$/)&&req.method==='POST'){
   const [,id,op]=action.split('/');
   if(op==='pack')return ok(await packOrder(id));
   if(op==='handover')return ok(await handoverOrder(id));
   if(op==='ship')return ok(await shipOrder(id));
   if(op==='deliver')return ok(await deliverOrder(id));
   if(op==='pay')return ok(await sendPayment(id));
   return ok(await saveTracking(id,trackingSchema.parse(await req.json())));
  }
  if(action==='payments'&&req.method==='GET'){if(user.role==='PRODUCER')await ensureDemoData(user.id);return ok(await paymentSummary(user.id));}
  if(action==='notifications'&&req.method==='GET')return ok(await notifications(user.id));
  if(action==='notifications/unread'&&req.method==='GET')return ok({count:await db.notification.count({where:{producerId:user.id,readAt:null}})});
  if(action.match(/^notifications\/[^/]+\/read$/)&&req.method==='POST')return ok(await markRead(user.id,action.split('/')[1]));
  if(action==='notifications/read-all'&&req.method==='POST')return ok(await markAllRead(user.id));
  if(['products','analyses'].includes(action.split('/')[0])){
   const owner=req.headers.get('X-Producer-Id');
   if((owner&&owner!==user.id)||user.role!=='PRODUCER')return fail('forbidden',403);
   const result=await products(req,action,user.id);
   return result instanceof Response?result:ok(result);
  }
  if(action==='profile'&&req.method==='GET')return ok(user);
  if(action==='profile'&&req.method==='PATCH'){
   const body=await req.json();const {categories,...p}=profileSchema.parse(body.profile);
   const email=String(body.email??user.email).trim().toLowerCase();const phone=normalizePhone(String(body.phone??user.phone));
   if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return fail('emailInvalid');
   if(!/^\+947\d{8}$/.test(phone))return fail('phoneInvalid');
   await db.user.update({where:{id:user.id},data:{email,phone,profile:{update:{...p,categories:{deleteMany:{},create:categories.map(categoryId=>({categoryId}))}}}}});return ok(await getCurrentUser());
  }
  if(action==='profile/language'&&req.method==='PATCH'){
   const {language}=await req.json();if(!languages.includes(language))return fail('invalid');
   await db.producerProfile.update({where:{userId:user.id},data:{preferredLanguage:language}});return ok();
  }
  if(action==='profile/payout'&&req.method==='PATCH'){
   const data=payoutData(payoutSchema.parse(await req.json()));
   await db.payoutDetails.upsert({where:{userId:user.id},create:{userId:user.id,...data},update:data});return ok(await getCurrentUser());
  }
  if(action==='plans'&&req.method==='GET')return ok({plans,usage:await getMonthlyUsage(user.id),subscription:user.subscription});
  if(action==='plans/trial'&&req.method==='POST'){
   const {planId}=await req.json();if(!['starter','premium'].includes(planId))return fail('invalid');
   const now=new Date();const end=new Date(now);end.setUTCMonth(end.getUTCMonth()+1);
   const result=await db.subscription.updateMany({where:{userId:user.id,trialStartedAt:null},data:{planId,status:'TRIAL',trialStartedAt:now,trialEndsAt:end}});
   if(!result.count)return fail('trialUsed',409);return ok(await getCurrentUser());
  }
  if(action==='usage'&&req.method==='GET')return ok(await getMonthlyUsage(user.id));
  return fail('notFound',404);
 }catch(e){
  if(e instanceof ZodError)return fail('invalid',400,e.issues.map(x=>({path:x.path.join('.'),message:x.message})));
  const code=(e as {code?:string}).code;if(code==='P2002')return fail('duplicate',409);
  const msg=(e as Error).message;
  if(e instanceof SyntaxError)return fail('invalid');
  if(code==='P2025')return fail('stale',409);
  if(['analysisChanged','publishedAlready','stale'].includes(msg))return fail(msg,409);
  if(['listingInvalid','rulesMissing','invalidTransition'].includes(msg))return fail(msg,409);
  if(msg==='notFound')return fail(msg,404);
  if(['quotaExceeded','badPhoto','noSamples'].includes(msg))return fail(msg,400);
  if(msg==='unauthorized')return fail(msg,401);
  if(msg==='forbidden')return fail(msg,403);
  if(msg==='payoutUnavailable')return fail(msg,503);
  if(code==='P1001'||code==='P1012'||/Environment variable not found: DATABASE_URL|Can't reach database/i.test(msg))return fail('databaseUnavailable',503);
  console.error('API request failed',{code:code??'unexpected',message:msg});return fail('serverError',500);
 }
}
export const GET=handle;
export const POST=handle;
export const PATCH=handle;
export const DELETE=handle;
