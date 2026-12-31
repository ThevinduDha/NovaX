import {getCurrentUser} from '@/lib/auth';
import {redirect} from 'next/navigation';
import App from '@/components/App';
export const dynamic='force-dynamic';
export default async function Page({params}:{params:Promise<{path?:string[]}>}){
 const route=(await params).path?.[0]??'welcome';
 const user=await getCurrentUser();
 if(!['welcome','login','registration'].includes(route)&&!user)redirect('/login');
 if(user&&['welcome','login','registration'].includes(route))redirect('/home');
 return <App route={route} initialUser={JSON.parse(JSON.stringify(user))}/>;
}
