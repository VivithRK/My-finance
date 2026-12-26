const P=require('../app/assets/parser.js');let L=[],t=Date.now();for(let i=0;i<20000;i++){const r=P.parse({address:'JD-KOTAKB',date:1.7e12+i*4e6,body:`Sent Rs.${10+i%900}.00 from Kotak Bank AC X5566 to shop${i%200}@icici on 01-12-26.UPI Ref ${633000000000+i}. Not you, https://kotak.com/KBANKT/Fraud`});L.push(r)}
let a=Date.now();P.reconcile(L);console.log('20000 parse ms',a-t,'reconcile',Date.now()-a);
// hostile long text must not hang
t=Date.now();P.parse({address:'VM-HDFCBK',date:1,body:'Rs.5 debited to '+'a '.repeat(2500)});P.parse({address:'VM-HDFCBK',date:1,body:'Rs.5 debited '+'at xx'.repeat(1000)+' avl avl avl '.repeat(300)});console.log('long text ms',Date.now()-t);
