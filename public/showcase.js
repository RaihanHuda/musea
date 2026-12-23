// Only the home route owns these listeners and the slide clock.
export function bindShowcase(main,dialog,motion){
  const controller=new AbortController()
  const listen=(el,event,fn)=>el.addEventListener(event,fn,{signal:controller.signal})
  const hero=main.querySelector('.hero')
  const stage=main.querySelector('.tryLayout')
  if(stage)bindWall(stage,listen,motion)
  const stop=bindReel(hero,dialog,listen,motion)
  return ()=>{controller.abort();stop()}
}

function bindReel(hero,dialog,listen,motion){
  const slides=[...hero.querySelectorAll('.scene')]
  const caption=hero.querySelector('.caption')
  if(!caption)return ()=>{}
  const spot=hero.querySelector('.spot')
  const preview=hero.querySelector('.previewLink')
  const tracks=[...hero.querySelectorAll('.reelTracks button')]
  const toggle=hero.querySelector('.reelToggle')
  let active=0,paused=motion.matches,visible=!window.IntersectionObserver
  let clock,pointing=false,focused=false,touch
  const interval=6500
  const updateCredit=()=>{
    const {art,room,title,by,place}=slides[active].dataset
    caption.href=spot.href='#/karya/'+art
    caption.querySelector('strong').textContent=title
    caption.querySelector('span').textContent=by+' · '+place
    spot.querySelector('b').textContent=title
    spot.setAttribute('aria-label','Lihat karya '+title)
    preview.href='#/preview/'+art+'/'+room
    preview.setAttribute('aria-label','Coba di Dinding · '+title+' di '+place)
  }
  updateCredit()
  if(slides.length<2)return ()=>{}

  function sync(){
    const running=!paused&&visible&&!document.hidden&&!dialog.open&&!focused&&!pointing&&!touch
    toggle.setAttribute('aria-label',paused?'Putar tayangan':'Jeda tayangan')
    toggle.classList.toggle('paused',paused)
    hero.classList.toggle('running',running)
    if(running)clock.play()
    else clock.pause()
  }
  function resetClock(){
    if(clock){clock.onfinish=null;clock.cancel()}
    tracks.forEach((b,i)=>i===active?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'))
    // A single animation keeps progress and slide changes in sync, including after a pause.
    clock=tracks[active].querySelector('span').animate(
      [{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:interval,fill:'forwards'})
    clock.onfinish=()=>show(active+1)
    sync()
  }
  function show(next){
    const index=(next+slides.length)%slides.length
    const from=slides[active],to=slides[index],dir=next>active?1:-1
    if(index!==active){
      for(const s of slides)s.getAnimations().forEach(a=>a.cancel())
      from.classList.remove('current')
      to.classList.add('current')
      active=index
      updateCredit()
      if(!motion.matches){
        const timing={duration:920,easing:'cubic-bezier(.65,0,.19,1)'}
        from.animate([{transform:'translateX(0)',opacity:1},{transform:'translateX('+(-dir*23)+'%)',opacity:1}],timing)
        to.animate([{transform:'translateX('+dir*100+'%)'},{transform:'translateX(0)'}],timing)
        for(const el of [caption,spot]){
          el.getAnimations().forEach(a=>a.cancel())
          el.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],
            {duration:420,delay:440,easing:'ease-out',fill:'backwards'})
        }
      }
    }
    resetClock()
  }
  listen(toggle,'click',()=>{paused=!paused;sync()})
  listen(hero.querySelector('.reelBack'),'click',()=>show(active-1))
  listen(hero.querySelector('.reelNext'),'click',()=>show(active+1))
  tracks.forEach((b,i)=>listen(b,'click',()=>show(i)))
  listen(hero,'keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||!['ArrowLeft','ArrowRight'].includes(e.key))return
    e.preventDefault()
    show(active+(e.key==='ArrowLeft'?-1:1))
    if(tracks.includes(e.target))tracks[active].focus({preventScroll:true})
  })
  listen(hero,'touchstart',e=>{
    touch=e.touches.length===1?e.touches[0]:null
    sync()
  })
  listen(hero,'touchend',e=>{
    if(touch){
      const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY
      if(Math.abs(dx)>Math.max(45,1.4*Math.abs(dy)))show(active+(dx<0?1:-1))
    }
    touch=null;sync()
  })
  listen(hero,'touchcancel',()=>{touch=null;sync()})
  for(const el of [spot,hero.querySelector('.heroCredit')]){
    listen(el,'pointerenter',e=>{if(e.pointerType==='mouse'){pointing=true;sync()}})
    listen(el,'pointerleave',()=>{pointing=false;sync()})
    listen(el,'focusin',()=>{focused=true;sync()})
    listen(el,'focusout',()=>{focused=false;sync()})
  }
  listen(document,'visibilitychange',sync)
  listen(motion,'change',()=>{paused=motion.matches;sync()})
  const modalObserver=new MutationObserver(sync)
  modalObserver.observe(dialog,{attributes:true,attributeFilter:['open']})
  const observer=window.IntersectionObserver&&new IntersectionObserver(([entry])=>{
    visible=entry.intersectionRatio>=.16
    sync()
  },{threshold:.16})
  observer?.observe(hero)
  resetClock()
  return ()=>{
    clock.onfinish=null
    clock.cancel()
    observer?.disconnect()
    modalObserver.disconnect()
  }
}

function bindWall(stage,listen,motion){
  const all=s=>[...stage.querySelectorAll(s)]
  const rooms=all('.tryScene'),names=all('.roomBar a'),groups=all('.tryList [role="group"]')
  const toggle=stage.querySelector('.compare')
  const [preview,match]=all('.tryActions a')
  let active=0
  function compare(empty){
    toggle.setAttribute('aria-pressed',String(empty))
    toggle.querySelector('span').textContent=empty?'Tampilkan karya':'Tanpa karya'
    stage.classList.toggle('emptyWall',empty)
  }
  function pick(index){
    const room=rooms[active]
    const choices=[...groups[active].querySelectorAll('.choice')]
    choices.forEach((b,i)=>b.setAttribute('aria-pressed',String(index===i)))
    room.querySelectorAll('.hung').forEach((el,i)=>el.classList.toggle('chosenArt',index===i))
    preview.href='#/preview/'+choices[index].dataset.art+'/'+room.dataset.room
    match.href='#/match/'+room.dataset.room
    compare(false)
  }
  listen(toggle,'click',()=>compare(toggle.getAttribute('aria-pressed')!=='true'))
  for(const group of groups)group.querySelectorAll('.choice').forEach((button,i)=>{
    listen(button,'click',()=>pick(i))
  })
  all('.roomBar button').forEach((b,i)=>listen(b,'click',()=>{
    active=(active+rooms.length+(i?1:-1))%rooms.length
    for(const list of [rooms,names,groups])list.forEach((el,j)=>el.hidden=active!==j)
    pick(0)
    if(!motion.matches)for(const el of [rooms[active],groups[active]]){
      el.getAnimations().forEach(a=>a.cancel())
      el.animate([{opacity:.45,transform:'translateX('+(i?12:-12)+'px)'},{opacity:1,transform:'none'}],
        {duration:450,easing:'ease-out'})
    }
  }))
}
