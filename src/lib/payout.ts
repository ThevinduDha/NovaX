import {createCipheriv,randomBytes} from 'node:crypto';
export function protect(value:string){
 if(!value)return '';
 const raw=process.env.PAYOUT_ENCRYPTION_KEY;
 if(!raw||!/^([a-f0-9]{64})$/i.test(raw))throw new Error('payoutUnavailable');
 const iv=randomBytes(12);const cipher=createCipheriv('aes-256-gcm',Buffer.from(raw,'hex'),iv);
 return [iv.toString('hex'),Buffer.concat([cipher.update(value,'utf8'),cipher.final()]).toString('hex'),cipher.getAuthTag().toString('hex')].join(':');
}
