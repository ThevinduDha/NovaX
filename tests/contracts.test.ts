import {describe,it,expect} from 'vitest';
import {normalizePhone,monthKey,provinceDistricts,categories,plans} from '../src/lib/contracts';
import {profileSchema,contactSchema,payoutSchema} from '../src/lib/validation';
import {dictionaries} from '../src/i18n/dictionary';
describe('shared contracts',()=>{
 it('normalizes local phone numbers',()=>{expect(normalizePhone('0771234567')).toBe('+94771234567');expect(normalizePhone('+94 771 234 567')).toBe('+94771234567')});
 it('uses Sri Lanka calendar month',()=>expect(monthKey(new Date('2026-12-31T19:00:00Z'))).toBe('2027-01'));
 it('contains 25 districts and nine categories',()=>{expect(Object.values(provinceDistricts).flat()).toHaveLength(25);expect(categories).toHaveLength(9);expect(plans.free.limit).toBe(10)});
 it('provides the free plan button label in every language',()=>{
  for(const dictionary of Object.values(dictionaries)){
   expect(dictionary.continueFree).toBeTruthy();
   expect(dictionary.continueFree).not.toBe(dictionary.serverError);
  }
 });
 it('has identical translation keys',()=>{expect(Object.keys(dictionaries.si)).toEqual(Object.keys(dictionaries.en));expect(Object.keys(dictionaries.ta)).toEqual(Object.keys(dictionaries.en))});
});
describe('validation',()=>{
 const profile={fullName:'Nimal Perera',producerType:'home',villageTown:'Kandy',postalCode:'20000',provinceId:'central',districtId:'kandy',dispatchAddress:'Demo street',experience:2,preferredLanguage:'en',categories:['batik']};
 it('accepts valid producer profile',()=>expect(profileSchema.safeParse(profile).success).toBe(true));
 it('rejects inconsistent district',()=>expect(profileSchema.safeParse({...profile,districtId:'colombo'}).success).toBe(false));
 it('rejects invalid category and postal code',()=>expect(profileSchema.safeParse({...profile,categories:[],postalCode:'00000'}).success).toBe(false));
 it('rejects mismatched passwords',()=>expect(contactSchema.safeParse({email:'hello@example.com',phone:'0771234567',password:'Example!123',confirmPassword:'otherpass'}).success).toBe(false));
 it('validates NIC',()=>{expect(payoutSchema.safeParse({nic:'123456789V'}).success).toBe(true);expect(payoutSchema.safeParse({nic:'123'}).success).toBe(false)});
});
