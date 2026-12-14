const endpoint="https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=myr,usd,sgd,eur,gbp,jpy&include_last_updated_at=true";
const currencies=["myr","usd","sgd","eur","gbp","jpy"];
let cached;
async function rates(){
  const now=Math.floor(Date.now()/1000);
  if(!cached||now-cached.at>=45){
    const r=await fetch(endpoint,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(8000)});
    if(!r.ok)throw Error(String(r.status));
    const s=(await r.json()).solana;
    if(!currencies.every(k=>Number.isFinite(s[k])&&s[k]>0)||!Number.isInteger(s.last_updated_at))throw Error("incomplete");
    cached={at:now,s}
  }
  const age=now-cached.s.last_updated_at;
  if(age>300||age< -60)throw Error("stale");
  return Response.json(cached.s,{headers:{"Cache-Control":"no-store"}})
}
const icon='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="23" fill="#143d36"/><path fill="#c1fc66" d="M20 20H80V35H20ZM20 43H72V58H20ZM20 66H55V81H20Z"/></svg>';
const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>PocketRate · Quote check</title><link rel="icon" href="/icon.svg"><style>
*{box-sizing:border-box}body{background:#103730;color:#f4f8e7;margin:0;font:17px/1.5 system-ui,sans-serif}main{max-width:570px;margin:auto;padding:5vh 20px}header{display:flex;align-items:center;gap:9px;font-weight:800;font-size:23px;letter-spacing:-.8px}img{width:36px}b,small{font:700 12px monospace;letter-spacing:1.5px}b{margin-left:auto;border:1px solid #8aad92;color:#c3fa77;padding:6px;border-radius:5px}article{background:#f9f8ef;color:#153932;border-radius:18px;padding:28px;margin:32px 0;border-bottom:9px dotted #103730}h1{font-size:clamp(32px,6vw,44px);letter-spacing:-1.8px;line-height:1.08}a{color:inherit}button,.get{padding:14px 20px;width:100%;background:#c1fc66;color:#143d36;display:block;text-align:center;border:none;border-radius:12px;font-weight:750;font-size:16px;text-decoration:none}pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px}footer{font-size:14px;color:#cee2d6}#amount{font-size:28px;font-weight:750}</style></head><body><main><header><img src="/icon.svg" alt="">PocketRate<b>DEVNET</b></header>
<article><small id="badge">SOLANA · ANDROID</small><h1 id="title">One price, two phones.</h1><p id="body">Enter a local price on Android. PocketRate converts it to SOL, then your wallet signs a two-minute quote. A customer can scan the QR here to check who signed it.</p><div id="amount"></div><pre id="proof"></pre><a class="get" id="get" href="https://github.com/harizkhairi/pocketrate-sol">Get the Android app</a></article>
<footer>Quotes are messages only. No payment, wallet access or funds are required to verify. A signature proves who signed the message, not the accuracy of its price. Compare the signer with a known address.<p>Powered by <a href="https://www.coingecko.com/en/api">CoinGecko API</a></p></footer></main>
<script>
function decode(s){
 const map='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
 let n=0n;for(const a of s){const d=map.indexOf(a);if(d<0)throw Error();n=n*58n+BigInt(d)}
 const bytes=[];while(n){bytes.unshift(Number(n%256n));n/=256n}
 for(const a of s){if(a!=='1')break;bytes.unshift(0)}
 return new Uint8Array(bytes)
}
const el=id=>document.getElementById(id);
async function verify(){
 const raw=location.hash.slice(1);if(!raw)return;
 el('get').hidden=true;el('get').style.display='none';el('title').textContent='Checking signature…';el('body').textContent='';
 try{
 if(raw.length>1300)throw Error();
 const [m,pk,sg,...rest]=raw.split('.');if(rest.length)throw Error();
 const msg=atob(m.replace(/-/g,'+').replace(/_/g,'/'));
 const [prefix,currency,amount,rate,sol,asof,created,nonce,...extra]=msg.split('|');
 if(extra.length||prefix!=='PocketRate v1 DEVNET quote only'||!['MYR','USD','SGD','EUR','GBP','JPY'].includes(currency)||![amount,rate,sol,asof,created].every(x=>Number.isFinite(+x)&&+x>0)||!nonce||Math.abs(amount/rate-sol)>0.000000001||created-asof>300||created-asof< -60||+created>Date.now()/1000+60)throw Error();
 const key=await crypto.subtle.importKey('raw',decode(pk),{name:'Ed25519'},false,['verify']);
 if(!await crypto.subtle.verify('Ed25519',key,decode(sg),new TextEncoder().encode(msg)))throw Error();
 el('badge').textContent='SIGNATURE VERIFIED';
 const expiry=+created+120;
 const update=()=>el('title').textContent=Date.now()/1000>=expiry?'Quote expired':'Valid for '+Math.ceil(expiry-Date.now()/1000)+'s';
 update();setInterval(update,1000);
 el('body').textContent=currency+' '+amount+' at '+rate+' '+currency+' per SOL';
 el('amount').textContent=sol+' SOL';
 el('proof').textContent='Rate time (UTC)\\n'+new Date(+asof*1000).toISOString()+'\\n\\nSigner\\n'+pk+'\\n\\nQuote ID\\n'+nonce;
 }catch{el('badge').textContent='UNVERIFIED';el('title').textContent='Cannot verify this quote';el('body').textContent='Use a recent browser and scan the original QR again.'}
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
