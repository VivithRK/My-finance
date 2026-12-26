/* My Finance: turns Indian bank / card / UPI SMS into transactions. Pure functions, no network. */
(function (root) {
'use strict';
var AMT = '(?:rs\\.?|inr|₹)\\s*:?\\s*([0-9][0-9,]*(?:\\.[0-9]{1,2})?)';
function num(s) { return parseFloat(String(s).replace(/,/g, '')); }
function hash(s) { var a = 5381, b = 52711; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); a = (a * 33 ^ c) >>> 0; b = (b * 31 ^ c) >>> 0; } return a.toString(36) + b.toString(36); }

var BANKS = [[/HDFC/, 'HDFC Bank'], [/ICICI/, 'ICICI Bank'], [/KOTAK|KTKBNK811|KMBL/, 'Kotak'], [/KTKBNK|KARBNK|KBLBNK|KBLSMS/, 'Karnataka Bank'], [/SBICRD|SBICARD/, 'SBI Card'], [/SBI/, 'SBI'], [/AXIS/, 'Axis Bank'], [/CANBNK|CANARA/, 'Canara Bank'], [/UNIONB|UBOI/, 'Union Bank'], [/BOB/, 'Bank of Baroda'], [/BOIIND|BOIBNK/, 'Bank of India'], [/PNB/, 'PNB'], [/IDFC/, 'IDFC FIRST'], [/INDUS/, 'IndusInd'], [/YESB/, 'Yes Bank'], [/FEDB|FEDFIB|FEDERAL/, 'Federal Bank'], [/IDBI/, 'IDBI'], [/INDBNK/, 'Indian Bank'], [/IOB/, 'IOB'], [/AUBANK|AUBNK/, 'AU Bank'], [/RBL/, 'RBL'], [/CENTBK|CBOI/, 'Central Bank'], [/UCOB/, 'UCO Bank'], [/MAHABK/, 'Bank of Maharashtra'], [/KVGB|KVGBNK/, 'KVG Bank'], [/IPPB|INDPOS/, 'India Post Bank'], [/PAYTM|IPAYTM/, 'Paytm'], [/PHONPE|PHONEPE/, 'PhonePe'], [/AMZN|AMAZON|APAY/, 'Amazon Pay'], [/ONECRD|ONECARD/, 'OneCard'], [/AMEX/, 'Amex'], [/HSBC/, 'HSBC'], [/SCBANK|STANCH/, 'Standard Chartered'], [/JUPITR/, 'Jupiter'], [/SLICE/, 'slice'], [/BANDHN/, 'Bandhan'], [/DBS/, 'DBS'], [/AIRBNK|AIRTELBANK/, 'Airtel Bank']];
var BODYBANK = [[/hdfc bank/i, 'HDFC Bank'], [/icici bank/i, 'ICICI Bank'], [/kotak/i, 'Kotak'], [/karnataka bank/i, 'Karnataka Bank'], [/sbi card|sbi credit card/i, 'SBI Card'], [/\bsbi\b|state bank/i, 'SBI'], [/axis bank/i, 'Axis Bank'], [/canara/i, 'Canara Bank'], [/union bank/i, 'Union Bank'], [/bank of baroda|-\s*bob\b/i, 'Bank of Baroda'], [/punjab national|\bpnb\b/i, 'PNB'], [/idfc/i, 'IDFC FIRST'], [/indusind/i, 'IndusInd'], [/federal bank/i, 'Federal Bank'], [/yes bank/i, 'Yes Bank'], [/idbi bank/i, 'IDBI'], [/indian bank/i, 'Indian Bank'], [/bank of india/i, 'Bank of India']];
function bankOf(sender, body) {
  var s = String(sender || '').toUpperCase().replace(/^[A-Z]{2}-/, '').replace(/-[A-Z]$/, ''), i;
  for (i = 0; i < BANKS.length; i++) if (BANKS[i][0].test(s)) return BANKS[i][1];
  /* Look at the signature first (banks sign off at the end), then the start. */
  var tail = body.slice(-40);
  for (i = 0; i < BODYBANK.length; i++) if (BODYBANK[i][0].test(tail)) return BODYBANK[i][1];
  for (i = 0; i < BODYBANK.length; i++) if (BODYBANK[i][0].test(body.slice(0, 90))) return BODYBANK[i][1];
  return '';
}

/* category, regex tested on "merchant + body hint" */
var CATS = [
  ['transfer', /\bcred\b|cred\.club|cred club|credit card (?:bill|payment)|card bill|cc payment|billdesk.*card|self transfer|own account/i],
  ['invest', /zerodha|groww|upstox|kuvera|angel ?one|indian clearing|\biccl\b|\bnsccl\b|mutual ?fund|\bmf\b|\bsip\b|smallcase|\bnps\b|\bppf\b|dhan\b|fyers|coin by|5paisa|bse ?star|recurring deposit|fixed deposit|kotak ?sec|sovereign gold/i],
  ['emi', /\bemi\b|loan|bajaj fin|bajajfin|hdb fin|home credit|lic housing|muthoot|manappuram|kreditbee|moneyview|navi\b|finserv/i],
  ['food', /swiggy(?!.*instamart)|zomato|eatsure|faasos|domino|pizza|mcdonald|kfc|burger|starbucks|cafe|coffee|\bchai\b|tea\b|restaurant|hotel(?!s\.com)|darshini|biryani|bakery|bakers|sweets|canteen|mess\b|foods?\b|dhaba|juice|ice ?cream|eatery|kitchen|upahar|bhavan|toit|bar\b|wine|brew/i],
  ['grocery', /instamart|blinkit|grofers|zepto|bigbasket|big basket|bbnow|dmart|avenue super|jiomart|reliance (?:fresh|smart|retail)|more (?:retail|super)|spencer|nandini|hopcoms|kirana|provision|super ?market|supermart|grocer|vegetable|fruits|milk|dairy|general store|star bazaar|ratnadeep/i],
  ['fuel', /petrol|diesel|fuel|\biocl\b|indian ?oil|\bhpcl\b|\bbpcl\b|bharat petro|hindustan petro|shell|nayara|filling station|service station|\bcng\b/i],
  ['transport', /uber|\bola\b|olacabs|rapido|namma ?yatri|bmrcl|metro|bmtc|ksrtc|nwkrtc|msrtc|fastag|\btoll\b|netc|parking|auto\b|yulu|blusmart/i],
  ['travel', /irctc|railway|makemytrip|\bmmt\b|goibibo|cleartrip|ixigo|yatra|redbus|indigo|interglobe|air ?india|akasa|spicejet|vistara|oyo|airbnb|booking\.com|agoda|abhibus|confirmtkt/i],
  ['bills', /airtel|\bjio\b|reliance jio|\bvi\b|vodafone|\bidea\b|bsnl|recharge|bescom|hescom|mescom|gescom|cesc|electric|power corp|bwssb|water board|broadband|act fibernet|hathway|tata ?play|tatasky|dish ?tv|\bgas\b|indane|hp gas|bharatgas|bbps|billdesk|postpaid|insurance|\blic\b|premium|policybazaar|property tax/i],
  ['rent', /\brent\b|nobroker|house owner|landlord|\bpg\b|hostel|nestaway|maintenance|mygate/i],
  ['health', /pharma|medical|medplus|apollo|1mg|netmeds|pharmeasy|hospital|clinic|diagnost|\blabs?\b|dental|doctor|\bdr\b|practo|cult\.?fit|curefit|\bgym\b|fitness|wellness/i],
  ['fun', /netflix|spotify|prime video|hotstar|jiohotstar|disney|sony ?liv|zee5|youtube|google ?play|bookmyshow|\bpvr\b|inox|cinepolis|cinema|steam|playstation|gaming|apple\.com|itunes|audible|aha\b|sun ?nxt/i],
  ['education', /udemy|coursera|unacademy|byju|vedantu|school|college|university|vidya|academy|tuition|\bfees?\b.*(?:exam|school|college)|exam|\bupsc\b|kpsc|book ?(?:store|house|stall)|stationer|scaler|physics ?wallah|datacamp|openai|chatgpt|anthropic|claude/i],
  ['shopping', /amazon|amzn|flipkart|myntra|ajio|meesho|nykaa|tata ?cliq|snapdeal|decathlon|ikea|croma|reliance digital|vijay sales|lifestyle|westside|zudio|trends|pantaloons|max fashion|h&m|zara|uniqlo|lenskart|titan|tanishq|jewel|textile|garment|fashion|footwear|bata|electronics|mobiles|furniture|hardware|mart\b|store|mall|bazaar/i],
  ['fees', /charges?\b|\bfee\b|penalty|annual fee|\bgst\b|\bamc\b|min(?:imum)? bal|late payment|sms alert/i]
];
function categorise(merchant, body, dir, mode) {
  var m = merchant || '';
  if (dir === 'in') {
    if (/salary|\bsal\b|payroll|stipend|wages/i.test(m + ' ' + body)) return 'salary';
    if (/refund|revers|cashback|cash back/i.test(body)) return 'refund';
    if (/interest|\bint\.? ?(?:pd|paid|cr)\b|dividend|\bdiv\b/i.test(m + ' ' + body)) return 'interest';
    if (/received (?:towards|for|on|against) .{0,30}(?:credit )?card|payment .{0,40}received .{0,40}card|credited to your .{0,20}credit card/i.test(body)) return 'transfer';
    return 'income';
  }
  if (mode === 'ATM') return 'cash';
  for (var i = 0; i < CATS.length; i++) if (CATS[i][1].test(m)) return CATS[i][0];
  if (mode === 'EMI') return 'emi';
  if (/\bsip\b|mutual fund|nps contribution/i.test(body)) return 'invest';
  if (/towards .{0,20}(?:charges|fee)\b|charges of/i.test(body)) return 'fees';
  if (/\bemi\b/i.test(body) && !/convert/i.test(body)) return 'emi';
  if ((mode === 'UPI' || mode === 'IMPS' || mode === 'NEFT' || /\bby m(?:b|ob bk)\b/i.test(body)) && looksLikePerson(m)) return 'people';
  return 'other';
}
function looksLikePerson(m) {
  if (!m || /\d/.test(m)) return false;
  if (/\b(pvt|ltd|limited|store|stores|traders|enterprises?|services?|shop|mart|agency|agencies|india|technolog\w*|solutions|center|centre|company|co|payments?|bank|pay|merchant)\b/i.test(m)) return false;
  var w = m.trim().split(/\s+/); return w.length >= 2 && w.length <= 5;
}

function title(s) {
  s = s.trim(); if (!s) return s;
  if (s === s.toUpperCase() || s === s.toLowerCase()) s = s.toLowerCase().replace(/(^|[\s.&\-])([a-z])/g, function (_, a, b) { return a + b.toUpperCase(); });
  return s;
}
function cleanMerchant(s) {
  if (!s) return '';
  s = s.replace(/^\s*(?:vpa|upi|m\/s\.?|mr\.?|mrs\.?|ms\.?|sender)\s+/i, '').replace(/\s+/g, ' ');
  var named = s.match(/^[\w.\-]+@[\w.\-]+\s*\(([^)]+)\)/); if (named && !/^(?:upi|ref|rrn|utr)|\d{8,}/i.test(named[1])) s = named[1]; else s = s.replace(/\s*\(.*$/, '');
  var v = s.match(/^([\w.\-]+)@[\w.\-]+/);
  if (v) { s = v[1].replace(/^(?:paytmqr|paytm-|bharatpe[.\d]*|q\d{6,}|gpay-\d+)\w*/i, function (x) { return /^paytm/i.test(x) ? 'Paytm merchant' : /^gpay/i.test(x) ? 'Google Pay merchant' : /^bharatpe/i.test(x) ? 'BharatPe merchant' : 'UPI merchant'; }).replace(/[._\-]+/g, ' ').replace(/\b(?:rzp|razorpay|payu|cashfree|ccavenue|stores?online|online|upi|ybl)\b/gi, '').trim() || v[1]; if (/^\d{8,}$/.test(s)) s = 'UPI ' + s; }
  s = s.replace(/^[\s\-+:*\/.,;]+|[\s\-:*\/.,;(]+$/g, '').replace(/\*+/g, ' ').replace(/\s+/g, ' ');
  if (s.length > 38) s = s.slice(0, 38).trim();
  if (/^(?:your|a\/c|ac|account|acct|the|card|rs|inr|upi|bank|beneficiary)\b\.?$/i.test(s)) return '';
  return title(s);
}
var END = '(?=\\s+on\\s|\\s+for\\s|\\s+\\d{1,2}[\\/\\-]\\d|\\s+at\\s\\d|\\s+dt\\b|\\s+dated|\\s+via\\b|\\s+ref|\\s*\\(?\\s*upi\\b|\\s+rrn|\\s+utr|\\s+using|\\s+thru|\\s+through|\\s+from\\s+(?:your|a\\/c|hdfc|kotak|icici|axis|sbi)|\\s+towards|\\s+with\\s|\\s+has\\s|\\s+is\\s|\\s+avl|\\s+available|\\s+bal\\b|\\s+total|\\s+not\\s+you|\\s+if\\s+not|\\s+credited|\\s+value|\\s+umn|\\s*[;,|\\n]|\\.\\s|\\.$|\\s+-|$)';
function firstMatch(body, list) {
  for (var i = 0; i < list.length; i++) { var m = body.match(new RegExp(list[i], 'i')); if (m) { var c = cleanMerchant(m[1]); if (c && !/^(?:a\/c|acct|account|your|xx+)/i.test(c) && !/^[x*]*\d{3,6}$/i.test(c)) return c; } }
  return '';
}
function merchantOf(body, dir, mode) {
  var N = '([^\\n;|]{2,60}?)';
  var r;
  if (dir === 'out') r = [
    ';\\s*bal(?:ance)?\\.?\\s*(?:rs\\.?|inr)\\s*:?\\s*[\\d,]+(?:\\.\\d{1,2})?\\s+([^;]{2,45}?)\\s+credited\\b', /* IDBI: "; Bal Rs 1.00 NAME credited" */
    '\\bby\\s+mb\\s+to\\s*:\\s*\\d*\\s*([^,\\d\\s][^,\\n]{1,44}?)\\s*,\\s*bal', /* Union Bank: "by MB TO:320000000 NAME, Bal" */
    ';\\s*([^;]{2,45}?)\\s+credited\\b',
    '\\bto\\s+(?:vpa\\s+)?([\\w.\\-]+@[\\w.\\-]+\\s*\\([^)]+\\))',
    '(?:info|remarks?|desc)\\s*[:\\-]\\s*(?:upi|imps|neft|pos|ecom|nach|ach|ib)[\\/*\\- ]+(?:p2[am][\\/*\\-])?(?:\\d{6,}[\\/*\\- ]+)?([^\\/\\n.;*]{3,40})',
    'upi\\/p2[am]\\/\\d+\\/([^\\/\\n]{2,40})',
    '\\bupi\\/(?:dr\\/)?\\d{8,}\\/(?:dr\\/)?([^\\/\\n]{2,40})',
    '\\btrf\\s+to\\s+' + N + END,
    '\\btransfer(?:red)?\\s+to\\s+(?!your)' + N + END,
    '(?:^|\\s)(?:to|towards)\\s*:?\\s+(?!(?:your|block|report|a\\/c|ac\\b|acct|account|stop|dispute|\\d{4,}|bank a))' + N + END,
    '\\b(?:spent|purchase|txn|transaction|used|swiped|charged|debited)\\b[^\\n]{0,110}?\\s(?:at|on|in)\\s+(?!\\d|rs|inr|your|a\\/c|the\\s|hdfc|icici|sbi|axis|kotak|card)' + N + END,
    '\\bat\\s+(?!\\d{1,2}[:.])' + N + END,
    '\\d{1,2}:\\d{2}(?::\\d{2})?(?:\\s*ist)?\\s*\\n([^\\n]{3,40})\\n',
    '\\bfor\\s+(?!rs|inr|a\\/c|your|txn|not|more|any|dispute|help|upi)' + N + END
  ]; else r = [
    '\\b(?:from|by)\\s+(?:vpa\\s+)?([\\w.\\-]+@[\\w.\\-]+(?:\\s*\\([^)]+\\))?)',
    '(?:info|remarks?)\\s*[:\\-]\\s*(?:upi|imps|neft|ach|nach)[\\/*\\- ]+(?:cr[\\/*\\-])?(?:p2[am][\\/*\\-])?(?:[a-z]{0,6}\\d{6,}[\\/*\\- ]+)?([^\\/\\n.;*]{3,40})',
    'upi\\/p2[am]\\/\\d+\\/([^\\/\\n]{2,40})',
    '\\bneft\\s*(?:cr)?[\\-\\/ ][a-z]{4}0\\w{6}[\\-\\/ ]([^\\-\\/\\n]{3,40})',
    '\\b(?:transfer|trf|received|deposit)\\s+(?:from|by)\\s+(?!your|a\\/c)' + N + END,
    '\\bfrom\\s+(?!your|a\\/c|acct|account|\\d)' + N + END,
    '\\bby\\s+(?!rs|inr|mob\\s*bk|mb\\b|a\\/c|upi|neft|imps|transfer|cash|\\d)' + N + END,
    '\\b(?:for|towards)\\s+(?!rs|inr|a\\/c|your|txn|not|more|any|upi)' + N + END
  ];
  var m = firstMatch(body, r);
  if (!m && dir === 'out') { var toNo = body.match(/\bby\s+mb\s+to\s*:\s*(\d{6,})/i); if (toNo) m = 'Transfer to ' + toNo[1].slice(-4); }
  if (!m && mode === 'ATM') m = 'ATM withdrawal';
  return m;
}

var DATE_RE = /(\d{1,2})[\-\/. ]?(\d{1,2}|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\-\/., ]*(\d{4}|\d{2})/i;
var MON = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
function dateIn(s) { var m = s.match(DATE_RE); if (!m) return null; var mo = isNaN(m[2]) ? MON[m[2].toLowerCase().slice(0, 3)] : m[2] - 1, y = +m[3]; if (y < 100) y += 2000; var d = +m[1]; if (mo < 0 || mo > 11 || d < 1 || d > 31 || y < 2000 || y > 2100) return null; return new Date(y, mo, d, 12).getTime(); }

function isPersonal(sender) { return /^\+?[\d\s\-]{7,}$/.test(String(sender || '').trim()); }

var CUR = 'USD|EUR|GBP|AED|SGD|AUD|CAD|JPY|CHF|THB|MYR|SAR|QAR|LKR|NPR|HKD|CNY|IDR|VND|NZD|KRW|ZAR|SEK|OMR|KWD|BHD';
var FX = new RegExp('\\b(' + CUR + ')\\s?([0-9][0-9,]*(?:\\.\\d{1,2})?)\\s+(?:(?:was|is|has been)\\s+)?(?:spent|debited|charged|used)|\\b(?:spent|purchase of|txn of|transaction of|charged|debited (?:for|by|with))\\s+(' + CUR + ')\\s?([0-9][0-9,]*(?:\\.\\d{1,2})?)', 'i');
/* Foreign card spends: read them as rupees first, then the app applies your rate. */
function parse(sms) {
  var b = String(sms.body || ''), m = b.match(FX); if (!m) return parseInr(sms);
  var cur = (m[1] || m[3]).toUpperCase(), n = m[2] || m[4], r = parseInr({ address: sms.address, date: sms.date, manual: sms.manual, body: b.replace(m[0], m[0].replace(new RegExp(cur, 'i'), 'INR ')) });
  r.id = hash(sms.date + '|' + (sms.address || '') + '|' + b); if (r.type === 'tx') { r.body = b; r.fx = { cur: cur, amt: num(n) }; } return r;
}
/* Statement lines such as "UPI-SWIGGY-swiggy@icici-ICIC0-6335..." or "UPI/DR/6335../ZEPTO/YESB/..." */
function nameFrom(desc) {
  var d = String(desc || '').replace(/\s+/g, ' ').trim(), parts = d.split(/[\/\-|*:]+/).map(function (x) { return x.trim(); });
  if (/^(?:upi|neft|imps|rtgs|pos|ach|nach|mmt|ecom|bil|inb|ift|clg|vps|ib)\b/i.test(d) && (parts.length > 1 || /^pos/i.test(d))) for (var i = 0; i < parts.length; i++) { var x = parts[i].replace(/^pos\s+(?:\d\w+\s+)?/i, '').replace(/^(?:neft|imps|rtgs|ach|nach|upi)\s*(?:cr|dr|c|d)$/i, ''); if (/^(?:upi|neft|imps|rtgs|pos|ach|nach|mmt|ecom|bil|inb|ift|vps|ib|dr|cr|d|c|p2a|p2m|onl|payment|collect)$/i.test(x) || !/[a-z]{2}/i.test(x) || /\d{3,}/.test(x) || /@/.test(x)) continue; return cleanMerchant(x); }
  return cleanMerchant(d) || 'Payment';
}

/* Returns {type:'tx'|'bill'|'skip'|'unsure', ...} */
function parseInr(sms) {
  var raw = String(sms.body || ''), body = raw.replace(/\u00a0/g, ' ').replace(/[ \t]+/g, ' ').trim(), low = body.toLowerCase();
  var sender = String(sms.address || ''), id = hash(sms.date + '|' + sender + '|' + raw);
  function skip(why) { return { type: 'skip', why: why, id: id }; }
  /* Real banks never use a 10-digit mobile number. This keeps out "you received money" scams. */
  if (!sms.manual && isPersonal(sender)) return skip('personal number');
  if (/-P$/i.test(sender)) return skip('promotion');
  var hasAmt = new RegExp(AMT, 'i').test(body) || /\b(?:debited|credited)\s+(?:by|with|for)\s+[0-9]/i.test(body);
  if (!hasAmt) return skip('no amount');
  if (/\botp\b|one[ \-]?time pass|verification code|do not share.{0,20}(?:code|pin)/i.test(low) && !/\b(?:debited|credited|spent|withdrawn)\b.{0,60}\b(?:on|from|to|at)\b/i.test(low)) return skip('otp');
  if (/\botp (?:is|for)\b|is (?:your|the) (?:otp|one)/i.test(low)) return skip('otp');
  if (/\b(?:declined|failed|unsuccessful|could not be|not (?:been )?processed|insufficient (?:funds|bal)|rejected|not completed)\b/i.test(low) && !/(?:has been|have been|is|was|been) (?:successfully )?(?:revers|refund|credit)/i.test(low)) return skip('failed payment');
  if (/request(?:ed|ing)? (?:money|payment|rs|inr|₹)|collect request|has requested|requesting payment|approve (?:the )?(?:payment|request)/i.test(low)) return skip('payment request');

  var bank = bankOf(sender, body);
  var acctM = body.match(/(?:a\/c|acct|account|ac|card)\.?\s*(?:no\.?|number|ending(?: with| in)?|with|:|-)*\s*(?:[x*.]+\s*|\d{0,2}[x*]+)?(\d{3,6})(?!\d|[.,]\d)/i) || body.match(/\b[x*]{2,}(\d{3,6})\b/i);
  var acct = acctM ? acctM[1].slice(-4) : '';

  /* Upcoming bills and mandates */
  var future = /\b(?:will be|to be|shall be) (?:auto[ \-]?)?(?:debited|deducted|charged|presented|processed)|scheduled (?:for|on)|upcoming (?:mandate|payment|autopay|debit)/i.test(low);
  var due = /\b(?:total|min(?:imum)?|amt|amount|payment|bill|emi|premium|outstanding)\b.{0,40}\bdue\b|\bdue (?:on|date|by)\b|\bis due\b|last date/i.test(low);
  var done = /\b(?:debited|credited|spent|withdrawn|received|deposited|sent|paid)\b/i.test(low.replace(/(?:will be|to be|shall be) (?:auto[ \-]?)?(?:debited|deducted|paid|credited)|(?:if|ignore).{0,20}(?:already )?paid|paid by|can be paid/gi, ''));
  if (future || (due && !done)) {
    var am = body.match(new RegExp('(?:total (?:amt|amount)?\\s*due|amount due|bill (?:amount|of)|due)[^\\d₹]{0,18}?' + AMT, 'i')) || body.match(new RegExp(AMT, 'i'));
    if (!am) return skip('no amount');
    var dm = body.match(/(?:due (?:on|date|by)|payable by|last date)\s*(?:is|:|-)?\s*(\d{1,2}[\-\/. ]?(?:\d{1,2}|[a-z]{3,9})[\-\/., ]*\d{2,4})/i) || body.match(/(?:due|on|by|before|dated)\s*(?:is|:|-)?\s*(\d{1,2}[\-\/. ]?(?:\d{1,2}|[a-z]{3,9})[\-\/., ]*\d{2,4})/i);
    var when = dm ? dateIn(dm[1]) : null;
    if (!when || when < sms.date - 3 * 864e5) return skip('reminder without a date');
    if (/offer|pre-?approved|eligible/i.test(low)) return skip('promotion');
    return { type: 'bill', id: id, amt: num(am[1]), due: when, name: (/credit card/i.test(low) && bank ? bank.replace(/ Card$/, '') + ' card bill' : '') || (body.match(/^(?:dear \w+,? ?)?(?:your )?([\w ]{2,24}?) bill\b/i) || [])[1] || merchantOf(body.replace(/\bdue\b/gi, ' '), 'out', '') || (bank ? bank + (/card/i.test(low) ? ' card bill' : ' payment') : 'Bill'), card: /card/i.test(low), bank: bank, acct: acct, body: raw, ts: sms.date };
  }

  /* Direction: whichever completed-action word comes first */
  var OUT = /\b(debited|spent|withdrawn|sent|paid|deducted|purchase(?:d)?|debit of|charged|transferred (?:from|to)|txn of|transaction of|has been used|dr\b)/i;
  var INN = /\b(credited|credit of|received|deposited|refund(?:ed)?|reversed|reversal|cr\b)/i;
  var o = low.search(OUT), n = low.search(INN), dir = null;
  if (o < 0 && n < 0) {
    if (/pre-?approved|offer|apply|loan|win|cashback|sale|off\b/i.test(low)) return skip('promotion');
    return bank && acct ? { type: 'unsure', id: id, body: raw, ts: sms.date, bank: bank } : skip('not a transaction');
  }
  if (n < 0 || (o >= 0 && o < n)) dir = 'out'; else dir = 'in';
  if (/(?:refund|revers)/i.test(low) && /credited|refunded|reversed/i.test(low)) dir = 'in';
  if (dir === 'out' && /payment of .{0,30}(?:has been |was )?received|credited to your .{0,24}card/i.test(low)) dir = 'in';

  /* Promotions that mention money words */
  if (/pre-?approved|limited period|offer ends|t&c|\btnc\b|apply now|click here to (?:apply|claim)|congratulations.{0,60}(?:win|won|eligible|loan)|get (?:up ?to|flat)|upto rs|shop now|get .{0,12}cashback|eligible for/i.test(low) && !(acct && /\b(?:debited|credited|spent|withdrawn)\b/i.test(low))) return skip('promotion');

  /* Amount: first one that is not a balance or a limit */
  var amt = null, re = new RegExp(AMT, 'gi'), m;
  while ((m = re.exec(body))) {
    var before = low.slice(Math.max(0, m.index - 26), m.index);
    if (/(?:\bbal(?:ance)?\b|limit|lmt|\bavl\b|avbl|available|outstanding|\bo\/s\b|min(?:imum)? due)[^a-z]*(?:is|in|on|now|:|after)?[^a-z]*(?:[x*\d]*\s*(?:is|:)?\s*)?$/i.test(before)) continue;
    amt = num(m[1]); break;
  }
  if (amt === null) { m = body.match(/\b(?:debited|credited)\s+(?:by|with|for)\s+(?:rs\.?|inr|₹)?\s*([0-9][0-9,]*(?:\.\d{1,2})?)/i); if (m) amt = num(m[1]); }
  if (!amt || amt > 1e9) return skip('no amount');

  /* Must look like it came from a bank: known sender, or an account number, or a payment reference */
  var refM = body.match(/(?:upi|imps|neft|rrn|utr|ref(?:erence)?|txn|transaction)\s*(?:ref(?:erence)?|id|no|num(?:ber)?)?\.?\s*(?:no|id)?\.?\s*[:\-#\/]?\s*(?:p2[am]\/)?([0-9]{10,16})\b/i) || body.match(/\b(\d{12})\b/);
  var ref = refM ? refM[1] : '';
  if (!bank && !acct && !ref) return skip('not from a bank');
  if (!acct && !ref && !/a\/c|\bacct\b|account|card|\bupi\b|wallet|bank/i.test(body)) return skip('not from a bank');
  if (/wallet|shopping voucher|reward points?/i.test(low) && !bank && !ref) return skip('not from a bank');

  var credit = /credit card|\bcc\b|sbi card|onecard|cardmember|avl\.? ?(?:credit )?(?:limit|lmt)|available (?:credit )?limit/i.test(body) && !/debit card/i.test(body) || /SBICRD|ONECRD|AMEX/i.test(sender);
  var mode = /\batm\b|cash withdrawal|withdrawn/i.test(low) && dir === 'out' ? 'ATM' : /\bupi\b|\bvpa\b|@[a-z]{2,}/i.test(low) ? 'UPI' : credit ? 'Card' : /debit card|\bpos\b|card (?:no|ending|x|\*)/i.test(low) ? 'Card' : /\bimps\b/i.test(low) ? 'IMPS' : /\bneft\b/i.test(low) ? 'NEFT' : /\brtgs\b/i.test(low) ? 'RTGS' : /\bnach\b|\bach\b|mandate|auto ?pay|standing instruction/i.test(low) ? 'AutoPay' : /\bemi\b/i.test(low) ? 'EMI' : /cheque|\bchq\b/i.test(low) ? 'Cheque' : 'Bank';

  var bal = null, bm = body.match(new RegExp('(?:\\b(?:avl|avbl|available|avail|clear|clr|updated|total|net|curr?(?:ent)?|a\\/c|ac|new|closing)\\.?\\s*)*(?:bal(?:ance)?)\\b\\.?\\s*(?:in [^\\n]{0,30}?|available|after txn|now|as on [\\d\\-\\/a-z]+)?\\s*(?:is|:|-)?\\s*' + AMT + '\\s*(cr|dr)?', 'i'));
  if (bm) { bal = num(bm[1]); if (/^dr$/i.test(bm[2] || '')) bal = -bal; }
  var lm = body.match(new RegExp('(?:avl|available|avail|avbl)\\.?\\s*(?:credit\\s*)?(?:limit|lmt)\\.?[^\\d₹]{0,30}?' + AMT, 'i'));
  var merchant = merchantOf(body, dir, mode);
  var cat = categorise(merchant, body, dir, mode);
  return { type: 'tx', id: id, ts: sms.date, amt: amt, dir: dir, cat: cat, merchant: merchant || (dir === 'in' ? 'Money received' : mode === 'Card' ? 'Card payment' : mode + ' payment'), mode: mode, bank: bank, acct: acct, credit: !!credit, ref: ref, bal: credit ? null : bal, limit: lm ? num(lm[1]) : null, body: raw, sender: sender };
}

/* Drops repeat alerts for one payment and marks moves between your own accounts. Mutates and returns kept list. */
function reconcile(txs) {
  txs.sort(function (a, b) { return a.ts - b.ts; });
  var M = 6e5;
  for (var i = 0; i < txs.length; i++) {
    var a = txs[i]; if (a.dup || a.manual) continue;
    for (var j = i + 1; j < txs.length && txs[j].ts - a.ts < 2 * 864e5; j++) {
      var b = txs[j]; if (b.dup || b.manual || b.amt !== a.amt) continue;
      var near = b.ts - a.ts <= M;
      if (a.dir === b.dir) {
        var sameRef = a.ref && a.ref === b.ref;
        var sameText = near && a.body === b.body;
        var twoSenders = near && a.sender !== b.sender && !(a.ref && b.ref) && (!a.acct || !b.acct || a.acct === b.acct);
        if (sameRef || sameText || twoSenders) { b.dup = a.id; if (!a.acct && b.acct) { a.acct = b.acct; a.bank = b.bank || a.bank; } }
      } else if (a.acct && b.acct && a.acct !== b.acct && ((a.ref && a.ref === b.ref) || (near && !(a.ref && b.ref)))) {
        if (!a.edited) a.cat = 'transfer'; if (!b.edited) b.cat = 'transfer';
      }
    }
  }
  return txs;
}
root.MKParser = { parse: parse, reconcile: reconcile, hash: hash, categorise: categorise, dateIn: dateIn, nameFrom: nameFrom, currencies: CUR.split('|') };
if (typeof module !== 'undefined') module.exports = root.MKParser;
})(typeof window !== 'undefined' ? window : globalThis);
