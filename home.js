Object.assign(pages,{
async home(){
 const l=data(await full().limit(15));
 app.innerHTML=`<div class="box composer">${av(me?.name)}<a href="#post">${me?'What’s on your mind, '+esc(me.name.split(' ')[0])+'?':'Share something with Eswatini…'}</a></div>
 <div class="stories">${[['Item','🛍️'],['Event','🎉'],['Advert','📣'],['Job','💼'],['Service','🛠️'],['Update','✨']].map(([k,i])=>`<a href="#listings/${k}"><b>${i}</b>${k}s</a>`).join('')}</div>
 ${l.map(post).join('')||'<div class="hero"><img src="logo.jpg" alt="Online Market"></div><p>No posts yet. Be the first.</p>'}<p><a href="#safety">Safety tips</a></p>`;
 act({like,share});
},
safety(){app.innerHTML='<h2>Safety tips</h2><ul><li>Meet in a busy public place.</li><li>See the item before you pay.</li><li>Do not send a deposit to strangers.</li><li>Never share a PIN or code.</li></ul>'}
});
