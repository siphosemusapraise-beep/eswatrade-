Object.assign(pages,{
async listings(kind=''){
 let q=live();if(kind)q=q.eq('kind',kind);
 const l=data(await q.order('created',{ascending:false}).limit(60));
 app.innerHTML=`<div class="banner"><small>ESWATRADE SHOP</small><h2>Buy local.<br>Sell local.</h2><a href="#post">Start selling</a></div>
 <div class="chips">${['','Item','Event','Advert','Job','Service','Update'].map(k=>`<a class="${k===kind?'on':''}" href="#listings/${k}">${k?k+'s':'All'}</a>`).join('')}</div>${grid(l)}`;
},
async cart(){
 const ids=cart.get(),l=ids.length?data(await live().in('id',ids)):[];
 app.innerHTML='<h2>Your cart</h2>'+(l.map(x=>`<div class="box"><a href="#item/${x.id}"><b>${esc(x.title)}</b></a><br>${label(x)}<a class="btn green" href="#chat/${x.seller}/${x.id}">Order by chat</a><button class="plain" data-a="drop" data-id="${x.id}">Remove</button></div>`).join('')||'<p>Your cart is empty.</p>')+(l.length?`<div class="box">Total <span class="price">${money(l.reduce((t,x)=>t+ +x.price,0))}</span><br><small>Pay each seller directly after you see the item.</small></div>`:'');
 act({drop:id=>cart.set(cart.get().filter(x=>x!==+id))});
},
async browse(cat='',q=''){
 cat=decodeURIComponent(cat);q=decodeURIComponent(q);
 app.innerHTML=`<form><input name="q" placeholder="Search word" value="${esc(q)}"><select name="cat">${opts(CATS,cat,'All categories')}</select>
 <select name="town">${opts(TOWNS,'','All towns')}</select><select name="condition">${opts(['New','Used','Refurbished'],'','Any condition')}</select>
 <div class="grid"><input name="min" type="number" placeholder="Min E"><input name="max" type="number" placeholder="Max E"></div>
 <select name="sort"><option value="new">Newest</option><option value="low">Lowest price</option></select><button>Show results</button></form><div id="res"></div>`;
 let n=20;
 const run=async f=>{let s=live();
  if(f.q)s=s.ilike('title',`%${f.q}%`);if(f.cat)s=s.eq('category',f.cat);if(f.town)s=s.eq('town',f.town);
  if(f.condition)s=s.eq('condition',f.condition);if(f.min)s=s.gte('price',f.min);if(f.max)s=s.lte('price',f.max);
  const l=data(await s.order(f.sort==='low'?'price':'created',{ascending:f.sort==='low'}).limit(n));
  res.innerHTML=grid(l)+(l.length===n?'<button id="more">Load more</button>':'');
  if(l.length===n)more.onclick=()=>{n+=20;run(f)};};
 onSubmit(f=>{n=20;return run(f)});await run(form());
},
async item(id){
 const l=data(await db.from('listings').select('*,profiles!seller(name,verified),likes(count)').eq('id',id).single());
 if(!seenPosts.has(l.id)){seenPosts.add(l.id);db.rpc('add_view',{lid:l.id}).then(()=>{})}
 let phone='';
 if(user)phone=(data(await db.from('contacts').select('phone').eq('id',l.seller).maybeSingle())?.phone||'').replace(/\D/g,'');
 if(phone.length===8)phone='268'+phone;
 app.innerHTML=`${l.photos.map(p=>`<img class="full" loading="lazy" src="${esc(p)}" alt="">`).join('')}
 <h2>${esc(l.title)}</h2><div>${label(l)}${l.negotiable?' (negotiable)':''}</div>
 <p>${esc(l.description)}</p><p>${esc(l.condition)}, ${esc(l.town)}. Posted ${new Date(l.created).toLocaleDateString()}</p>
 <p><a href="#seller/${l.seller}">${esc(l.profiles.name)}</a> ${l.profiles.verified?'✅ Verified':''}</p>
 <div class="row"><button class="plain" data-a="like" data-id="${l.id}">♥ ${l.likes[0].count}</button><button class="plain" data-a="share" data-id="${l.id}">Share</button></div><p class="warn">Never pay before you see the item. Be careful of anyone who asks for a deposit first.</p>
 ${l.status!=='active'||new Date(l.expires)<new Date()?`<p class="warn">${l.status==='sold'?'Sold':'This listing has ended'}</p>`:phone?`<a class="btn green" href="https://wa.me/${phone}?text=${encodeURIComponent('Hi, is "'+l.title+'" on EswaTrade still available?')}">WhatsApp seller</a><a class="btn" href="tel:+${phone}">Call</a>`:'<a class="btn" href="#me">Log in to contact the seller</a>'}
 <a class="btn" href="#chat/${l.seller}/${l.id}">Chat with seller</a><button id="add">Add to cart</button><button class="plain" id="save">Save</button><button class="plain" id="rep">Report listing</button><h3>Comments</h3><div id="cm"></div><form><input name="body" maxlength="500" required placeholder="Write a comment"><button>Comment</button></form>`;
 act({like,share});
 const loadC=async()=>{const c=data(await db.from('comments').select('*,profiles!author(name)').eq('listing',l.id).order('id'));
  cm.innerHTML=c.map(x=>`<div class="box"><b>${esc(x.profiles.name)}</b><br>${esc(x.body)}</div>`).join('')||'<p>No comments yet.</p>'};
 onSubmit(async(f,el)=>{if(!user){location.hash='me';return}data(await db.from('comments').insert({listing:l.id,body:f.body}));el.reset();await loadC()});
 await loadC();
 add.onclick=()=>{cart.add(l.id);add.textContent="Added to cart ✓"};
 save.onclick=async()=>{if(!user)return location.hash='me';const r=await db.from('favourites').upsert({listing:l.id,user_id:user.id},{ignoreDuplicates:true});alert(r.error?.message||'Saved')};
 rep.onclick=async()=>{if(!user)return location.hash='me';const why=prompt('Why are you reporting this?');if(!why)return;const r=await db.from('reports').insert({listing:l.id,reason:why,reporter:user.id});alert(r.error?.message||'Report sent')};
}
});
