"""
Test video task creation after database migration
"""
import asyncio
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.services.ai_generation_service import ai_service
from app.schemas.user import AIModel
import json

async def test_models():
    """Test all AI models that should now work"""
    print("=" * 60)
    print("Testing Video Generation After Database Migration")
    print("=" * 60)

    test_cases = [
        {
            "name": "sora-2 (with seconds parameter)",
            "model": "sora-2",
            "seconds": "5",
            "prompt": "A cute cat playing with a ball"
        },
        {
            "name": "sora-2-pro (with seconds parameter)",
            "model": "sora-2-pro",
            "seconds": "10",
            "prompt": "A beautiful sunset over mountains"
        },
        {
            "name": "sora-2-4s (fixed duration, no seconds)",
            "model": "sora-2-4s",
            "prompt": "A dog running in the park"
        },
        {
            "name": "veo3",
            "model": "veo3",
            "prompt": "A car driving on a highway"
        },
        {
            "name": "veo3.1",
            "model": "veo3.1",
            "prompt": "A bird flying in the sky"
        }
    ]

    print(f"\n[INFO] Running {len(test_cases)} test cases...\n")

    successful = 0
    failed = 0

    for i, test in enumerate(test_cases, 1):
        print(f"\n{'=' * 60}")
        print(f"Test {i}/{len(test_cases)}: {test['name']}")
        print(f"{'=' * 60}")
        print(f"Model: {test['model']}")
        print(f"Prompt: {test['prompt'][:50]}...")

        try:
            # Prepare parameters
            kwargs = {
                "model": test['model'],
                "prompt": test['prompt']
            }

            # Add seconds parameter for sora-2 and sora-2-pro
            if 'seconds' in test:
                kwargs['seconds'] = test['seconds']

            # Call the API
            result = await ai_service.generate_video(**kwargs)

            # Check result
            if result and 'id' in result:
                print(f"\n[SUCCESS] Task created successfully!")
                print(f"   Task ID: {result['id']}")
                print(f"   Status: {result.get('status', 'unknown')}")
                print(f"   Model: {result.get('model', 'unknown')}")
                successful += 1
            else:
                print(f"\n[WARNING] Unexpected response format:")
                print(f"   {json.dumps(result, indent=2, ensure_ascii=False)}")
                failed += 1

        except Exception as e:
            print(f"\n[ERROR] Test failed: {str(e)}")
            failed += 1

    # Summary
    print("\n" + "=" * 60)
    print("TEST SUMMARY")
    print("=" * 60)
    print(f"Total tests: {len(test_cases)}")
    print(f"Successful: {successful} ✓")
    print(f"Failed: {failed} ✗")
    print("=" * 60)

    if successful == len(test_cases):
        print("\n[SUCCESS] All tests passed! Database migration successful.")
        return 0
    else:
        print(f"\n[WARNING] {failed} test(s) failed. Please check the errors above.")
        return 1

if __name__ == "__main__":
    exit_code = asyncio.run(test_models())
    sys.exit(exit_code)
