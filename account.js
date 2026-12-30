Object.assign(pages,{
async seller(id){
 const p=data(await db.from('profiles').select('*').eq('id',id).single());
 const l=data(await db.from('listings').select('*').eq('seller',id).neq('status','removed').order('created',{ascending:false}));
 const on=x=>x.status==='active'&&new Date(x.expires)>new Date();
 app.innerHTML=`<h2>${esc(p.name)} ${p.verified?'✅ Verified':''}</h2><p>${esc(p.town)}. Member since ${new Date(p.joined).toLocaleDateString('en',{month:'long',year:'numeric'})}</p>
 <h3>Active</h3>${grid(l.filter(on))}<h3>Sold</h3>${grid(l.filter(x=>x.status==='sold'))}<h3>Past</h3>${grid(l.filter(x=>x.status==='active'&&!on(x)))}`;
},
async post(id){
 if(!user)return pages.me();
 const l=id?data(await db.from('listings').select('*').eq('id',id).single()):{};
 app.innerHTML=`<h2>${id?'Edit post':'New post'}</h2><form><select name="kind">${opts(['Item','Event','Advert','Job','Service','Update'],l.kind)}</select>
 <label>Event date (events only)<input name="event_date" type="date" value="${l.event_date??''}"></label><input name="title" maxlength="80" required placeholder="Title" value="${esc(l.title)}">
 <select name="category">${opts(CATS,l.category)}</select><textarea name="description" maxlength="2000" rows="4" placeholder="Description">${esc(l.description)}</textarea>
 <input name="price" type="number" min="0" placeholder="Price in E (empty = Free)" value="${l.price??''}">
 <label><input type="checkbox" name="neg" ${l.negotiable?'checked':''}> Negotiable</label>
 <select name="condition">${opts(['New','Used','Refurbished'],l.condition)}</select><select name="town">${opts(TOWNS,l.town||me.town)}</select>
 <label>Photos (up to 5)<input type="file" accept="image/*" multiple></label><button>${id?'Save changes':'Publish'}</button></form>`;
 onSubmit(async(f,el)=>{
  const files=[...el.querySelector('[type=file]').files];
  if(files.length>5)throw Error('Choose up to 5 photos');
  let photos=l.photos||[];
  if(files.length){photos=[];for(const file of files){
   const path=`${user.id}/${crypto.randomUUID()}.jpg`;
   data(await db.storage.from('photos').upload(path,await shrink(file),{contentType:'image/jpeg'}));
   photos.push(db.storage.from('photos').getPublicUrl(path).data.publicUrl);}}
  const row={kind:f.kind,event_date:f.event_date||null,title:f.title,category:f.category,description:f.description,price:f.price||0,negotiable:!!f.neg,condition:f.condition,town:f.town,photos};
  data(await(id?db.from('listings').update(row).eq('id',id):db.from('listings').insert(row)));
  location.hash='me';
 });
},
async saved(){
 if(!user)return pages.me();
 const l=data(await db.from('favourites').select('listings(*)').eq('user_id',user.id)).map(x=>x.listings).filter(Boolean);
 app.innerHTML='<h2>Saved</h2>'+grid(l);
},
async me(){
 if(!user){
  app.innerHTML=`<div class="hero"><img src="logo.jpg" alt="Online Market EswaTrade"></div><h2>Log in or sign up</h2><form><input name="email" type="email" required placeholder="Email"><input name="password" type="password" minlength="8" required placeholder="Password (8+ characters)">
  <button value="in">Log in</button><button type="button" class="plain" id="forgot">Forgot password</button><p>New here? Fill these in too:</p><input name="name" placeholder="Your name"><input name="phone" type="tel" placeholder="+268 7xxx xxxx"><select name="town">${opts(TOWNS)}</select><button value="up" class="plain">Sign up</button></form>`;
  app.querySelector('form').onsubmit=async e=>{e.preventDefault();const f=form(),cred={email:f.email,password:f.password};
   const up=e.submitter.value==='up';
   if(up&&(!f.name||!f.phone))return alert('Add your name and phone number');
   const r=up?await db.auth.signUp({...cred,options:{data:{name:f.name,phone:f.phone,town:f.town},emailRedirectTo:location.origin}}):await db.auth.signInWithPassword(cred);
   if(r.error)alert(r.error.message);else if(!r.data.session)alert('Check your email to confirm, then log in');};
  forgot.onclick=async()=>{const email=form().email;if(!email)return alert('Type your email first');
   const r=await db.auth.resetPasswordForEmail(email,{redirectTo:location.origin});alert(r.error?.message||'Check your email for the reset link')};
  return;
 }
 const l=data(await db.from('listings').select('*,likes(count),comments(count)').eq('seller',user.id).order('created',{ascending:false}));
 const sum=f=>l.reduce((t,x)=>t+f(x),0);
 app.innerHTML=`<a class="btn plain" href="#saved">Saved items</a><h2>${esc(me.name)}’s dashboard</h2><div class="stats"><div><b>${sum(x=>x.views)}</b>Views</div><div><b>${sum(x=>x.likes[0].count)}</b>Likes</div><div><b>${sum(x=>x.comments[0].count)}</b>Comments</div><div><b>${l.length}</b>Posts</div></div><a class="btn" href="#post">New post</a><h3>My posts</h3>${me.role==='admin'?'<a class="btn" href="#admin">Admin panel</a>':''}
 ${l.map(x=>`<div class="box"><a href="#item/${x.id}">${esc(x.title)}</a><br>${x.status==='active'&&new Date(x.expires)<new Date()?'expired':x.status}, ${x.views} views, ${x.likes[0].count} likes, ${x.comments[0].count} comments
 <a class="btn plain" href="#post/${x.id}">Edit</a><button class="plain" data-a="sold" data-id="${x.id}">Mark sold</button>
 <button class="plain" data-a="renew" data-id="${x.id}">Renew 30 days</button><button class="red" data-a="del" data-id="${x.id}">Delete</button></div>`).join('')||'<p>No listings yet. Tap + Sell.</p>'}<button class="plain" id="out">Log out</button>`;
 out.onclick=()=>db.auth.signOut();
 act({sold:id=>db.from('listings').update({status:'sold'}).eq('id',id),
  renew:id=>db.from('listings').update({status:'active',expires:new Date().toISOString()}).eq('id',id),
  del:id=>confirm('Delete this listing?')&&db.from('listings').delete().eq('id',id)});
}
});
