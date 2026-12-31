const {PrismaClient}=require('@prisma/client');
const bcrypt=require('bcryptjs');
require('node:process').loadEnvFile?.('.env');
const db=new PrismaClient();
async function main(){
 await require("./comparables.cjs")(db);
 await require("./improvements.cjs")(db);
 for(const [role,email,phone,fullName] of [['PRODUCER','producer@demo.example','+94770000001','Nimal Perera'],['REVIEWER','reviewer@demo.example','+94770000002','Demo Reviewer']]){
  await db.user.upsert({where:{email},update:{},create:{email,phone,role,passwordHash:await bcrypt.hash('DemoOnly!26',12),profile:{create:{fullName,producerType:'home',villageTown:'Kandy',postalCode:'20000',provinceId:'central',districtId:'kandy',dispatchAddress:'Fictional demo address',consentTimestamp:new Date(),categories:{create:{categoryId:'batik'}}}},subscription:{create:{}}}});
 }
 console.log('Demo accounts ready.');
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>db.$disconnect());
