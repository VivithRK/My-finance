import json,time,sys
from playwright.sync_api import sync_playwright
now=int(time.time()*1000);D=86400000
def mk(i,a,b,ago): return dict(_id=i,address=a,date=now-int(ago*D),body=b)
msgs=[mk(1,'VM-HDFCBK','Update! INR 75,000.00 deposited in HDFC Bank A/c XX1234 on 30-NOV-26 for NEFT Cr-SBIN0001234-ACME TECH PVT LTD-SALARY. Avl bal INR 91,234.50.',20)]
k=2
for m in range(4):
    msgs.append(mk(k,'VM-HDFCBK','Rs.199.00 debited from HDFC Bank A/c XX1234 to VPA spotify@ybl UPI Ref 6335%08d'%k,2+30*m));k+=1
for d in range(18):
    msgs.append(mk(k,'JD-KOTAKB','Sent Rs.%d.00 from Kotak Bank AC X5566 to swiggy@icici on 01-12-26.UPI Ref 6336%08d. Not you'%(100+d*13,k),d+.1));k+=1
msgs.append(mk(k,'VM-ICICIB','ICICI Bank Acct XX321 debited for Rs 666.00 on 01-Dec-26; <img src=x onerror=window.PWN=1> credited. UPI:633577778888.',1));k+=1
msgs.append(mk(k,'VM-HDFCBK','123456 is OTP for Rs 500',1));k+=1
msgs.append(mk(k,'VM-HDFCBK','Dear Customer, Rs.649.00 will be debited from your HDFC Bank A/c XX1234 on %s towards NETFLIX for UPI Mandate'%time.strftime('%d-%m-%y',time.localtime(now/1000+4*86400)),1));k+=1
msgs.sort(key=lambda m:m['_id'])
MOCK='''(()=>{const LS=window.LS={g(){try{return JSON.parse(window.name||'{}')}catch(e){return{}}},getItem(k){return this.g()[k]||null},setItem(k,v){const o=this.g();o[k]=v;window.name=JSON.stringify(o)}};const M=%s;window.__M=M;let st=LS.getItem('perm')||'ask';window.Native={smsState:()=>LS.getItem('perm')||window.__st||'ask',askSms(){LS.setItem('perm','auto');setTimeout(()=>onNative('sms','granted'),10)},openSettings(){},smsMaxId:()=>Math.max(...M.map(m=>m._id)),
readSms(a,n){const L=M.filter(m=>m._id>a);const t=L.slice(0,10);return JSON.stringify({last:t.length?t[t.length-1]._id:a,more:L.length>10,list:t})},load:()=>LS.getItem('s')||'',loadBackup:()=>'',save(j){LS.setItem('s',j);return true},exportFile(n,m,t){window.__x=[n,t];onNative('saved','ok')},importFile(){},setLock:()=>true,getLock:()=>false,isNight:()=>!!window.__night,setDark(d){window.__dark=d},notifOn:()=>!!window.__no,askNotif(){window.__no=1;onNative('notif','granted')},setReminders(j){window.__rem=JSON.parse(j)},setWidget(...a){window.__w=a},print(){window.__pr=1},pickPhoto(i){LS.setItem('ph'+i,'data:image/gif;base64,R0lGODlhAQABAAAAACw=');onNative('photo',i)},photo:i=>LS.getItem('ph'+i)||'',dropPhoto(i){LS.setItem('ph'+i,null)},dropAllPhotos(){},folderSet:()=>!!window.__f,pickFolder(){window.__f=1;onNative('folder','ok')},stopFolder(){window.__f=0},autoBackup(t){window.__ab=t;return true}}})()'''%json.dumps(msgs)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=None);c=b.new_context(viewport=dict(width=390,height=844),device_scale_factor=2,timezone_id='Asia/Kolkata');errs=[]
    pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.add_init_script(MOCK);U='file:///home/claude/mk/app/assets/index.html'
    pg.goto(U);pg.wait_for_timeout(900);pg.screenshot(path='out_w.png')
    st=lambda:json.loads(pg.evaluate("LS.getItem('s')"))
    pg.click('text=Read my bank messages');pg.wait_for_timeout(1500);s=st();print('tx',len(s['tx']),'bills',s['bills'][0]['name'],len(s['bills']),'pwn',pg.evaluate('window.PWN'))
    pg.screenshot(path='out_r.png',full_page=True)
    # add by hand
    pg.click('.fab');pg.fill('[data-k=amt]','1,250.50');pg.fill('[data-k=merchant]','Tea stall');pg.click('[data-act=save]');pg.wait_for_timeout(700);print('manual',st()['tx'][-1]['amt'])
    # recategorise all swiggy
    pg.click('#nav [data-t=activity]');pg.fill('#q','swiggy');pg.click('#list .row >> nth=0');pg.wait_for_timeout(400);pg.screenshot(path='out_tx.png');pg.select_option('[data-k=cat]','people');pg.click('[data-act=save]');pg.wait_for_timeout(700);print('recat',len([t for t in st()['tx'] if t['cat']=='people']))
    # reload persists, no re-add; new message arrives
    pg.reload();pg.wait_for_timeout(900);n=len(st()['tx']);pg.evaluate("__M.push({_id:999,address:'VM-HDFCBK',date:Date.now(),body:'Sent Rs.77.00 From HDFC Bank A/C *1234 To SWIGGY On 01/12/26 Ref 633512349999'});onNative('resume')");pg.wait_for_timeout(900);s=st();print('persist',n,'new',len(s['tx']),s['tx'][-1]['cat'])
    pg.evaluate("onNative('shared','Rs.300.00 paid thru A/C XX7788 on 01-12-26 to HOTEL PAI, UPI Ref 633599990000 -Canara Bank')");pg.wait_for_timeout(900);print('shared',st()['tx'][-1]['merchant']);print('back',pg.evaluate('onBack()'),pg.evaluate("document.getElementById('sheet').hidden"))
    # rescan keeps edits & manual
    b4=len(st()['tx']);pg.click('[data-act=settings]');pg.wait_for_timeout(300);pg.screenshot(path='out_set.png');pg.click('#sheet >> text=Read all messages again');pg.wait_for_timeout(1500);print('rescan',b4,len(st()['tx']))
    pg.click('[data-act=settings]');pg.click('text=Save a backup now');bk=pg.evaluate('__x[1]');pg.click('text=Export to Excel');print(pg.evaluate('__x[1]').split('\r\n')[1])
    pg.click('text=Delete everything');pg.click('[data-act=save]');pg.wait_for_timeout(300);print('wiped',len(st()['tx']))
    pg.evaluate('t=>onNative("opened",t)',bk);pg.click('[data-act=save]');pg.wait_for_timeout(900);print('restored',len(st()['tx']))
    T=lambda:st()['tx']
    def go(t): pg.click('#nav [data-t=%s]'%t);pg.wait_for_timeout(250)
    def sett(t): pg.click('[data-act=settings]');pg.click('#sheet >> text='+t)
    def sv(): pg.click('#sheet [data-act=save]');pg.wait_for_timeout(700)
    # calculator + tags + currency + repeat
    go('home');pg.click('.fab');pg.fill('[data-k=amt]','120+45*2');pg.fill('[data-k=merchant]','Sum');pg.fill('[data-k=tags]','Goa Trip, #food');sv();print('calc',T()[-1]['amt'],T()[-1]['tags'])
    pg.click('.fab');pg.fill('[data-k=amt]','10');pg.fill('[data-k=merchant]','Dollar');pg.select_option('[data-k=cur]','USD');pg.check('[data-k=rep]');sv();print('fx',T()[-1]['amt'],T()[-1]['fx'],'reps',len(st()['reps']))
    # category split + friend split
    go('activity');pg.fill('#q','Sum');pg.click('#list .row');pg.click('[data-act=parts]');pg.select_option('[data-k=c1]','grocery');pg.fill('[data-k=a0]','100');pg.fill('[data-k=a1]','');sv();print('parts',[t['parts'] for t in T() if t['merchant']=='Sum'])
    pg.click('#list .row');pg.click('[data-act=share]');pg.fill('[data-k=who]','Kiran, Asha');sv();print('share',[t['share'] for t in T() if t['merchant']=='Sum'],[(d['name'],d['amt']) for d in st()['debts']])
    pg.click('#list .row');pg.click('[data-act=photo]');pg.wait_for_timeout(200);print('receipt',pg.locator('.rcpt').count());pg.click('[data-act=close]')
    # bulk
    pg.fill('#q','');pg.click('[data-act=selmode]');pg.click('#list .row >> nth=3');pg.click('#list .row >> nth=4');pg.screenshot(path='out_bulk.png');pg.click('[data-act=btag]');pg.fill('[data-k=t]','bulk');sv();print('bulk',len([t for t in T() if 'bulk' in (t.get('tags') or [])]))
    # rule
    sett('Category rules');pg.click('[data-act=newrule]');pg.fill('[data-k=q]','spotify');pg.select_option('[data-k=cat]','education');sv();print('rule',{t['cat'] for t in T() if 'potify' in t['merchant']})
    # statement import, twice, and merges with SMS
    d=time.strftime('%d/%m/%y',time.localtime(now/1000-86400*3));d1=time.strftime('%d/%m/%y',time.localtime(now/1000-0.1*86400))
    csv='HDFC BANK Ltd\nStatement of account\nDate,Narration,Chq./Ref.No.,Value Dt,Withdrawal Amt.,Deposit Amt.,Closing Balance\n%s,UPI-ZEPTO-zepto@ybl-YESB0-633512340000-PAY,1,%s,345.00,,900\n%s,UPI-ZEPTO-zepto@ybl-YESB0-633512340000-PAY,1,%s,345.00,,900\n%s,NEFT CR-SBIN0001-SOME CLIENT-X,2,%s,,"12,000.00",900\n%s,UPI-SWIGGY-swiggy@icici,3,%s,100.00,,1\n'%(d,d,d,d,d,d,d1,d1)
    for _ in range(2): pg.evaluate('t=>onNative("opened",t)',csv);pg.fill('[data-k=acct]','1234');sv();print('csv',pg.inner_text('#toast'),[(t['merchant'],t['amt'],t['dir'],t['cat']) for t in T() if t.get('csv')])
    # ask
    go('insights')
    for qn in ['How much on food this month?','swiggy last 7 days','biggest expense this month','how many times spotify this year','income this month','groceries yesterday','average daily spend this month','zzz last year']:
        pg.fill('#ask',qn);pg.click('[data-act=ask1]');print('  ask',qn,'->',pg.inner_text('#ans p'))
    pg.click('[data-r=year]');pg.wait_for_timeout(200);pg.click('[data-act=report]');print('report rows',pg.locator('#report tr').count());pg.pdf(path='out_report.pdf',format='A4') if False else None
    # reminders, widget, folder
    pg.click('[data-act=settings]');pg.click('#remind');pg.wait_for_timeout(300);print('reminders',pg.evaluate('__rem').__len__(),pg.evaluate('__rem')[0]['title'],'| widget',pg.evaluate('__w'));pg.click('#sheet >> text=Automatic backup');pg.wait_for_timeout(300);print('auto',pg.evaluate('(window.__ab||"").length>1000'),pg.evaluate("document.querySelector('#sheet').innerText.includes('Automatic backup is on')"));pg.click('[data-v=dark]');pg.screenshot(path='out_setd.png');print('dark',pg.evaluate('__dark'));pg.click('[data-v=auto]');pg.click('[data-act=close]')
    # repeat catches up after 2 months
    pg.evaluate("()=>{const o=JSON.parse(LS.getItem('s'));o.reps[0].last-=65*864e5;LS.setItem('s',JSON.stringify(o))}");n0=len(T());pg.reload();pg.wait_for_timeout(1200);print('repeat added',len(T())-n0 if len(T())!=n0 else 0)
    # old v1 data opens
    v1=dict(v=1,tx=[dict(id='a',ts=now-D,amt=50,dir='out',cat='food',merchant='Old',mode='Cash',manual=True)],rules={},names={},budgets={'total':1000},goals=[],loans=[],assets=[],bills=[],debts=[],accts={},custom=[],unsure=[],nw={},set=dict(start=1,hide=False,lastId=999,welcomed=True))
    save1=pg.evaluate("LS.getItem('s')");pg.evaluate("s=>LS.setItem('s',s)",json.dumps(v1));pg.reload();pg.wait_for_timeout(700);print('v1 opens',pg.inner_text('.top h1'),'50' in pg.inner_text('main'));pg.evaluate("s=>LS.setItem('s',s)",save1);pg.reload();pg.wait_for_timeout(700)
    pre=pg.evaluate("LS.getItem('s')")
    # demo all tabs
    pg.click('[data-act=settings]');pg.click('text=Look at sample data');pg.wait_for_timeout(1300)
    for t in ['home','activity','insights','plan','wealth']:
        pg.click('#nav [data-t=%s]'%t);pg.wait_for_timeout(1200);pg.screenshot(path='out_%s.png'%t,full_page=(t!='home'));print(t,'overflow',pg.evaluate('document.documentElement.scrollWidth>innerWidth'))
    # every form saves
    pg.click('#nav [data-t=plan]')
    for sel,vals in [('rep',dict(merchant='Milk',amt='900')),('goal',dict(name='Trip',target='5000')),('loan',dict(name='L',left='1000',emi='100',rate='9')),('debt',dict(name='A',amt='5')),('newbill',dict(name='B',amt='9'))]:
        pg.click('h2 [data-act=%s]'%sel)
        for a,v in vals.items(): pg.fill('#sheet [data-k=%s]'%a,v)
        pg.click('[data-act=save]');print(sel,pg.evaluate("document.getElementById('sheet').hidden"),end=' ')
    pg.click('h2 [data-act=budget]');pg.fill('[data-k=food]','100');pg.click('[data-act=save]')
    pg.click('#nav [data-t=wealth]');pg.click('[data-act=acct]');pg.fill('[data-k=bal]','500');pg.click('[data-act=save]')
    pg.click('#nav [data-t=home]');pg.click('[data-act=view]');pg.wait_for_timeout(200);pg.screenshot(path='out_cal.png');pg.evaluate('window.__night=1;onNative("night","1")');pg.screenshot(path='out_cald.png');pg.click('[data-act=day][data-i="1"]',force=True);pg.wait_for_timeout(300);pg.click('[data-act=hide]');pg.screenshot(path='out_day.png')
    pg.evaluate("onNative('pause')");print('\nreal data untouched by demo',pre==pg.evaluate("LS.getItem('s')"));print('errors',errs)
    # speed
    pg.evaluate("window.name=''")
    b.close()
