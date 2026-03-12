# Flux模型API修复说明

## 问题描述

测试上传图片使用Flux模型时报错：
```
Error generating image: Server error '503 Service Unavailable' for url 'https://api.tu-zi.com/v1/images/generations'
Response content: {"error":{"message":"所有令牌分组 default 下对于模型 flux-kontext-pro 均无可用渠道，请更换分组尝试"}}
```

## 根本原因

Flux系列模型需要使用专用的Flux原生API端点和密钥，而之前错误地使用了Nano Banana的API端点。

**关键差异：**

| 特性 | Nano Banana | Flux系列 |
|------|-------------|----------|
| API端点 | `/v1/images/generations` | `/flux/v1/{model}` |
| API密钥分组 | default分组 | Flux原生分组 |
| 参数格式 | `model`, `prompt`, `size` | `prompt`, `width`, `height` |

## 修复内容

### 1. 配置文件更新

#### `app/config.py`
添加了Flux专用API密钥配置：
```python
FLUX_API_KEY: Optional[str] = None  # Flux原生分组密钥，用于Flux系列模型
```

#### `.env.example`
添加环境变量示例：
```bash
FLUX_API_KEY=
```

### 2. 服务层更新

#### `app/services/ai_generation_service.py`

**新增功能：**

1. **Flux模型检测方法**
   ```python
   def _is_flux_model(self, model: str) -> bool:
       """判断是否是Flux系列模型"""
   ```

2. **尺寸转换方法**
   ```python
   def _parse_size_to_dimensions(self, size: str) -> tuple[int, int]:
       """将比例尺寸转换为具体的像素尺寸"""
   ```

3. **Flux专用生成方法**
   ```python
   async def generate_image_flux(self, prompt: str, model: str = "flux-kontext-pro",
                                 size: str = "1:1", input_reference_urls: Optional[List[str]] = None,
                                 steps: int = 40, seed: Optional[int] = None) -> Dict[str, Any]:
       """使用Flux原生API生成图像"""
   ```

4. **智能路由逻辑**
   在 `generate_image` 方法中添加了模型检测：
   ```python
   if self._is_flux_model(model):
       logger.info(f"[INFO] Detected Flux model: {model}, using Flux native API")
       return await self.generate_image_flux(prompt, model, size, input_reference_urls)
   ```

**支持的Flux模型：**
- `bfl-flux-2-pro`
- `bfl-flux-2-max`
- `bfl-flux-2-flex`
- `flux-kontext-pro`
- `flux-kontext-max`

**Nano Banana模型保持不变：**
- `nano-banana`
- `nano-banana-pro`
- `nano-banana-pro-2k`
- `nano-banana-pro-4k`

## 配置步骤

### 1. 获取Flux API密钥

联系兔子API获取《flux 原生》分组的API密钥。

### 2. 更新环境变量

在 `TKCreator-api/.env` 文件中添加：
```bash
FLUX_API_KEY=your_flux_native_api_key_here
```

### 3. 重启服务

```bash
cd TKCreator-api
# 如果使用虚拟环境
source venv/bin/activate  # Linux/Mac
# 或
venv\Scripts\activate  # Windows

# 重启FastAPI服务
uvicorn app.main:app --reload
```

## 技术细节

### Flux API参数映射

| 用户参数 | Flux API参数 | 说明 |
|----------|-------------|------|
| `size` | `width`, `height` | 自动转换比例为具体像素 |
| `prompt` | `prompt` | 直接传递 |
| `input_reference_urls[0]` | `input_image` | 第一张参考图 |
| `input_reference_urls[1-7]` | `input_image_2`到`input_image_8` | 额外参考图 |
| - | `steps` | 默认40 |
| - | `seed` | 默认42 |
| - | `output_format` | 默认"jpeg" |

### 尺寸映射表

| 比例 | 像素尺寸 |
|------|----------|
| 1:1 | 1024x1024 |
| 16:9 | 1344x768 |
| 9:16 | 768x1344 |
| 4:3 | 1152x896 |
| 3:4 | 896x1152 |
| 2:3 | 768x1152 |
| 3:2 | 1152x768 |

## 测试验证

### 测试Nano Banana（确保不受影响）
```python
# 使用原有的Nano Banana模型
result = await ai_service.generate_image(
    prompt="a beautiful cat",
    model="nano-banana",
    size="1:1"
)
```

### 测试Flux模型
```python
# 使用Flux模型
result = await ai_service.generate_image(
    prompt="图中两个形象在赛跑",
    model="flux-kontext-pro",
    size="1:1"
)
```

### 测试Flux图生图
```python
# 使用Flux模型进行图生图
result = await ai_service.generate_image(
    prompt="基于参考图生成新版本",
    model="flux-kontext-pro",
    size="1:1",
    input_reference_urls=["https://example.com/reference.jpg"]
)
```

## 重要提示

1. **Flux URL有效期：** Flux模型返回的图片URL有效期约1小时，需尽快下载处理

2. **参考图限制：** 最多支持8张参考图（input_image + input_image_2到input_image_8）

3. **图片分辨率：** 输入图片建议最大2MP，支持最大20MB或2000万像素

4. **尺寸要求：** 输出宽度和高度必须是16的倍数

5. **API密钥分组：** 确保使用正确的密钥分组
   - Nano Banana: default分组
   - Flux: flux原生分组

## 日志输出

修复后会看到以下日志：

**Flux模型检测：**
```
[INFO] Detected Flux model: flux-kontext-pro, using Flux native API
[DEBUG] Flux image generation request:
  URL: https://api.tu-zi.com/flux/v1/flux-kontext-pro
  Model: flux-kontext-pro
  Size: 1024x1024
  Steps: 40
  Seed: 42
```

**Nano Banana模型（保持原有日志）：**
```
[DEBUG] Image generation request:
  URL: https://api.tu-zi.com/v1/images/generations
  Model: nano-banana
  Size: 1:1
```

## 兼容性

✅ **向后兼容：** 此修复完全向后兼容，不影响现有的Nano Banana模型调用

✅ **自动路由：** 系统会根据模型名称自动选择正确的API端点

✅ **错误隔离：** Flux和Nano Banana的API调用完全独立，互不影响

## 修复时间

2026-03-12

## 相关文档

- 兔子API文档: https://tuzi-api.apifox.cn/
- Flux API详细文档: 查看兔子API文档中的Flux部分
- Nano Banana文档: https://tuzi-api.apifox.cn/343646955e0
