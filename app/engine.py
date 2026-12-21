"""Audio decoding, local vocal separation, transcription and lyric synchronization."""
from pathlib import Path
import io, re, base64, os, difflib
import numpy as np
import av

HERE = Path(__file__).resolve().parent
os.environ.update(HF_HUB_OFFLINE="1", HF_HUB_DISABLE_TELEMETRY="1",
                  HF_HOME=str(HERE / "models"), OMP_NUM_THREADS="4")
MAX_SECONDS = 1200

def decode(data, rate=44100, layout='stereo'):
    with av.open(io.BytesIO(data)) as src:
        stream = src.streams.audio[0]
        resampler = av.AudioResampler(format='fltp', layout=layout, rate=rate)
        parts, n = [], 0
        for frame in src.decode(stream):
            frame.pts = None
            for f in resampler.resample(frame):
                n += f.samples
                if n > rate * MAX_SECONDS:
                    raise ValueError("请选择不超过 20 分钟的歌曲。")
                parts.append(f.to_ndarray())
        parts.extend(f.to_ndarray() for f in resampler.resample(None))
        if not parts or n < rate * .5:
            raise ValueError("没有找到可用音频。")
        return np.concatenate(parts, axis=1)

def encode_mp3(samples):
    out = io.BytesIO()
    with av.open(out, mode='w', format='mp3') as enc:
        track = enc.add_stream('libmp3lame', rate=44100)
        track.layout='stereo'
        track.bit_rate=192000
        for offset in range(0, samples.shape[1], 44100):
            f = av.AudioFrame.from_ndarray(np.ascontiguousarray(samples[:,offset:offset+44100]),format='fltp',layout='stereo')
            f.sample_rate=44100
            for pkt in track.encode(f):
                enc.mux(pkt)
        for pkt in track.encode(None):
            enc.mux(pkt)
    return out.getvalue()

def dataurl(mime, data):
    return 'data:'+mime+';base64,'+base64.b64encode(data).decode('ascii')

def meta(data):
    import mutagen
    result = dict(title='',artist='',lyrics='',cover='')
    try:
        m=mutagen.File(io.BytesIO(data))
        tag=m.tags or {}
        def get(*names):
            for key in names:
                val=tag.get(key)
                if val:
                    return str(val[0] if isinstance(val,list) else val)
            return ''
        result.update(title=get('TIT2','title'),artist=get('TPE1','artist'),lyrics=get('syncedlyrics','lyrics','unsyncedlyrics'))
        pics=getattr(m,'pictures',[])
        if hasattr(tag,'getall'):
            pics=tag.getall('APIC')
            for line in tag.getall('USLT'):
                if line.text: result['lyrics']=line.text
            for sync in tag.getall('SYLT'):
                if sync.format==2 and sync.text:
                    result['lyrics']='\n'.join(f'[{t//60000:02}:{t%60000/1000:06.3f}]{s.strip()}' for s,t in sync.text if s.strip())
                    break
        if pics and pics[0].mime in ['image/jpeg','image/png','image/webp'] and len(pics[0].data)<6_000_000:
            result['cover']=dataurl(pics[0].mime,pics[0].data)
    except Exception:
        pass
    return result

def isolate(x,progress):
    """Overlap-add MDX vocals. STFT dimensions follow the included ONNX metadata."""
    import onnxruntime as rt
    options=rt.SessionOptions()
    options.intra_op_num_threads=min(4,os.cpu_count() or 2)
    sess=rt.InferenceSession(str(HERE/'models/vocal.onnx'),options,providers=['CPUExecutionProvider'])
    n,hop,t=6144,1024,256
    size=hop*(t-1)
    edge=hop*10
    step=size-2*edge
    win=np.hanning(n+1)[:-1].astype('float32')
    padded=np.pad(x,((0,0),(edge+n//2,size+n//2)))
    wave=np.zeros(x.shape[1],dtype='float32')
    norm=sum(np.roll(win**2,i*hop) for i in range(n//hop))
    for k in range(0,len(wave),step):
        progress(4+int(42*k/len(wave)),'正在分离人声与伴奏')
        a=padded[:,k:k+size+n]
        frames=np.lib.stride_tricks.sliding_window_view(a,n,axis=1)[:,::hop,:]*win
        z=np.fft.rfft(frames,axis=-1)[:,:,:-1]
        features=np.stack([z.real,z.imag],axis=1).reshape(1,4,t,-1).transpose(0,1,3,2)
        out=sess.run(None,{'input':np.ascontiguousarray(features,dtype=np.float32)})[0][0]
        z=(out[0]+out[2]+1j*(out[1]+out[3])).T*0.5
        f=np.fft.irfft(z,n=n,axis=-1)*win/norm
        piece=np.zeros(size+n,np.float32)
        for i,frame in enumerate(f):
            piece[i*hop:i*hop+n]+=frame
        w=wave[k:k+step]
        w[:]=piece[n//2+edge:n//2+edge+len(w)]
    mono=av.AudioFrame.from_ndarray(wave[None,:],format='fltp',layout='mono')
    mono.sample_rate=44100
    res=av.AudioResampler(format='fltp', layout='mono', rate=16000)
    return np.concatenate([q.to_ndarray()[0] for q in res.resample(mono)+res.resample(None)])

def units(s):
    return ''.join(ch for ch in s.lower() if ch.isalnum())

def align(lines,words,duration):
    """Anchor supplied lyrics against time-coded ASR, keeping every supplied line."""
    ref,ts='',[]
    for word,start,end in words:
        chars=units(word)
        ref+=chars
        ts.extend(start+i*max(.01,end-start)/len(chars) for i in range(len(chars)))
    target=''.join(map(units,lines))
    if not ref or not target:
        raise ValueError("没有识别到人声，请尝试关闭人声分离，或导入 LRC。")
    matched={}
    for a,b,n in difflib.SequenceMatcher(None,target,ref,autojunk=False).get_matching_blocks():
        if n>=2 or len(target)<6:
            matched.update((a+i,b+i) for i in range(n))
    anchors={i:ts[j] for i,j in matched.items()}
    anchors.setdefault(0,ts[0])
    anchors[len(target)]=min(duration,words[-1][2])
    indexes=sorted(anchors)
    offset,rows=0,[]
    for line in lines:
        size=len(units(line))
        t=float(np.interp(offset,indexes,[anchors[i] for i in indexes]))
        good=sum(i in matched for i in range(offset,offset+size))
        if rows: t=max(rows[-1]['t']+.06,t)
        rows.append(dict(t=round(min(t,duration-.01),2),text=line,uncertain=good<max(1,size*.45) or offset not in matched))
        offset+=size
    return rows,round(len(matched)/len(target)*100)

def recognize(data,opts,progress):
    from faster_whisper import WhisperModel
    from opencc import OpenCC
    convert=OpenCC('t2s').convert
    progress(2,'正在读取音频')
    if opts.get('vocal',True):
        x=isolate(decode(data),progress)
    else:
        x=decode(data,16000,'mono')[0]
    duration=len(x)/16000
    x=x/max(float(np.max(abs(x))),.01)*.88
    start=47 if opts.get('vocal',True) else 5
    progress(start,'正在加载本地识别模型')
    model=WhisperModel(str(HERE/'models/small'),device='cpu',compute_type='int8',cpu_threads=min(6,os.cpu_count() or 2),local_files_only=True)
    language=opts.get('lang') or None
    segments,info=model.transcribe(x,language=language,beam_size=4,word_timestamps=True,condition_on_previous_text=False,
            temperature=0.0,no_speech_threshold=.62,compression_ratio_threshold=2.2,repetition_penalty=1.06,
            hallucination_silence_threshold=3.0)
    words,rows=[],[]
    progress(start+2,'正在识别唱词与时间轴')
    for seg in segments:
        progress(start+2+int((95-start)*min(1,seg.end/duration)),f'正在识别唱词 · {int(seg.end)} / {int(duration)} 秒')
        if not seg.words or (seg.no_speech_prob>.85 and seg.avg_logprob<-.65):
            continue
        buf=''
        def addrow(text,t):
            if units(text):rows.append(dict(t=round(float(t),2),text=text.strip(),uncertain=seg.avg_logprob<-.8))
        for w in seg.words:
            phrase_break = info.language in ('zh','ja') and w.word.startswith(' ') and len(buf)>=5
            if buf and (phrase_break or w.start-words[-1][2]>.85 or len(buf)>=(17 if info.language in ('zh','ja','ko') else 53)):
                addrow(buf,first)
                buf=''
            if not buf:first=w.start
            word=convert(w.word) if info.language=='zh' else w.word
            buf+=word
            words.append((word,float(w.start),float(w.end)))
            if word.endswith(('。','！','？','，','、','!','?')) and len(buf)>5:
                addrow(buf,first)
                buf=''
        if buf:addrow(buf,first)
    if not rows:
        raise ValueError("未识别到清晰的唱词。请切换人声分离或语言后重试，也可导入带时间的 LRC。")
    progress(98,'正在整理歌词时间轴')
    lines=opts.get('lines',[])
    if lines:
        if len(lines)>800 or sum(map(len,lines))>18000:raise ValueError('歌词太长，请减少到 800 行以内。')
        rows,score=align(lines,words,duration)
        return dict(rows=rows,score=score)
    return dict(rows=rows)
