(() => {
  "use strict";
  const root = document.body.dataset.root || "./";
  const raw = window.PORTFOLIO_DATA || {};
  const photos = (Array.isArray(raw.photos) ? raw.photos : []).filter(p => p && (p.src || p.id)).map((p, i) => ({
    ...p,id:String(p.id ?? i),category:p.category || "Photographs",title:p.title || "Untitled",alt:p.alt || p.title || "Photograph",type:"photo",src:p.src || "assets/gallery/"+p.id+".webp"
  }));
  const films = (Array.isArray(raw.films) ? raw.films : []).filter(f => f && (f.src || f.id)).map((f,i)=>({
    ...f,id:String(f.id ?? i),title:f.title || "Motion study",category:f.category || "Motion",type:"film",src:f.src || "assets/films/"+f.id+".mp4",poster:f.poster || "assets/films/"+f.id+".webp"
  }));
  const $ = id => document.getElementById(id);
  const el = (tag, cls, value) => {
    const node = document.createElement(tag);
    if(cls) node.className = cls;
    if(value !== undefined && value !== null) node.textContent = value;
    return node;
  };
  const assetPath = value => {
    if (!value) return "";
    value = String(value);
    if (/^(https?:|data:|blob:)/i.test(value)) return value;
    return root + value.replace(/^(\.\/|\/)+/, "");
  };
  const img = (item, loading="lazy", fallbackAlt) => {
    const node = document.createElement("img");
    node.alt = fallbackAlt ?? item.alt ?? item.title ?? "";
    node.loading = loading;
    node.decoding = "async";
    if(item.width && item.height) {
      node.width=Number(item.width); node.height=Number(item.height);
    }
    node.src=assetPath(item.src);
    return node;
  };
  const button = (cls,label) => {
    const node=el("button",cls);node.type="button";
    if(label) node.setAttribute("aria-label",label);
    return node;
  };
  const print = (node,value)=>{if(node) node.textContent=value;};
  const dataHero = typeof raw.hero==="object" && raw.hero ? raw.hero : {id:raw.hero};
  const heroPhoto = photos.find(p => p.id === String(dataHero.id)) || photos.find(p => p.hero) || photos.find(p=>p.featured) || photos[0];
  const hero = { ...(heroPhoto || {}),...Object.fromEntries(Object.entries(dataHero).filter(([,v])=>v !== undefined && v !== null)) };
  if(!hero.src && hero.id) hero.src="assets/gallery/"+hero.id+".webp";
  if($("hero-media") && hero.src){
    const node=img(hero,"eager","");
    node.fetchPriority="high";
    if(hero.position) node.style.objectPosition=hero.position;
    $("hero-media").append(node);
    print($("hero-credit"),hero.title ? "Photograph / "+hero.title : "Original photography");
  }
  const photoCard = (item, kind) => {
    const feature=kind==="featured";
    const card=button(feature?"feature-card":"photo-card","Open "+item.title+" — "+item.alt+" ("+item.category+")");
    const wrap=el("span","image-wrap");
    if(!feature && item.width && item.height) {
      const r=Number(item.width)/Number(item.height);
      if(Number.isFinite(r)&&r>0) wrap.style.setProperty("--photo-ratio", String(r));
    }
    // Actual photo proportions are maintained in the archive. Feature crops are editorially framed.
    wrap.append(img(item,"lazy"));
    card.append(wrap);
    const caption=el("span",feature?"feature-caption":"photo-caption");
    const details=el("span");
    if(feature) {
      details.append(el("span","feature-meta",item.category));
      details.append(el("strong","",item.title));
      caption.append(details,el("span","feature-open","↗"));
    } else {
      details.append(el("strong","",item.title),el("span","photo-meta",item.category));
      caption.append(details,el("span","photo-open","↗"));
    }
    card.append(caption);
    card.addEventListener("click",()=>openLightbox(item, feature?featuredPhotos:currentPhotos,card));
    return card;
  };
  const featureHost=$("featured-grid");
  const featuredPhotos=photos.filter(p=>p.featured && (photos.length<4 || p.id!==String(hero.id)));
  if(featuredPhotos.length<3) {
    for(const p of photos) {
      if(featuredPhotos.length>=3) break;
      if(p.id!==String(hero.id)&&!featuredPhotos.some(f=>f.id===p.id)) featuredPhotos.push(p);
    }
  }
  if(featuredPhotos.length===0 && photos.length) featuredPhotos.push(photos[0]);
  if(featuredPhotos.length<3 && heroPhoto && !featuredPhotos.some(p=>p.id===heroPhoto.id)) featuredPhotos.push(heroPhoto);
  featuredPhotos.splice(3);
  if(featureHost){
    featuredPhotos.forEach(p=>featureHost.append(photoCard(p,"featured")));
    if(!featuredPhotos.length) featureHost.closest(".section").hidden=true;
    else if(featuredPhotos.length<3) featureHost.style.gridTemplateRows="minmax(16rem,40vw)";
  }
  const filmCard=(film)=>{
    const card=button("film-card","Play "+film.title+(film.description?" — "+film.description:"")+" (silent video)");
    const wrap=el("span","image-wrap");
    if(film.poster) wrap.append(img({...film,src:film.poster,alt:film.title},"lazy"));
    const play=el("span","play-badge");
    const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox","0 0 20 20");svg.setAttribute("aria-hidden","true");
    const path=document.createElementNS("http://www.w3.org/2000/svg","path");
    path.setAttribute("d","M5 2.5 17 10 5 17.5Z");path.setAttribute("fill","currentColor");svg.append(path);play.append(svg);wrap.append(play);
    const details=el("span","film-caption");
    const box=el("span");
    box.append(el("strong","",film.title));
    if(film.description) box.append(el("small","",film.description));
    const duration=Number(film.duration)>0 ? Math.round(Number(film.duration))+"s":"Film";
    details.append(box,el("span","film-label",duration));
    card.append(wrap,details);
    card.addEventListener("click",()=>openLightbox(film,films,card));
    return card;
  };
  if($("film-grid")) {
    films.forEach(f=> $("film-grid").append(filmCard(f)));
    if(!films.length && document.body.dataset.service!=="documentary") {
      $("film-grid").closest(".section").hidden=true;
      document.querySelectorAll('a[href="#motion"]').forEach(a=>a.hidden=true);
    }
  }
  let currentPhotos=photos.slice(), currentFilter="All", shown=12;
  const gallery=$("gallery-grid"),filterHost=$("filters"),more=$("more-photos");
  let serviceFilter=document.body.dataset.service;
  if(serviceFilter) {
    const allowed={
      portraits:/portrait|people/i,
      "real-estate":/real estate|architecture|places|spaces/i,
      documentary:/documentary|places|architecture|action|details/i
    }[serviceFilter];
    currentPhotos=allowed? photos.filter(p=>allowed.test(p.category)) : photos.slice();
  }
  const filterList=["All",...Array.from(new Set(photos.map(p=>p.category)))];
  const query = new URLSearchParams(location.search).get("filter");
  if(query && filterList.includes(query)) currentFilter=query;
  const updateGallery=()=>{
    if(!gallery) return;
    const filtered=serviceFilter?currentPhotos:photos.filter(p=>currentFilter==="All"||p.category===currentFilter);
    if(!serviceFilter) currentPhotos=filtered;
    // The lightbox sees all records within the selected category, even when paginated.
    gallery.replaceChildren();
    const displayed=filtered.slice(0, shown);
    displayed.forEach(p=>gallery.append(photoCard(p,"archive")));
    print($("results-count"),filtered.length===1?"1 photograph":filtered.length+" photographs");
    if(more) more.hidden=shown>=filtered.length;
    if(!filtered.length) {
      if(serviceFilter) {
        const note=el("p","section-description","A dedicated project gallery is not shown here yet. You can browse the selected portfolio or get in touch about your project.");
        gallery.append(note);
      } else gallery.append(el("p","section-description","There are no photographs in this collection yet."));
    }
    if(filterHost) {
      [...filterHost.querySelectorAll(".filter")].forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.category===currentFilter)));
    }
  };
  if(filterHost) filterList.forEach(category=>{
    const b=button("filter");
    b.dataset.category=category;
    b.textContent=category;
    b.setAttribute("aria-pressed",String(category===currentFilter));
    b.addEventListener("click",()=>{currentFilter=category;shown=12;updateGallery()});
    filterHost.append(b);
  });
  if(more) more.addEventListener("click",()=>{const earlier=shown;shown+=12;updateGallery();if(more.hidden&&gallery){const newlyDisplayed=gallery.querySelectorAll(".photo-card")[earlier];if(newlyDisplayed) newlyDisplayed.focus();}});
  if(serviceFilter) shown=18;
  updateGallery();

  // About/profile uses the verified professional headshot only. Work and
  // behind-the-scenes images never act as an automatic personal photo fallback.
  if($("about-visual") && $("about-visual").dataset.headshot === "true") {
    const profile={src:"assets/profile/headshot.webp",alt:"Portrait of Dominic Martinez",width:256,height:256};
    $("about-visual").append(img(profile,"lazy"));
    $("about-visual").append(el("span","about-photo-note","Dominic Martinez / Profile"));
  }

  const dialog=$("lightbox"),media=$("lightbox-media"),prev=$("lightbox-prev"),next=$("lightbox-next"),close=$("lightbox-close");
  let sequence=[],position=0,returnFocus=null;
  function cleanMedia() {
    if(!media) return;
    media.querySelectorAll("video").forEach(video=>{video.pause();video.removeAttribute("src");video.load();});
    media.replaceChildren();
  }
  function renderLightbox(){
    if(!dialog||!sequence[position]) return;
    const item=sequence[position];cleanMedia();
    if(item.type==="film") {
      const video=el("video");
      video.controls=true;video.playsInline=true;video.muted=true;video.preload="metadata";
      video.setAttribute("playsinline","");
      video.setAttribute("muted","");
      video.src=assetPath(item.src);
      if(item.poster) video.poster=assetPath(item.poster);
      video.setAttribute("aria-label",item.title+" — silent video");
      media.append(video);
      // A user activated a Play button. Muted playback is deliberate and can be paused.
      const attempt=video.play();if(attempt && attempt.catch) attempt.catch(()=>{});
    } else {
      const image=img(item,"eager");media.append(image);
    }
    print($("lightbox-title"),item.title);
    print($("lightbox-detail"),[item.category,item.description,item.type==="film"?"Silent video excerpt":null].filter(Boolean).join(" · "));
    print($("lightbox-index"),(position+1)+" / "+sequence.length);
    if(prev) prev.disabled=sequence.length<2;
    if(next) next.disabled=sequence.length<2;
  }
  function openLightbox(item,items,trigger){
    if(!dialog) return;
    sequence=Array.isArray(items)&&items.length?items.slice():[item];
    position=sequence.findIndex(x=>x.id===item.id&&x.type===item.type);
    if(position<0){sequence=[item];position=0}
    returnFocus=trigger;
    document.dispatchEvent(new Event("portfolio:lightbox-open"));
    renderLightbox();
    if(!dialog.open) dialog.showModal();
    document.body.classList.add("dialog-open");
    if(close) close.focus();
  }
  function step(delta){if(sequence.length>1){position=(position+delta+sequence.length)%sequence.length;renderLightbox();}}
  if(dialog) {
    close && close.addEventListener("click",()=>dialog.close());
    prev && prev.addEventListener("click",()=>step(-1));
    next && next.addEventListener("click",()=>step(1));
    dialog.addEventListener("click",event=>{
      if(event.target===dialog) dialog.close();
    });
    dialog.addEventListener("keydown",event=>{
      if(event.target && event.target.tagName==="VIDEO") return;
      if(event.key==="ArrowLeft"){event.preventDefault();step(-1)}
      if(event.key==="ArrowRight"){event.preventDefault();step(1)}
    });
    dialog.addEventListener("close",()=>{
      cleanMedia();document.body.classList.remove("dialog-open");
      document.dispatchEvent(new Event("portfolio:lightbox-close"));
      if(returnFocus && document.contains(returnFocus)) returnFocus.focus();
    });
  }

  // Mixed-media timeline. The curator controls the order in PORTFOLIO_DATA.feed.
  // Everything remains in the lightbox collection, including entries beyond the visible batch.
  function setupFeed(){
    const host=$("portfolio-feed"), filtersHost=$("feed-filters"), moreFeed=$("feed-more");
    if(!host) return;
    const all=[...photos,...films], key=item=>item.type+":"+item.id;
    const byKey=new Map(all.map(item=>[key(item),item])), mixed=[], seen=new Set();
    const add=item=>{if(item&&!seen.has(key(item))){mixed.push(item);seen.add(key(item))}};
    if(Array.isArray(raw.feed)) raw.feed.forEach(record=>{
      if(record&&typeof record==="object"){
        const type=String(record.type||"").toLowerCase();
        const alias=type==="video"||type==="motion"?"film":type==="image"||type==="still"?"photo":type;
        const id=String(record.id??record.mediaId??"");
        add(byKey.get(alias+":"+id)||all.find(item=>item.id===id));
      } else if(record!==undefined&&record!==null) {
        const s=String(record);
        add(byKey.get(s)||all.find(item=>item.id===s));
      }
    });
    // If no curator sequence is supplied, interleave films amongst strong stills.
    if(!mixed.length){
      const stills=[...photos.filter(p=>p.featured),...photos.filter(p=>!p.featured)];
      let stillIndex=0, filmIndex=0;
      while(stillIndex<stills.length||filmIndex<films.length){
        if(stillIndex<stills.length)add(stills[stillIndex++]);
        if(filmIndex<films.length)add(films[filmIndex++]);
        if(stillIndex<stills.length)add(stills[stillIndex++]);
      }
    }
    // Keep all remaining curated pieces accessible even when only the highlights have a specified order.
    all.forEach(add);

    print($("profile-photos"),photos.length);print($("profile-films"),films.length);
    const modes=[...document.querySelectorAll("[data-feed-layout]")];
    const queryParams=new URLSearchParams(location.search);
    let layout="feed", filter="all", visible=12, items=mixed.slice(), queued=false;
    const pausedByUser=new Set(), pausedInternally=new WeakSet(), startingAutomatically=new WeakSet(), exhaustedAutoplay=new WeakSet();
    const reduce=window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : {matches:false};
    const autoplayAvailable="IntersectionObserver" in window;
    let videos=[],observer=null,manualPinned=null,modalOpen=false;
    const icon = name=>{
      const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
      svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("aria-hidden","true");
      const paths={
        expand:"M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6",
        pause:"M9 5v14m6-14v14",
        play:"m8 5 12 7-12 7V5Z",
        film:"M4 5h16v14H4zM4 9h16m-16 6h16M8 5v4m8-4v4M8 15v4m8-4v4",
        photo:"M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4m-5-7h.01",
        mute:"M4 9v6h4l4 4V5L8 9H4Zm12 1 5 5m0-5-5 5"
      };
      const path=document.createElementNS("http://www.w3.org/2000/svg","path");
      path.setAttribute("d",paths[name]);svg.append(path);return svg;
    };
    const updateAutoLabel=()=>{
      print($("autoplay-state"),layout==="grid"?"Open a film to play":reduce.matches?"Reduced motion · tap to play":!autoplayAvailable?"Tap to play motion":"Silent motion plays as you scroll");
    };
    updateAutoLabel();
    const mediaRatio=item=>{
      const r=Number(item.width)/Number(item.height);
      return Number.isFinite(r)&&r>0?r:item.type==="film"?16/9:4/5;
    };
    const stop=video=>{
      if(video&&!video.paused){pausedInternally.add(video);video.pause();}
    };
    const pauseAll=except=>videos.forEach(v=>{if(v!==except)stop(v)});
    const start=(video,automatic)=>{
      if(!video||!video.paused||(!video.isConnected))return;
      if(automatic){
        if(reduce.matches||!autoplayAvailable||pausedByUser.has(video.dataset.key)||exhaustedAutoplay.has(video))return;
        startingAutomatically.add(video);
      } else {
        pausedByUser.delete(video.dataset.key);
        exhaustedAutoplay.delete(video);
        startingAutomatically.delete(video);
        manualPinned=video;
      }
      pauseAll(video);
      video.defaultMuted=true;video.muted=true;
      let attempt;
      try{attempt=video.play();}catch(_){
        if(automatic)exhaustedAutoplay.add(video);
        startingAutomatically.delete(video);return;
      }
      if(attempt&&attempt.catch)attempt.catch(()=>{
        if(automatic)exhaustedAutoplay.add(video);
        startingAutomatically.delete(video);
        if(manualPinned===video)manualPinned=null;
      });
    };
    const visibility=video=>{
      const r=video.getBoundingClientRect(), sticky=document.querySelector(".masthead");
      const top=sticky ? Math.max(0,sticky.getBoundingClientRect().bottom) : 0;
      const bottom=window.innerHeight||document.documentElement.clientHeight;
      const visibleHeight=Math.max(0,Math.min(r.bottom,bottom)-Math.max(r.top,top));
      const ratio=visibleHeight/Math.max(1,r.height);
      const distance=Math.abs((r.top+r.bottom)/2-(top+bottom)/2)/Math.max(1,bottom-top);
      return {ratio,score:ratio-(distance*.12)};
    };
    const assess=()=>{
      queued=false;
      if(layout!=="feed"||modalOpen||document.hidden){pauseAll();return;}
      if(manualPinned){
        if(!manualPinned.isConnected||visibility(manualPinned).ratio<.12||manualPinned.paused) {
          stop(manualPinned);manualPinned=null;
        } else {pauseAll(manualPinned);return;}
      }
      if(reduce.matches||!autoplayAvailable){pauseAll();return;}
      let best=null,bestScore=-Infinity;
      videos.forEach(video=>{
        const metric=visibility(video);
        if(metric.ratio>=.50&&metric.score>bestScore){best=video;bestScore=metric.score}
      });
      // A deliberate pause is respected; do not substitute a less visible film.
      if(!best||pausedByUser.has(best.dataset.key)||exhaustedAutoplay.has(best)){pauseAll();return;}
      pauseAll(best);
      if(best.paused)start(best,true);
    };
    const schedule=()=>{if(!queued){queued=true;requestAnimationFrame(assess)}};
    function enableVideo(video,control){
      const keyValue=video.dataset.key;
      const update=()=>{
        control.replaceChildren(icon(video.paused?"play":"pause"),el("span","",video.paused?"Play":"Pause"));
        control.setAttribute("aria-label",(video.paused?"Play ":"Pause ")+video.dataset.title);
        control.setAttribute("aria-pressed",String(!video.paused));
      };
      update();
      control.addEventListener("click",()=>{
        if(video.paused){start(video,false);}
        else{pausedByUser.add(keyValue);if(manualPinned===video)manualPinned=null;video.pause();}
      });
      video.addEventListener("play",()=>{
        if(startingAutomatically.has(video))startingAutomatically.delete(video);
        else{pausedByUser.delete(keyValue);manualPinned=video;}
        pauseAll(video);update();
      });
      video.addEventListener("pause",()=>{
        if(pausedInternally.has(video))pausedInternally.delete(video);
        else {
          pausedByUser.add(keyValue);
          if(manualPinned===video)manualPinned=null;
        }
        startingAutomatically.delete(video);update();
      });
      video.addEventListener("volumechange",()=>{if(!video.muted)video.muted=true;});
      video.addEventListener("error",()=>{
        exhaustedAutoplay.add(video);update();
      });
      videos.push(video);
      if(observer)observer.observe(video);
    }
    const galleryButton=(item,grid=false)=>{
      const film=item.type==="film";
      const card=button(grid?"feed-grid-card":"feed-media","View "+item.title+" — "+(film?(item.description||"Silent film"):(item.alt||"Photograph")));
      card.append(img(film?{...item,src:item.poster,alt:item.title}:item, "lazy"));
      if(!grid){
        card.style.setProperty("--media-ratio",String(mediaRatio(item)));
      } else {
        if(film){const badge=el("span","grid-indicator");badge.append(icon("film"));card.append(badge);}
        card.append(el("span","grid-label",item.title));
      }
      card.addEventListener("click",()=>openLightbox(item,items,card));
      return card;
    };
    const createPost=(item,index)=>{
      if(layout==="grid")return galleryButton(item,true);
      const film=item.type==="film", post=el("article","feed-post");
      post.dataset.mediaType=item.type;
      post.dataset.mediaId=item.id;
      const top=el("header","feed-post-top"),author=el("div","feed-post-author");
      const avatar=el("span","feed-avatar","dm.");avatar.setAttribute("aria-hidden","true");
      const byline=el("span","feed-byline");
      byline.append(el("strong","","itwasdom"),el("small","",item.category));
      author.append(avatar,byline);
      const duration=film&&Number(item.duration)>0?" · "+Math.round(Number(item.duration))+"s":"";
      top.append(author,el("span","feed-type",(film?"Moving image":"Still frame")+duration));
      post.append(top);
      const actions=el("div","feed-actions");
      if(film){
        const mediaWrap=el("div","feed-media");
        mediaWrap.style.setProperty("--media-ratio",String(mediaRatio(item)));
        const video=el("video","inline-video");
        video.preload="none";
        video.controls=true;video.loop=true;video.playsInline=true;
        video.defaultMuted=true;video.muted=true;
        video.setAttribute("muted","");video.setAttribute("playsinline","");
        video.setAttribute("aria-label",item.title+" — silent video, use playback controls");
        video.dataset.key=key(item);video.dataset.title=item.title;
        if(item.poster)video.poster=assetPath(item.poster);
        video.src=assetPath(item.src);
        const badge=el("span","feed-video-overlay");badge.append(icon("mute"),el("span","","Silent loop"));
        mediaWrap.append(video,badge);post.append(mediaWrap);
        const control=button("feed-action");
        actions.append(control);
        enableVideo(video,control);
      } else {
        const imageButton=galleryButton(item,false);
        // Prioritize the first post, not every photograph in the collection.
        if(index===0){const first=imageButton.querySelector("img");first.loading="eager";first.fetchPriority="high";}
        post.append(imageButton);
        actions.append(el("span","feed-action-count","Photography"));
      }
      const expand=button("feed-action","Open "+item.title+" in full screen");
      expand.append(icon("expand"),el("span","","View full"));
      expand.addEventListener("click",()=>openLightbox(item,items,expand));actions.append(expand);
      const caption=el("div","feed-caption");
      caption.append(el("h3","feed-caption-title",item.title));
      const description=item.description||(!film?item.alt:"");
      // Keep useful source-based captions without inventing dates, likes or client credits.
      if(description&&description!==item.title)caption.append(el("p","feed-caption-desc",description));
      caption.append(el("p","feed-caption-tag",item.category));
      post.append(actions,caption);
      return post;
    };
    const categoryFilters=Array.from(new Set(photos.map(p=>p.category))).filter(c=>c.toLowerCase()!=="motion");
    const filterOptions=[{id:"all",label:"All work"},{id:"photo",label:"Photos"},{id:"film",label:"Motion"},...categoryFilters.map(c=>({id:"category:"+c,label:c}))];
    if(queryParams.get("filter")){
      const q=queryParams.get("filter");
      const option=filterOptions.find(f=>f.id===q||f.label.toLowerCase()===q.toLowerCase());
      if(option)filter=option.id;
    }
    if(location.hash==="#motion")filter="film";
    const filterItems=()=>mixed.filter(item=>filter==="all"||filter===item.type||(filter.startsWith("category:")&&filter.slice(9)===item.category));
    function resetPlayer(){
      pauseAll();manualPinned=null;
      if(observer)observer.disconnect();observer=null;
      videos=[];
    }
    function appendBatch(from=0){
      const added=items.slice(from,visible);
      const fragment=document.createDocumentFragment();
      added.forEach((item,i)=>fragment.append(createPost(item,from+i)));
      host.append(fragment);
      if(moreFeed)moreFeed.hidden=visible>=items.length;
      print($("feed-count"),items.length===1?"1 selected work":items.length+" selected works");
      schedule();
    }
    function render(){
      resetPlayer();
      items=filterItems();
      host.replaceChildren();
      host.dataset.layout=layout;
      updateAutoLabel();
      if(layout==="feed"&&autoplayAvailable){
        observer=new IntersectionObserver(schedule,{threshold:[0,.15,.35,.5,.65,.8,1]});
      }
      visible=layout==="grid"?24:12;
      if(filtersHost)[...filtersHost.querySelectorAll("button")].forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.filter===filter)));
      modes.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.feedLayout===layout)));
      appendBatch();
      if(!items.length)host.append(el("p","feed-empty","No work in this selection yet."));
    }
    function selectFilter(nextFilter,scroll){
      if(!filterOptions.some(option=>option.id===nextFilter))return;
      filter=nextFilter;
      // A film filter in a grid remains an intentional user-selected grid view.
      render();
      if(scroll) $("work")?.scrollIntoView({block:"start"});
    }
    filterOptions.forEach(option=>{
      const b=button("feed-filter",option.label);
      b.dataset.filter=option.id;b.textContent=option.label;
      b.addEventListener("click",()=>selectFilter(option.id,false));filtersHost?.append(b);
    });
    modes.forEach(b=>b.addEventListener("click",()=>{
      const mode=b.dataset.feedLayout;
      if(mode!==layout){layout=mode;render();}
    }));
    if(moreFeed)moreFeed.addEventListener("click",()=>{
      const earlier=visible;visible+=layout==="grid"?24:12;appendBatch(earlier);
      if(moreFeed.hidden){
        const item=host.children[earlier];
        const focus=item&&(item.matches("button")?item:item.querySelector("button"));
        focus?.focus();
      }
    });
    document.querySelectorAll("[data-feed-nav]").forEach(a=>a.addEventListener("click",event=>{
      event.preventDefault();
      const f=a.dataset.feedNav;
      selectFilter(f,true);
      if(f==="film")history.replaceState(null,"","#motion");
      else history.replaceState(null,"","#work");
    }));
    window.addEventListener("hashchange",()=>{
      if(location.hash==="#motion")selectFilter("film",true);
      else if(location.hash==="#work"&&filter!=="all")selectFilter("all",true);
    });
    window.addEventListener("scroll",schedule,{passive:true});
    window.addEventListener("resize",schedule,{passive:true});
    document.addEventListener("visibilitychange",()=>{if(document.hidden)pauseAll();else schedule();});
    document.addEventListener("portfolio:lightbox-open",()=>{modalOpen=true;pauseAll()});
    document.addEventListener("portfolio:lightbox-close",()=>{modalOpen=false;schedule()});
    if(reduce.addEventListener)reduce.addEventListener("change",()=>{updateAutoLabel();if(reduce.matches&&!manualPinned)pauseAll();schedule()});
    render();
    if(location.hash==="#motion")requestAnimationFrame(()=>$("work")?.scrollIntoView({block:"start"}));
  }
  setupFeed();

  document.querySelectorAll("[data-year]").forEach(n=>n.textContent=String(new Date().getFullYear()));
})();
