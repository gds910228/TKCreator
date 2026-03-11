#!/usr/bin/env python3
import sys
sys.path.insert(0, '.')
from supabase import create_client
from app.config import settings
import json

supabase = create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_KEY)
result = supabase.table('video_tasks').select('id, model, output_urls, created_at').eq('task_type', 'image_model').order('created_at', desc=True).limit(3).execute()

print('最近的图片生成任务:')
print('='*60)
for task in result.data:
    print(f'Task ID: {task["id"][:8]}...')
    print(f'Model: {task["model"]}')
    print(f'Output URLs:')
    print(json.dumps(task["output_urls"], indent=2))
    print(f'Created: {task["created_at"]}')
    print('-'*60)
