"""
检查Flux API配置是否正确
运行此脚本来验证FLUX_API_KEY是否被正确加载
"""
import sys
from pathlib import Path

# 添加项目路径
sys.path.insert(0, str(Path(__file__).parent))

from app.config import settings

def check_config():
    """检查配置"""
    print("=" * 70)
    print("FLUX API 配置检查")
    print("=" * 70)

    # 检查FLUX_API_KEY
    print("\n1. 检查FLUX_API_KEY:")
    if settings.FLUX_API_KEY:
        print(f"   ✓ FLUX_API_KEY 已配置")
        print(f"   长度: {len(settings.FLUX_API_KEY)} 字符")
        print(f"   前10字符: {settings.FLUX_API_KEY[:10]}...")
        print(f"   后10字符: ...{settings.FLUX_API_KEY[-10:]}")
    else:
        print("   ✗ FLUX_API_KEY 未配置或为空")
        print("   问题: .env文件中可能没有设置FLUX_API_KEY")
        print("   解决: 在.env文件中添加: FLUX_API_KEY=your_key_here")

    # 检查NANO_BANANA_API_KEY
    print("\n2. 检查NANO_BANANA_API_KEY:")
    if settings.NANO_BANANA_API_KEY:
        print(f"   ✓ NANO_BANANA_API_KEY 已配置")
        print(f"   前10字符: {settings.NANO_BANANA_API_KEY[:10]}...")
    else:
        print("   ✗ NANO_BANANA_API_KEY 未配置")

    # 检查密钥是否相同
    print("\n3. 密钥对比:")
    if settings.FLUX_API_KEY and settings.NANO_BANANA_API_KEY:
        if settings.FLUX_API_KEY == settings.NANO_BANANA_API_KEY:
            print("   ⚠ 警告: FLUX_API_KEY 和 NANO_BANANA_API_KEY 相同")
            print("   这意味着Flux模型和Nano Banana模型使用相同的密钥")
            print("   根据兔子API文档，它们应该使用不同的分组密钥")
        else:
            print("   ✓ FLUX_API_KEY 和 NANO_BANANA_API_KEY 不同（正确）")

    # 检查.env文件路径
    print("\n4. 配置文件检查:")
    env_file = Path(__file__).parent / ".env"
    if env_file.exists():
        print(f"   ✓ .env文件存在: {env_file}")
        # 读取.env文件并检查FLUX_API_KEY行
        with open(env_file, 'r', encoding='utf-8') as f:
            lines = f.readlines()
            flux_key_found = False
            for line in lines:
                if line.startswith('FLUX_API_KEY='):
                    flux_key_found = True
                    key_value = line.split('=', 1)[1].strip()
                    if key_value:
                        print(f"   ✓ .env文件中找到FLUX_API_KEY配置")
                        print(f"   值长度: {len(key_value)} 字符")
                    else:
                        print(f"   ✗ .env文件中FLUX_API_KEY值为空")
                        print(f"   行内容: {line.strip()}")
                    break
            if not flux_key_found:
                print("   ✗ .env文件中未找到FLUX_API_KEY配置")
                print("   请添加: FLUX_API_KEY=your_flux_native_key_here")
    else:
        print(f"   ✗ .env文件不存在: {env_file}")

    # 总结
    print("\n" + "=" * 70)
    print("诊断总结:")
    print("=" * 70)

    if not settings.FLUX_API_KEY:
        print("\n【问题】FLUX_API_KEY未正确配置")
        print("\n【解决方案】")
        print("1. 打开 TKCreator-api/.env 文件")
        print("2. 添加或修改这一行:")
        print("   FLUX_API_KEY=你的flux原生分组密钥")
        print("3. 保存文件")
        print("4. 重启FastAPI服务:")
        print("   - 停止当前运行的服务 (Ctrl+C)")
        print("   - 重新运行: uvicorn app.main:app --reload")
        print("\n【重要】")
        print("- 确保使用《flux 原生》分组的密钥，而不是default分组")
        print("- NANO_BANANA_API_KEY使用的是default分组")
        print("- 这两个密钥应该是不同的")
    elif settings.FLUX_API_KEY == settings.NANO_BANANA_API_KEY:
        print("\n【问题】FLUX_API_KEY和NANO_BANANA_API_KEY使用相同的密钥")
        print("\n【解决方案】")
        print("1. 联系兔子API获取《flux 原生》分组的专用密钥")
        print("2. 在.env文件中设置不同的值:")
        print("   NANO_BANANA_API_KEY=default分组的密钥")
        print("   FLUX_API_KEY=flux原生分组的密钥")
        print("3. 重启服务")
    else:
        print("\n✓ 配置看起来正确！")
        print("\n如果仍然出现503错误，可能的原因:")
        print("1. FLUX_API_KEY的值不正确（不是flux原生分组）")
        print("2. 需要联系兔子API确认密钥分组")
        print("3. 检查后端日志查看更详细的错误信息")

    print("\n" + "=" * 70)

if __name__ == "__main__":
    check_config()
