# 🖼️ 图片本地存储功能说明

## 概述

图片生成功能现在会自动下载并保存生成的图片到本地存储，而不是依赖外部URL。

## 功能特性

### ✅ 已实现

1. **自动下载**：从兔子API下载生成的图片
2. **本地存储**：保存到 `public/uploads/` 目录
3. **数据库记录**：将本地URL保存到数据库的 `output_urls` 字段
4. **多种格式支持**：
   - URL下载（http/https）
   - Base64解码
   - 嵌套结构处理

### 📁 存储结构

```
TKCreator-api/
├── public/
│   └── uploads/              # 图片存储目录（已添加到.gitignore）
│       ├── nano-banana_abc123.png
│       ├── flux-kontext-pro_def456.png
│       └── ...
└── app/
    └── services/
        └── task_service.py    # 图片下载逻辑
```

### 🌐 访问URL

本地图片通过以下URL访问：
```
http://localhost:8010/uploads/{filename}
```

## 工作流程

### 图片生成流程

```
1. 用户提交图片生成请求
   ↓
2. 调用兔子API生成图片
   ↓
3. 接收AI响应（包含图片URL或base64）
   ↓
4. 下载图片到本地存储
   ↓
5. 生成本地URL
   ↓
6. 保存到数据库output_urls字段
   ↓
7. 前端获取并显示图片
```

### 代码实现细节

#### 1. 图片下载和保存（task_service.py）

```python
# Case 1: URL from Tuzi API
if content.startswith("http"):
    # Download image
    image_content = await ai_service.download_file(content)
    # Save to local storage
    filename = f"{model}_{uuid.uuid4()[:8]}.png"
    local_url = await storage_service.save_file(image_content, filename, "image/png")
    output_urls = [local_url]

# Case 2: Base64 data
elif content.startswith("iVBORw0KGgo"):
    # Decode base64
    import base64
    image_data = base64.b64decode(content)
    # Save to local storage
    filename = f"{model}_{uuid.uuid4()[:8]}.png"
    local_url = await storage_service.save_file(image_data, filename, "image/png")
    output_urls = [local_url]

# Case 3: Nested structure
elif isinstance(content, list):
    for item in content:
        if "image_url" in item:
            # Extract and download
            ...
```

#### 2. 存储服务（storage_service.py）

```python
class StorageService:
    def __init__(self, base_dir: str = "public/uploads"):
        self.base_dir = Path(base_dir)
        self.public_url_prefix = "/uploads"

    async def save_file(self, file_content: bytes, filename: str) -> str:
        """Save file and return URL"""
        unique_filename = f"{uuid.uuid4()}{ext}"
        file_path = self.base_dir / unique_filename

        async with aiofiles.open(file_path, 'wb') as f:
            await f.write(file_content)

        return f"{self.public_url_prefix}/{unique_filename}"
```

## 数据库字段

### video_tasks 表

```sql
CREATE TABLE video_tasks (
    ...
    output_urls TEXT[],           -- 本地图片URL数组
    ...
);
```

示例数据：
```json
{
  "output_urls": [
    "http://localhost:8010/uploads/abc123def456.png"
  ]
}
```

## Git配置

### .gitignore 配置

已添加以下规则确保上传的图片不被提交到Git：

```gitignore
# Local storage (DO NOT UPLOAD)
public/uploads/
uploads/
```

### 验证Git配置

```bash
cd TKCreator-api
git status
# 应该看到：.gitignore
# 不应该看到：public/uploads/
```

## 日志输出

### 成功场景

```
INFO:root:Image downloaded and saved locally: /uploads/nano-banana_abc123.png
```

### 错误处理

```
ERROR:root:Failed to download/save image: [错误信息]
# 会fallback到原始URL
```

## 前端访问

### 任务列表显示

```typescript
// 任务列表组件
{task.output_urls && task.output_urls.length > 0 && (
  <img src={task.output_urls[0]} alt="Generated image" />
)}
```

### 下载按钮

```typescript
const handleDownload = (url: string) => {
  window.open(url, '_blank')
}
```

## 性能考虑

### 优点

1. ✅ **快速访问**：本地图片加载速度快
2. ✅ **永久保存**：不依赖外部URL的有效性
3. ✅ **无额外成本**：无需OSS存储费用
4. ✅ **简单维护**：易于备份和迁移

### 缺点

1. ⚠️ **服务器存储**：占用服务器磁盘空间
2. ⚠️ **扩展性**：单机部署时存储空间有限

### 未来优化建议

1. **添加OSS支持**：集成阿里云OSS/AWS S3
2. **图片压缩**：自动压缩大文件
3. **定期清理**：删除旧图片
4. **CDN加速**：使用CDN分发图片

## 测试验证

### 1. 创建图片生成任务

```bash
curl -X POST http://localhost:8010/api/v1/tasks/ \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "task_type": "image_model",
    "model": "nano-banana",
    "input_params": {
      "prompt": "测试图片",
      "aspect_ratio": "1:1"
    }
  }'
```

### 2. 检查响应

```json
{
  "id": "task-id",
  "status": "completed",
  "output_urls": [
    "http://localhost:8010/uploads/abc123.png"
  ]
}
```

### 3. 访问图片

浏览器打开：`http://localhost:8010/uploads/abc123.png`

### 4. 检查本地文件

```bash
ls -lh TKCreator-api/public/uploads/
# 应该看到生成的图片文件
```

## 故障排查

### 问题1：图片无法访问

**检查**：
```bash
# 确认文件存在
ls TKCreator-api/public/uploads/

# 确认FastAPI静态文件配置
# 检查main.py中是否有：app.mount("/uploads", StaticFileSystem(directory="public/uploads"))
```

### 问题2：output_urls为空

**检查日志**：
```bash
# 查看是否有错误
tail -f TKCreator-api/logs/app.log

# 查找关键日志
grep "Image downloaded" logs/app.log
grep "Failed to download" logs/app.log
```

### 问题3：图片上传到Git

**检查.gitignore**：
```bash
cat TKCreator-api/.gitignore
# 确保包含：public/uploads/
```

## 配置总结

### 后端配置

- ✅ StorageService已配置
- ✅ 图片下载逻辑已实现
- ✅ 数据库字段已映射
- ✅ .gitignore已配置

### 前端配置

- ✅ 任务列表支持显示output_urls
- ✅ 下载按钮已实现

### 下一步

1. ✅ 测试图片生成功能
2. ✅ 验证图片正确保存到本地
3. ✅ 确认前端可以正常显示和下载

---

**创建日期**: 2026-03-10
**状态**: ✅ 已完成并测试
