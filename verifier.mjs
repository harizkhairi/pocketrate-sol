const endpoint="https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=myr,usd,sgd,eur,gbp,jpy&include_last_updated_at=true";
const currencies=["myr","usd","sgd","eur","gbp","jpy"];
let cached;
async function rates(){
  const now=Math.floor(Date.now()/1000);
  if(!cached||now-cached.at>=45){try{
    const r=await fetch(endpoint,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(2700)});
    if(!r.ok)throw Error(String(r.status));
    const s=(await r.json()).solana;
    if(!currencies.every(k=>Number.isFinite(s[k])&&s[k]>0)||!Number.isInteger(s.last_updated_at))throw Error("incomplete");
    if(now-s.last_updated_at>300||s.last_updated_at>now+60)throw Error("stale");
    cached={at:now,s}
    }catch(err){if(!cached||now-cached.s.last_updated_at>300)throw err}
  }
  const age=now-cached.s.last_updated_at;
  if(age>300||age< -60)throw Error("stale");
  return Response.json(cached.s,{headers:{"Cache-Control":"no-store"}})
}
const icon='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="23" fill="#143d36"/><path fill="#c1fc66" d="M20 20H80V35H20ZM20 43H72V58H20ZM20 66H55V81H20Z"/></svg>';
const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>PocketRate · Quote check</title><link rel="icon" href="/icon.svg"><style>
*{box-sizing:border-box}body{background:#103730;color:#f4f8e7;margin:0;font:17px/1.5 system-ui,sans-serif}main{max-width:570px;margin:auto;padding:5vh 20px}header{display:flex;align-items:center;gap:9px;font-weight:800;font-size:23px;letter-spacing:-.8px}img{width:36px}b,small{font:700 12px monospace;letter-spacing:1.5px}b{margin-left:auto;border:1px solid #8aad92;color:#c3fa77;padding:6px;border-radius:5px}article{background:#f9f8ef;color:#153932;border-radius:18px;padding:28px;margin:32px 0;border-bottom:9px dotted #103730}h1{font-size:clamp(32px,6vw,44px);letter-spacing:-1.8px;line-height:1.08}a{color:inherit}button,.get{padding:14px 20px;width:100%;background:#c1fc66;color:#143d36;display:block;text-align:center;border:none;border-radius:12px;font-weight:750;font-size:16px;text-decoration:none}pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px}footer{font-size:14px;color:#cee2d6}#amount{font-size:28px;font-weight:750}
body{min-height:100vh;background:#103730;font-family:system-ui,sans-serif}
main{padding:28px 20px 40px}header{margin-bottom:26px}header b{border:0;font-size:14px}
article{padding:clamp(18px,5vw,32px);border-radius:6px 6px 0 0;border:0;margin:0 0 26px;position:relative}
article:after{content:'';position:absolute;left:0;right:0;top:calc(100% - 1px);height:10px;background:linear-gradient(135deg,#f9f8ef 50%,transparent 50%) 0 0/16px 16px,linear-gradient(225deg,#f9f8ef 50%,transparent 50%) 0 0/16px 16px}
h1{margin:10px 0 12px;font-size:clamp(32px,6vw,42px);text-wrap:balance}
#body{font-size:17px;line-height:1.45;margin:8px 0 18px}
#amount{font-size:clamp(20px,5vw,29px);overflow-wrap:anywhere}
small{color:#356055;font-size:13px}
#sample{border-block:2px dashed #9bb3a8;padding:14px 0;margin:12px 0 20px}
#sample div{display:flex;justify-content:space-between;gap:8px;align-items:center;margin:9px 0;font-size:16px;flex-wrap:wrap}
#sample strong{font:700 18px ui-monospace,Consolas,monospace}#sample div:last-of-type strong{font-size:21px}
button,.get{border-radius:6px;cursor:pointer}#sample button{background:#123c33;color:white;margin-top:12px}
#sample button+button{background:transparent;border:1px solid #96aaa3;color:#123c33;margin-top:8px}
#more{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:12px;font-size:15px;flex-wrap:wrap}
.get{background:#c1fc66}#proof{border-top:1px dashed #9bb3a8;padding-top:12px;font-size:14px}
#proof:empty,[hidden]{display:none!important}
#timer{accent-color:#207d58;width:100%;height:10px}label{font-size:15px;font-weight:600}
input{font:16px monospace;padding:12px;border:1px solid #8aa697;border-radius:4px;width:100%;margin:8px 0;color:#11392f;background:white}
#identity{font-weight:bold;display:block;font-size:15px;margin-bottom:14px}
#demoNote{margin:12px 0;font-size:15px;border-left:4px solid #ba571b;padding:5px 12px}
footer p{margin:10px 0}details{margin:18px 0}summary{cursor:pointer;font-weight:650;padding:7px 0}
#failure{color:#8c301c}button:focus-visible,a:focus-visible{outline:3px solid #f88940;outline-offset:3px}
</style></head><body><main><header><img src="/icon.svg" alt="">PocketRate<b>DEVNET</b></header>
<article><small id="badge">SOLANA · ANDROID</small><h1 id="title">Check a signed price.</h1><p id="body">A seller signs a price on Android. Scan the QR with your camera to check the signature and time left.</p>
<div id="sample"><small>RECORDED TEST QUOTE · 281CF149</small>
<div><span>Counter price</span><strong>MYR 25.00</strong></div>
<div><span>MYR per SOL</span><strong>241.75</strong></div>
<div><span>Quoted</span><strong>0.103412616 SOL</strong></div>
<button id="try">Verify the expired sample</button><button id="alter">Try changing the price to MYR 35</button></div>
<progress id="timer" max="120" value="0" hidden></progress><div id="amount"></div><div id="demoNote" hidden></div>
<pre id="proof"></pre>
<div id="match" hidden><label for="seller">Expected seller address</label><input id="seller" placeholder="Paste a known public address" autocapitalize="off" spellcheck="false" autocomplete="off" maxlength="55"><output id="identity" role="status"></output></div>
<a class="get" id="get" href="https://github.com/harizkhairi/pocketrate-sol/raw/refs/heads/main/PocketRate.apk">Download Android test APK</a>
<div id="more"><a href="/" id="back" hidden>Back to samples</a><a href="https://github.com/harizkhairi/pocketrate-sol">Setup &amp; source</a><a href="https://youtu.be/ndGfP_Lc1Og">See the wallet flow</a></div></article>
<footer><details><summary>How to try it with two devices</summary>Install the debug APK and Solana Mobile’s v1 Fake Wallet on an Android test device. Enter an amount and sign the quote on devnet. Scan with another phone or share the link. Each quote lasts two minutes. The sample above comes from a test wallet.</details>
<p>Verification runs on this device. A signature proves control of a key. Compare the signer with an address you trust. No payment takes place.</p><p>Powered by <a href="https://www.coingecko.com/en/api">CoinGecko API</a></p></footer></main>
<script>
function decode(s){
 const map='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
 let n=0n;for(const a of s){const d=map.indexOf(a);if(d<0)throw Error();n=n*58n+BigInt(d)}
 const bytes=[];while(n){bytes.unshift(Number(n%256n));n/=256n}
 for(const a of s){if(a!=='1')break;bytes.unshift(0)}
 return new Uint8Array(bytes)
}
const el=id=>document.getElementById(id);
const sample='UG9ja2V0UmF0ZSB2MSBERVZORVQgcXVvdGUgb25seXxNWVJ8MjUuMDB8MjQxLjc1fDAuMTAzNDEyNjE2fDE3OTcyMjUwNDB8MTc5NzIyNTExNnwyODFjZjE0OQ.2735qVWvgK9NvpYpn8Ba32cysEK8HDLHGaVY1UXPuf7a.3suZuJuF8rW5xpeBvQ1tqYfBrq4nVM37NDqdgvuGBM15SHB7oXHyvsQyNnhRyf1P2QYf4eohjj2AaV8eg5SKcbRL';
const parts=sample.split('.');
const changed=btoa(atob(parts[0].replace(/-/g,'+').replace(/_/g,'/')).replace('|25.00|','|35.00|')).split('=')[0]+'.'+parts[1]+'.'+parts[2];
el('try').onclick=()=>location.hash=sample;
el('alter').onclick=()=>location.hash=changed;
async function verify(){
 const raw=location.hash.slice(1);if(!raw)return;el('sample').hidden=true;el('back').hidden=false;
 if(raw===sample||raw===changed){el('demoNote').hidden=false;el('demoNote').textContent=raw===sample?'Recorded test. The original signature can still be checked after the price expires.':'Altered test. The amount changed from MYR 25 to MYR 35. The original signature no longer matches.'}
 el('get').hidden=true;el('get').style.display='none';el('title').textContent='Checking signature…';el('body').textContent='';
 try{
 if(raw.length>1300)throw Error();
 const [m,pk,sg,...rest]=raw.split('.');if(rest.length||!pk||!sg||pk.length>44||sg.length>88)throw Error();
 const msg=atob(m.replace(/-/g,'+').replace(/_/g,'/'));
 const [prefix,currency,amount,rate,sol,asof,created,nonce,...extra]=msg.split('|');
 if(extra.length||prefix!=='PocketRate v1 DEVNET quote only'||!['MYR','USD','SGD','EUR','GBP','JPY'].includes(currency)||![amount,rate,sol,asof,created].every(x=>Number.isFinite(+x)&&+x>0)||!nonce||created-asof>300||created-asof< -60||+created>Date.now()/1000+60)throw Error();
 if(!/^[0-9]{1,7}(?:[.][0-9]{0,2})?$/.test(amount)||!/^[a-f0-9]{8}$/.test(nonce)||![asof,created].every(t=>/^[0-9]{10}$/.test(t)))throw Error();
 const key=await crypto.subtle.importKey('raw',decode(pk),{name:'Ed25519'},false,['verify']);
 if(!await crypto.subtle.verify('Ed25519',key,decode(sg),new TextEncoder().encode(msg)))throw Error();
 if(Math.abs(amount/rate-sol)>0.000000001)throw Error();
 el('badge').textContent='SIGNATURE VERIFIED';
 const expiry=+created+120;
 el('match').hidden=false;
 el('seller').oninput=()=>{const v=el('seller').value.trim();el('identity').textContent=!v?'':v===pk?'Address matches the signer.':'Different address. Check with the seller.'};
 const update=()=>{const left=Math.max(0,Math.min(120,Math.ceil(expiry-Date.now()/1000)));
 el('timer').hidden=left===0;el('timer').value=left;
 el('title').textContent=!left?'Quote expired':'Valid for '+left+'s'};
 update();setInterval(update,1000);
 el('body').textContent=currency+' '+amount+' at '+rate+' '+currency+' per SOL';
 el('amount').textContent=sol+' SOL';
 el('proof').textContent='Rate time (UTC)\\n'+new Date(+asof*1000).toISOString()+'\\n\\nSigner\\n'+pk+'\\n\\nQuote ID\\n'+nonce;
 }catch{el('badge').textContent='UNVERIFIED';el('title').textContent='Cannot verify this quote';el('body').textContent='The quote or signature could not be verified. Scan the original QR in a current browser.'}
}
addEventListener('hashchange',()=>location.reload());verify();
</script></body></html>`;
export default {async fetch(req){
 const path=new URL(req.url).pathname;
 if(path==='/rates'){try{return await rates()}catch(e){return Response.json({error:"Rates unavailable. Try later.",upstream:/^\d{3}$/.test(e.message)?Number(e.message):null},{status:503})}}
 if(path==='/.well-known/assetlinks.json')return Response.json([{relation:["delegate_permission/common.handle_all_urls"],target:{namespace:"android_app",package_name:"com.pocketrate",sha256_cert_fingerprints:["36:2C:96:F6:6B:50:41:8C:8F:8F:CF:D8:BD:F8:A1:F2:50:26:F6:C5:75:4B:EE:DC:86:DC:33:39:19:1D:03:AB"]}}]);
 if(path==='/icon.svg')return new Response(icon,{headers:{'content-type':'image/svg+xml'}});
 if(path!=='/')return new Response('Not found',{status:404});
 return new Response(html,{headers:{'Content-Type':'text/html;charset=utf-8','Referrer-Policy':'no-referrer','Cache-Control':'no-store'}})
}};
