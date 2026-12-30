Object.assign(pages,{
async feed(){
 const l=data(await full().limit(20));
 app.innerHTML=`<div class="reel">${l.map(x=>`<section>${x.photos[0]?`<img loading="lazy" src="${esc(x.photos[0])}" alt="">`:''}
 <div class="rail"><a href="#seller/${x.seller}">${av(x.profiles.name)}</a><button data-a="like" data-id="${x.id}">♥<small>${x.likes[0].count}</small></button><a href="#item/${x.id}">💬<small>${x.comments[0].count}</small></a><button data-a="share" data-id="${x.id}">↗<small>Share</small></button></div>
 <div class="cap"><b>@${esc(x.profiles.name)}</b><h3>${esc(x.title)}</h3>${label(x)}<a class="btn" href="#item/${x.id}">View</a></div></section>`).join('')||'<section><div class="cap"><h3>No posts yet</h3><a class="btn" href="#post">Post first</a></div></section>'}</div>`;
 const reel=app.firstChild;reel.scrollTop=feedTop;reel.onscroll=()=>feedTop=reel.scrollTop;
 act({like,share});
}
});
let feedTop=0;
