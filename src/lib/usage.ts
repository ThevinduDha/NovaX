import type {Prisma} from '@prisma/client';
import {db} from './db';
import {plans,PlanId,monthKey} from './contracts';
function activePlan(subscription:{planId:string;trialEndsAt:Date|null}|null):PlanId{
 if(!subscription||subscription.planId==='free'||!subscription.trialEndsAt||subscription.trialEndsAt<=new Date())return 'free';
 return subscription.planId in plans?subscription.planId as PlanId:'free';
}
export async function getCurrentPlan(userId:string){return activePlan(await db.subscription.findUnique({where:{userId}}));}
export async function getMonthlyUsage(userId:string){
 const plan=await getCurrentPlan(userId);const month=monthKey();const usage=await db.usageCounter.findUnique({where:{userId_usageMonth:{userId,usageMonth:month}}});
 const used=usage?.analysesUsed??0;return {plan,month,limit:plans[plan].limit,used,remaining:Math.max(0,plans[plan].limit-used)};
}
export async function getRemainingAnalyses(userId:string){return (await getMonthlyUsage(userId)).remaining;}
export async function canAnalyseProduct(userId:string){return (await getRemainingAnalyses(userId))>0;}
export async function consumeAnalysis(userId:string,analysisId:string){
 if(!analysisId||analysisId.length>200)throw new Error('invalidAnalysis');
 return db.$transaction(tx=>consumeInTransaction(tx,userId,analysisId));
}
export async function consumeInTransaction(tx:Prisma.TransactionClient,userId:string,analysisId:string){
  const duplicate=await tx.analysisUsageEvent.findUnique({where:{userId_analysisId:{userId,analysisId}}});if(duplicate)return {charged:false};
  const plan=activePlan(await tx.subscription.findUnique({where:{userId}}));const usageMonth=monthKey();
  await tx.usageCounter.upsert({where:{userId_usageMonth:{userId,usageMonth}},create:{userId,usageMonth},update:{}});
  const increment=await tx.usageCounter.updateMany({where:{userId,usageMonth,analysesUsed:{lt:plans[plan].limit}},data:{analysesUsed:{increment:1}}});
  if(!increment.count)throw new Error('quotaExceeded');
  await tx.analysisUsageEvent.create({data:{userId,analysisId,usageMonth}});return {charged:true};
}
