'use strict'
const owner='a1fd5419-214f-4872-9dc0-c21d7f834dc5',redirectTo=homeURL+'admin.html'
const nav=document.querySelector('nav'),hash=new URLSearchParams(location.hash.slice(1))
let recovering=hash.get('type')==='recovery',db,bucket,user,settings,publicData,docs=[],shares=[],tab='home',filter='all',busy=false,epoch=0
let photoDraft,linksDraft
const errorText=hash.get('error_description')||new URLSearchParams(location.search).get('error_description')
const categories={identity:'ID & licence',certificate:'Certificate',cv:'CV',other:'Other'}
const names={home:'Overview',profile:'Personal profile',social:'Social links',files:'Document vault',shares:'Shared access',security:'Account security',privacy:'Privacy'}
const input=(id,label,value='',type='text',extra='')=>'<label>'+label+'<input id="'+id+'" type="'+type+'" value="'+esc(value)+'" '+extra+'></label>'
const check=(id,label,checked)=>'<label class="check"><input id="'+id+'" type="checkbox" '+(checked?'checked':'')+'>'+esc(label)+'</label>'
const row=html=>'<div class="row wrap actions">'+html+'</div>'
const group=html=>'<section class="block stack">'+html+'</section>'
const title=(k,h)=>'<div class="row"><span class="tile">'+ic(k)+'</span><h2>'+esc(h)+'</h2></div>'
const active=()=>shares.filter(s=>Date.parse(s.expires_at)>Date.now())
const count=c=>docs.filter(d=>d.category===c).length
const pathFor=d=>d.category==='certificate'?'cert':d.category==='identity'?'vault':'file'
async function data(request){const r=await request;if(r.error)throw r.error;return r.data}
function login(message=''){
 epoch++;user=null;settings=publicData=photoDraft=linksDraft=null;docs=[];shares=[];nav.hidden=true;nav.replaceChildren();modal.close();tab='home'
 $('top').innerHTML='<a href="./">View profile ↗</a>'
 app.innerHTML='<div class="narrow wide stack"><div class="hero stack"><span class="eyebrow">Private workspace</span><h1>Admin access</h1><p>তোমার অনুমোদিত অ্যাকাউন্ট দিয়ে লগইন করো।</p></div>'+
 group('<form id="signin" class="stack">'+input('email','Email address','','email','autocomplete="username" required')+input('pass','Password','','password','autocomplete="current-password" required')+
 '<button class="primary" type="submit">Sign in</button></form>'+btn('reset','Forgot password?','','plain')+'<hr>'+btn('google','Continue with Google','out')+'<p role="status" id="authMsg">'+esc(message)+'</p>')+'</div>'
 $('signin').onsubmit=async e=>{
  e.preventDefault();const b=e.target.querySelector('button');b.disabled=true
  try{const r=await data(db.auth.signInWithPassword({email:$('email').value.trim(),password:$('pass').value}));await enter(r.session)}
  catch(err){if($('authMsg'))$('authMsg').textContent=err.message;else failure(err)}
  finally{b.disabled=false}
 }
}
const passwordFields=()=>input('newPass','New password','','password','autocomplete="new-password"')+input('repeat','Repeat password','','password','autocomplete="new-password"')+btn('password','Save password','security','primary')
async function enter(session){
 if(!session)return login(errorText||'')
 const stamp=++epoch
 if(session.user.id!==owner){await db.auth.signOut({scope:'local'});login('এই অ্যাকাউন্টের অ্যাডমিন অনুমতি নেই।');return}
 try{
  const verified=await data(db.auth.getUser())
  if(verified.user.id!==owner)throw Error('অ্যাকাউন্ট যাচাই হয়নি।')
  if(stamp!==epoch)return
  user=verified.user
  if(recovering){nav.hidden=true;app.innerHTML=group('<h2>Reset password</h2>'+passwordFields()+btn('logout','Cancel'));return}
  app.innerHTML='<p>ড্যাশবোর্ড খুলছে…</p>'
  const [p,prefs,d,s]=await Promise.all([
   data(db.from('identity_profile').select('*').eq('id',1).single()),
   data(db.from('identity_preferences').select('fields').eq('id',1).maybeSingle()),
   fetchDocs(),fetchShares()])
  if(stamp!==epoch)return
  docs=d;shares=s;publicData=p
  settings=prefs?.fields||{name:p.display_name,tag:p.tagline,bio:p.bio,phone:p.phone,mail:p.contact_email,photo:p.photo,showTag:true,showBio:true,showPhone:!!p.phone,showMail:!!p.contact_email,showPhoto:!!p.photo,links:p.social_links.split(/\r?\n/).filter(line=>line.trim()).map(url=>({url:url.trim(),visible:true}))}
  go('home')
 }catch(e){
  if(stamp!==epoch)return
  nav.hidden=true;app.innerHTML=group('<h2>Could not load dashboard</h2><p>'+esc(e.message)+'</p>'+btn('reload','Retry')+btn('logout','Sign out'))
 }
}
function fetchDocs(){return data(db.from('identity_documents').select('*').order('created_at',{ascending:false}))}
function fetchShares(){return data(db.from('identity_shares').select('id,document_id,expires_at').gt('expires_at',new Date().toISOString()).order('expires_at'))}
function go(page){
 if(!settings)return
 tab=page;nav.hidden=false
 $('top').innerHTML='<a class="btn" href="./" target="_blank" rel="noopener">View profile '+ic('out')+'</a>'
 nav.innerHTML=[['home','Home','home'],['files','Files','vault'],['shares','Access','share'],['card','Card','qr'],['security','Settings','security']].map(([id,t,k])=>btn(id,t,k,id===page?'active':'')).join('')
 const head=page==='home'?'':'<div class="bar"><h1>'+names[page]+'</h1>'+btn('home','Home','back','plain')+'</div>'
 app.innerHTML=head+({home:overview,profile:profileView,social:socialView,files:fileView,shares:shareView,security:securityView,privacy:privacyView}[page])()
 if(page==='files'){$('search').oninput=fileList;fileList()}
 if(page==='profile')$('portrait').onchange=picture
 if(page==='social')drawLinks()
 window.scrollTo(0,0)
}
function overview(){
 return '<section class="hero stack"><span class="eyebrow">Admin dashboard</span><div class="row">'+avatar({display_name:settings.name,photo:settings.photo})+'<div class="grow"><h1>Welcome, '+esc(settings.name.split(' ')[0])+'</h1><p class="sub">Manage your digital identity</p></div></div><div class="row wrap">'+btn('profile','Edit profile','profile','primary')+btn('upload','Upload','plus')+'</div></section>'+
 '<div class="stats">'+[['files','vault',docs.length,'All files'],['certs','cert',count('certificate'),'Certificates'],['social','link',settings.links.length,'Social links'],['shares','share',active().length,'Active links']].map(([a,k,n,label])=>'<button class="metric" data-act="'+a+'">'+ic(k)+'<strong>'+n+'</strong><span>'+label+'</span></button>').join('')+'</div>'+
 '<h2 class="section">Management</h2><div class="grid">'+entry('profile','profile','Personal profile','Photo, name, bio & contact')+entry('social','link','Social media','Add, hide or reorder accounts')+entry('files','vault','Document vault','Identity, licences & private files')+entry('certs','cert','Certificates & CV','Upload and publish credentials')+entry('privacy','security','Privacy','Choose what visitors see')+entry('shares','share','Shared access','Create and revoke links')+entry('card','qr','Digital card','QR, NFC link & offline contact')+entry('security','security','Account security','Password & sign out')+'</div>'
}
function profileView(){
 photoDraft=settings.photo
 return group('<div class="row"><div id="face">'+avatar({photo:photoDraft,display_name:settings.name})+'</div><div class="grow">'+input('portrait','Profile photo','','file','accept="image/jpeg,image/png,image/webp"')+'</div></div>'+btn('removePic','Remove photo','','plain')+
 '<div class="twocol">'+input('name','Display name · Public',settings.name,'text','maxlength="96"')+input('tag','Headline',settings.tag,'text','maxlength="120"')+'</div>'+
 '<label>About me<textarea rows="4" maxlength="3000" id="bio">'+esc(settings.bio)+'</textarea></label><div class="twocol">'+input('phone','Phone',settings.phone,'tel','maxlength="32"')+input('mail','Contact email',settings.mail,'email','maxlength="160"')+'</div>'+visibility()+btn('saveProfile','Save profile','profile','primary'))
}
function visibility(){
 return '<hr><h3>Visible on public profile</h3><p>টিক দেওয়া তথ্য সবাই দেখতে ও সেভ করতে পারবে।</p><div class="grid">'+[['Photo','Photo'],['Tag','Headline'],['Bio','About me'],['Phone','Phone'],['Mail','Email']].map(([k,l])=>check('show'+k,l,settings['show'+k])).join('')+'</div>'
}
function choices(){return Object.fromEntries(['Photo','Tag','Bio','Phone','Mail'].map(k=>['show'+k,$('show'+k).checked]))}
async function picture(){
 const file=$('portrait').files[0];if(!file)return
 const save=document.querySelector('[data-act="saveProfile"]');save.disabled=true
 try{
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10485760)throw Error('JPG, PNG বা WebP ব্যবহার করো। সর্বোচ্চ ১০ MB।')
  const img=await createImageBitmap(file),c=document.createElement('canvas');c.width=c.height=440
  const size=Math.min(img.width,img.height)
  c.getContext('2d').drawImage(img,(img.width-size)/2,(img.height-size)/2,size,size,0,0,440,440);img.close()
  if(!save.isConnected)return
  photoDraft=c.toDataURL('image/jpeg',.82)
  $('face').innerHTML=avatar({display_name:settings.name,photo:photoDraft})
  tell('ছবি দেখাতে Photo টিক দিয়ে সেভ করো।')
 }catch(e){failure(e)}finally{save.disabled=false}
}
function socialView(){
 linksDraft=structuredClone(settings.links)
 return group('<p>প্রতি ঘরে একটি HTTPS লিংক দাও। শুধু Public লিংক দেখা যাবে।</p><div id="links" class="stack"></div>'+btn('add','Add account','plus')+btn('saveLinks','Save links','link','primary'))
}
function drawLinks(){
 $('links').innerHTML=linksDraft.map((l,i)=>'<div class="list">'+input('url'+i,'Account '+(i+1),l.url,'url','maxlength="1500" placeholder="https://…"')+'<div class="bar">'+check('visible'+i,'Public',l.visible)+row((i?btn('up:'+i,'↑ Move up'):'')+btn('drop:'+i,'Remove','','danger'))+'</div><hr></div>').join('')||'<p>এখনও কোনো লিংক যোগ করা হয়নি।</p>'
}
function readLinks(){linksDraft=linksDraft.map((_,i)=>({url:$('url'+i).value.trim(),visible:$('visible'+i).checked}))}
async function save(next){
 const revision=await data(db.rpc('save_identity',{p_revision:publicData.revision,p_fields:next}))
 settings=next;publicData={revision,display_name:next.name,contact_email:next.showMail?next.mail:'',phone:next.showPhone?next.phone:''}
 go('home');tell('সেভ হয়েছে।')
}
function privacyView(){
 return group('<p>নাম সব সময় পাবলিক। অফলাইনে আগে সেভ করা কপি ফেরত নেওয়া যায় না।</p>'+visibility()+btn('savePrivacy','Save visibility','security','primary'))+
 entry('social','link','Social links',settings.links.filter(l=>l.visible).length+' public')+entry('portfolio','cert','Published files',docs.filter(d=>d.published).length+' public · Certificates & CV only')+entry('shares','share','Temporary links',active().length+' active')
}
function securityView(){
 return group(title('security','Signed in')+'<p>'+esc(user.email)+'</p>'+btn('logout','Sign out of this device')+btn('logoutAll','Sign out everywhere','','danger'))+group('<h2>Change password</h2><p>কমপক্ষে ১২ অক্ষরের আলাদা পাসওয়ার্ড দাও।</p>'+passwordFields())
}
function fileView(){
 return '<div class="bar">'+btn('upload','Upload file','plus','primary')+'<span class="pill">'+docs.length+' files</span></div>'+
 '<div class="tabs">'+Object.entries({all:'All',identity:'ID & licence',portfolio:'Certificates & CV',other:'Other'}).map(([k,t])=>btn('filter:'+k,t,'',filter===k?'primary':'')).join('')+'</div>'+
 '<input id="search" type="search" aria-label="Search" placeholder="Search files…"><div id="fileList" class="list"></div>'
}
function fileList(){
 const items=docs.filter(d=>(filter==='all'||(filter==='portfolio'?['certificate','cv'].includes(d.category):d.category===filter))&&d.title.toLowerCase().includes($('search').value.trim().toLowerCase()))
 $('fileList').innerHTML=items.map(d=>group('<div class="row"><span class="tile">'+ic(pathFor(d))+'</span><div class="grow"><h3>'+esc(d.title)+'</h3><small>'+categories[d.category]+' · '+new Date(d.created_at).toLocaleDateString('en-GB')+'</small></div><span class="pill '+(d.published?'green':'')+'">'+(d.published?'Public':'Private')+'</span></div>'+
 row(btn('open:'+d.id,'View')+btn('rename:'+d.id,'Rename')+btn('share:'+d.id,'Share','share')+(['cv','certificate'].includes(d.category)?btn('publish:'+d.id,d.published?'Unpublish':'Publish'):'')+btn('delete:'+d.id,'Delete','','danger')))).join('')||
 group('<p>এখানে কোনো ফাইল পাওয়া যায়নি।</p>'+btn('upload','Add a file','plus'))
}
function uploadForm(){
 pop('Upload privately',input('fileTitle','Title','','text','maxlength="120"')+'<label>Category<select id="category">'+Object.entries(categories).map(([k,t])=>'<option value="'+k+'" '+(filter===k||filter==='portfolio'&&k==='certificate'?'selected':'')+'>'+t+'</option>').join('')+'</select></label>'+
 input('file','PDF, JPG, PNG, WebP · Up to 10 MB','','file','accept="application/pdf,image/jpeg,image/png,image/webp"')+
 '<p>নতুন ফাইল শুধু তুমি দেখতে পাবে। NID, পাসপোর্ট ও লাইসেন্সের জন্য ID & licence বেছে নাও।</p>'+btn('send','Upload','vault','primary'))
}
async function upload(){
 const file=$('file').files[0],title=$('fileTitle').value.trim(),category=$('category').value
 if(!file||!title)throw Error('ফাইল ও নাম দাও।')
 if(!file.size||file.size>10485760)throw Error('ফাইল খালি অথবা ১০ MB-এর বেশি।')
 const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer()),s=String.fromCharCode(...bytes)
 const type=s.startsWith('%PDF-')?'application/pdf':s.startsWith('\xff\xd8\xff')?'image/jpeg':s.startsWith('\x89PNG\r\n\x1a\n')?'image/png':s.startsWith('RIFF')&&s.slice(8)==='WEBP'?'image/webp':''
 if(!type||type!==file.type)throw Error('PDF, JPG, PNG বা WebP ফাইল দাও।')
 const path=crypto.randomUUID()
 $('dialogNote').textContent='আপলোড হচ্ছে…'
 await data(bucket.upload(path,file,{upsert:false,contentType:type,cacheControl:'0'}))
 const result=await db.from('identity_documents').insert({title,path,category}).select().single()
 if(result.error){
  const check=await db.from('identity_documents').select('*').eq('path',path).maybeSingle()
  if(check.error)throw Error('আপলোড নিশ্চিত হয়নি। আবার দেওয়ার আগে রিফ্রেশ করো।')
  if(!check.data){await data(bucket.remove([path]));throw result.error}
  docs.unshift(check.data)
 }else docs.unshift(result.data)
 filter='all';modal.close();go('files');tell('Private ফাইল সেভ হয়েছে।')
}
function shareView(){
 const links=active()
 return group('<p>লিংক যাঁর হাতে থাকবে তিনি মেয়াদ শেষ হওয়া পর্যন্ত ফাইলটি খুলতে পারবেন। লিংক বাতিল করলেও আগে নেওয়া কপি থেকে যাবে।</p>'+btn('newShare','Create a link','plus','primary'))+
 '<h2 class="section">Active links · '+links.length+'</h2>'+
 (links.map(l=>group('<h3>'+esc(docs.find(d=>d.id===l.document_id)?.title||'File')+'</h3><small>Expires '+esc(new Date(l.expires_at).toLocaleString())+'</small>'+btn('revoke:'+l.id,'Revoke link','','danger'))).join('')||'<p>এখন কোনো সক্রিয় লিংক নেই।</p>')
}
function shareForm(id){
 if(!docs.length){go('files');return uploadForm()}
 pop('Temporary link','<label>File<select id="selected">'+docs.map(d=>'<option value="'+d.id+'" '+(id===d.id?'selected':'')+'>'+esc(d.title)+'</option>').join('')+'</select></label>'+
 '<label>Expires in<select id="duration"><option value="5">5 minutes</option><option value="60">1 hour</option><option value="1440">24 hours</option></select></label><p>লিংকটি যে কেউ খুলতে পারবে। বিশ্বস্ত ব্যক্তিকেই দিও। Access থেকে লিংক বাতিল করা যাবে।</p>'+btn('issue','Create link','link','primary'))
}
const hex=arr=>Array.from(arr,x=>x.toString(16).padStart(2,'0')).join('')
async function issueLink(){
 const token=hex(crypto.getRandomValues(new Uint8Array(32)))
 const token_hash=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))))
 const link=await data(db.from('identity_shares').insert({document_id:$('selected').value,expires_at:new Date(Date.now()+60000*Number($('duration').value)).toISOString(),token_hash}).select('id,document_id,expires_at').single())
 shares.push(link);go('shares')
 pop('Share file','<p>লিংকটি শুধু এখন দেখা যাবে।</p>'+input('address','Expires '+esc(new Date(link.expires_at).toLocaleString()),homeURL+'#share='+token,'text','readonly')+btn('copy','Copy link','link','primary')+(navigator.share?btn('native','Share…','share'):''))
}
async function act(a,id){
 if(a==='reload')return location.reload()
 if(a==='google')return data(db.auth.signInWithOAuth({provider:'google',options:{redirectTo,queryParams:{prompt:'select_account'}}}))
 if(a==='reset'){
  if(!$('email').reportValidity())return
  await data(db.auth.resetPasswordForEmail($('email').value.trim(),{redirectTo}))
  $('authMsg').textContent='অ্যাকাউন্ট থাকলে ইমেইলে লিংক আসবে। সবশেষ লিংকটি খোলো।';return
 }
 if(a==='logout'||a==='logoutAll'){
  if(a==='logoutAll'&&!confirm('সব ডিভাইস থেকে সাইন আউট করবে?'))return
  await data(db.auth.signOut({scope:a==='logout'?'local':'global'}));recovering=false;login();return
 }
 if(!user)return
 if(a==='password'){
  const password=$('newPass').value
  if(password.length<12||password!==$('repeat').value)throw Error('দুটি পাসওয়ার্ড একই হতে হবে এবং অন্তত ১২ অক্ষরের হতে হবে।')
  await data(db.auth.updateUser({password}));recovering=false
  await enter((await data(db.auth.getSession())).session);tell('পাসওয়ার্ড বদলেছে।');return
 }
 if(!settings)return
 if(a==='files')filter='all'
 if(a==='certs'||a==='portfolio'){filter='portfolio';return go('files')}
 if(Object.hasOwn(names,a))return go(a)
 if(a==='removePic'){photoDraft='';$('face').innerHTML=avatar({display_name:settings.name});$('portrait').value='';$('showPhoto').checked=false;return}
 if(a==='saveProfile'){
  if(!$('name').value.trim())throw Error('নিজের নাম দাও।')
  if(!$('mail').reportValidity())return
  const next={...settings,...choices(),photo:photoDraft}
  for(const k of ['name','tag','bio','phone','mail'])next[k]=$(k).value.trim()
  if(next.phone&&!/^[+()\d .-]{4,32}$/.test(next.phone))throw Error('ফোন নম্বর চেক করো।')
  return save(next)
 }
 if(a==='savePrivacy')return save({...settings,...choices()})
 if(['add','drop','up','saveLinks'].includes(a)){
  readLinks()
  if(a==='add')linksDraft.push({url:'',visible:false})
  if(a==='drop')linksDraft.splice(+id,1)
  if(a==='up')linksDraft.splice(+id-1,0,linksDraft.splice(+id,1)[0])
  if(a==='saveLinks'){
   const links=linksDraft.filter(l=>l.url)
   for(const l of links){if(!https(l.url))throw Error('প্রতিটি লিংক https:// দিয়ে শুরু করো।');l.url=https(l.url)}
   return save({...settings,links})
  }
  return drawLinks()
 }
 if(a==='filter'){filter=id;return go('files')}
 if(a==='upload')return uploadForm()
 if(a==='send')return upload()
 if(a==='share'||a==='newShare')return shareForm(id)
 if(a==='issue')return issueLink()
 if(a==='native')return navigator.share({url:$('address').value})
 if(a==='revoke'){
  if(!confirm('লিংকটি এখনই বাতিল করবে?'))return
  await data(db.from('identity_shares').delete().eq('id',id).select('id').single())
  shares=shares.filter(l=>l.id!==id);go('shares');tell('লিংক বাতিল হয়েছে।');return
 }
 const d=docs.find(d=>d.id===id)
 if(d){
  if(a==='open')return preview(await data(bucket.download(d.path)),d.title)
  if(a==='rename')return pop('Rename file',input('newTitle','Title',d.title,'text','maxlength="120"')+btn('changeTitle:'+d.id,'Save','','primary'))
  if(a==='publish'||a==='changeTitle'){
   let patch
   if(a==='publish'){
    if(!confirm(d.published?'পাবলিক প্রোফাইল থেকে সরাবে? শেয়ার লিংক আলাদাভাবে বাতিল করো।':'সবাই ফাইলটি দেখতে ও ডাউনলোড করতে পারবে। কোনো ব্যক্তিগত তথ্য নেই নিশ্চিত হয়ে প্রকাশ করো।'))return
    patch={published:!d.published}
   }else{patch={title:$('newTitle').value.trim()};if(!patch.title)throw Error('একটি নাম দাও।')}
   Object.assign(d,await data(db.from('identity_documents').update(patch).eq('id',id).select().single()))
   modal.close();fileList();tell('সেভ হয়েছে।');return
  }
  if(a==='delete'){
   if(!confirm('“'+d.title+'” ও এর সব শেয়ার লিংক স্থায়ীভাবে মুছে ফেলবে?'))return
   await data(bucket.remove([d.path]))
   await data(db.from('identity_documents').delete().eq('id',id).select('id').single())
   docs=docs.filter(item=>item.id!==id);shares=shares.filter(l=>l.document_id!==id);fileList();tell('ফাইল মুছে ফেলা হয়েছে।');return
  }
 }
 return cardActions(a,publicData)
}
async function init(){
 if(!window.supabase){
  try{window.supabase=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm')}catch{}
 }
 if(!window.supabase){app.innerHTML=group('<p>লগইন লাইব্রেরি লোড হয়নি। ইন্টারনেট চেক করো।</p>'+btn('reload','Reload'));return}
 db=window.supabase.createClient(API,KEY,{auth:{flowType:'implicit',detectSessionInUrl:true,persistSession:true,autoRefreshToken:true}})
 bucket=db.storage.from('identity-vault')
 db.auth.onAuthStateChange((event,session)=>{
  if(event==='PASSWORD_RECOVERY')recovering=true
  if(event==='SIGNED_OUT'){recovering=false;login()}
  if(event==='SIGNED_IN'&&user&&user.id!==session.user.id)login()
 })
 const session=(await data(db.auth.getSession())).session
 history.replaceState({},'',location.pathname)
 await enter(session)
}
bindActions(async(a,id)=>{
 if(busy)return
 busy=true
 try{await act(a,id)}finally{busy=false}
})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
init().catch(e=>login(e.message))
