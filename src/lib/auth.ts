import {cookies} from 'next/headers';
import {createHash,randomBytes} from 'node:crypto';
import {db} from './db';
const digest=(v:string)=>createHash('sha256').update(v).digest('hex');
const cookieName='cb_session';
export async function createSession(userId:string){
 const token=randomBytes(32).toString('hex');const expiresAt=new Date(Date.now()+7*86400000);
 await db.session.create({data:{userId,tokenHash:digest(token),expiresAt}});
 (await cookies()).set(cookieName,token,{httpOnly:true,secure:process.env.SECURE_COOKIES==='true',sameSite:'lax',path:'/',expires:expiresAt});
}
export async function getCurrentUser(){
 const token=(await cookies()).get(cookieName)?.value;if(!token)return null;
 const session=await db.session.findUnique({where:{tokenHash:digest(token)},include:{user:{include:{profile:{include:{categories:true}},subscription:true,payout:true}}}});
 if(!session||session.expiresAt<=new Date())return null;
 const {passwordHash:_,payout,...user}=session.user;
 return {...user,payout:payout?{accountHolder:payout.accountHolder,bankName:payout.bankName,branchName:payout.branchName,hasAccount:!!payout.protectedAccountNumber,hasNIC:!!payout.protectedNIC,hasBusinessNumber:!!payout.protectedBusinessRegistrationNumber}:null};
}
export async function requireAuth(){const user=await getCurrentUser();if(!user)throw new Error('unauthorized');return user;}
export async function requireRole(role:string){const user=await requireAuth();if(user.role!==role)throw new Error('forbidden');return user;}
export async function logout(){const jar=await cookies();const token=jar.get(cookieName)?.value;if(token)await db.session.deleteMany({where:{tokenHash:digest(token)}});jar.delete(cookieName);}
