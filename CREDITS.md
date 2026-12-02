# Credits / 来源

- 音轨：用户指定的 `tzk-original-C-epic2-90s.mp3`，完整90秒。本项目不替换旋律、编曲或天气声，也不额外添加音效；最终AAC编码为规避真峰值过冲仅全轨−0.6dB安全衰减。使用权限由用户原音轨决定，不将其冒充CC0。
- 视觉及代码：本项目原创，React / Canvas / Remotion。无外部图片、视频、在线字体、第三方3D模型。视觉是空间音乐影像，不是15风格中的原片复刻；参考mg-styles关于共享时序、分层、随机seek和验收的工作流程。
- Remotion 4.0.539，使用受Remotion官方许可条款约束。
- Noto Sans CJK SC：SIL Open Font License 1.1；为片内中文生成woff2子集（字体集合index=2）。
- DejaVu Sans：DejaVu/Bitstream Vera许可。许可证副本见 `licenses/`。

## 原音频校验
见 `cues.json` 的 `audioSHA256`；`public/original-epic2.mp3` 是原文件字节复制。

## 字体复现
`public/fonts/`随工程打包。渲染前显式FontFace.load并等待loaded，不依赖系统字体或网络。
