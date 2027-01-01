import type {Language} from '@/lib/contracts';
import en from './en.json';
import si from './si.json';
import ta from './ta.json';
export const dictionaries:Record<Language,Record<string,string>>={en,si,ta};
export const translate=(lang:Language,key:string)=>dictionaries[lang][key]??dictionaries.en[key]??dictionaries[lang].serverError;
