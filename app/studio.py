import sys, os, time, io, secrets, json, threading, webbrowser, subprocess, traceback
from pathlib import Path
from http.server import ThreadingHTTPServer,BaseHTTPRequestHandler
from urllib.parse import urlsplit
ROOT=Path(__file__).resolve().parent
os.chdir(ROOT)
if sys.stdout is None or sys.stderr is None:
    sys.stdout=sys.stderr=open(ROOT/'运行记录.log','a',encoding='utf-8',buffering=1)
import engine
key=secrets.token_urlsafe(24)
alive=time.monotonic()
job={}
mutex=threading.Lock()

def run(j,data,opts):
    def progress(p,message):
        if j.get('cancel'):raise InterruptedError()
        j.update(percent=p,message=message)
    try:
        j['result']=engine.recognize(data,opts,progress)
    except InterruptedError:
        j['error']='识别已取消'
    except ValueError as e:
        j['error']=str(e)
    except Exception:
        traceback.print_exc()
        j['error']='识别失败，请确认模型完整，或关闭人声分离后重试。'
    finally:
        j['done']=True

assets={'/':'index.html','/style.css':'style.css','/app.js':'app.js','/scene.js':'scene.js','/demo.mp3':'demo.mp3','/demo-data.js':'demo-data.js','/icon.svg':'icon.svg'}
mime={'html':'text/html; charset=utf-8','js':'text/javascript; charset=utf-8','css':'text/css; charset=utf-8','mp3':'audio/mpeg','svg':'image/svg+xml'}
class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def send(self,data,kind='application/json',code=200):
        if not isinstance(data,bytes):data=json.dumps(data,ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header('Content-Type',kind)
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Cross-Origin-Resource-Policy','same-origin')
        self.send_header('Content-Security-Policy',"default-src 'self'; connect-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob: data:; frame-ancestors 'none'; base-uri 'none'")
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        try:self.wfile.write(data)
        except (ConnectionError,OSError):pass

    def valid(self):
        return self.headers.get('Host')==host and self.headers.get('Origin',url)==url
    def do_GET(self):
        global alive
        if not self.valid():return self.send({},code=403)
        if self.path=='/live' and self.headers.get('Accept')=='text/event-stream':
            # A browser may freeze timers on inactive tabs. Keep the server
            # alive while the window's event stream is still connected.
            self.send_response(200)
            self.send_header('Content-Type','text/event-stream')
            self.send_header('Cache-Control','no-store')
            self.send_header('Cross-Origin-Resource-Policy','same-origin')
            self.end_headers()
            try:
                while True:
                    self.wfile.write(b': live\n\n')
                    self.wfile.flush()
                    alive=time.monotonic()
                    time.sleep(15)
            except OSError:
                return
        name=assets.get(urlsplit(self.path).path)
        if not name:return self.send({},code=404)
        alive=time.monotonic()
        b=(ROOT/'ui'/name).read_bytes()
        if name=='index.html':b=b.replace(b'__TOKEN__',key.encode())
        self.send(b,mime[name.rsplit('.',1)[1]])

    def do_POST(self):
        global job,alive
        if not self.valid() or self.headers.get('X-Studio')!=key:return self.send({},code=403)
        alive=time.monotonic()
        length=int(self.headers.get('Content-Length','0'))
        if length>121*1024*1024:return self.send({'error':'请选择小于 120 MB 的文件。'},code=400)
        data=self.rfile.read(length)
        try:
            if self.path=='/ping':return self.send({'ok':True})
            if self.path=='/status':return self.send(job.copy())
            if self.path=='/cancel':
                job['cancel']=True
                return self.send({})
            if self.path=='/inspect':
                result=engine.meta(data)
                with engine.av.open(io.BytesIO(data)) as f:
                    if not f.streams.audio:raise ValueError('没有检测到音频')
                    if (f.duration or 0)>engine.MAX_SECONDS*1e6:raise ValueError('请选择 20 分钟以内的音频')
                    if f.format.name!='mp3':
                        result['audio']=engine.dataurl('audio/mpeg',engine.encode_mp3(engine.decode(data)))
                return self.send(result)
            if self.path=='/recognize':
                with mutex:
                    if job and not job.get('done'):return self.send({'error':'上一次识别仍在结束，请稍后再试。'},code=409)
                    conf,song=data.split(b'\n',1)
                    opts=json.loads(conf)
                    job={'message':'正在准备本地识别','percent':1,'done':False}
                    threading.Thread(target=run,args=(job,song,opts),daemon=True).start()
                    return self.send({'ok':True})
            self.send({},code=404)
        except Exception as exc:
            traceback.print_exc()
            msg=str(exc) if type(exc) is ValueError else '无法读取音频，请检查文件格式或换一首试试。'
            self.send({'error':msg},code=400)

def launch():
    args=['--app='+url,'--no-first-run','--no-default-browser-check','--window-size=1460,935']
    for base in ['PROGRAMFILES(X86)','PROGRAMFILES','LOCALAPPDATA']:
        for rel in [r'Microsoft\Edge\Application\msedge.exe',r'Google\Chrome\Application\chrome.exe']:
            exe=Path(os.environ.get(base,''))/rel
            if exe.is_file():
                subprocess.Popen([str(exe),*args],cwd=str(ROOT))
                return
    webbrowser.open(url)

if __name__=='__main__':
    if '--check' in sys.argv:
        import faster_whisper, onnxruntime, opencc, mutagen
        assert all((ROOT/'ui'/name).is_file() for name in assets.values())
        assert (ROOT/'models/small/model.bin').stat().st_size==483546902
        assert (ROOT/'models/vocal.onnx').stat().st_size==66762795
        assert engine.decode((ROOT/'ui/demo.mp3').read_bytes()).shape[1]>44_100
        print('Self-check OK',flush=True)
        sys.exit(0)
    test='--test' in sys.argv
    with ThreadingHTTPServer(('127.0.0.1',0),Handler) as http:
        host='127.0.0.1:'+str(http.server_port)
        url='http://'+host
        print(url,flush=True)
        http.timeout=2
        if not test:launch()
        while test or time.monotonic()-alive<130 or (job and not job.get('done')):
            http.handle_request()
