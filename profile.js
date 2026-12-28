'use strict'
const hash=new URLSearchParams(location.hash.slice(1))
if(hash.has('access_token')||hash.has('error_description')||new URLSearchParams(location.search).has('code')){
 location.replace('./admin.html'+location.search+location.hash)
}else if(hash.has('share')){
 let token=hash.get('share')
 history.replaceState({},'',location.pathname)
 app.innerHTML='<section class="hero stack"><div class="eyebrow">Shared file</div><h1>Temporary access</h1><p>ফাইল দেখতে ইন্টারনেট লাগবে। লিংকটি অন্য কাউকে দিও না।</p>'+btn('open','Open file','vault','primary')+'<a href="./">Public profile</a></section>'
 bindActions(async a=>{if(a==='open')preview(await gateway({action:'shared',token}),'Shared file')})
}else{
 const cache='mdi.public.v6'
 let profile,files=[]
 $('top').innerHTML=btn('shareProfile','Share','share','plain')
 function render(p,offline=false){
  profile=p
  const links=p.social_links.split(/\r?\n/).map(https).filter(Boolean)
  const phone=p.phone.replace(/[^+\d]/g,'')
  app.innerHTML='<section class="hero center stack"><span class="eyebrow">Digital profile</span>'+avatar(p)+'<div><h1>'+esc(p.display_name)+'</h1>'+(p.tagline?'<p class="sub">'+esc(p.tagline)+'</p>':'')+'</div><div class="row wrap">'+btn('vcard','Save contact','save','primary')+btn('card','QR card','qr')+'</div></section>'+
  (offline?'<p>অফলাইনে সেভ করা প্রোফাইল দেখছ। তথ্য বদলে থাকতে পারে।</p>':'')+
  (p.bio?'<section class="block list"><h2>About me</h2><p>'+esc(p.bio)+'</p></section>':'')+
  (phone||p.contact_email||links.length?'<h2 class="section">Connect</h2><div class="list">'+
   [[phone&&'tel:'+phone,p.phone,'call'],[p.contact_email&&'mailto:'+encodeURIComponent(p.contact_email),p.contact_email,'mail'],...links.map(u=>[u,new URL(u).hostname.replace(/^www\./,''),'link'])].filter(r=>r[0]).map(([url,name,k])=>'<a class="entry" rel="noopener noreferrer" href="'+esc(url)+'"><span class="tile">'+ic(k)+'</span><span class="grow">'+esc(name)+'</span>'+ic('out')+'</a>').join('')+'</div>':'')+
  '<div id="published" class="list"></div><div class="list">'+btn('offline','Save offline profile','save','wide')+'<small>শুধু পাবলিক প্রোফাইল এই ডিভাইসে সেভ হবে। ফাইল দেখতে ইন্টারনেট লাগবে।</small></div><footer><a href="admin.html">Admin login</a></footer>'
 }
 async function list(){
  try{
   files=await gateway({action:'list'})
   $('published').innerHTML=['certificate','cv'].map(c=>{
    const group=files.filter(f=>f.category===c)
    return group.length?'<h2 class="section">'+(c==='cv'?'Curriculum vitae':'Certificates')+'</h2>'+group.map(f=>entry('open:'+f.id,c==='cv'?'file':'cert',f.title,'View file')).join(''):''
   }).join('')
  }catch{$('published').innerHTML=btn('list','Retry loading public files')}
 }
 async function start(){
  try{
   const r=await fetch(API+'/rest/v1/identity_profile?id=eq.1&select=display_name,bio,tagline,photo,social_links,contact_email,phone',{headers:{apikey:KEY},cache:'no-store',signal:AbortSignal.timeout(10000)})
   if(!r.ok)throw Error()
   const [p]=await r.json()
   render(p);list()
   try{if(localStorage.getItem(cache))localStorage.setItem(cache,JSON.stringify(p))}catch{}
  }catch{
   try{const p=JSON.parse(localStorage.getItem(cache));if(p)return render(p,true)}catch{}
   app.innerHTML='<div class="block stack"><h2>My Digital Identity</h2><p>প্রোফাইল লোড হয়নি। ইন্টারনেট সংযোগ চেক করো।</p>'+btn('retry','Retry')+'<a href="admin.html">Admin login</a></div>'
  }
 }
 const ready='serviceWorker' in navigator?navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).catch(()=>null):Promise.resolve(null)
 bindActions(async(a,id)=>{
  if(a==='retry')return start()
  if(!profile)return tell('প্রোফাইল লোড হচ্ছে।')
  if(a==='list')return list()
  if(a==='open')return preview(await gateway({action:'public',id}),files.find(f=>f.id===id).title)
  if(a==='offline'){
   if(!await Promise.race([ready,new Promise(r=>setTimeout(()=>r(null),6000))]))throw Error('Offline mode unavailable. Save contact ব্যবহার করো।')
   localStorage.setItem(cache,JSON.stringify(profile));return tell('এই ব্রাউজারে প্রোফাইল সেভ হয়েছে।')
  }
  return cardActions(a,profile)
 })
 start()
}
window.addEventListener('hashchange',()=>{if(/^#(share|access_token|error)=/.test(location.hash))location.reload()})
