import assert from 'node:assert/strict';
const base=process.env.BASE_URL||'http://127.0.0.1:3000';
let cookie='';
async function req(path,method='GET',body){
 const r=await fetch(base+'/api/'+path,{method,headers:{'content-type':'application/json',...(cookie?{cookie}:{}),...(method!=='GET'?{origin:base}:{})},...(body?{body:JSON.stringify(body)}:{})});
 const c=r.headers.get('set-cookie');if(c)cookie=c.split(';')[0];return {status:r.status,...await r.json()};
}
const stamp=Date.now().toString().slice(-7);
const contact={email:'api'+stamp+'@demo.example',phone:'77'+stamp,password:'TestDemo!26',confirmPassword:'TestDemo!26'};
const profile={fullName:'API Producer',producerType:'home',villageTown:'Kandy',postalCode:'20000',provinceId:'central',districtId:'kandy',dispatchAddress:'Fictional Lane',experience:1,preferredLanguage:'en',categories:['batik']};
const expectOk=r=>assert.equal(r.ok,true,JSON.stringify(r));
assert.equal((await req('profile')).status,401);
const reg=await req('auth/register','POST',{contact,profile,payout:{},consent:true});expectOk(reg);assert.ok(!('passwordHash'in reg.data));
assert.equal((await req('usage')).data.remaining,10);
assert.equal((await req('auth/register','POST',{contact,profile,payout:{},consent:true})).status,409);
expectOk(await req('profile','PATCH',{profile:{...profile,fullName:'Updated Producer'},email:contact.email,phone:contact.phone}));
assert.equal((await req('profile')).data.profile.fullName,'Updated Producer');
expectOk(await req('profile/language','PATCH',{language:'si'}));
assert.equal((await req('profile')).data.profile.preferredLanguage,'si');
expectOk(await req('plans/trial','POST',{planId:'starter'}));
assert.equal((await req('usage')).data.limit,30);
assert.equal((await req('plans/trial','POST',{planId:'premium'})).status,409);
expectOk(await req('auth/logout','POST',{}));
assert.equal((await req('profile')).status,401);
assert.equal((await req('auth/login','POST',{identifier:contact.email,password:'incorrect'})).status,401);
expectOk(await req('auth/login','POST',{identifier:contact.phone,password:contact.password}));
assert.equal((await req('profile')).data.profile.fullName,'Updated Producer');
console.log('PASS: registration, duplicates, profile, language, plan allowance, trial reuse rejection, login, logout, unauthorized access.');
