"""Unit tests for the daily generation limit (cost control).

No network access: the pure judgement function needs no I/O, and the counter
test monkeypatches the module-level Supabase client with an in-memory fake.
"""

from __future__ import annotations

import os
import sys
import types
from datetime import datetime, timezone
from pathlib import Path

import pytest

_API_ROOT = Path(__file__).resolve().parents[1]


def _ensure_app_namespace_package() -> None:
    if str(_API_ROOT) not in sys.path:
        sys.path.insert(0, str(_API_ROOT))
    existing = sys.modules.get("app")
    if existing is not None and getattr(existing, "__file__", None):
        for name in [n for n in list(sys.modules) if n == "app" or n.startswith("app.")]:
            del sys.modules[name]
    if "app" not in sys.modules:
        pkg = types.ModuleType("app")
        pkg.__path__ = [str(_API_ROOT / "app")]
        sys.modules["app"] = pkg


_ensure_app_namespace_package()

# Dev-safe placeholders so app.config Settings can validate without real secrets.
os.environ.setdefault("SUPABASE_URL", "https://example.supabase.co")
os.environ.setdefault("SUPABASE_ANON_KEY", "dev-anon")
os.environ.setdefault("SUPABASE_SERVICE_KEY", "dev-service")
os.environ.setdefault("SUPABASE_DB_URL", "postgresql://dev/dev")
os.environ.setdefault("JWT_SECRET", "dev-secret")

from app.core.exceptions import AIServiceException  # noqa: E402
from app.services.task_service import (  # noqa: E402
    DAILY_LIMIT_REASON_PER_USER,
    DAILY_LIMIT_REASON_TOTAL,
    daily_window_start_iso,
    is_daily_limit_exceeded,
)

# ``app.services.task_service`` as a package attribute is the service *instance*
# (re-exported by app/services/__init__.py), so resolve the module explicitly
# from sys.modules to reach the module-level ``supabase`` and ``settings``.
import importlib  # noqa: E402

ts = importlib.import_module("app.services.task_service")


# --------------------------------------------------------------------- fakes
class _FakeSupabase:
    """Minimal Supabase stand-in for ``_count_today_tasks``."""

    def __init__(self, count: int = 0, error: Exception | None = None):
        self.count = count
        self.error = error
        self.table_name: str | None = None
        self.filters: dict = {}
        self.count_mode = None
        self.executed = 0

    def table(self, name: str):
        self.table_name = name
        return self

    def select(self, *_args, count=None):
        self.count_mode = count
        return self

    def gte(self, column, value):
        self.filters[column] = value
        return self

    def eq(self, column, value):
        self.filters[column] = value
        return self

    def execute(self):
        self.executed += 1
        if self.error is not None:
            raise self.error
        return types.SimpleNamespace(count=self.count, data=[])


@pytest.fixture
def limit_settings(monkeypatch):
    """Pin the two limit settings to explicit values for each test."""

    def apply(per_user: int, total: int):
        monkeypatch.setattr(ts.settings, "DAILY_TASK_LIMIT_PER_USER", per_user)
        monkeypatch.setattr(ts.settings, "DAILY_TASK_LIMIT_TOTAL", total)

    return apply


# --------------------------------------------------------- pure judgement fn
def test_within_limits_returns_none():
    assert is_daily_limit_exceeded(3, 20, 10, 100) is None


def test_per_user_limit_exceeded():
    assert is_daily_limit_exceeded(10, 20, 10, 100) == DAILY_LIMIT_REASON_PER_USER


def test_total_limit_exceeded():
    assert is_daily_limit_exceeded(3, 100, 10, 100) == DAILY_LIMIT_REASON_TOTAL


def test_zero_limits_are_unlimited():
    assert is_daily_limit_exceeded(999, 999, 0, 0) is None


def test_negative_limits_treated_as_unlimited():
    assert is_daily_limit_exceeded(999, 999, -1, -1) is None


def test_exactly_at_limit_is_exceeded_boundary():
    """Boundary decision: count == limit blocks the *next* task.

    The check runs before inserting, so a user who already created exactly
    ``limit`` tasks today cannot create another one. At most ``limit`` tasks per
    day are therefore allowed (limit-1 is still allowed).
    """
    assert is_daily_limit_exceeded(9, 0, 10, 0) is None  # 9 < 10 -> allowed
    assert is_daily_limit_exceeded(10, 0, 10, 0) == DAILY_LIMIT_REASON_PER_USER  # 10th blocks 11th


def test_per_user_reason_wins_over_total():
    assert is_daily_limit_exceeded(10, 100, 10, 100) == DAILY_LIMIT_REASON_PER_USER


def test_total_limit_independent_of_per_user():
    # per-user fine, whole-site exhausted
    assert is_daily_limit_exceeded(1, 100, 10, 100) == DAILY_LIMIT_REASON_TOTAL


# ------------------------------------------------------------ day boundary
def test_daily_window_start_is_utc8_midnight():
    # 2024-01-02 05:00 UTC == 2024-01-02 13:00 UTC+8 -> window start 00:00 UTC+8
    now = datetime(2024, 1, 2, 5, 0, tzinfo=timezone.utc)
    start = daily_window_start_iso(now)
    parsed = datetime.fromisoformat(start)
    assert parsed.astimezone(timezone.utc) == datetime(2024, 1, 1, 16, 0, tzinfo=timezone.utc)


def test_daily_window_start_uses_utc8_day_not_utc_day():
    # 2024-01-01 17:30 UTC is already 2024-01-02 01:30 in UTC+8.
    now = datetime(2024, 1, 1, 17, 30, tzinfo=timezone.utc)
    start = daily_window_start_iso(now)
    parsed = datetime.fromisoformat(start).astimezone(timezone.utc)
    assert parsed == datetime(2024, 1, 1, 16, 0, tzinfo=timezone.utc)


# ------------------------------------------------------------- count query
def test_count_today_tasks_applies_user_filter(monkeypatch):
    fake = _FakeSupabase(count=4)
    monkeypatch.setattr(ts, "supabase", fake)

    assert ts.task_service._count_today_tasks("user-1") == 4
    assert fake.table_name == "video_tasks"
    assert fake.count_mode == "exact"
    assert fake.filters.get("user_id") == "user-1"
    assert "created_at" in fake.filters  # only tasks created within today's window


def test_count_today_tasks_without_user_counts_whole_site(monkeypatch):
    fake = _FakeSupabase(count=42)
    monkeypatch.setattr(ts, "supabase", fake)

    assert ts.task_service._count_today_tasks() == 42
    assert "user_id" not in fake.filters


# --------------------------------------------------- enforcement integration
def test_check_daily_limit_per_user_raises_429(monkeypatch, limit_settings):
    limit_settings(10, 0)
    fake = _FakeSupabase(count=10)
    monkeypatch.setattr(ts, "supabase", fake)

    with pytest.raises(AIServiceException) as excinfo:
        ts.task_service._check_daily_limit("user-1")
    assert excinfo.value.error_code == "DAILY_LIMIT_EXCEEDED"
    assert excinfo.value.status_code == 429
    assert "个人" in excinfo.value.detail and "上限 10 次/天" in excinfo.value.detail


def test_check_daily_limit_total_raises_429(monkeypatch, limit_settings):
    limit_settings(0, 100)
    fake = _FakeSupabase(count=100)
    monkeypatch.setattr(ts, "supabase", fake)

    with pytest.raises(AIServiceException) as excinfo:
        ts.task_service._check_daily_limit("user-1")
    assert excinfo.value.error_code == "DAILY_LIMIT_EXCEEDED"
    assert excinfo.value.status_code == 429
    assert "全站" in excinfo.value.detail and "上限 100 次/天" in excinfo.value.detail


def test_check_daily_limit_within_quota_passes(monkeypatch, limit_settings):
    limit_settings(10, 100)
    fake = _FakeSupabase(count=0)
    monkeypatch.setattr(ts, "supabase", fake)

    ts.task_service._check_daily_limit("user-1")  # must not raise


def test_check_daily_limit_disabled_skips_query(monkeypatch, limit_settings):
    limit_settings(0, 0)
    fake = _FakeSupabase(count=999)
    monkeypatch.setattr(ts, "supabase", fake)

    ts.task_service._check_daily_limit("user-1")
    assert fake.executed == 0  # no limits -> no query at all


def test_check_daily_limit_counter_failure_fails_open(monkeypatch, limit_settings, caplog):
    limit_settings(10, 0)
    fake = _FakeSupabase(error=RuntimeError("db down"))
    monkeypatch.setattr(ts, "supabase", fake)

    with caplog.at_level("ERROR"):
        ts.task_service._check_daily_limit("user-1")  # must not raise
    assert any("Daily limit counter query failed" in r.message for r in caplog.records)
