import {z} from 'zod';
import {categories,producerTypes,languages,provinceDistricts,normalizePhone} from './contracts';
const name=z.string().trim().min(2,'nameInvalid').max(100,'tooLong').regex(/^[\p{L}\p{M} .’'-]+$/u,'nameInvalid');
const optionalName=z.union([z.literal(''),name]).default('');
const text=z.string().trim().max(500,'tooLong');
const phone=z.string().transform(normalizePhone).refine(v=>/^\+947\d{8}$/.test(v),'phoneInvalid');
const optionalPhone=z.union([z.literal(''),phone]).default('');
export const profileSchema=z.object({
 fullName:name,businessName:optionalName,producerType:z.enum(producerTypes),craftStory:text.default(''),whatsapp:optionalPhone,
 villageTown:text.min(2,'required'),postalCode:z.string().regex(/^\d{5}$/,'postalInvalid').refine(v=>Number(v)>=100&&Number(v)<=96167,'postalInvalid'),
 provinceId:z.string(),districtId:z.string(),dispatchAddress:text.min(3,'required'),
 experience:z.coerce.number().int().min(0,'experienceInvalid').max(100,'experienceInvalid'),cooperativeName:optionalName,
 preferredLanguage:z.enum(languages),categories:z.array(z.enum(categories)).min(1,'categoryRequired')
}).superRefine((v,ctx)=>{
 const districts=provinceDistricts[v.provinceId as keyof typeof provinceDistricts] as readonly string[]|undefined;
 if(!districts)ctx.addIssue({code:'custom',path:['provinceId'],message:'required'});
 if(!districts?.includes(v.districtId))ctx.addIssue({code:'custom',path:['districtId'],message:'districtInvalid'});
 if(v.producerType==='cooperative'&&!v.cooperativeName)ctx.addIssue({code:'custom',path:['cooperativeName'],message:'required'});
});
export const contactSchema=z.object({email:z.string().trim().toLowerCase().email('emailInvalid'),phone,password:z.string().min(8,'passwordInvalid').max(72,'passwordInvalid'),confirmPassword:z.string()}).refine(v=>v.password===v.confirmPassword,{path:['confirmPassword'],message:'passwordMismatch'});
export const payoutSchema=z.object({accountHolder:optionalName,bankName:text.default(''),branchName:text.default(''),accountNumber:z.string().regex(/^\d{5,24}$|^$/,'accountInvalid').default(''),nic:z.string().regex(/^(\d{9}[vVxX]|\d{12})$|^$/,'nicInvalid').default(''),businessRegistrationNumber:z.string().regex(/^[\p{L}\d /-]{1,50}$|^$/u,'businessInvalid').default('')});
export const registrationSchema=z.object({profile:profileSchema,contact:contactSchema,payout:payoutSchema,consent:z.literal(true,{errorMap:()=>({message:'consentRequired'})})});
