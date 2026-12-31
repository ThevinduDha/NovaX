export const languages = ['en','si','ta'] as const;
export type Language = typeof languages[number];
export const categories = ['batik','crochet','wood','pottery','jewellery','spices','tea','herbal','other'] as const;
export const producerTypes = ['individual','home','cooperative','business'] as const;
export const provinceDistricts = {
 western:['colombo','gampaha','kalutara'], central:['kandy','matale','nuwara-eliya'],
 southern:['galle','matara','hambantota'], northern:['jaffna','kilinochchi','mannar','mullaitivu','vavuniya'],
 eastern:['ampara','batticaloa','trincomalee'], 'north-western':['kurunegala','puttalam'],
 'north-central':['anuradhapura','polonnaruwa'], uva:['badulla','monaragala'], sabaragamuwa:['kegalle','ratnapura']
} as const;
export const plans = {free:{price:0,limit:10,tips:3},starter:{price:1500,limit:30,tips:Infinity},premium:{price:3000,limit:75,tips:Infinity}} as const;
export type PlanId=keyof typeof plans;
export const normalizePhone=(value:string)=>{let n=value.replace(/\D/g,'');if(n.length===10&&n.startsWith('0'))n=n.slice(1);if(n.length===11&&n.startsWith('94'))n=n.slice(2);return '+94'+n};
export const monthKey=(date=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Colombo',year:'numeric',month:'2-digit'}).formatToParts(date).filter(p=>p.type==='year'||p.type==='month').map(p=>p.value).join('-');
