# 星轨歌词 · 圣诞树工坊

> 把整首歌的歌词盘成一颗会旋转的 3D 圣诞树，导出一个单文件 HTML 礼物页。听写在你的本机完成，音频不上传。

![竖屏效果](docs/preview-portrait.jpg)

导入一首歌 → 自动听写或对齐歌词 → 每句从右侧转入，沿螺旋往左上旋转，唱完在树尖淡出 → 导出 HTML，发给对方轻触礼盒就能听。

![阅读顺序与旋转方向](docs/reading-order.png)

树上每圈**从最右边的字开始往左读**，长句跨圈时先读上圈、再读下圈；底部字幕、歌词校对区和导出的 LRC 始终保持原文顺序。

## 特点

- **全本地推理**：Whisper small（int8）+ UVR-MDX 人声分离，识别、对齐都在 CPU 上跑完，不联网、不收费、不上传音频。
- **两种歌词来源**：带时间戳的 LRC 直接生成；纯文本按演唱顺序用锚点匹配对时间轴，未匹配上的句子由相邻位置插值。
- **按圆锥周长反解的排版**：字母沿螺旋等距分布，句长自适应圈数，短歌会把仅有的几句铺满整个树身，尾声停在完整的一整句上。
- **金色高亮不是另画一遍**：同一套坐标上的打光叠层，所以当前句永远跑不出树身，转到背面会自然变暗。
- **导出即单文件**：音频、照片、歌词、全部动画都内嵌在一个 HTML 里，CSP 收紧到 `default-src 'none'`，连外部请求都发不出去。

## 目录

```
app/launcher.cs       Windows 启动器源码（编译为 星轨歌词.exe，需与 app 目录同级）
app/studio.py         本机临时服务：静态资源、/inspect、/recognize、/status
app/engine.py         音频解码、人声分离、听写、歌词对齐
app/ui/scene.js       Canvas 三维螺旋渲染器（桌面版与导出页共用同一份代码）
app/ui/app.js         编辑界面、工程读写、离线 HTML 导出
app/ui/index.html     界面结构
使用说明.txt           面向使用者的完整说明
星轨示例.html          已导出的成品样例（原创八音盒配乐 + 示例诗句）
docs/                 README 用图
```

## 运行源码

需要 **Python 3.11（64 位）**，依赖版本来自随包运行时：

```bash
pip install av==16.1.0 ctranslate2==4.9.4 faster-whisper==1.2.1 onnxruntime==1.24.4 \
            opencc-python-reimplemented==0.1.7 mutagen==1.48.1 numpy==2.3.5
```

模型体积太大（约 530 MB），不入库，请自行放到下面两个位置：

| 路径 | 内容 | 来源 |
| --- | --- | --- |
| `app/models/small/` | faster-whisper small（CTranslate2 格式：`model.bin`、`config.json`、`tokenizer.json`、`vocabulary.txt`） | [Systran/faster-whisper-small](https://huggingface.co/Systran/faster-whisper-small) |
| `app/models/vocal.onnx` | UVR-MDX-NET-Voc_FT 人声分离 | [sherpa-onnx source-separation-models](https://github.com/k2-fsa/sherpa-onnx/releases/tag/source-separation-models) |

自检与启动：

```bash
python app/studio.py --check   # 校验模型体积、界面资源与解码链路
python app/studio.py           # 启动本机服务并在独立窗口打开界面
```

启动器 `app/launcher.cs` 用 `csc` 编译成 `星轨歌词.exe`（需要和 `app` 目录同级），它只做三件事：检查目录完整性、用 `pythonw` 起 `studio.py`、失败时弹提示。

## 工作原理

1. **听写 / 对齐**（`engine.py`）
   解码统一到 44.1 kHz 立体声；人声分离用 MDX ONNX 做 STFT 分块重叠相加；Whisper small 以 `word_timestamps` 出词级时间；若用户提供了全文，再用 `difflib` 的字级匹配块当锚点，把每一句的开头插值到时间轴上，并标出“未匹配、需核对”的句子。

2. **螺旋排版**（`scene.js`）
   所有字按宽度累加成一条一维长带，`project()` 用 `sqrt(core² + (1-core²)·u/span)` 反解每个字在锥面上的高度比，保证螺旋上字距均匀；圈数在 6.95～7.65 之间按剩余字数插值，让树始终被填满；尾部回退找到“能填满锥体的最短后缀”，所以结束画面停在一整句歌词上。

3. **导出**（`app.js`）
   `postcard()` 与 `StarTree()` 被 `toString()` 后原样写进 HTML，因此离线包不依赖任何第三方库，也不需要软件本体。

## 已知限制

- 单曲 ≤ 20 分钟、≤ 120 MB；歌词 ≤ 800 行 / 18000 字。
- 网页模式（直接打开 `app/ui/index.html`）只支持 MP3 + 带时间的 LRC；纯文本对齐和 AI 听写需要完整版。
- AI 听写可能漏句、错字或补出原曲没有的内容，请以试听校对为准。
- 「播放范围」的结束时间会同时影响排版：设定之后，起点晚于结束时间的句子不会进入树身。
- 当前版本号在启动器里仍是 1.0.0.0，说明文档写的是 1.6，尚未统一。

## 致谢

随包组件与它们的出处、许可要求见 [`app/组件来源.txt`](app/组件来源.txt)。演示配乐与示例诗句为本项目原创，制作时未打包任何参考视频或其音轨。

请仅使用你有权使用和分享的音乐、照片与歌词。

## 许可

本项目的代码**免费**发布：可以自由使用、修改、二次开发，也可以免费分享和分发。**不允许任何形式的二次售卖或收费分发，必须保持免费**；分发时请保留原作者信息与本仓库地址。

完整条款见 [LICENSE](LICENSE)。仓库内不含模型；若再分发模型文件，请另行核对各组件与模型的许可、声明与源代码提供要求。
