import base64,re,json,os
F='fonts/node_modules/@fontsource/%s/files/%s-%s-%d-normal.woff2'
css=''
for fam,name,ws in (('manrope','Manrope',(400,500,600,700)),):
    for w in ws:
        for sub,ur in (('latin','U+0000-00FF,U+2000-206F,U+2212'),('latin-ext','U+0100-02AF,U+20A0-20C0')):
            d=base64.b64encode(open(F%(fam,fam,sub,w),'rb').read()).decode()
            css+="@font-face{font-family:'%s';font-weight:%d;font-display:block;src:url(data:font/woff2;base64,%s) format('woff2');unicode-range:%s}\n"%(name,w,d,ur)
open('app/assets/fonts.css','w').write(css)
names='utensils shopping-basket fuel bus plane receipt-indian-rupee house landmark heart-pulse clapperboard graduation-cap shopping-bag banknote users badge-percent trending-up arrow-left-right wallet rotate-ccw piggy-bank briefcase circle-dashed orbit list activity target gem settings plus search eye eye-off x chevron-left chevron-right lock message-square-text download upload trash-2 refresh-cw flask-conical check calendar-clock hand-coins credit-card tag file-question-mark sliders-horizontal sparkles calendar-days split file-text repeat image folder wand-sparkles layout-dashboard coins leaf'.split()
o={}
for n in names:
    p='fonts/node_modules/lucide-static/icons/%s.svg'%n
    if not os.path.exists(p): print('missing',n); continue
    s=re.sub(r'<!--.*?-->','',open(p).read(),flags=re.S); o[n]=re.sub(r'\s+',' ',re.search(r'<svg[^>]*>(.*)</svg>',s,re.S).group(1)).strip()
open('app/assets/icons.js','w').write('window.ICONS='+json.dumps(o)+';')
