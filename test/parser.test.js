const P=require('../app/assets/parser.js');const D=new Date(2026,11,1,10).getTime();
// [sender, body, expected type, dir, amt, merchant regex, cat, acct, bal]
const T=[
['VM-HDFCBK-S','Sent Rs.250.00\nFrom HDFC Bank A/C *1234\nTo SWIGGY\nOn 01/12/26\nRef 633512345678\nNot You?\nCall 18002586161/SMS BLOCK UPI to 7308080808','tx','out',250,/swiggy/i,'food','1234'],
['AD-HDFCBK','Rs.1499.00 spent on HDFC Bank Card x9876 at AMAZON PAY INDIA on 2026-12-01:10:11:12. Not U? To Block & Reissue Call 18002586161','tx','out',1499,/amazon/i,'shopping','9876'],
['VM-HDFCBK','Update! INR 75,000.00 deposited in HDFC Bank A/c XX1234 on 30-NOV-26 for NEFT Cr-SBIN0001234-ACME TECH PVT LTD-SALARY NOV. Avl bal INR 91,234.50. Cheque deposits in A/C are subject to clearing','tx','in',75000,/./,'salary','1234',91234.5],
['VM-HDFCBK','Rs.500.00 credited to HDFC Bank A/c XX1234 on 01-12-26 from VPA ravi.kumar@okaxis (UPI 633598765432)','tx','in',500,/ravi/i,'income','1234'],
['VM-HDFCBK','Rs.5,000 debited from HDFC Bank A/c XX1234 to VPA 9876543210@ybl (UPI Ref No 633500012345) on 02-12-26','tx','out',5000,/upi 98/i,'other','1234'],
['JM-SBIBNK','Your A/C XXXXX4321 has credit of Rs 25,000.00 by NEFT of GOVT OF KARNATAKA on 01/12/26. Avl Bal Rs 40,000.00-SBI','tx','in',25000,/./,'income','4321',40000],
['AD-FEDBNK','Rs 150.00 debited via UPI on 01-12-2026 10:11:12 to VPA bhajji.house@okaxis.Ref No 633598989898.Small txns?Use UPI Lite!-Federal Bank','tx','out',150,/bhajji/i,null,''],
['AX-IPAYTM','Paid Rs.45 to Sri Krishna Bhavan from Paytm Wallet. Updated Balance: Paytm Wallet- Rs 155','tx','out',45,/krishna bhavan/i,'food'],
['VM-HDFCBK','Rs.2000 withdrawn from HDFC Bank Card x1234 at +HUBLI MAIN ATM on 2026-12-01:09:00:00 Avl bal Rs.10000.00','tx','out',2000,/hubli|atm/i,'cash','1234',10000],
['AX-SBIUPI-S','Dear UPI user A/C X4321 debited by 120.0 on date 01Dec26 trf to NANDINI MILK PARLOUR Refno 633511112222. If not u? call 1800111109. -SBI','tx','out',120,/nandini/i,'grocery','4321'],
['BZ-SBIINB','Dear SBI User, your A/c X4321-credited by Rs.1500 on 01Dec26 transfer from SURESH PATIL Ref No 633544445555 -SBI','tx','in',1500,/suresh patil/i,'income','4321'],
['VK-SBICRD','Rs.899.00 spent on your SBI Credit Card ending 5678 at NETFLIX on 01/12/26. Trxn. not done by you? Report at https://sbicard.com/Dispute','tx','out',899,/netflix/i,'fun','5678'],
['VM-ICICIB','ICICI Bank Acct XX321 debited for Rs 340.00 on 01-Dec-26; ZEPTO credited. UPI:633577778888. Call 18002662 for dispute. SMS BLOCK 321 to 9215676766.','tx','out',340,/zepto/i,'grocery','321'],
['VM-ICICIB','INR 2,350.00 spent using ICICI Bank Card XX7004 on 01-Dec-26 on IRCTC. Avl Limit: INR 1,47,650.00. If not you, call 1800 2662/SMS BLOCK 7004 to 9215676766.','tx','out',2350,/irctc/i,'travel','7004'],
['VM-ICICIB','Dear Customer, Acct XX321 is credited with Rs 3000.00 on 01-Dec-26 from MANJUNATH H. UPI:633500001111-ICICI Bank.','tx','in',3000,/manjunath/i,'income','321'],
['VM-ICICIB','Payment of Rs 12,500.00 has been received on your ICICI Bank Credit Card XX7004 through Bharat Bill Payment System on 01-DEC-26.','tx','in',12500,/./,'transfer','7004'],
['JD-KOTAKB','Sent Rs.60.00 from Kotak Bank AC X5566 to bmrcl.rzp@icici on 01-12-26.UPI Ref 633522223333. Not you, https://kotak.com/KBANKT/Fraud','tx','out',60,/bmrcl/i,'transport','5566'],
['JD-KOTAKB','Received Rs.800.00 in your Kotak Bank AC X5566 from anita.k@ybl on 01-12-26.UPI Ref:633522229999.','tx','in',800,/anita/i,'income','5566'],
['AX-AXISBK','INR 450.00 debited\nA/c no. XX8899\n01-12-26, 09:15:02\nUPI/P2M/633566667777/UBER INDIA\nNot you? SMS BLOCKUPI Cust ID to 919951860002\nAxis Bank','tx','out',450,/uber/i,'transport','8899'],
['AX-AXISBK','Spent INR 1,120\nAxis Bank Card no. XX1122\n01-12-26 20:11:15 IST\nINDIAN OIL\nAvl Limit: INR 88,880\nNot you? SMS BLOCK 1122 to 919951860002','tx','out',1120,/indian oil/i,'fuel','1122'],
['AD-CANBNK','Rs.300.00 paid thru A/C XX7788 on 01-12-26 10:20:30 to HOTEL PAI, UPI Ref 633599990000. If not done, SMS BLOCKUPI to 9901771222.-Canara Bank','tx','out',300,/hotel pai/i,'food','7788'],
['AD-CANBNK','An amount of INR 5,000.00 has been CREDITED to XXXX7788 on 01/12/2026 towards NEFT by Sender RAMESH, IFSC SBIN0001, Total Avail.bal INR 15,250.10- Canara Bank','tx','in',5000,/./,'income','7788',15250.1],
['VM-UNIONB','A/c *9911 Debited for Rs:75.00 on 01-12-2026 08:12:13 by Mob Bk ref no 633512312312 Avl Bal Rs:2345.67.If not you, Call 1800222243 -Union Bank of India','tx','out',75,/./,'other','9911',2345.67],
['VM-BOBTXN','Rs.99 Dr. from A/C XXXXXX2233 and Cr. to airtel.payu@axis. Ref:633545674567. AvlBal:Rs1234.56(2026:12:01 10:00:00). Not you? Call 18005700/5000-BOB','tx','out',99,/./,null,'2233',1234.56],
['AD-PNBSMS','A/c XX3344 debited INR 700.00 Dt 01-12-26 11:22 thru UPI:633587658765.Bal INR 8000.00 Not u?Fwd this SMS to 9264092640 to block UPI.-PNB','tx','out',700,/./,null,'3344',8000],
['VM-IDFCFB','Your A/C XXXXXXX5511 is debited by INR 1,000.00 on 01/12/26 09:10. New Bal :INR 24,000.00. Team IDFC FIRST Bank','tx','out',1000,/./,null,'5511',24000],
['VM-KTKBNK','Your a/c XX6677 is debited for Rs.210.00 on 01-12-26 to VPA apollopharmacy@ybl. UPI Ref no 633532132132 -Karnataka Bank','tx','out',210,/apollo/i,'health','6677'],
['VM-INDUSB','A/C *XX4455 debited by Rs 5,500.00 towards EMI for Loan 8877. Avl Bal Rs 12,000.00 - IndusInd Bank','tx','out',5500,/./,'emi','4455',12000],
['VM-HDFCBK','UPI Mandate: Sent Rs.199.00 from HDFC Bank A/c 1234 To Spotify India 01/12/26 Ref 633512121212 Not You? Call 18002586161','tx','out',199,/spotify/i,'fun','1234'],
['VM-HDFCBK','Rs.5000.00 debited from HDFC Bank A/c XX1234 on 01-12-26 to VPA zerodhabroking@hdfcbank (Zerodha Broking Ltd). UPI Ref 633511119999','tx','out',5000,/zerodha/i,'invest','1234'],
['VM-ICICIB','Dear Customer, refund of Rs 649.00 from MYNTRA has been credited to your ICICI Bank Credit Card XX7004 on 01-DEC-26','tx','in',649,/myntra/i,'refund','7004'],
['VM-HDFCBK','Rs.12,400.00 debited from a/c **1234 on 01-12-26 to VPA cred.club@axisb (UPI Ref No 633500009999)','tx','out',12400,/cred/i,'transfer','1234'],
['VM-UNIONB-S','A/c *1111 Credited for Rs:11700.00 on 05-12-2026 15:05:59 by Mob Bk ref no 892600000001 Avl Bal Rs:13828.73.Never Share OTP/PIN/CVV-Union Bank of India','tx','in',11700,/^Money received$/,'income','1111',13828.73],
['VM-UNIONB-S','Union Bank of India A/c*1111 Dr Rs50000.00 on 26-12-26 11:40 by MB TO:320000000 RAMESH KUMAR, Bal Rs856.11 Not U?Call 18002333/SMS BLOCK 1111 to 8800000000','tx','out',50000,/^Ramesh Kumar$/,'people','1111',856.11],
['VM-UNIONB-S','Union Bank of India A/c*1111 Dr Rs500.00 on 26-12-26 11:40 by MB TO:320000000, Bal Rs856.11 Not U?Call 18002333','tx','out',500,/^Transfer to 0000$/,'other','1111',856.11],
['VM-IDBIBK-S','IDBI Bank Acct XX222 debited for Rs 100.00 on 25-Dec-26; Bal Rs 94273.33 A R PATIL credited. UPI:299600000001. To Block UPI send SMS UPIBLOCK <Mob. No> to 07700000000  or call 18002094324-IDBI Bank','tx','out',100,/^A R Patil$/,'people','222',94273.33],
['XX-UNKNWN','IDBI Bank Acct XX222 debited for Rs 1,250.50 on 25-Dec-26; Bal Rs 94,273.33 SWIGGY credited. UPI:299600000002.-IDBI Bank','tx','out',1250.5,/^Swiggy$/,'food','222',94273.33],
['VM-IDBIBK-S','Dear Customer, Acct XX222 is credited with Rs 2000.00 on 29-Nov-26 from SUNITA RAO UPI:823500000001 Avl Bal Rs 2313.64-IDBI Bank','tx','in',2000,/^Sunita Rao$/,'income','222',2313.64],
// bills
['VM-SBICRD','E-statement of SBI Credit Card ending XX78 dated 28/11/26 has been mailed. Total Amt Due Rs 8,765.00, Min Amt Due Rs 438. Payable by 18/12/26. Due date 18/12/26','bill',null,8765],
['VM-HDFCBK','Dear Customer, Rs.649.00 will be debited from your HDFC Bank A/c XX1234 on 05-12-26 towards NETFLIX for UPI Mandate','bill',null,649],
['VM-HESCOM','HESCOM bill of Rs 1,240 for A/c 5566778 is due on 15-12-2026. Pay online to avoid disconnection','bill',null,1240],
// skips
['VM-HDFCBK','123456 is your OTP for txn of Rs 500.00 at AMAZON on HDFC Bank card ending 9876. Do not share OTP','skip'],
['+919812345678','Dear customer Rs 5000 credited to your a/c XX1234 by mistake. Please return to abc@upi ref 633512345678','skip'],
['VM-HDFCBK-P','Congratulations! Pre-approved loan of Rs 5,00,000. Apply now','skip'],
['VM-KOTAKB','Your UPI txn of Rs 200.00 from AC X5566 has failed. Amount will be reversed if debited','skip-any'],
['VM-ICICIB','RAVI has requested money from you on Google Pay. On approving, Rs 900.00 will be debited from your account','skip'],
['VM-ICICIB','Your txn of Rs 999 on ICICI Bank Card XX7004 at FLIPKART was declined due to insufficient balance','skip'],
['VM-SWIGGY','Get flat Rs 100 cashback on orders above Rs 299. Order now!','skip'],
['VM-AMAZON','Your package has been delivered. Rs 599 paid.','skip-any'],
['AD-HDFCBK','Available Bal in HDFC Bank A/c XX1234 as on 30-NOV-26 is INR 91,234.50. Cheques are subject to clearing.','unsure-any'],
];
let bad=0;T.forEach((t,i)=>{const r=P.parse({address:t[0],body:t[1],date:D});const e=[];const ty=t[2];
if(ty==='skip-any'){if(r.type!=='skip')e.push('type '+r.type)}else if(ty==='unsure-any'){if(r.type==='tx')e.push('tx')}else if(r.type!==ty)e.push('type '+r.type+' '+(r.why||''));
if(r.type==='tx'&&ty==='tx'){if(r.dir!==t[3])e.push('dir '+r.dir);if(r.amt!==t[4])e.push('amt '+r.amt);if(!t[5].test(r.merchant))e.push('mer '+r.merchant);if(t[6]&&r.cat!==t[6])e.push('cat '+r.cat+' ['+r.merchant+']');if(t[7]&&r.acct!==t[7])e.push('acct '+r.acct);if(t[8]!==undefined&&r.bal!==t[8])e.push('bal '+r.bal)}
if(ty==='bill'&&r.type==='bill'&&r.amt!==t[4])e.push('amt '+r.amt);
if(e.length)bad++;console.log((e.length?'FAIL ':'ok   ')+(i+1)+' '+(r.merchant||r.name||r.why||'')+' | '+(r.cat||'')+(r.due?' due '+new Date(r.due).toDateString():'')+(e.length?'  << '+e.join('; '):''))});
// reconcile
const mk=(a,b,d)=>P.parse({address:a,body:b,date:d});
let L=P.reconcile([mk('VM-HDFCBK','Rs.900 debited from HDFC Bank A/c XX1234 to VPA x@ybl UPI Ref 633500000001',D),mk('VM-KOTAKB','Received Rs.900.00 in your Kotak Bank AC X5566 from me@okhdfc UPI Ref:633500000001',D+5e3),mk('VM-HDFCBK','Rs.20 debited from HDFC Bank A/c XX1234 to VPA tea@ybl UPI Ref 633500000002',D),mk('VM-HDFCBK','Rs.20 debited from HDFC Bank A/c XX1234 to VPA tea@ybl UPI Ref 633500000003',D+6e4)]);
console.log('self transfer',L.filter(x=>x.cat==='transfer').length===2,'two teas kept',L.filter(x=>x.amt===20&&!x.dup).length===2);
console.log(bad+' failures of '+T.length);
const f=P.parse({address:'VM-ICICIB',date:D,body:'USD 20.00 spent using ICICI Bank Card XX7004 on 01-Dec-26 on OPENAI. Avl Limit: INR 1,47,650.00.'});console.log('fx',f.type,f.fx,f.merchant,f.cat,f.limit);
['UPI-SWIGGY-swiggy@icici-ICIC0000-633512345678-PAY','UPI/DR/633512345678/ZEPTO MARKET/YESB/zepto@ybl/x','POS 416021XXXXXX1234 DMART HUBLI','NEFT CR-SBIN0001234-ACME PVT LTD-SAL','ACH D- LIC OF INDIA-778899'].forEach(x=>console.log('name',P.nameFrom(x)));
