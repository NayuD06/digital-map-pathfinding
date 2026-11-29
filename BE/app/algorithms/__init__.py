# Chọn thuật toán theo tên. routes.py chỉ gọi run_algorithm, không gọi trực tiếp từng thuật toán.
from app.algorithms.astar import astar
from app.algorithms.dijkstra import dijkstra

ALGORITHMS = {
    "dijkstra": dijkstra,
    "astar": astar,
}

# Thời gian chạy chỉ vài ms nên dễ nhiễu: chạy lại tối đa 5 lần và lấy lần nhanh nhất.
TIMING_REPEATS = 5
# Lần chạy từ 100 ms trở lên (tuyến dài) ít bị nhiễu, không cần chạy lại.
REPEAT_BELOW_MS = 100


def run_algorithm(name: str, G, start, goal) -> dict:
    """Chạy thuật toán `name` từ node `start` tới node `goal`.

    Mọi thuật toán trả về cùng một cấu trúc:
        {
            "path": [node_id, ...],
            "distance_m": float,
            "visited_count": int,
            "visited_nodes": [node_id, ...],   # theo thứ tự duyệt
            "runtime_ms": float,
        }
    Không có đường đi thì ném NoPathError (app.algorithms.utils).
    Kết quả trả về là lần chạy nhanh nhất theo quy tắc TIMING_REPEATS, REPEAT_BELOW_MS.
    """
    best = ALGORITHMS[name](G, start, goal)
    for _ in range(TIMING_REPEATS - 1):
        if best["runtime_ms"] >= REPEAT_BELOW_MS:
            break
        result = ALGORITHMS[name](G, start, goal)
        if result["runtime_ms"] < best["runtime_ms"]:
            best = result
    return best
