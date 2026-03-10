# 支持的图片生成模型

本文档列出了 TKCreator API 支持的图片生成模型及其调用方式。

## API 接口

所有图片生成模型统一使用 `/v1/chat/completions` 接口。

### 请求格式

```json
{
  "model": "模型名称",
  "stream": false,
  "messages": [
    {
      "role": "user",
      "content": [
        {"type": "text", "text": "图片描述提示词"}
      ]
    }
  ],
  "size": "1:1"
}
```

## 支持的模型

### Nano Banana 系列

基于 Google Gemini 技术的图片生成模型。

**模型列表：**
- `nano-banana` - 基础版 (gemini-2.5-flash-image)
- `nano-banana-pro` - 专业版 (gemini-3-pro-image-preview)
- `nano-banana-pro-2k` - 专业版 2K 分辨率
- `nano-banana-pro-4k` - 专业版 4K 分辨率

**特点：**
- 中文显示效果出色，适合中文海报、文案类图片
- 图片清晰度高，单张图片约 1.5 MB
- 支持多种尺寸比例

**支持尺寸：**
- `1:1` - 正方形
- `2:3` - 竖版
- `3:2` - 横版
- `9:16` - 竖屏
- `16:9` - 横屏
- `4k` - 4K 分辨率（仅 pro 版本）
- `2k` - 2K 分辨率（仅 pro-2k 版本）

### Flux 系列

Flux AI 的图片生成模型。

**模型列表：**
- `flux-pro` - 专业版
- `flux-schnell` - 快速版
- `flux-dev` - 开发版

**特点：**
- 快速生成
- 高质量输出
- 支持多种艺术风格

**支持尺寸：**
- `1:1` - 正方形
- `2:3` - 竖版
- `3:2` - 横版
- `9:16` - 竖屏
- `16:9` - 横屏

## 图生图功能

如果需要参考图片进行图片生成，可以在 `messages[0]["content"]` 数组中添加图片 URL：

```json
{
  "model": "nano-banana-pro",
  "stream": false,
  "messages": [
    {
      "role": "user",
      "content": [
        {"type": "text", "text": "基于这张图片生成新版本"},
        {
          "type": "image_url",
          "image_url": {"url": "https://example.com/reference.jpg"}
        }
      ]
    }
  ],
  "size": "1:1"
}
```

注意：目前仅支持 1 张参考图片。

## 错误处理

常见错误：
1. **使用了错误的接口**：不要使用 `/v1/videos` 接口，这是视频生成的专用接口
2. **模型名称错误**：确保使用上面列出的正确模型名称
3. **尺寸参数错误**：不同模型支持的尺寸可能不同

## API 文档参考

- 兔子 API 文档：https://tuzi-api.apifox.cn/343646955e0
- Nano Banana 详细文档：https://api-gpt-ge.apifox.cn/345881374e0

## 更新日志

### 2026-03-10
- 修复了图片生成错误调用 `/v1/videos` 接口的问题
- 更新为使用正确的 `/v1/chat/completions` 接口
- 添加了对 Nano Banana 和 Flux 系列模型的完整支持
- 移除了 `async_mode` 参数，所有模型统一使用同步调用
