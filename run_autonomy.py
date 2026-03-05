#!/usr/bin/env python3
"""
TKCreator AI Autonomous Development System 2.0
AI 自治开发系统 - 自动化引擎

This script orchestrates the AI development process by:
1. Reading feature_list.json for pending tasks
2. Spawning Claude Code agents to complete each task
3. Validating task completion
4. Managing state transitions
"""

import json
import subprocess
import time
import os
import sys
from datetime import datetime
from typing import Optional, Dict, Any

# Configuration
MAX_LOOPS = 50
TIMEOUT_SECONDS = 600  # 10 minutes per task
PROJECT_ROOT = "/Users/binggan/Documents/tiktok"
CLAUDE_CLI = "claude"


def log(message: str):
    """Log message with timestamp"""
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    print(f"[{timestamp}] {message}")

    # Also append to progress.txt
    with open(f"{PROJECT_ROOT}/progress.txt", "a") as f:
        f.write(f"\n[{timestamp}] {message}")


def read_feature_list() -> Dict[str, Any]:
    """Read the feature list JSON file"""
    with open(f"{PROJECT_ROOT}/feature_list.json", "r") as f:
        return json.load(f)


def save_feature_list(data: Dict[str, Any]):
    """Save the feature list JSON file"""
    with open(f"{PROJECT_ROOT}/feature_list.json", "w") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)


def get_next_task(features: list) -> Optional[Dict[str, Any]]:
    """Get the highest priority pending task"""
    pending_tasks = [f for f in features if f.get("status") == "pending"]

    if not pending_tasks:
        return None

    # Sort by priority (P0 > P1 > P2)
    priority_order = {"P0": 0, "P1": 1, "P2": 2}
    pending_tasks.sort(key=lambda x: priority_order.get(x.get("priority", "P2"), 2))

    return pending_tasks[0]


def update_task_status(feature_list: Dict, task_id: str, status: str, passes: bool = False):
    """Update task status in feature list"""
    for feature in feature_list["features"]:
        if feature["id"] == task_id:
            feature["status"] = status
            feature["passes"] = passes
            break
    save_feature_list(feature_list)


def run_agent_cycle(task: Dict[str, Any]) -> bool:
    """
    Execute one AI development cycle for a task
    Returns True if successful, False otherwise
    """
    task_id = task["id"]
    task_desc = task["description"]

    log(f"🚀 Starting task {task_id}: {task_desc}")

    # Construct the prompt for Claude Code
    prompt = f"""根据 CLAUDE.md 的指引，请完成任务 {task_id}：{task_desc}

任务详情:
- 任务 ID: {task_id}
- 类别：{task.get('category', 'unknown')}
- 优先级：{task.get('priority', 'P2')}
- 步骤：{', '.join(task.get('steps', []))}

重要要求:
1. 先运行 init.sh 启动开发环境
2. 严格按 CLAUDE.md 的工作流执行
3. 完成后必须验证功能正常工作
4. 更新 feature_list.json 中该任务状态为 completed
5. 在 progress.txt 中记录完成日志
6. 提交 Git Commit

如果遇到问题无法解决，请详细记录错误信息并停止。
"""

    # Run Claude Code with the prompt
    cmd = [
        CLAUDE_CLI,
        prompt
    ]

    try:
        log(f"🤖 Spawning AI agent for {task_id}...")

        # Change to project root
        os.chdir(PROJECT_ROOT)

        # Run the command with timeout
        result = subprocess.run(
            cmd,
            timeout=TIMEOUT_SECONDS,
            capture_output=True,
            text=True
        )

        # Log the output
        log_file = f"{PROJECT_ROOT}/logs/cycle_{task_id}.log"
        os.makedirs(os.path.dirname(log_file), exist_ok=True)

        with open(log_file, "w") as f:
            f.write(f"=== STDOUT ===\n{result.stdout}\n\n=== STDERR ===\n{result.stderr}")

        if result.returncode != 0:
            log(f"❌ Task {task_id} failed with return code {result.returncode}")
            log(f"   See log: {log_file}")
            return False

        # Verify task completion by checking feature_list.json
        feature_list = read_feature_list()
        updated_task = next((f for f in feature_list["features"] if f["id"] == task_id), None)

        if updated_task and updated_task.get("status") == "completed":
            log(f"✅ Task {task_id} completed successfully")
            return True
        else:
            log(f"⚠️ Task {task_id} did not update status to completed")
            return False

    except subprocess.TimeoutExpired:
        log(f"⏰ Task {task_id} timed out after {TIMEOUT_SECONDS} seconds")
        return False
    except Exception as e:
        log(f"❌ Error running task {task_id}: {str(e)}")
        return False


def self_heal(task_id: str):
    """
    Attempt to recover from a failed task
    This could involve rolling back changes or analyzing the error
    """
    log(f"🔧 Attempting self-heal for {task_id}...")

    # Git status check
    try:
        result = subprocess.run(
            ["git", "status", "--short"],
            capture_output=True,
            text=True,
            cwd=PROJECT_ROOT
        )

        if result.stdout.strip():
            log(f"📋 Uncommitted changes detected:")
            log(result.stdout)

            # Option to reset or keep changes
            # For now, just log the situation
            log("⚠️  Please review uncommitted changes manually")
    except Exception as e:
        log(f"⚠️  Could not check git status: {e}")


def main():
    """Main execution loop"""
    log("=" * 60)
    log("TKCreator AI Autonomous Development System 2.0")
    log("Starting autonomous development loop...")
    log("=" * 60)

    # Create logs directory
    os.makedirs(f"{PROJECT_ROOT}/logs", exist_ok=True)

    for loop_num in range(1, MAX_LOOPS + 1):
        log(f"\n--- Loop {loop_num}/{MAX_LOOPS} ---")

        # Read current feature list
        feature_list = read_feature_list()

        # Get next pending task
        task = get_next_task(feature_list["features"])

        if not task:
            log("🎉 All tasks completed! Exiting...")
            break

        task_id = task["id"]

        # Update task status to in_progress
        update_task_status(feature_list, task_id, "in_progress")

        # Execute the task
        success = run_agent_cycle(task)

        if not success:
            log(f"⚠️  Task {task_id} failed, attempting self-heal...")
            self_heal(task_id)

            # Reset task status to pending for retry
            feature_list = read_feature_list()
            update_task_status(feature_list, task_id, "pending")

            # Ask user if they want to continue or stop
            log("🛑 Stopping for manual review. Run again to retry failed task.")
            break

        # Cooldown between tasks to prevent rate limiting
        if loop_num < MAX_LOOPS:
            log("⏳ Cooling down for 5 seconds...")
            time.sleep(5)

    log("\n" + "=" * 60)
    log("Autonomous development session completed")
    log("=" * 60)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        log("\n🛑 Interrupted by user")
        sys.exit(0)
