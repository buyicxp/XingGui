/* Shared offline renderer. All geometry is projected from world coordinates. */
function StarTree(canvas,audio,read){
 const c=canvas.getContext('2d',{alpha:false}), PI=Math.PI,T=2*PI,
 {cos,sin,pow,sqrt,abs,min,max,floor}=Math, clamp=(v,a=0,b=1)=>max(a,min(b,v)), smooth=x=>(x=clamp(x),x*x*(3-2*x))
 let seed=611,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const colors=[
 ['160,198,255','93,153,255','102,84,238','#deebff','#fff1bd'],
 ['255,179,217','236,111,195','134,63,226','#ffe5f6','#fff1b5'],
 ['150,255,225','34,210,200','53,92,219','#ddfff5','#fff2bf'],
 ['255,219,158','255,159,73','171,61,77','#ffefd1','#fffbe2']]
 const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
 const stars=many(460,i=>[rand(),rand(),rand(),rand()*T])
 const snow=many(135,i=>[rand(),rand(),rand(),rand()*T])
 const dust=many(2350,i=>[rand(),rand()*T,rand(),rand()**3,rand()*T])
 const orbits=many(850,i=>[rand()*T,.54+rand()*.7,rand(),rand()*T])
 let w,h,d,bg,palette,cacheKey='',chars=[],turns,font,glyphs=new Map(),stage=0,phase=0,zoom=1,drag=null,vel=0,base=0,prev=0,t=0,frame=0,cover=new Image(),imgURL='',onFinish=()=>{},viewPaused=false,short=false
 const color=(k,a)=>'rgba('+palette[k]+','+clamp(a)+')'
 function glow(ctx,x,y,r,col,alpha=1){
   if(r<=0||alpha<=0)return
   let g=ctx.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,'rgba('+col+','+clamp(alpha)+')')
   g.addColorStop(.25,'rgba('+col+','+clamp(alpha*.45)+')')
   g.addColorStop(1,'rgba('+col+',0)')
   ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)
 }
 function glint(x,y,r,alpha,col='236,246,255'){
   if(r<=0)return
   glow(c,x,y,r*1.3,col,alpha*.56)
   c.fillStyle='rgba('+col+','+clamp(alpha)+')'
   c.beginPath();c.moveTo(x-r,y);c.lineTo(x-r*.1,y-r*.085);c.lineTo(x,y-r*1.35);c.lineTo(x+r*.1,y-r*.085);c.lineTo(x+r,y);c.lineTo(x+r*.1,y+r*.085);c.lineTo(x,y+r*1.35);c.lineTo(x-r*.1,y+r*.085);c.fill()
 }
 function background(opt){
   bg=document.createElement('canvas');bg.width=canvas.width;bg.height=canvas.height
   let b=bg.getContext('2d');b.scale(d,d);b.fillStyle='#030615';b.fillRect(0,0,w,h)
   glow(b,w*.5,h*.54,max(w,h)*.69,palette[1],.25)
   glow(b,w*.52,h*.62,h*.49,palette[2],.16)
   glow(b,w*.51,h*.89,h*.39,palette[1],.19)
   if(opt.aurora){
     b.globalCompositeOperation='lighter'
     for(let j=0;j<3;j++){
       for(let i=-100;i<w+100;i+=1){
         let f=i/w,q=4*f+j*.8,edge=.25+abs(f-.48)*1.35
         let yy=h*(.11+.085*j+.109*sin(q*2.4+.2)+.047*sin(q*4.9+1.4)+.023*cos(q*7.7+1.2)+.004*cos(q*32))
         let l=h*(.26+.07*cos(q*8)+.08*sin(q*4.3))
         let a=(.055+.034*sin(q*16)+.055*pow(.5+.5*sin(q*40+sin(q*9)*4),2)+.023*rand())*edge*(j===1?1.45:.95)
         let g=b.createLinearGradient(i,yy-l,i,yy+12)
         g.addColorStop(0,color(2,0));g.addColorStop(.36,color(2,a*.48));g.addColorStop(.81,color(1,a));g.addColorStop(.91,color(0,a*1.15));g.addColorStop(.99,color(1,a*.07));g.addColorStop(1,color(1,0))
         b.fillStyle=g;b.beginPath();b.moveTo(i,yy+12);b.lineTo(i+2.4,yy+12);b.lineTo(i+2.4+(i-w*.5)*.12,yy-l);b.lineTo(i+(i-w*.5)*.12,yy-l);b.fill()
       }
     }
   }
   b.globalCompositeOperation='source-over'
   for(let [x,y,s,p] of stars){
      b.fillStyle=color(0,.16+.58*s);b.beginPath();b.arc(x*w,y*h,.26+s*.7,0,T);b.fill()
      if(s>.91)glow(b,x*w,y*h,6,palette[0],.21)
   }
 }
 // The whole score stays in the project. The view slides up the helix,
 // increasing spacing until the shortest full suffix can fill the cone.
 let track=[],tail=0,capacity=0,windowStart=0,totalWidth=0
 const inner=.066, radius=v=>inner+(1-inner)*v
 const fullTurns=7.65, minTurns=6.95
 const core=.235,pad=.023
 let minimum=0
 function layout(opt,R,H){
   glyphs.clear()
   chars=[];track=[];capacity=tail=0
   let count=0,widest=0
   const clipEnd=opt.stop>0?opt.stop:Infinity
   const widths=new Map()
   c.save()
   c.font='500 56px '+(opt.font==='serif'?'"STSong","SimSun",serif':'"Microsoft YaHei","PingFang SC",sans-serif')
   for(let line=0;line<opt.rows.length;line++){
     const row=opt.rows[line],text=row.text.trim()
     if(!text||row.t>=clipEnd)continue
     const start=count,first=chars.length
     for(const ch of text){
       if(!widths.has(ch))widths.set(ch,clamp(c.measureText(ch).width/56,.33,1.8))
       const advance=widths.get(ch)
       if(ch.trim())chars.push({ch,line,pos:count+advance*.5})
       count+=advance
     }
     widest=max(widest,count-start)
     track.push({line,t:row.t,start,first,width:count-start})
     count+=1.06
   }
   c.restore()
   if(!track.length)return
   count-=1.06;totalWidth=count
   turns=fullTurns
   const desired=min(.058*H,.136*R)*opt.size
   const arc=n=>Math.hypot(H,R*(1-inner),T*n*R*(1+inner)*.5)
   const length=arc(turns)
   minimum=max(widest,arc(minTurns)/(desired*1.52))
   tail=track.length-1
   while(tail>0&&count-track[tail].start<minimum)tail--
   // Lines at the same timestamp are a single cue (e.g. bilingual lyrics).
   while(tail>0&&track[tail-1].t===track[tail].t)tail--
   capacity=min(count,max(length/(desired*1.14),count-track[tail].start))
   short=count<minimum*.93&&tail===0
   font=min(desired,length*.90/capacity)
   if(short){
     // For very short pieces, space the real lines down the cone. Never
     // duplicate them or remove one of the few remaining lines.
     let parts=[]
     for(let i=0;i<track.length;i++){
       const row=track[i],end=track[i+1]?.first??chars.length
       let pieces=Math.ceil(row.width/11)
       for(let j=0;j<pieces;j++){
         let a=row.first+floor((end-row.first)*j/pieces)
         let b=row.first+floor((end-row.first)*(j+1)/pieces)
         if(b>a)parts.push([a,b])
       }
     }
     turns=6.5
     parts.forEach(([a,b],k)=>{
       const center=parts.length===1?.17:.14+.77*k/(parts.length-1)
       const r=radius(center),span=chars[b-1].pos-chars[a].pos+1
       const half=min(1.33/(T*turns),.37/parts.length,span*font*.55/(T*turns*R*r))
       const middle=(chars[a].pos+chars[b-1].pos)/2
       for(let j=a;j<b;j++){
         const ch=chars[j]
         ch.v=center+2*half*(ch.pos-middle)/span
         ch.adjust=T*turns*center
         ch.phase=1.85*sin(k*2.4)
         ch.shrink=min(1,half*T*turns*2*r*R/(span*font))
       }
     })
   }
 }
 function timeline(now){
   // Pure audio-time sampling makes pause, backwards seek and offline HTML
   // follow the same motion. The last transition stops on a whole lyric.
   let lo=0,hi=track.length
   while(lo<hi){
     const m=(lo+hi)>>1
     if(track[m].t<=now)lo=m+1
     else hi=m
   }
   let i=lo-1
   const active=track[i]?.line??-1
   while(i>0&&track[i-1].t===track[i].t)i--
   if(i<=0)return {active,offset:0,blend:1}
   let prev=i-1
   while(prev>0&&track[prev-1].t===track[prev].t)prev--
   const next=track[lo]?.t??Infinity
   const blend=smooth((now-track[i].t)/min(.32,(next-track[i].t)*.32))
   const cue={active,blend,previous:track[prev].t}
   if(i>tail)return {...cue,offset:track[tail].start}
   const rise=min(3.4,(next-track[i].t)*.89)
   // Ease at the ends only, keeping the main part of the lift steady.
   const f=clamp((now-track[i].t)/rise),ease=.16
   const s=(f<ease?f*f/(2*ease):f>1-ease?1-ease-(1-f)**2/(2*ease):f-ease*.5)/(1-ease)
   return {...cue,offset:track[prev].start+(track[i].start-track[prev].start)*s}
 }
 function project(offset){
   // Invert the cone's integrated circumference for even letter spacing.
   // Leave a little space above the tip for departing letters to dissolve.
   const exit=1.06
   const available=totalWidth-offset
   const span=min(capacity,available)
   if(!short)turns=minTurns+(fullTurns-minTurns)*smooth((span-minimum)/max(.26*capacity,capacity-minimum))
   const entering=smooth((available-span)/2.4)
   let a=0,b=chars.length
   while(a<b){
     const m=(a+b)>>1
     if(chars[m].pos<offset-exit)a=m+1
     else b=m
   }
   windowStart=a
   const tipRate=(1+core)/(2*core)
   for(;a<chars.length;a++){
     let ch=chars[a],u=ch.pos-offset
     if(u>span)break
     if(short){ch.fade=1;continue}
     // Narrower letters at the tip keep the first words together.
     // Continue along the tangent as a glyph dissolves above the tip.
     let v=u>=0?(sqrt(core*core+(1-core*core)*u/span)-core)/(1-core):u*tipRate/(span+exit)
     ch.v=pad+v*(1-pad*2)
     ch.shrink=min(1,.49+max(0,v)*1.77)
     ch.fade=smooth((u+exit)/(exit+.4))*(1-entering*(1-smooth((span-u)/2.4)))
   }
   return a
 }
 function sprite(ch,lit,opt){
   let key=ch+lit
   if(glyphs.has(key))return glyphs.get(key)
   let s=document.createElement('canvas')
   s.width=s.height=112
   let g=s.getContext('2d')
   g.textAlign='center';g.textBaseline='middle'
   g.font=(lit?650:500)+' 56px '+(opt.font==='serif'?'"STSong","SimSun",serif':'"Microsoft YaHei","PingFang SC",sans-serif')
   g.fillStyle=lit?palette[4]:opt.theme===0?'#f4f8ff':palette[3];g.shadowColor=lit?'#ffce77':color(0,.98);g.shadowBlur=lit?17:13
   g.fillText(ch,56,59);g.shadowBlur=0;g.fillText(ch,56,59)
   if(glyphs.size>1900)glyphs.clear()
   glyphs.set(key,s);return s
 }
 function star(x,y,r){
   c.save();c.translate(x,y)
   let light=.85+.12*sin(t*2.9)
   glow(c,0,0,4.2*r,palette[1],.58);glow(c,0,0,r*2.5,'255,221,157',.62)
   c.save();c.scale(1,.04);glow(c,0,0,5.1*r,'255,240,201',.82);c.restore()
   for(let i=0;i<10;i++){
     const point=k=>{let a=k*PI/5-PI/2,z=r*(k%2?.45:1);c.lineTo(z*cos(a),z*sin(a))}
     c.beginPath();c.moveTo(0,0);point(i);point(i+1);c.closePath()
     c.fillStyle=i%2?'#fffdf0':'#ffda84';c.shadowColor='#ffd889';c.shadowBlur=8;c.fill();c.shadowBlur=0
   }
   glint(0,0,r*.63,light,'255,255,255')
   for(let i=0;i<40;i++){
     let a=i*2.4+t*.12,s=r*(.62+i%9*.15)
     c.fillStyle='rgba(255,244,206,'+(.45+.43*sin(t*2+i))+')';c.fillRect(cos(a)*s,sin(a)*s,1.5,1.5)
   }
   c.restore()
 }
 function gift(progress,R,opt){
   const open=smooth((progress-.04)/.26),exit=smooth((progress-.31)/.19)
   let unit=min(R*.47,105),az=-.32+.12*sin(t*.9),el=.32
   c.save();c.translate(w/2,h*.49+5*sin(t*1.65));c.scale(unit,unit)
   glow(c,0,0,3.1,palette[1],.4)
   function pt(x,y,z){let u=x*cos(az)+z*sin(az),v=z*cos(az)-x*sin(az),k=7/(7-v*cos(el)+y*sin(el));return [u*k,(y*cos(el)+v*sin(el))*k]}
   function quad(a,b,e,f,col){
      c.fillStyle=col;c.beginPath();for(let p of [a,b,e,f])c.lineTo(...pt(...p));c.closePath();c.fill()
      c.strokeStyle='rgba(255,255,255,.16)';c.lineWidth=.008;c.stroke()
   }
   function box(size,top,bottom,lid){
     let n=size,m=-n
     let grad=c.createLinearGradient(-1,top,1,bottom);grad.addColorStop(0,color(0,.98));grad.addColorStop(.36,'#4e5798');grad.addColorStop(1,'#252953')
     quad([n,top,n],[n,top,m],[n,bottom,m],[n,bottom,n],'#202858')
     quad([m,top,n],[n,top,n],[n,bottom,n],[m,bottom,n],grad)
     quad([m,top,n],[n,top,n],[n,top,m],[m,top,m],lid?'#7787ce':'#171939')
     quad([-.115,top,n],[.115,top,n],[.115,bottom,n],[-.115,bottom,n],'#f4debb')
     quad([n,top,.115],[n,top,-.115],[n,bottom,-.115],[n,bottom,.115],'#bf9870')
     if(lid){
       quad([-.115,top,n],[.115,top,n],[.115,top,m],[-.115,top,m],'#fff3d5')
       quad([m,top,.115],[n,top,.115],[n,top,-.115],[m,top,-.115],'#ffedcd')
       c.save();c.translate(...pt(0,top,0));c.lineWidth=.13
       for(let side of [-1,1]){
          c.beginPath();c.moveTo(0,0);c.bezierCurveTo(.7*side,-.82,.98*side,.14,0,0);c.strokeStyle='#fce8c5';c.stroke()
       }
       c.restore()
     }
   }
   c.globalAlpha=1-exit;box(.9,-.47,.95,false)
   c.globalAlpha=(1-open*.94)*(1-exit);c.save();c.translate(0,-open*1.25);c.rotate(open*-.38)
   box(.95,-.8,-.42,true);c.restore()
   c.globalAlpha=1-exit;glow(c,0,-.46,2,'255,233,201',open)
   c.globalAlpha=smooth((progress-.18)/.18)*(1-smooth((progress-.48)/.17))
   let sz=smooth((progress-.18)/.28)*1.68
   if(sz>0){
     c.translate(0,-.65+.36*sz);c.rotate((1-sz/1.68)*-.24)
     c.fillStyle='#fff8ea';c.fillRect(-sz/2,-sz/2,sz,sz)
     if(cover.naturalWidth)c.drawImage(cover,-sz*.47,-sz*.47,sz*.94,sz*.94)
     else{c.fillStyle='#25284e';c.fillRect(-sz*.47,-sz*.47,sz*.94,sz*.94);c.font='.24px "Microsoft YaHei"';c.textAlign='center';c.fillStyle='#ffefc7';c.fillText(opt.to||'圣诞快乐',0,.08,sz*.85)}
   }
   c.restore()
   if(progress>.22)for(let [v,a,s,k,p] of dust.slice(0,760)){
      let b=clamp((progress-.22-v*.29)*2.3)
      c.fillStyle=color(0,sin(PI*b)*(.4+s*.55));c.fillRect(w*.5+cos(a)*R*b*(.35+k),h*.47+sin(a)*R*b*1.3-s*b*R,1+k*2,1+k*2)
   }
 }
 function draw(ms){
   requestAnimationFrame(draw)
   if(document.hidden||viewPaused||ms-prev<31)return
   let dt=min(.06,(ms-prev)/1000);prev=ms;t+=dt
   const opt=read();if(!opt)return
   const W=canvas.clientWidth,H=canvas.clientHeight,D=min(devicePixelRatio||1,1.65)
   if(W<1||H<1)return
   let bk=[W,H,D,opt.theme,opt.aurora].join(',')
   if(bk!==base){
     base=bk;w=W;h=H;d=D;canvas.width=w*d;canvas.height=h*d;palette=colors[opt.theme]||colors[0];background(opt)
   }
   c.setTransform(d,0,0,d,0,0);c.drawImage(bg,0,0,w,h)
   const height=min(h*.65,w*1.30)*zoom,R=min(height*.535,w*.429*zoom),top=h*.435-height*.5,mid=w*.5
   const hash=[opt.rev,base,opt.size,opt.font,zoom,opt.stop].join('/')
   if(hash!==cacheKey){layout(opt,R,height);cacheKey=hash}
   if(imgURL!==opt.photo){imgURL=opt.photo;cover=new Image();if(imgURL)cover.src=imgURL}
   let intro=stage===1?(t-phase)/6.8:stage===2?0:1
   if(stage===1&&intro>=1){stage=0;onFinish()}
   for(let i=0;i<stars.length;i+=9){
     let [x,y,r,a]=stars[i];glint(x*w,y*h,1.4+r*3.8,.47+.45*cos(a+t*1.7))
   }
   if(opt.snow)for(let [x,y,r,p] of snow){
     const px=x*w+sin(p+t*.43)*16,py=((y+t*(.012+.044*r))%1)*h
     if(r>.91)glow(c,px,py,6,palette[0],.43)
     c.fillStyle=color(0,.15+.69*r);c.beginPath();c.arc(px,py,.38+r*r*1.55,0,T);c.fill()
   }
   if(intro<.99)gift(intro,R,opt)
   if(intro<.48)return
   let grow=smooth((intro-.48)/.52)
   if(drag===null){
     vel*=.92;phaseAngle+=dt*vel;spin+=dt*opt.speed*.47
   }
   if(!track.length)return
   const now=audio.currentTime+.04
   let {active,offset,previous,blend}=timeline(now)
   const windowEnd=project(offset)
   c.save();c.translate(mid,top);c.globalAlpha=grow
   const floorY=height+R*.28
   c.save();c.translate(0,floorY);c.scale(1,.096)
   glow(c,0,0,R*1.9,palette[1],.51);glow(c,0,0,R*.69,palette[0],.35)
   c.restore()
   for(let [a,r,s,p] of orbits){
     let q=a+t*.053*r
     let y=floorY+sin(q)*r*R*.094
     c.fillStyle=color(0,(.4+.31*cos(t*2+p))*s)
     c.fillRect(cos(q)*r*R*.94,y,1.7*s+.25,s+.47)
   }
   for(let i=1;i<=3;i++){
     c.beginPath();c.ellipse(0,floorY,R*(.48+i*.22),R*(.026+i*.028),-.009*i,0,T)
     c.strokeStyle=color(0,.16-i*.027);c.lineWidth=.8;c.stroke()
   }
   // Keep the source in singing order. Successive letters occupy points
   // farther left and lower down. Rotation and lifting both move up-right.
   const theta=v=>phaseAngle+spin-T*turns*v
   // The front arc rises to the right even at its ends (lean > 2*depth).
   const lean=.28,depth=.115
   const tilt=v=>.55+.45*smooth(v/.42)
   const elevation=(v,x,z)=>height*v+tilt(v)*(depth*z*abs(z)/(R*radius(v))-lean*x)
   // Follow the same spiral just below the letters, fading behind the cone.
   if(opt.density>0){
     for(let face=0;face<2;face++){
       c.beginPath()
       let join=false
       for(let i=0;i<=600;i++){
         const v=i/600,q=theta(v),cz=cos(q)
         if(1-v>grow||(cz>0)!==!!face){join=false;continue}
         const r=R*radius(v),x=r*sin(q)
         const y=elevation(v,x,r*cz)+font*.74*min(1,.49+v*1.77)
         if(join)c.lineTo(x,y)
         else c.moveTo(x,y)
         join=true
       }
       c.lineWidth=clamp(height/600,.65,1.5)
       c.strokeStyle=color(0,(face?.32:.11)*opt.density);c.stroke()
     }
   }
   for(let i=0;i<dust.length*opt.density;i++){
     let [v,a,s,k,p]=dust[i]
     if(1-v>grow+.1)continue
     let band=i%3!==0,q=band?theta(v)+.105*sin(p):a+spin,rad=R*radius(v)*(band?1+.14*(s-.5):.6+.45*s)
     let x=sin(q)*rad,z=cos(q)*rad,y=elevation(v,x,z)+sin(p+t*.6)*(band?height*.037:height*.014)
     x+=cos(p+t*.37)*k*R*.074
     let bright=(.58+.4*sin(p+t*2.1))*(band?.95:.61)*(.64+.36*cos(q)),size=(.44+k*1.4)*clamp(height/370,.68,1.55)*(short?1.38:1.08)
     if(i%23===0)glint(x,y,2.1+k*4,bright)
     else if(k>.65&&band){glow(c,x,y,size*2.6,palette[0],bright*.74);c.fillStyle='rgba(250,253,255,'+bright+')';c.fillRect(x,y,size*.78,size*.78)}
     else{c.fillStyle=color(0,bright);c.fillRect(x,y,size,size);if(k>.78)glow(c,x,y,size*3,palette[1],bright*.63)}
   }
   // Draw the back first. The gold is just a lighting change on these
   // very same glyphs, so the current line cannot escape the cone.
   for(let pass=0;pass<2;pass++){
     for(let index=windowStart;index<windowEnd;index++){
       const ch=chars[index],{v,line}=ch,r=radius(v)*R
       if(1-v>grow+.08)continue
       let q=theta(v),edge=1
       if(short){
         const p=spin+phaseAngle-initialAngle-ch.phase
         const travel=Math.atan2(sin(p),cos(p))/PI
         q=-T*turns*v+ch.adjust+.53*travel
         edge=smooth((1-abs(travel))/.13)
       }
       const sx=sin(q),cz=cos(q),front=cz>=0
       if(front!==!!pass)continue
       const x=sx*r,z=cz*r,y=elevation(v,x,z)
       const stamp=opt.rows[line].t
       const lit=opt.highlight&&active>=0?(stamp===opt.rows[active].t?blend:stamp===previous?1-blend:0):0
       const fs=font*(.92+.12*v)*ch.shrink*(.6+.4*ch.fade)
       const opacity=edge*ch.fade*smooth((grow+v-.94)*12)*
         (front?.24+.76*sqrt(cz):.05+.074*abs(cz)+.085*lit)
       if(opacity<.01)continue
       // Orient the baseline along the 3D tangent, including the taper.
       const dr=-R*(1-inner)/(T*turns)
       const dx=z+dr*sx
       const dy=-height/(T*turns)+tilt(v)*(depth*abs(cz)*(dr*cz-2*x)-lean*dx)
       const slope=clamp(Math.atan2(dy,max(.26*r,abs(dx))),-.82,1.14)
       c.save();c.translate(x,y);c.rotate(slope);c.scale(.32+.68*abs(cz),1)
       if(lit>0){
         c.globalAlpha=opacity*lit
         glow(c,0,0,fs*1.65,'255,195,90',.25)
         c.drawImage(sprite(ch.ch,true,opt),-fs,-fs,2*fs,2*fs)
       }
       if(lit<1){
         c.globalAlpha=opacity*(1-lit)
         c.drawImage(sprite(ch.ch,false,opt),-fs,-fs,2*fs,2*fs)
       }
       c.restore()
     }
   }
   c.globalAlpha=clamp((grow-.82)*6);star(0,-height*.067,height*.051)
   c.restore()
   if(intro>=1){
     let line=opt.highlight&&active>=0&&audio.currentTime>0?opt.rows[active].text:''
     let wish=opt.wish?[opt.to,opt.wish].filter(Boolean).join(' · '):''
     c.textAlign='center';c.shadowColor=color(0,.8);c.shadowBlur=9
     if(line){
       c.font='500 '+clamp(h*.026,14,23)+'px "Microsoft YaHei",sans-serif'
       c.fillStyle=palette[4];c.fillText(line,w*.5,h*(wish?.918:.942),w*.92)
     }
     if(wish){
       c.font='500 '+clamp(h*.021,12,20)+'px "Microsoft YaHei",sans-serif'
       c.fillStyle=line?palette[3]:palette[4];c.fillText(wish,w*.5,h*.971,w*.9)
     }
     c.shadowBlur=0
   }
   frame++
 }
 const initialAngle=-4.9
 let phaseAngle=initialAngle,spin=0
 canvas.addEventListener('pointerdown',e=>{drag=e.clientX;vel=0;canvas.setPointerCapture(e.pointerId)})
 canvas.addEventListener('pointermove',e=>{if(drag!==null){let dx=e.clientX-drag;phaseAngle+=dx*.008;vel=clamp(dx*.08,-1.9,1.9);drag=e.clientX}})
 canvas.addEventListener('lostpointercapture',()=>drag=null)
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom-Math.sign(e.deltaY)*.045,.64,1.36)},{passive:false})
 requestAnimationFrame(draw)
 function settle(){stage=0;viewPaused=false}
 return {settle,reset(){zoom=1;phaseAngle=initialAngle;spin=0;vel=0;settle()},gift(){stage=2},intro(fn){onFinish=fn||(()=>{});stage=1;phase=t},pause(v){viewPaused=v},get mode(){return stage}}
}
