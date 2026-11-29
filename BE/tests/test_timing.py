# Quy tắc đo thời gian trong run_algorithm: chạy lại tối đa TIMING_REPEATS lần, lấy lần nhanh nhất,
# dừng sớm khi lần nhanh nhất đã từ REPEAT_BELOW_MS trở lên (mục 4.10.1 của báo cáo).
import pytest

from app import algorithms


def fake_with_runtimes(runtimes):
    calls = []

    def run(_G, _start, _goal):
        calls.append(1)
        return {"path": [], "distance_m": 0.0, "visited_count": 0, "visited_nodes": [],
                "runtime_ms": runtimes[len(calls) - 1]}

    return run, calls


@pytest.mark.parametrize(
    ("runtimes", "expected_calls", "expected_ms"),
    [
        ([5.0, 3.0, 4.0, 1.0, 2.0], 5, 1.0),  # chạy đủ 5 lần, lấy lần nhanh nhất
        ([150.0], 1, 150.0),  # lần đầu đã >= 100 ms nên không chạy lại
        ([90.0, 120.0, 110.0], 5, 90.0),  # lần nhanh nhất vẫn < 100 ms nên chạy tiếp
    ],
)
def test_run_algorithm_keeps_fastest_run(monkeypatch, runtimes, expected_calls, expected_ms):
    runtimes = runtimes + [999.0] * (algorithms.TIMING_REPEATS - len(runtimes))
    run, calls = fake_with_runtimes(runtimes)
    monkeypatch.setitem(algorithms.ALGORITHMS, "dijkstra", run)
    result = algorithms.run_algorithm("dijkstra", None, 1, 2)
    assert result["runtime_ms"] == expected_ms
    assert len(calls) == expected_calls
