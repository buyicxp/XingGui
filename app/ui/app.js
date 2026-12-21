'use strict'
const $=id=>document.getElementById(id), all=s=>[...document.querySelectorAll(s)],audio=$('audio')
const paths={
 folder:'M2 7V5a2 2 0 012-2h5l3 3h8a2 2 0 012 2v2M2 7v12a2 2 0 002 2h15a2 2 0 002-2l2-9H6L4 19',
 save:'M5 3h12l4 4v13a1 1 0 01-1 1H4a1 1 0 01-1-1V5a2 2 0 012-2zM8 3v6h8V3M7 21v-8h10v8',
 download:'M12 3v12m-5-5 5 5 5-5M3 15v4a2 2 0 002 2h14a2 2 0 002-2v-4',
 upload:'M12 16V3M6 9l6-6 6 6M3 15v4a2 2 0 002 2h14a2 2 0 002-2v-4',
 gift:'M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8C4 9 3 2 7 2c3 0 5 6 5 6zm0 0c8 1 9-6 5-6-3 0-5 6-5 6z',
 full:'M3 9V4h6m6 0h6v5m0 6v5h-6m-6 0H3v-5',
 rotate:'M3 3v6h6M3 9a9 9 0 118 12 9 9 0 01-7.5-5',
 note:'M9 18V5l12-2v13M9 9l12-2M9 18a3.5 2.8 0 11-7 0 3.5 2.8 0 017 0m12-2a3.5 2.8 0 11-7 0 3.5 2.8 0 017 0',
 palette:'M12 3a9 9 0 000 18c4 0-2-6 4-6h2c6 0 4-12-6-12ZM7 11h.1m3-4h.1m5 0h.1m2.8 4h.1',
 prev:'M5 5v14M19 5L8 12l11 7z',next:'M19 5v14M5 5l11 7-11 7z',play:'M7 4l13 8-13 8z',pause:'M7 5h3v14H7zm7 0h3v14h-3z',
 sound:'M3 9v6h4l5 4V5L7 9H3m13-1a6 6 0 010 8m3-11a10 10 0 010 14',silent:'M3 9v6h4l5 4V5L7 9H3m13 0 6 6m0-6-6 6',
 spark:'M10 4c1 6 2 7 8 8-6 1-7 2-8 9-1-7-2-8-8-9 6-1 7-2 8-8zm9-2v6m-3-3h6M19 17v4m-2-2h4',
 file:'M14 2H5v20h14V7zM14 2v6h5M9 12h6m-6 4h6',paste:'M8 5H4v16h16V5h-4M9 3h6v4H9zM8 12h8m-8 4h6',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 018 0v3M12 14v3',info:'M21 12a9 9 0 11-18 0 9 9 0 0118 0M12 11v5m0-9v.3',plus:'M12 5v14M5 12h14',close:'M6 6l12 12M18 6 6 18',clock:'M21 12a9 9 0 11-18 0 9 9 0 0118 0M12 6v6l4 2'
}
function icon(id){return '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="'+(['play','pause','prev','next'].includes(id)?'currentColor':'none')+'"><path d="'+paths[id]+'"/></svg>'}
all('[data-i]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.i)))
const defaults={theme:0,speed:1,size:1,font:'sans',aurora:true,snow:true,density:1,highlight:true}
let config={...defaults,rows:[],title:'',artist:'',intro:true,photo:'',wish:'',to:'',from:'',start:0,stop:0,rev:0,ratio:'auto'}
const scene=StarTree($('tree'),audio,()=>config)
let media,source='ai',busy=false,demo=true,noticeTimer,current=-1,warning='',idle,changed=false
const coverSVG='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><defs><linearGradient id="g" x2=".3" y2="1"><stop stop-color="#26285e"/><stop offset=".48" stop-color="#677ede"/><stop offset=".76" stop-color="#c7dffb"/><stop offset="1" stop-color="#d6d3ff"/></linearGradient></defs><rect width="160" height="160" fill="url(#g)"/><circle cx="99" cy="53" r="24" fill="#fff4d9"/><path fill="#a4bce8" d="M0 59l14 19 38-53 56 74 30-32 22 17v76H0"/><path fill="#e0eaff" d="M10 84l42-59 32 42-29-21-7 10-6-3z"/><path fill="#536bb2" d="M0 68l80 62 37-36 11 2 32-37v101H0"/><path fill="#232c65" d="M0 92l101 46 59-45v67H0"/><path fill="#101735" d="M0 128l100 25 60-24v31H0"/><path stroke="white" stroke-width="3" d="M22 20h2m107 2h2m-62-9h2m64 46h2M33 91h2m81-1h2"/></svg>'
const cover='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(coverSVG)
const notice=(msg,ms=3800)=>{clearTimeout(noticeTimer);$('toast').hidden=false;$('toast').textContent=msg;noticeTimer=setTimeout(()=>$('toast').hidden=true,ms)}
const token=document.querySelector('[name=studio]').content
const desktop=location.protocol==='http:'&&location.hostname==='127.0.0.1'&&token!=='__TOKEN__'
let connected=desktop,importVersion=0
const restartHint='请双击「星轨歌词.exe」打开完整版，使用 AI 识别和自动对齐。'
function setConnected(ok){
 connected=ok
 $('offline').hidden=ok
 $('offline').textContent=(desktop?'本地服务已断开。':'当前是网页模式。')+'可直接使用 MP3 和带时间的 LRC。'+restartHint
 if(!ok&&desktop)$('offline').textContent+=' 已导入的内容可先保存为工程。'
 $('dropHint').textContent=demo?(ok?'MP3、WAV、FLAC · 最大 120 MB':'MP3 · 最大 120 MB'):$('dropHint').textContent
 if(!busy)setSource(source)
}
const api=async(path,body='')=>{
 if(!desktop)throw Error(restartHint)
 let r,p
 try{
   r=await fetch('/'+path,{method:'POST',headers:{'X-Studio':token},body,signal:path==='ping'?AbortSignal.timeout(6000):undefined})
   if(r.status===403)throw Error('session')
   p=await r.json()
 }catch{
   setConnected(false)
   throw Error('本地服务未连接。可先保存工程，再双击「星轨歌词.exe」打开。')
 }
 if(!connected)setConnected(true)
 if(!r.ok)throw Error(p.error||'请重新启动星轨歌词')
 return p
}
if(desktop){
 const ping=()=>api('ping').catch(()=>{})
 setInterval(ping,20000)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)ping()})
 const live=new EventSource('/live')
 live.onerror=()=>{live.close();ping()}
}
const toURL=blob=>new Promise((resolve,reject)=>{let fr=new FileReader();fr.onload=()=>resolve(fr.result);fr.onerror=reject;fr.readAsDataURL(blob)})
function range(input){input.style.setProperty('--v',100*(+input.value-input.min)/(input.max-input.min)+'%')}
const pad=x=>String(x).padStart(2,'0')
function stamp(s,exact=false){
 let cs=Math.round(Math.max(0,s||0)*100)
 return pad(Math.floor(cs/6000))+':'+pad(Math.floor(cs/100)%60)+(exact?'.'+pad(cs%100):'')
}
function seconds(s){let a=s.trim().replace(/[:.](\d+):(\d+)$/,':$1.$2').split(':');return a.length>1?Number(a[0])*60+Number(a[1]):Number(s)}
function parse(text){
 let offset=Number(text.match(/\[offset:\s*([+-]?\d+)\]/i)?.[1]||0)/1000
 let rows=[],plain=[]
 for(let raw of text.split(/\r\n?|\n/)){
   let times=[...raw.matchAll(/\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g)]
   let line=raw.replace(/\[[a-z]+:.*?\]/ig,'').replace(/\[\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?\]/g,'').replace(/<\d{1,3}:\d{1,2}[.:]\d{1,3}>/g,'').trim()
   if(!line)continue
   plain.push(line)
   for(let m of times)rows.push({t:Math.max(0,60*+m[1]+ +m[2]+Number('0.'+(m[3]||0))+offset),text:line})
   if(!times.length)rows.push({t:null,text:line})
 }
 return {plain,rows:rows.length&&rows.every(r=>r.t!==null)?rows.sort((a,b)=>a.t-b.t):[]}
}
function tab(name){all('[data-tab]').forEach(b=>b.classList.toggle('chosen',b.dataset.tab===name));all('.tab').forEach(d=>d.hidden=d.id!==name)}
all('[data-tab]').forEach(b=>b.onclick=()=>tab(b.dataset.tab))
function setSource(name){
 source=name
 all('[data-src]').forEach(b=>b.classList.toggle('chosen',b.dataset.src===name))
 $('lyricfile').hidden=name!=='file';$('lyricarea').hidden=name==='ai'||(name==='file'&&!$('text').value)
 let p=parse($('text').value),timed=p.rows.length>0&&name!=='ai'
 $('ai').hidden=timed||!connected
 $('format').textContent=timed?p.rows.length+' 行 · 已检测到时间轴':p.plain.length+' 行 · 使用本地 AI 对齐时间'
 $('sourceTip').textContent=name==='ai'?'AI 可能听错歌词或漏掉部分句子，生成后可以逐句校对。':timed?'将直接使用歌词文件里的时间轴，无需 AI 识别。':'按演唱顺序每行一句，重复段落请写全。AI 自动匹配时间，请试听校对。'
 $('generate').innerHTML=icon('spark')+(name==='ai'||timed?'生成歌词圣诞树':'对齐歌词并生成')
 if(!connected&&!timed){
   $('sourceTip').textContent='网页模式支持带时间戳的歌词。只有 MP3 或纯文本时，可保存工程后用电脑版继续。'
   $('generate').innerHTML=icon(demo?'upload':'save')+(demo?'选择 MP3':'保存工程，转到电脑版')
 }
}
$('text').oninput=()=>setSource(source)
all('[data-src]').forEach(b=>b.onclick=()=>setSource(b.dataset.src))
function view(name){
 $('source').hidden=name!=='source';$('editor').hidden=name!=='editor';$('run').hidden=name!=='run';$('bottom').hidden=name!=='source'
 $('music').classList.toggle('editing',name!=='source')
 $('backEdit').hidden=!config.rows.length||demo
 $('waiting').hidden=!!config.rows.length
 $('mode').innerHTML='<i></i>'+(demo?'示例预览':config.rows.length?'实时预览':'等待生成')
}
function edit(){renderLines();view('editor');$('music').querySelector('.scroll').scrollTop=0}
$('restart').onclick=()=>view('source')
$('backEdit').onclick=edit
function refresh(){
 config.rev++;current=-1;changed=true
 $('waiting').hidden=!!config.rows.length
 $('qty').textContent='歌词校对 · '+config.rows.length+' 行'
}
function setAudio(file,title,artist,photo,example=false){
 audio.pause();scene.reset();demo=example
 if(audio.src.startsWith('blob:'))URL.revokeObjectURL(audio.src)
 media=file; audio.src=URL.createObjectURL(file)
 config.title=title;config.artist=artist;config.photo=photo;config.start=0;config.stop=0
 $('art').src=$('photo').src=photo||cover
 $('name').textContent=title;$('artist').textContent=artist||'本地音乐'
 $('dropLabel').textContent=example?'点击选择或拖入音乐':title
 $('dropHint').textContent=example?(connected?'MP3、WAV、FLAC · 最大 120 MB':'MP3 · 最大 120 MB'):'点击更换歌曲 · '+(media.size/1048576).toFixed(1)+' MB'
 $('demo').hidden=example
 $('text').value='';setSource('ai');refresh();view('source');syncForm()
}
async function loadDemo(){
 const version=++importVersion
 let song
 if(desktop){
   try{const r=await fetch('demo.mp3');if(r.ok)song=await r.blob()}catch{}
 }
 if(!song){
   if(!window.demoTrack)await new Promise((resolve,reject)=>{
     const s=document.createElement('script');s.src='demo-data.js';s.onload=resolve;s.onerror=reject;document.head.append(s)
   })
   song=new Blob([Uint8Array.from(atob(window.demoTrack),c=>c.charCodeAt(0))],{type:'audio/mpeg'})
 }
 if(version!==importVersion)return
 const poem=['在雪花落下的夜晚','我把星光装进口袋','沿着冬天走过的街道','等一盏灯为你亮起来','风吹过安静的窗台','远方的钟声轻轻摇摆','把所有温柔的期待','写进这一片蓝色的海','愿你每次抬头都能看见','有一颗星在为你闪烁','就让雪慢慢落下来','落在你微笑的眉梢','愿你走过漫长的冬夜','仍有温暖拥你入怀','从此后每一个十二月','都有人陪你看雪','我把这一首小小的歌','悄悄藏在圣诞树上','等你轻轻许下心愿','让星光点亮你的世界']
 config.rows=poem.map((text,i)=>({t:i*2.55+.18,text}));warning='原创配乐与示例诗句，用于预览。'
 setAudio(song,'冬夜星光','原创示例 · 八音盒',cover,true);changed=false
}
function protect(){if(busy){notice('请先等待或取消当前任务');return false}return !changed||confirm('替换当前音乐和歌词？请先保存需要保留的工程。')}
$('demo').onclick=()=>{if(protect())loadDemo().catch(()=>notice('无法读取示例配乐，请检查 app 文件夹是否完整。'))}
function probeSong(blob){
 return new Promise((resolve,reject)=>{
   const probe=new Audio(),url=URL.createObjectURL(blob)
   const timer=setTimeout(()=>done('读取音乐超时，请把文件保存到本机后重试。'),15000)
   function done(msg){
     clearTimeout(timer);probe.onerror=probe.onloadedmetadata=null
     URL.revokeObjectURL(url)
     if(msg)reject(Error(msg));else resolve()
   }
   probe.preload='metadata'
   probe.onloadedmetadata=()=>done(probe.duration>1200?'请选择 20 分钟以内的音频。':!(probe.duration>0)?'音频没有有效时长。':'')
   probe.onerror=()=>done('无法播放该音频，请检查文件是否完整，或是否为加密的音乐文件。')
   probe.src=url
 })
}
// Read common ID3v2 text, cover and lyrics frames without a localhost request.
async function localTags(blob){
 const tags={title:'',artist:'',lyrics:'',cover:''}
 const signature=new Uint8Array(await blob.slice(0,10).arrayBuffer())
 const ascii=b=>String.fromCharCode(...b)
 const number=(b,sync=false)=>b.reduce((a,n)=>a*(sync?128:256)+(sync?n&127:n),0)
 const version=signature[3]
 if(ascii(signature.slice(0,3))!=='ID3'||![3,4].includes(version))return tags
 const end=Math.min(number(signature.slice(6),true)+10,blob.size,12*1024*1024)
 const data=new Uint8Array(await blob.slice(0,end).arrayBuffer())
 let pos=10
 if(signature[5]&64)pos+=number(data.slice(10,14),version===4)+(version===3?4:0)
 for(let i=0;i<1024&&pos+10<=end;i++){
   const id=ascii(data.slice(pos,pos+4)),len=number(data.slice(pos+4,pos+8),version===4)
   if(!/^[A-Z0-9]{4}$/.test(id)||!len||pos+10+len>end)break
   const raw=data.subarray(pos+10,pos+10+len)
   pos+=10+len
   const enc=['windows-1252','utf-16le','utf-16be','utf-8'][raw[0]]
   if(!enc)continue
   const step=enc.startsWith('utf-16')?2:1
   const decode=b=>new TextDecoder(b[0]===254&&b[1]===255?'utf-16be':enc).decode(b).replace(/\0+$/,'').trim()
   function next(from){
     for(let k=from;k<raw.length;k+=step)if(!raw[k]&&(step===1||!raw[k+1]))return k+step
     return raw.length
   }
   if(id==='TIT2')tags.title=decode(raw.subarray(1))
   if(id==='TPE1')tags.artist=decode(raw.subarray(1))
   if(id==='USLT'&&!tags.lyrics)tags.lyrics=decode(raw.subarray(next(4)))
   if(id==='SYLT'&&raw[4]===2){
     let cursor=next(6),rows=[]
     while(cursor<raw.length&&rows.length<2000){
       let after=next(cursor)
       if(after+4>raw.length)break
       const line=decode(raw.subarray(cursor,after-step)),ms=number(raw.subarray(after,after+4))
       if(line)rows.push('['+stamp(ms/1000,true)+']'+line)
       cursor=after+4
     }
     if(rows.length)tags.lyrics=rows.join('\n')
   }
   if(id==='APIC'&&!tags.cover&&len<6000000){
     let terminator=raw.indexOf(0,1)
     if(terminator>1&&terminator<30){
       const type=ascii(raw.subarray(1,terminator)).toLowerCase()
       if(/^image\/(png|jpeg|webp)$/.test(type))tags.cover=await toURL(new Blob([raw.subarray(next(terminator+2))],{type}))
     }
   }
 }
 return tags
}
async function loadSong(file){
 if(!file||!protect())return
 if(!/\.(mp3|wav|flac)$/i.test(file.name)||file.size>120*1048576)return notice('请选择不超过 120 MB 的 MP3、WAV 或 FLAC 文件')
 if(!file.size)return notice('文件为空，请先将音乐保存到本机。')
 ++importVersion;busy=true;notice('正在读取音乐…',60000)
 try{
   let m,b
   if(/\.mp3$/i.test(file.name)){
     b=new Blob([await file.arrayBuffer()],{type:'audio/mpeg'})
     await probeSong(b)
     m=await localTags(b).catch(()=>({cover:''}))
   }else{
     if(!desktop)throw Error('导入 WAV 或 FLAC 请双击「星轨歌词.exe」启动完整版。')
     m=await api('inspect',file)
     b=m.audio?await (await fetch(m.audio)).blob():file.slice(0,file.size,'audio/mpeg')
     await probeSong(b)
   }
   config.rows=[];warning=''
   setAudio(b,m.title||file.name.replace(/\.[^.]+$/,''),m.artist,m.cover)
   tab('music')
   if(m.lyrics?.trim()){
     $('text').value=m.lyrics;setSource('text')
     let p=parse(m.lyrics)
     if(p.rows.length){config.rows=p.rows;refresh();edit();notice('已读取内嵌歌词并生成圣诞树')}
     else notice('已找到内嵌歌词，可直接对齐时间')
   }else notice('已导入音乐，选择歌词来源后即可生成')
 }catch(e){notice(e.name==='NotReadableError'?'无法读取该文件，请先将音乐保存到本机，再点击选择。':e.message,5500)}finally{busy=false}
}
function picker(btn,input,fn){
 $(btn).onclick=()=>$(input).click()
 $(input).onchange=async e=>{const f=e.target.files[0];e.target.value='';if(f)try{await fn(f)}catch(err){notice(err.message)}}
}
picker('drop','songFile',loadSong)
picker('pickLyric','lyricFile',async file=>{
 if(file.size>500000)throw Error('歌词文件过大')
 let bytes=await file.arrayBuffer(),text
 if(new Uint8Array(bytes)[0]===255)text=new TextDecoder('utf-16le').decode(bytes)
 else try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{text=new TextDecoder('gb18030').decode(bytes)}
 $('text').value=text;setSource('file')
})
document.ondragover=e=>{e.preventDefault();e.dataTransfer.dropEffect='copy';$('drop').classList.add('over')}
document.ondragleave=()=>$('drop').classList.remove('over')
document.ondrop=e=>{e.preventDefault();$('drop').classList.remove('over');let f=e.dataTransfer.files[0];if(f)loadSong(f);else notice('没有读到文件。请从文件夹拖入本地音乐，或点击选择 MP3。')}
$('generate').onclick=async()=>{
 if(busy)return
 if(demo){$('songFile').click();notice('先选择你自己的音乐，示例配乐没有人声');return}
 let parsed=source==='ai'?{rows:[],plain:[]}:parse($('text').value)
 if(!connected&&!parsed.rows.length){$('save').click();return}
 if(source!=='ai'&&!parsed.plain.length){if(source==='file')$('lyricFile').click();else $('text').focus();return notice('请先导入或粘贴歌词')}
 if(parsed.plain.length>800||parsed.plain.join('').length>18000)return notice('最多支持 800 行、18000 字')
 if(parsed.rows.length){
    config.rows=parsed.rows;warning=parsed.rows.at(-1).t>audio.duration?'部分时间超过歌曲长度，请核对版本。':'已使用歌词自带的时间轴。';scene.reset();refresh();edit();return
 }
 audio.pause();busy=true;view('run');$('runTitle').textContent='准备中…';$('cancel').disabled=false;$('run').querySelector('progress').value=0
 try{
   let opts={lang:$('lang').value,vocal:$('vocal').checked,lines:parsed.plain}
   await api('recognize',new Blob([JSON.stringify(opts)+'\n',media]))
   for(;;){
      await new Promise(resolve=>setTimeout(resolve,550))
      let j=await api('status')
      $('runTitle').textContent=j.message+' · '+j.percent+'%';$('run').querySelector('progress').value=j.percent
      if(j.error)throw Error(j.error)
      if(!j.done)continue
      config.rows=j.result.rows
      warning=parsed.plain.length?'原文匹配率 '+j.result.score+'%。未匹配的时间由相邻歌词估算，请重点核对橙色时间。':'AI 识别可能有错字、漏句或时间偏差，请试听校对。'
      scene.reset();refresh();edit();notice('已生成 '+config.rows.length+' 行歌词，请试听校对',4800)
      break
   }
 }catch(e){view('source');setSource(source);notice(e.message,6500)}finally{busy=false}
}
$('cancel').onclick=async()=>{$('cancel').disabled=true;try{await api('cancel');notice('正在结束当前处理步骤…')}catch(e){notice(e.message)}}

function renderLines(){
 $('lines').replaceChildren();$('accuracy').textContent=warning
 config.rows.forEach((r,i)=>{
    let d=document.createElement('div');d.className='line'+(r.uncertain?' check':'')
    d.innerHTML='<input class="stamp" title="单击试听，双击改时间" readonly><input class="words" title="回车在光标处拆分；行首退格与上一句合并"><button title="使用当前播放时间">'+icon('clock')+'</button><button title="删除此行">'+icon('close')+'</button>'
    let [tm,txt,clock,del]=d.children
    tm.value=stamp(r.t,true);txt.value=r.text;txt.setAttribute('aria-label','第 '+(i+1)+' 句歌词')
    tm.onclick=()=>{if(tm.readOnly){audio.currentTime=r.t;startPlay()}}
    tm.ondblclick=()=>{audio.pause();tm.readOnly=false;tm.select()}
    tm.onkeydown=e=>{if(e.key==='Enter')tm.blur();if(e.key==='Escape'){tm.value=stamp(r.t,true);tm.blur()}}
    tm.onblur=()=>{if(!tm.readOnly){tm.readOnly=true;let value=seconds(tm.value);if(!Number.isFinite(value)||value<0||value>audio.duration){tm.value=stamp(r.t,true);return notice('时间应在歌曲范围内')}r.t=value;r.uncertain=false;reorder()}}
    txt.oninput=()=>{r.text=txt.value;refresh()}
    txt.onkeydown=e=>{
       let index=txt.selectionStart
       if(e.key==='Enter'){
         e.preventDefault()
         const end=config.rows[i+1]?.t??audio.duration
         let next={text:r.text.slice(index).trim(),t:r.t+(end-r.t)*Math.max(.1,Math.min(.9,index/Math.max(1,r.text.length)))}
         r.text=r.text.slice(0,index).trim();config.rows.splice(i+1,0,next);refresh();renderLines();let input=all('.words')[i+1];input.focus();input.setSelectionRange(0,0)
       }else if(e.key==='Backspace'&&!index&&txt.selectionEnd===0&&i>0){
         e.preventDefault();let prev=config.rows[i-1];prev.text+=r.text;config.rows.splice(i,1);refresh();renderLines();all('.words')[i-1].focus()
       }
    }
    clock.onclick=()=>{r.t=audio.currentTime;r.uncertain=false;reorder()}
    del.onclick=()=>{config.rows.splice(i,1);refresh();renderLines()}
    $('lines').append(d)
 })
 current=-1;tick()
}
function reorder(){config.rows.sort((a,b)=>a.t-b.t);refresh();renderLines()}
$('add').onclick=()=>{
 let row={t:audio.currentTime,text:''};config.rows.push(row);reorder()
 all('.words')[config.rows.indexOf(row)].focus()
}
for(let [id,shift] of [['earlier',-.2],['later',.2]])$(id).onclick=()=>{
 if(config.rows.some(r=>r.t+shift<-.001||r.t+shift>audio.duration+.01))notice('超出音频范围的时间将贴近首尾')
 for(let r of config.rows)r.t=Math.max(0,Math.min(audio.duration,r.t+shift))
 reorder()
}
function syncForm(){
 for(let id of ['size','speed','density','font','aurora','highlight','snow','intro','to','from','wish','start','stop']){
   let el=$(id)
   if(el.type==='checkbox')el.checked=config[id]
   else el.value=id==='stop'&&!config.stop?'':config[id]
   if(el.type==='range'){range(el);el.nextElementSibling.textContent=id==='speed'?config[id]+'×':Math.round(config[id]*100)+'%'}
 }
 all('[data-theme]').forEach(b=>b.classList.toggle('chosen',+b.dataset.theme===config.theme))
 all('[data-ratio]').forEach(b=>b.classList.toggle('chosen',b.dataset.ratio===config.ratio))
}
all('#look input,#look select,#present input,#present textarea').forEach(el=>{
 el.oninput=()=>{
   config[el.id]=el.type==='checkbox'?el.checked:el.type==='range'||el.type==='number'?Number(el.value):el.value
   if(el.type==='range'){range(el);el.nextElementSibling.textContent=el.id==='speed'?el.value+'×':Math.round(el.value*100)+'%'}
   changed=true
 }
})
all('[data-theme]').forEach(b=>b.onclick=()=>{config.theme=+b.dataset.theme;syncForm();changed=true})
all('[data-ratio]').forEach(b=>b.onclick=()=>{config.ratio=b.dataset.ratio;syncForm()})
$('defaults').onclick=()=>{Object.assign(config,defaults);syncForm();scene.reset();changed=true}
function photo(url){config.photo=url;$('art').src=$('photo').src=url||cover;changed=true}
$('clearPhoto').onclick=()=>photo('')
picker('photoPick','imageFile',async file=>{
 let b=await createImageBitmap(file),s=Math.min(b.width,b.height),can=document.createElement('canvas')
 can.width=can.height=Math.min(s,960)
 can.getContext('2d').drawImage(b,(b.width-s)/2,(b.height-s)/2,s,s,0,0,can.width,can.height)
 b.close();photo(can.toDataURL('image/jpeg',.91))
})
function validRange(){
 if(!media||!Number.isFinite(audio.duration))return notice('请先打开音乐')
 if(config.start<0||config.start>=audio.duration||(config.stop&&(config.stop<=config.start||config.stop>audio.duration+.05)))return notice('请在「礼物」里检查开始与结束时间')
 return true
}
function tick(){
 let t=audio.currentTime
 if(config.stop&&t>=config.stop&&!audio.paused){audio.pause();scene.settle()}
 $('now').textContent=stamp(t);$('seek').value=t;range($('seek'))
 let next=config.rows.findLastIndex(r=>r.t<=t+.04)
 if(next!==current){
   $('lines').children[current]?.classList.remove('current')
   current=next
   let node=$('lines').children[next];node?.classList.add('current')
   if(node&&!$('editor').hidden&&!$('music').hidden&&!$('lines').contains(document.activeElement)&&!audio.paused){
     let scroll=$('music').querySelector('.scroll')
     let pos=node.getBoundingClientRect().top-scroll.getBoundingClientRect().top
     if(pos<0||pos>scroll.clientHeight-48)scroll.scrollTop+=pos-scroll.clientHeight*.4
   }
 }
}
function startPlay(){audio.play().catch(e=>{if(e.name!=='AbortError')notice('浏览器没有成功播放音频，请重试')})}
function toggle(){
 if(!audio.paused)return audio.pause()
 if(!validRange())return
 if(audio.ended||audio.currentTime<config.start||(config.stop&&audio.currentTime>=config.stop))audio.currentTime=config.start
 startPlay()
}
$('play').onclick=toggle
$('play').innerHTML=icon('play')
audio.onplay=()=>{$('play').innerHTML=icon('pause');scene.pause(false)}
audio.onpause=()=>{$('play').innerHTML=icon('play');if(scene.mode===1)scene.pause(true)}
audio.onended=()=>scene.settle()
audio.onloadedmetadata=()=>{
 $('seek').max=audio.duration;$('end').textContent=stamp(audio.duration);$('stop').placeholder=String(Math.floor(audio.duration*10)/10);tick()
}
audio.ontimeupdate=tick
$('seek').oninput=()=>{audio.currentTime=+$('seek').value;range($('seek'));scene.settle()}
$('prev').onclick=()=>{audio.currentTime=config.rows.findLast(r=>r.t<audio.currentTime-.45)?.t??0}
$('next').onclick=()=>{audio.currentTime=config.rows.find(r=>r.t>audio.currentTime+.05)?.t??0}
$('volume').oninput=()=>{audio.volume=+$('volume').value;audio.muted=false;range($('volume'));$('mute').innerHTML=icon(audio.volume?'sound':'silent')}
$('volume').oninput()
$('mute').onclick=()=>{audio.muted=!audio.muted;$('mute').innerHTML=icon(audio.muted?'silent':'sound')}
function previewGift(){
 if(!config.rows.length)return notice('请先生成歌词圣诞树')
 if(!validRange())return
 scene.reset();scene.pause(false)
 audio.currentTime=config.start
 if(config.intro)scene.intro()
 else notice('已关闭礼盒动画，直接播放歌词树')
 startPlay()
}
$('gift').onclick=$('seeGift').onclick=previewGift
$('reset').onclick=()=>{scene.reset();scene.pause(false)}
$('full').onclick=$('tree').ondblclick=()=>document.fullscreenElement?document.exitFullscreen():$('preview').requestFullscreen()
function wake(){clearTimeout(idle);$('preview').classList.remove('idle');idle=setTimeout(()=>$('preview').classList.add('idle'),3000)}
$('preview').onpointermove=wake;document.onfullscreenchange=wake
document.addEventListener('keydown',e=>{if(e.code==='Space'&&!$('modal').open&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)){e.preventDefault();toggle()}})
const safeName=s=>s.trim().replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').slice(0,80)||'星轨歌词'
async function writeOut(filename,make){
 try{
   const handle=window.showSaveFilePicker?await window.showSaveFilePicker({suggestedName:filename}):null
   const b=await make()
   if(handle){
     let writer=await handle.createWritable();await writer.write(b);await writer.close()
   }else{
     let a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),90000)
   }
   return true
 }catch(e){if(e.name!=='AbortError')notice('保存失败：'+e.message,6500);return false}
}
$('lrc').onclick=async()=>{
 const txt=config.rows.map(r=>'['+stamp(r.t,true)+']'+r.text).join('\r\n')
 if(await writeOut(safeName(config.title)+'.lrc',()=>new Blob(['\uFEFF',txt],{type:'text/plain;charset=utf-8'})))notice('歌词已保存')
}
$('save').onclick=async()=>{
 if(!media||busy)return notice('请等待处理完成')
 let state={...config},song=media,draft={text:$('text').value,source,lang:$('lang').value,vocal:$('vocal').checked}
 if(await writeOut(safeName(config.title)+'.star',async()=>new Blob([JSON.stringify({version:1,settings:state,warning,draft,audio:await toURL(song)})],{type:'application/json'}))){changed=false;notice('已保存工程，可从「打开工程」继续编辑')}
}
picker('open','projectFile',async f=>{
 if(!protect())return
 try{
 let p=JSON.parse(await f.text()),s=p.settings
 if(p.version!==1||!/^data:audio\/mpeg;base64,/.test(p.audio)||!Array.isArray(s.rows)||s.rows.length>5000||!s.rows.every(r=>typeof r.text==='string'&&Number.isFinite(r.t))||!['auto','portrait','wide'].includes(s.ratio)||!Number.isInteger(s.theme)||s.theme<0||s.theme>3||!Number.isFinite(s.density)||s.density>1||s.density<0)throw Error()
 if(s.photo&&s.photo!==cover&&!/^data:image\/(jpeg|png|webp);base64,/.test(s.photo))throw Error()
 let file=await (await fetch(p.audio)).blob()
 let rev=config.rev+1
 ++importVersion;setAudio(file,s.title,s.artist,s.photo);config={...s,rev};syncForm();warning=p.warning||''
 if(p.draft){$('text').value=p.draft.text||'';$('lang').value=p.draft.lang;$('vocal').checked=!!p.draft.vocal;setSource(p.draft.source||'ai')}
 tab('music')
 if(s.rows.length)edit()
 else view('source')
 changed=false;notice('已打开工程')
 }catch{notice('工程文件无法读取，请选择本软件保存的 .star 文件')}
})
$('export').onclick=()=>{
 if(busy||!validRange())return
 if(!config.rows.some(r=>r.text.trim()))return notice('请先生成歌词圣诞树')
 $('summary').textContent=config.title+' · '+config.rows.length+' 行歌词 · 约 '+((media.size*1.34+config.photo.length)/1048576+.03).toFixed(1)+' MB'
 $('filename').value=safeName((config.to?'送给'+config.to+'的':config.title+' · ')+'圣诞树')
 $('modal').showModal()
}
$('close').onclick=()=>$('modal').close()
$('download').onclick=async()=>{
 let title=safeName($('filename').value.replace(/\.html$/i,'')),s={...config},song=media
 $('modal').close()
 let ok=await writeOut(title+'.html',async()=>{
    notice('正在打包声音、歌词和动画…',60000)
    return new Blob([makeHTML(s,await toURL(song))],{type:'text/html;charset=utf-8'})
 })
 if(ok)notice('HTML 已导出，用浏览器打开即可离线播放')
}

function postcard(opt){
 const $=id=>document.getElementById(id),audio=$('song'),scene=StarTree($('view'),audio,()=>opt)
 let timer,hasPlayed=false
 $('box').className=opt.ratio
 document.title=opt.to?'送给'+opt.to+'的圣诞树':opt.title
 $('dear').textContent=opt.to?'致 '+opt.to:opt.title
 $('credits').textContent=opt.from?'来自 '+opt.from:(opt.artist||'')
 $('track').textContent=opt.title
 $('enter').textContent=opt.intro?'轻触，打开礼物':'轻触，开始播放'
 if(opt.intro)scene.gift()
 function controls(){
   clearTimeout(timer);$('controls').classList.remove('hide')
   if(!audio.paused)timer=setTimeout(()=>$('controls').classList.add('hide'),2800)
 }
 const end=()=>opt.stop||audio.duration
 function play(){
  if(!hasPlayed||audio.ended||audio.currentTime>=end()-.04){
    audio.currentTime=opt.start||0
    if(opt.intro)scene.intro()
    hasPlayed=true
  }
  scene.pause(false);audio.play().catch(()=>{$('enter').textContent='点击重试播放';$('welcome').hidden=false})
 }
 $('welcome').onclick=()=>{
   if(audio.readyState===0){$('enter').textContent='音乐加载中，请稍后轻触';audio.load();return}
   $('welcome').hidden=true;$('controls').hidden=false;play();controls()
 }
 $('toggle').onclick=()=>audio.paused?play():audio.pause()
 audio.onplay=()=>{$('toggle').textContent='Ⅱ';controls()}
 audio.onpause=()=>{$('toggle').textContent='▶';if(scene.mode===1)scene.pause(true);controls()}
 const fmt=v=>Math.floor(v/60)+':'+String(Math.floor(v%60)).padStart(2,'0')
 function finish(){
   audio.pause();scene.settle();hasPlayed=false;$('enter').textContent='再听一次'
   $('welcome').hidden=false;$('controls').hidden=true
   $('dear').textContent=opt.to||opt.title
 }
 audio.onended=finish
 audio.ontimeupdate=()=>{
   if(!Number.isFinite(audio.duration))return
   $('clock').textContent=fmt(audio.currentTime)
   $('slider').value=(audio.currentTime-opt.start)/(end()-opt.start)*1000
   if(opt.stop&&audio.currentTime>=opt.stop&&!audio.paused)finish()
 }
 $('slider').oninput=()=>{audio.currentTime=opt.start+(end()-opt.start)*Number($('slider').value)/1000;scene.settle();controls()}
 $('fullscreen').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
 if(!document.documentElement.requestFullscreen)$('fullscreen').hidden=true
 document.onpointermove=document.onpointerdown=controls
 document.onkeydown=e=>{if(e.code==='Space'&&e.target.tagName!=='INPUT'){e.preventDefault();$('welcome').hidden?$('toggle').click():$('welcome').click()}}
}
function makeHTML(s,url){
 const safe=JSON.stringify(s).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026')
 return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; media-src data:; script-src 'unsafe-inline';style-src 'unsafe-inline'"><title>星轨歌词</title>
<style>*{box-sizing:border-box}body{margin:0;overflow:hidden;background:#030611;color:white;display:grid;height:100vh;height:100dvh;place-items:center;font:15px 'Microsoft YaHei',sans-serif}#box{width:100vw;height:100%;position:relative}.portrait{width:min(100vw,56.25dvh)!important;height:min(100dvh,177.778vw)!important}.wide{height:min(100dvh,56.25vw)!important;width:min(100vw,177.778dvh)!important}canvas{width:100%;height:100%;display:block;touch-action:none;cursor:grab}button{border:none;background:none;color:white;cursor:pointer;font:inherit}#welcome{display:flex;position:absolute;inset:0;width:100%;height:100%;align-items:center;justify-content:space-between;flex-direction:column;padding:13vh 6% 9vh;background:linear-gradient(#03071377,transparent 50%,#03071391);text-shadow:0 1px 13px #9aa8fb}#dear{font-size:clamp(20px,4vmin,38px);font-weight:500;letter-spacing:4px}#enter{padding:13px 28px;border:1px solid #f0f5ff70;background:#2b325bbf;border-radius:32px;letter-spacing:2px}#credits{display:block;margin:18px;font-size:13px;letter-spacing:2px;color:#dbcff6}#controls{position:fixed;bottom:5vh;left:50%;transform:translateX(-50%);display:flex;gap:12px;align-items:center;width:min(560px,92vw);background:#111936d9;border:1px solid #adc4ff55;border-radius:40px;padding:10px 16px;transition:opacity .4s}#track{max-width:26%;text-overflow:ellipsis;overflow:hidden;white-space:nowrap;font-size:13px}#slider{accent-color:#bbc6ff;min-width:45px;flex:1}#clock{font-size:12px}.hide{opacity:0;pointer-events:none}#controls button{width:31px;height:32px}[hidden]{display:none!important}</style></head>
<body><style>@media (max-aspect-ratio:3/4){#controls{top:max(12px,env(safe-area-inset-top));bottom:auto}}</style><main id="box"><canvas id="view"></canvas><button id="welcome"><span id="dear"></span><span><span id="enter"></span><span id="credits"></span></span></button></main>
<div id="controls" hidden><button id="toggle" aria-label="播放或暂停">▶</button><span id="track"></span><input aria-label="进度" type="range" id="slider" min="0" max="1000" value="0"><span id="clock">0:00</span><button id="fullscreen" aria-label="全屏">⛶</button></div>
<audio id="song" preload="auto" src="${url}"></audio><script>${StarTree.toString()}\n(${postcard.toString()})(${safe})<\/script></body></html>`
}
setConnected(desktop);syncForm();loadDemo().catch(()=>notice('示例配乐加载失败，请导入本地音乐'))
