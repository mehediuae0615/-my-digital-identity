'use strict'
const API='https://pcxlgvfncimcoqqvijrm.supabase.co', KEY='sb_publishable_GewEnztmbbrGz6AxrAjCrA_fJJ3TkTM'
const homeURL=new URL('./',location.href).href
const $=s=>document.getElementById(s), app=$('app'), modal=$('modal')
const paths={
home:'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',profile:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',
vault:'M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',cert:'M18 9a6 6 0 1 1-12 0 6 6 0 1 1 12 0M8 14l-1 8 5-3 5 3-1-8',
link:'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2',
arrow:'m9 5 7 7-7 7',back:'m14 5-7 7 7 7',out:'M6 18 19 5M7 5h12v12',
share:'M12 15V2m-5 5 5-5 5 5M5 10H3v11h18V10h-2',qr:'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3Zm12 0h2v3h4m-7 0v4h3m4-7v.1m0 6v1',
card:'M2 4h20v16H2ZM6 9h4v4H6Zm8 1h5m-5 4h3M6 16h4',
security:'M12 2 3 6v5c0 6 5 9 9 11 4-2 9-5 9-11V6ZM8 12l3 3 5-6',
file:'M5 2h9l5 5v15H5ZM13 2v6h6M9 12h6M9 16h5',plus:'M4 12h16M12 4v16',
save:'M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5',close:'M6 6l12 12M6 18 18 6',mail:'M2 5h20v14H2Zm0 0 10 9L22 5',
call:'M6 3h3l1 5-2 2 6 6 2-2 5 1v4q0 3-4 2Q6 18 3 7 2 3 6 3Z'}
const ic=k=>'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>'
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const avatar=p=>/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(p.photo)?'<img class="avatar" alt="Profile" src="'+p.photo+'">':'<span class="avatar">'+esc(p.display_name.trim().split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase())+'</span>'
const btn=(a,label,k='',cls='')=>'<button type="button" class="'+cls+'" data-act="'+esc(a)+'">'+(k?ic(k):'')+esc(label)+'</button>'
const entry=(a,k,title,desc)=>'<button class="entry wide" data-act="'+esc(a)+'"><span class="tile">'+ic(k)+'</span><span class="grow"><b>'+esc(title)+'</b><small>'+esc(desc)+'</small></span>'+ic('arrow')+'</button>'
let timer, previewURL
function tell(s){clearTimeout(timer);$('toast').textContent=s;timer=setTimeout(()=>$('toast').textContent='',5500)}
function pop(title,html){
 modal.innerHTML='<div class="stack"><div class="bar"><h2>'+esc(title)+'</h2>'+btn('close','Close','','plain')+'</div>'+html+'<p id="dialogNote" role="status"></p></div>'
 if(!modal.open)modal.showModal()
}
modal.onclose=()=>{if(!modal.open){if(previewURL)URL.revokeObjectURL(previewURL);previewURL=null;modal.replaceChildren()}}
function failure(e){const message=e?.message||'আবার চেষ্টা করো।';if(modal.open)$('dialogNote').textContent=message;else tell(message)}
function bindActions(run){
 document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-act]');if(!b||b.disabled)return
  const a=b.dataset.act
  if(a==='close'){modal.close();return}
  b.disabled=true
  try{await run(...a.split(':'))}catch(e){failure(e)}finally{b.disabled=false}
 })
}
function https(s){try{const u=new URL(s);if(u.protocol==='https:'&&!u.username&&!u.password)return u.href}catch{}return ''}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),45000)}
function vcard(p,short=false){
 const clean=s=>String(s).replace(/[\\,;]/g,m=>'\\'+m).replace(/[\r\n]+/g,' ')
 const lines=['BEGIN:VCARD','VERSION:3.0','FN:'+clean(p.display_name),'N:'+clean(p.display_name)+';;;;']
 if(p.phone)lines.push('TEL:'+clean(p.phone))
 if(p.contact_email)lines.push('EMAIL:'+clean(p.contact_email))
 if(!short)lines.push('URL:'+homeURL)
 return [...lines,'END:VCARD',''].join('\r\n')
}
function qr(value){
 const code=new QRCode(0,0);code.addData(String.fromCharCode(...new TextEncoder().encode(value)));code.make()
 const c=$('code'),n=code.getModuleCount(),u=10;c.width=c.height=(n+8)*u
 const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#10100f'
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(code.isDark(y,x))ctx.fillRect((x+4)*u,(y+4)*u,u,u)
}
function card(p,offline=false){
 pop('Digital card','<div class="stack center"><h3>'+esc(p.display_name)+'</h3><div class="row">'+btn('onlineQR','Profile link','',offline?'':'primary')+btn('offlineQR','Offline contact','',offline?'primary':'')+'</div><canvas aria-label="QR code" id="code"></canvas><p>'+(offline?'স্ক্যান করলে ইন্টারনেট ছাড়াই প্রকাশিত নাম ও যোগাযোগের তথ্য পাওয়া যাবে।':'স্ক্যান করলে পাবলিক প্রোফাইল খুলবে।')+'</p>'+btn('saveQR','Save QR','save')+'<hr>'+btn('vcard','Save contact','card','primary wide')+btn('shareProfile','Share profile','share','wide')+'<small>NFC ট্যাগে URL হিসেবে নিচের লিংকটি লেখা যাবে।</small><input readonly aria-label="NFC URL" id="address" value="'+esc(homeURL)+'">'+btn('copy','Copy link','link')+'<div id="nfc"></div></div>')
 qr(offline?vcard(p,true):homeURL)
 if('NDEFReader' in window)$('nfc').innerHTML=btn('writeTag','Write NFC tag')
}
async function cardActions(a,p){
 if(a==='card'||a==='onlineQR')card(p)
 if(a==='offlineQR')card(p,true)
 if(a==='saveQR')$('code').toBlob(b=>download(b,'identity-qr.png'))
 if(a==='vcard')download(new Blob([vcard(p)],{type:'text/vcard;charset=utf-8'}),'contact.vcf')
 if(a==='shareProfile'){
  if(navigator.share)await navigator.share({title:p.display_name,url:homeURL})
  else if(!modal.open)card(p)
  else await cardActions('copy',p)
 }
 if(a==='copy'){const field=$('address');field.select();await navigator.clipboard.writeText(field.value);$('dialogNote').textContent='লিংক কপি হয়েছে।'}
 if(a==='writeTag'&&confirm('ট্যাগের আগের তথ্য বদলে প্রোফাইল লিংক লিখবে?')){
  await new NDEFReader().write({records:[{recordType:'url',data:homeURL}]});$('dialogNote').textContent='NFC tag updated.'
 }
}
async function gateway(body){
 const r=await fetch(API+'/functions/v1/identity-access',{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(30000)})
 if(!r.ok)throw Error(r.status===404?'ফাইলটির অনুমতি নেই বা লিংকের মেয়াদ শেষ।':'ফাইল লোড হয়নি। আবার চেষ্টা করো।')
 return body.action==='list'?r.json():r.blob()
}
function preview(blob,title){
 const ext={'application/pdf':'pdf','image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[blob.type.split(';')[0]]
 if(!ext)throw Error('Unsupported file type')
 previewURL=URL.createObjectURL(blob)
 pop(title,(ext==='pdf'?'<iframe class="preview" title="PDF" src="'+previewURL+'"></iframe>':'<img alt="Preview" class="preview" src="'+previewURL+'">')+'<a class="btn primary" download="'+esc(title)+'.'+ext+'" href="'+previewURL+'">Download '+ext.toUpperCase()+'</a>')
}
