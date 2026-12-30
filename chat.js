Object.assign(pages,{
async inbox(){
 if(!user)return pages.me();
 const m=data(await db.from('messages').select('*,s:profiles!sender(name),r:profiles!recipient(name)').order('id',{ascending:false}).limit(200));
 const seen=new Map();
 for(const x of m){const o=x.sender===user.id?x.recipient:x.sender;if(!seen.has(o))seen.set(o,x)}
 app.innerHTML='<h2>Chats</h2>'+([...seen].map(([o,x])=>{const n=x.sender===user.id?x.r.name:x.s.name;return `<a class="chatrow" href="#chat/${o}">${av(n)}<div><b>${esc(n)}</b><span>${esc(x.body)}</span></div><small>${new Date(x.created).toLocaleDateString()}</small></a>`}).join('')||'<p>No chats yet. Open a post and tap Chat with seller.</p>');
},
async chat(other,lid){
 if(!user)return pages.me();
 if(other===user.id)return location.hash='inbox';
 const p=data(await db.from('profiles').select('name').eq('id',other).single());
 app.innerHTML=`<div class="chathead"><a href="#inbox">←</a>${av(p.name)}<b>${esc(p.name)}</b></div><div id="msgs"></div><form class="send"><input name="body" maxlength="1000" required placeholder="Message" autocomplete="off"><button aria-label="Send">➤</button></form>`;
 const box=document.getElementById('msgs');
 const load=async()=>{const m=data(await db.from('messages').select('*').or(`and(sender.eq.${user.id},recipient.eq.${other}),and(sender.eq.${other},recipient.eq.${user.id})`).order('id',{ascending:false}).limit(100)).reverse();
  box.innerHTML=m.map(x=>`<div class="bubble ${x.sender===user.id?'mine':''}">${esc(x.body)}<small>${new Date(x.created).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</small></div>`).join('')};
 onSubmit(async(f,el)=>{data(await db.from('messages').insert({recipient:other,listing:lid||null,body:f.body}));el.reset();await load()});
 await load();
 const timer=setInterval(()=>box.isConnected?load().catch(()=>{}):clearInterval(timer),8000);
}
});
