const {PrismaClient}=require('@prisma/client');
const bcrypt=require('bcryptjs');
const fs=require('node:fs');
const {loadEnvFile}=require('node:process');
if(typeof loadEnvFile==='function'&&fs.existsSync('.env')) loadEnvFile('.env');
if(!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required before initializing Prisma');
const db=new PrismaClient();
async function main(){
 await require("./comparables.cjs")(db);
 await require("./improvements.cjs")(db);
 for(const [role,email,phone,fullName] of [['PRODUCER','producer@demo.example','+94770000001','Nimal Perera'],['REVIEWER','reviewer@demo.example','+94770000002','Demo Reviewer']]){
  await db.user.upsert({where:{email},update:{},create:{email,phone,role,passwordHash:await bcrypt.hash('DemoOnly!26',12),profile:{create:{fullName,producerType:'home',villageTown:'Kandy',postalCode:'20000',provinceId:'central',districtId:'kandy',dispatchAddress:'Fictional demo address',consentTimestamp:new Date(),categories:{create:{categoryId:'batik'}}}},subscription:{create:{}}}});
 }
 const producer=await db.user.findUnique({where:{email:'producer@demo.example'}});
 const productId='11111111-1111-4111-8111-111111111111',analysisId='22222222-2222-4222-8222-222222222222',draftId=analysisId,listingId='33333333-3333-4333-8333-333333333333';
 await db.product.upsert({where:{id:productId},update:{},create:{id:productId,producerId:producer.id,title:'Handwoven Demo Basket',categoryId:'batik',description:'A fictional approved listing used for the order-management demonstration.',materials:'cotton',originalPriceLKR:5000,productionCostLKR:2200,status:'analysed'}});
 await db.priceAnalysis.upsert({where:{id:analysisId},update:{},create:{id:analysisId,productId,producerId:producer.id,revision:1,snapshot:{title:'Handwoven Demo Basket',categoryId:'batik',photos:[]},originalPriceLKR:5000,productionCostLKR:2200,lowerPriceLKR:6000,upperPriceLKR:9000,recommendedPriceLKR:7500,estimatedFeeLKR:487.5,estimatedShippingLKR:1800,estimatedProfitLKR:3012.5,exchangeRate:330,feeRate:.065,demand:'mediumDemand',monthlySales:'4-8',recommendedMarketplace:'Etsy',explanation:'marketFit',algorithmVersion:'seed-v1'}});
 await db.listingDraft.upsert({where:{analysisId},update:{},create:{analysisId,version:1,step:4,priceMode:'custom',finalPriceLKR:7500,title:'Handwoven Demo Basket',description:'A fictional approved demo product.',tags:'basket,handmade',marketplace:'Etsy',language:'en',generationMode:'manual'}});
 await db.listing.upsert({where:{id:listingId},update:{},create:{id:listingId,draftId,producerName:'Nimal Perera',town:'Kandy',status:'LIVE',approvedAt:new Date('2026-12-01T00:00:00Z'),publishedAt:new Date('2026-12-01T00:00:00Z')}});
 const steps=['RECEIVED','PACKED','HANDED_OVER','SHIPPED','DELIVERED','PAID'];
 const demo=[['CB-2027-0001','RECEIVED','Canada',new Date(Date.now()-9*86400000)],['CB-2027-0002','PACKED','Australia',new Date(Date.now()-8*86400000)],['CB-2027-0003','HANDED_OVER','Germany',new Date(Date.now()-7*86400000)],['CB-2027-0004','SHIPPED','France',new Date(Date.now()-6*86400000)],['CB-2027-0005','DELIVERED','United Kingdom',new Date(Date.now()-5*86400000)],['CB-2027-0006','COMPLETED','Japan',new Date(Date.now()-12*86400000)],['CB-2027-0007','RECEIVED','United States',new Date(Date.now()-12*86400000)]];
 for(const [reference,status,country,orderDate] of demo){
  const idx=status==='COMPLETED'?5:steps.indexOf(status); const deadline=new Date(orderDate.getTime()+7*86400000);
  const order=await db.order.upsert({where:{reference},update:{},create:{reference,listingId,producerId:producer.id,productIdSnapshot:productId,productTitleSnapshot:'Handwoven Demo Basket',unitPriceSnapshot:7500,quantity:1,totalValue:7500,marketplace:'Etsy',destinationCountry:country,orderDate,shippingDeadline:deadline,status:status==='COMPLETED'?'COMPLETED':status,trackingNumber:idx>=2?'CBX-DEMO-'+reference.slice(-4):null,steps:{create:steps.map((step,i)=>({step,status:i<idx||(status==='COMPLETED'&&i===5)?'DONE':i===idx?'NOW':'NEXT',completedAt:i<idx||(status==='COMPLETED'&&i===5)?orderDate:null,actor:'seed'}))}}});
  if(idx>=4){const gross=7500,fee=487.5,shipping=1800;const payment=await db.payment.upsert({where:{orderId:order.id},update:{},create:{orderId:order.id,producerId:producer.id,reference:'CB-PAY-'+reference.slice(-4),grossAmount:gross,marketplaceFee:fee,shippingDeduction:shipping,netPayout:gross-fee-shipping,status:status==='COMPLETED'?'SENT':'PENDING',sentAt:status==='COMPLETED'?orderDate:null}});await db.notification.upsert({where:{eventKey:'seed:'+reference+':delivered'},update:{},create:{producerId:producer.id,orderId:order.id,paymentId:payment.id,eventType:'ORDER_DELIVERED',eventKey:'seed:'+reference+':delivered',parameters:{reference}}});}
  await db.notification.upsert({where:{eventKey:'seed:'+reference+':new'},update:{},create:{producerId:producer.id,orderId:order.id,eventType:'NEW_ORDER',eventKey:'seed:'+reference+':new',parameters:{reference,title:'Handwoven Demo Basket'}}});
 }
 console.log('Demo accounts, approved listing and idempotent order fixtures ready.');
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>db.$disconnect());
