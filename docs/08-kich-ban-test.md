# Kịch bản kiểm thử các chức năng

Tài liệu này liệt kê các ca kiểm thử cho toàn bộ chức năng của dự án, gồm kiểm thử tự động (pytest, CI), API backend và giao diện frontend. Nội dung bám theo mã nguồn nhánh `main` (commit `a4b005a`) và báo cáo cuối kì bản "Theo code main (v2)": Bảng 3.1 (F1–F9), Bảng 4.6 (71 ca pytest) và Bảng 4.7 (benchmark 100 cặp, seed 42).

Các giá trị mong đợi trong tài liệu được đo ngày 30/11/2026 trên bản đồ Quận 1 từ tệp cache `BE/data/district-1-ho-chi-minh-city-vietnam.graphml` (913 nút, 1.951 cạnh sau khi lọc). Nếu tải lại bản đồ mới từ OpenStreetMap, số nút, độ dài và số nút đã duyệt có thể lệch một chút. Khi đó, so sánh theo quan hệ: Dijkstra và A\* cùng độ dài, A\* duyệt ít nút hơn hoặc bằng Dijkstra.

Thời gian chạy (`runtime_ms`) phụ thuộc máy và từng lần chạy, nên chỉ ghi lại để tham khảo, không dùng làm điều kiện đạt.

## Mục lục

1. [Chuẩn bị môi trường](#1-chuẩn-bị-môi-trường)
2. [Dữ liệu kiểm thử dùng chung](#2-dữ-liệu-kiểm-thử-dùng-chung)
3. [Kiểm thử tự động (pytest, build, CI)](#3-kiểm-thử-tự-động-pytest-build-ci)
4. [Kiểm thử API backend](#4-kiểm-thử-api-backend)
5. [Kiểm thử giao diện frontend](#5-kiểm-thử-giao-diện-frontend)
6. [Kịch bản đầu cuối](#6-kịch-bản-đầu-cuối)
7. [Ghi nhận hiệu năng](#7-ghi-nhận-hiệu-năng)
8. [Phần chưa kiểm được bằng tay](#8-phần-chưa-kiểm-được-bằng-tay)
9. [Biên bản chạy kiểm thử](#9-biên-bản-chạy-kiểm-thử)

Quy ước mã ca:

| Tiền tố | Nhóm | Chức năng trong Bảng 3.1 |
|---|---|---|
| `AT` | Kiểm thử tự động | Tất cả |
| `API` | Gọi API backend trực tiếp | F1, F3, F5, F7, F8 |
| `FE-MAP` | Xem bản đồ | F1 |
| `FE-PT` | Chọn điểm | F2 |
| `FE-RT` | Tìm đường | F3 |
| `FE-VS` | Xem nút đã duyệt | F4 |
| `FE-CMP` | So sánh | F5 |
| `FE-ADR` | Tìm địa chỉ | F6 |
| `FE-BM` | Benchmark | F7 |
| `FE-ERR` | Thông báo lỗi | F8 |
| `FE-ACC` | Tài khoản | F9 |
| `FE-FAV` | Địa điểm yêu thích | F9 |
| `FE-MOCK` | Chế độ dữ liệu giả | Hỗ trợ phát triển |
| `FE-RES` | Màn hình hẹp | Yêu cầu phi chức năng 3.2.3 |
| `E2E` | Kịch bản đầu cuối | Nhiều chức năng |
| `PERF` | Ghi nhận hiệu năng | Yêu cầu phi chức năng 3.2.2 |

---

## 1. Chuẩn bị môi trường

### 1.1. Backend

```bash
cd BE
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt ruff
copy .env.example .env
uvicorn app.main:app --port 8000
```

`.env.example` mặc định dùng Quận 1 (`PLACE_NAME=District 1, Ho Chi Minh City, Vietnam`, `GRAPH_CACHE_PATH=data/graph.graphml`). Nếu `BE/.env` trên máy đang trỏ tới bản đồ khác (ví dụ toàn TP.HCM), không cần sửa file, chỉ cần đặt biến môi trường trước khi chạy để dùng đúng tệp Quận 1 của nhóm (PowerShell):

```powershell
$env:PLACE_NAME = "District 1, Ho Chi Minh City, Vietnam"
$env:GRAPH_CACHE_PATH = "data/district-1-ho-chi-minh-city-vietnam.graphml"
uvicorn app.main:app --port 8000
```

Kiểm tra: mở http://localhost:8000/health thấy `{"status":"ok"}`. Trang http://localhost:8000/docs dùng để gọi thử API.

### 1.2. Frontend

```bash
cd FE
npm install
copy .env.example .env
npm run dev
```

Mở **http://localhost:5173** (dùng `localhost`, không dùng `127.0.0.1`, vì CORS mặc định chỉ cho phép `http://localhost:5173`).

### 1.3. Công cụ và điều kiện

- Trình duyệt Chrome hoặc Edge, có DevTools (F12) để xem Network, Application > Local Storage và giả lập màn hình điện thoại.
- Có Internet: bản đồ nền lấy từ `tile.openstreetmap.org`, tìm địa chỉ và tra tên điểm qua `nominatim.openstreetmap.org`.
- Gọi API bằng trang `/docs` (nút **Try it out**) hoặc `curl.exe` trong PowerShell. Ví dụ:

```powershell
curl.exe "http://localhost:8000/api/route?algo=astar&from_lat=10.7725&from_lng=106.6980&to_lat=10.7767&to_lng=106.7031"
curl.exe -X POST "http://localhost:8000/api/benchmark?n=100&seed=42"
```

- Tài khoản mẫu (chỉ dùng trên localhost, khai báo trong `FE/src/api/sampleAccounts.js`), mật khẩu chung `123456789`:

| Họ tên | Email |
|---|---|
| Nguyễn Minh Anh | `minhanh@example.test` |
| Trần Gia Huy | `giahuy@example.test` |
| Lê Ngọc Linh | `ngoclinh@example.test` |
| Phạm Bảo Ngọc | `baongoc@example.test` |
| Võ Quốc Bảo | `quocbao@example.test` |

Muốn làm sạch dữ liệu tài khoản và yêu thích trước khi test: DevTools > Application > Local Storage > `http://localhost:5173`, xóa các khóa bắt đầu bằng `its-map-demo-`, rồi tải lại trang.

---

## 2. Dữ liệu kiểm thử dùng chung

### 2.1. Tọa độ

| Ký hiệu | Vị trí | Tọa độ (lat, lng) | Ghi chú |
|---|---|---|---|
| P1 | Chợ Bến Thành | 10.7725, 106.6980 | Có nút gợi ý trên giao diện |
| P2 | Nhà hát Thành phố | 10.7767, 106.7031 | Có nút gợi ý |
| P3 | Dinh Độc Lập | 10.7770, 106.6953 | Có nút gợi ý |
| P4 | Nhà thờ Đức Bà | 10.7798, 106.6990 | Có nút gợi ý |
| P5 | Điểm A của Hình 4.3 (phía bắc) | 10.7870, 106.7050 | Tuyến dài |
| P6 | Điểm B của Hình 4.3 (phía nam) | 10.7620, 106.6980 | Tuyến dài |
| N1 | Phía tây khung bao Quận 1 | 10.7750, 106.6760 | Ngoài vùng bản đồ (Hình 4.2) |
| N2 | Hà Nội | 21.0285, 105.8542 | Ngoài vùng bản đồ |
| N3 | Sát mép nam khung bao | 10.7539378, 106.6818282 | Ngoài khung bao 0,0000001 độ |
| G1 | Góc đông nam khung bao | 10.7540, 106.7125 | Trong khung bao nhưng xa đường, nút gần nhất cách khoảng 1,8 km |

### 2.2. Thông tin bản đồ Quận 1

| Trường | Giá trị mong đợi |
|---|---|
| `place_name` | `District 1, Ho Chi Minh City, Vietnam` |
| `node_count` / `edge_count` | 913 / 1951 (Bảng 4.4) |
| `bbox` [south, west, north, east] | `[10.7539379, 106.6818282, 10.7963239, 106.7126395]` |
| `center` | `[10.7751309, 106.69723385]` |

### 2.3. Kết quả tìm đường mong đợi

| Cặp | Thuật toán | `distance_m` | Hiển thị trên giao diện | `visited_count` | Số điểm trong `path` |
|---|---|---|---|---|---|
| P1 → P2 | Dijkstra | ≈ 1419,0 | 1,42 km | 264 | 13 |
| P1 → P2 | A\* | ≈ 1419,0 | 1,42 km | 29 | 13 |
| P3 → P4 | Dijkstra | ≈ 360,4 | 360 m | 13 | 5 |
| P3 → P4 | A\* | ≈ 360,4 | 360 m | 5 | 5 |
| P5 → P6 | Dijkstra | ≈ 3454,8 | 3,45 km | 748 | 44 |
| P5 → P6 | A\* | ≈ 3454,8 | 3,45 km | 285 | 44 |

Với P1 → P2, nút bắt đầu của tuyến là `[10.7721929, 106.6975561]` và nút cuối là `[10.7763893, 106.7027286]`, tức là tọa độ bấm đã được gắn về nút gần nhất.

---

## 3. Kiểm thử tự động (pytest, build, CI)

| Mã | Ca kiểm thử | Bước thực hiện | Dữ liệu | Kết quả mong đợi |
|---|---|---|---|---|
| AT-01 | Kiểm tra code bằng Ruff | 1. `cd BE`<br>2. `ruff check .` | Mã nguồn BE | `All checks passed!`, không có lỗi |
| AT-02 | Kiểm tra cú pháp | `python -m compileall -q app tests` | Mã nguồn BE | Không in lỗi, mã thoát 0 |
| AT-03 | Chạy toàn bộ pytest khi có cache bản đồ | 1. Đặt `GRAPH_CACHE_PATH` trỏ tới tệp Quận 1 (mục 1.1)<br>2. `pytest -q` | 71 ca trong `BE/tests/` | `71 passed` (Bảng 4.6: 71/71 ca đạt) |
| AT-04 | Chạy pytest khi chưa có cache bản đồ | 1. Để `GRAPH_CACHE_PATH` trỏ tới tệp không tồn tại<br>2. `pytest -q -rs` | Không có tệp GraphML | `70 passed, 1 skipped`, ca bỏ qua là `test_real_map` với lý do "Chưa có cache bản đồ thật" |
| AT-05 | Chạy theo nhóm | `pytest -v tests/test_algorithms.py` (lần lượt với từng tệp) | Các tệp test | Số ca đạt khớp bảng 3.1 bên dưới |
| AT-06 | Build frontend | 1. `cd FE`<br>2. `npm ci`<br>3. `npm run build` | Mã nguồn FE | Build thành công (`✓ built in …`), tạo thư mục `FE/dist/` |
| AT-07 | Backend CI | Push lên nhánh hoặc mở Pull Request vào `main` | Workflow `.github/workflows/backend-ci.yml` | Job "Backend CI" xanh: Ruff, compileall và pytest đều đạt |
| AT-08 | Frontend CI | Như AT-07 | Workflow `.github/workflows/frontend-ci.yml` | Job "Frontend CI" xanh: `npm ci`, `npm run build`, lưu artifact `fe-dist` |

### 3.1. Đối chiếu 71 ca pytest với Bảng 4.6

| Nhóm (Bảng 4.6) | Số ca | Tệp và hàm test |
|---|---|---|
| Hàm hỗ trợ | 10 | `test_algorithms.py`: `test_haversine_*` (4), `test_reconstruct_*` (2), `test_nearest_node`, `test_neighbors_*` (2); `test_graph_loader.py`: `test_nearest_node_uses_geographic_distance` |
| Đồ thị nhỏ có đáp án | 23 | `test_algorithms.py`: `test_small_graph`, `test_parallel_edges`, `test_same_start_goal`, `test_no_path`, `test_disconnected_graph`, `test_invalid_node`, `test_result_structure` (mỗi hàm 3 thuật toán), `test_astar_visited_nodes`, `test_bidirectional_not_first_meeting` |
| Đối chiếu NetworkX | 3 | `test_algorithms.py`: `test_matches_networkx` (Dijkstra, A\*, Bidirectional) |
| Bản đồ thật | 1 | `test_algorithms.py`: `test_real_map` (bị bỏ qua nếu chưa có cache) |
| Nạp bản đồ | 3 | `test_graph_loader.py`: `test_load_graph_downloads_only_when_needed`, `test_graph_info`, `test_api_loads_graphml_at_startup` |
| API tìm đường | 12 | `test_api.py`: `/health`, `/api/graph/info`, `/api/route` (2 thuật toán), mặc định A\*, `algo` sai, thiếu tham số, ngoài bản đồ, không có đường, lấy mẫu `visited`, chưa nạp bản đồ, CORS |
| So sánh và benchmark | 16 | `test_comparison.py`: `/api/compare` (4), benchmark có seed, đếm A\* nhanh hơn, tự sinh seed, bắt buộc POST, không có cặp hợp lệ (2), tham số sai (4), chưa nạp bản đồ, thuật toán chưa cài |
| Quy tắc đo thời gian | 3 | `test_timing.py`: `test_run_algorithm_keeps_fastest_run` (3 bộ thời gian) |
| **Tổng** | **71** | |

---

## 4. Kiểm thử API backend

Chạy backend theo mục 1.1. Mỗi ca gọi qua `/docs` hoặc `curl.exe`. Mã HTTP và nội dung `detail` được so trực tiếp.

### 4.1. `/health` và `/api/graph/info`

| Mã | Ca kiểm thử | Bước thực hiện | Dữ liệu | Kết quả mong đợi |
|---|---|---|---|---|
| API-01 | Backend đang chạy | `GET /health` | Không có | `200`, `{"status": "ok"}` |
| API-02 | Thông tin bản đồ | `GET /api/graph/info` | Cache Quận 1 | `200`, đúng các giá trị ở mục 2.2 |
| API-03 | Khởi động lại dùng cache, không tải lại | 1. Tắt backend<br>2. Ngắt Internet<br>3. Chạy lại `uvicorn`<br>4. `GET /api/graph/info` | Tệp GraphML đã có | Server khởi động bình thường khi không có mạng, trả cùng số liệu như API-02 |
| API-04 | CORS cho frontend | `curl.exe -i -H "Origin: http://localhost:5173" http://localhost:8000/health` | Origin `http://localhost:5173` | Phản hồi có header `access-control-allow-origin: http://localhost:5173` |
| API-05 | CORS chặn origin khác | Như API-04 nhưng Origin là `http://127.0.0.1:5173` | Origin không có trong `CORS_ORIGINS` | Không có header `access-control-allow-origin` (trình duyệt sẽ chặn) |
| API-06 | Đường dẫn không tồn tại | `GET /api/khong-co` | Không có | `404`, `{"detail": "Not Found"}` |

### 4.2. `GET /api/route`

| Mã | Ca kiểm thử | Bước thực hiện | Dữ liệu | Kết quả mong đợi |
|---|---|---|---|---|
| API-07 | Tìm đường bằng A\* | `GET /api/route?algo=astar&from_lat=10.7725&from_lng=106.6980&to_lat=10.7767&to_lng=106.7031` | P1 → P2 | `200`, `algorithm = "astar"`, `distance_m ≈ 1419.0`, `visited_count = 29`, `path` có 13 điểm dạng `[lat, lng]`, `runtime_ms ≥ 0`, số phần tử `visited` bằng `visited_count` |
| API-08 | Tìm đường bằng Dijkstra | Như API-07 với `algo=dijkstra` | P1 → P2 | `200`, `algorithm = "dijkstra"`, `distance_m ≈ 1419.0` (bằng A\*), `visited_count = 264` (lớn hơn A\*) |
| API-09 | Tuyến dài (Hình 4.3) | Gọi với cả `dijkstra` và `astar` | P5 → P6 | Cả hai `distance_m ≈ 3454.8`; `visited_count` là 748 (Dijkstra) và 285 (A\*) |
| API-10 | Tuyến ngắn | Gọi với cả hai thuật toán | P3 → P4 | `distance_m ≈ 360.4`; `visited_count` là 13 (Dijkstra) và 5 (A\*) |
| API-11 | Không truyền `algo` | Bỏ tham số `algo` | P1 → P2 | `200`, `algorithm = "astar"` (mặc định) |
| API-12 | Điểm đi trùng điểm đến | `from` và `to` cùng tọa độ | P1 → P1 | `200`, `distance_m = 0.0`, `path` có 1 điểm, `visited_count = 1` |
| API-13 | Hai điểm gần nhau gắn về cùng một nút | `from=10.77250,106.69800`, `to=10.77252,106.69801` | Hai điểm cách nhau vài mét | `200`, `distance_m = 0.0`, `path` có 1 điểm |
| API-14 | Điểm nằm đúng mép khung bao | `from=10.7539379,106.6818282`, `to=10.7963239,106.7126395`, `algo=astar` | Hai góc của `bbox` | `200` (khung bao tính cả biên), `distance_m ≈ 5794.3` |
| API-15 | Điểm vừa ra ngoài khung bao | `from=10.7539378,106.6818282`, `to` như API-14 | N3 | `400`, `detail = "Tọa độ (10.7539378, 106.6818282) nằm ngoài vùng bản đồ"` |
| API-16 | Điểm ngoài bản đồ (phía tây) | `from` là N1, `to` là P1 | N1 → P1 | `400`, `detail = "Tọa độ (10.775, 106.676) nằm ngoài vùng bản đồ"` |
| API-17 | Điểm đến ở Hà Nội | `from` là P1, `to` là N2 | P1 → N2 | `400`, `detail = "Tọa độ (21.0285, 105.8542) nằm ngoài vùng bản đồ"` |
| API-18 | Điểm trong khung bao nhưng xa đường | `from` là G1, `to` là P2, `algo=astar` | G1 → P2 | `200`. Nút đầu của `path` là `[10.7652201, 106.7002293]`, cách G1 khoảng 1,8 km; `distance_m ≈ 2058.1` chỉ tính trên cạnh đồ thị |
| API-19 | Thuật toán không hỗ trợ | `algo=bfs` | P1 → P2 | `422`, thông báo "Input should be 'dijkstra' or 'astar'" |
| API-20 | Thiếu tham số | Bỏ `to_lng` | P1 → P2 | `422`, "Field required", `loc = ["query", "to_lng"]` |
| API-21 | Vĩ độ vượt giới hạn | `from_lat=91` | Vĩ độ 91 | `422`, "Input should be less than or equal to 90" |
| API-22 | Tọa độ không phải số | `from_lat=abc` | Chuỗi chữ | `422`, "Input should be a valid number, unable to parse string as a number" |

### 4.3. `GET /api/compare`

| Mã | Ca kiểm thử | Bước thực hiện | Dữ liệu | Kết quả mong đợi |
|---|---|---|---|---|
| API-23 | So sánh hai thuật toán | `GET /api/compare?from_lat=10.7870&from_lng=106.7050&to_lat=10.7620&to_lng=106.6980` | P5 → P6 | `200`, `results` có 2 phần tử theo thứ tự `dijkstra`, `astar`; cùng `distance_m ≈ 3454.8`; `visited_count` 748 và 285 |
| API-24 | Kết quả trùng với `/api/route` | So từng phần tử của API-23 với kết quả `/api/route` cùng thuật toán | P1 → P2 | `path`, `visited`, `distance_m`, `visited_count` giống hệt; chỉ `runtime_ms` có thể khác |
| API-25 | Truyền thêm `algo` | Thêm `&algo=astar` vào API-23 | P5 → P6 | Tham số bị bỏ qua, vẫn trả 2 kết quả |
| API-26 | Điểm ngoài bản đồ | `to` là N2 | P5 → N2 | `400`, `detail` "... nằm ngoài vùng bản đồ" |
| API-27 | Tham số không hợp lệ | `to_lat=91` | Vĩ độ 91 | `422` |

### 4.4. `POST /api/benchmark`

| Mã | Ca kiểm thử | Bước thực hiện | Dữ liệu | Kết quả mong đợi |
|---|---|---|---|---|
| API-28 | Benchmark của báo cáo (Bảng 4.7) | `POST /api/benchmark?n=100&seed=42` | n = 100, seed = 42 | `200`, `seed = 42`, `pair_count = 100`, `rows` có 200 bản ghi (mỗi cặp một dòng `dijkstra` rồi một dòng `astar`). `summary`: `avg_distance_m ≈ 2258.7` cho cả hai, `avg_visited_count` 440.88 (Dijkstra) và 161.64 (A\*), `median_runtime_ms` của A\* nhỏ hơn Dijkstra. Cả 100 cặp có `distance_m` bằng nhau giữa hai thuật toán. `astar_faster_count` khoảng 91–95 |
| API-29 | Dòng đầu tiên của API-28 | Xem `rows[0]` | Kết quả API-28 | `pair = 0`, `start_node = 7499880754`, `goal_node = 411923755`, `straight_m ≈ 3466.5`, `distance_m ≈ 4242.7`, `visited_count = 766` (Dijkstra) |
| API-30 | Cùng seed cho cùng cặp | Gọi lại API-28 | n = 100, seed = 42 | Các trường `start_node`, `goal_node`, `distance_m`, `visited_count` của mọi dòng giống lần trước; chỉ thời gian khác |
| API-31 | Không truyền tham số | `POST /api/benchmark` | Mặc định | `200`, `pair_count = 50` (mặc định n = 50), `seed` là số nguyên do server tự sinh (0–999999) |
| API-32 | Dùng lại seed tự sinh | Gọi lại với `seed` lấy từ API-31 và `n=50` | Seed từ API-31 | Các cặp điểm giống API-31 |
| API-33 | Biên dưới | `n=1&seed=7` | n = 1 | `200`, `pair_count = 1`, `rows` có 2 dòng |
| API-34 | Biên trên | `n=500&seed=1` | n = 500 | `200`, `pair_count = 500` (cặp có thể lặp lại) |
| API-35 | Seed âm | `n=3&seed=-5` | seed = -5 | `200`, `seed = -5`, `pair_count = 3` |
| API-36 | `n` ngoài khoảng hoặc sai kiểu | Gọi lần lượt `n=0`, `n=501`, `n=-1`, `n=3.5` | Các giá trị sai | Mỗi lần trả `422` |
| API-37 | Seed sai kiểu | `seed=abc` | Chuỗi chữ | `422` |
| API-38 | Gọi sai phương thức | `GET /api/benchmark?n=5` | Phương thức GET | `405`, `{"detail": "Method Not Allowed"}` |

---

## 5. Kiểm thử giao diện frontend

Chạy backend (mục 1.1) và frontend (mục 1.2), mở http://localhost:5173. Trừ khi ghi khác, trước mỗi nhóm ca bấm **Xóa tuyến** để bắt đầu từ trạng thái trống.

Có thể chọn điểm chính xác bằng 4 nút gợi ý dưới ô tìm địa chỉ (Chợ Bến Thành, Nhà thờ Đức Bà Sài Gòn, Dinh Độc Lập, Nhà hát Thành phố Hồ Chí Minh). Lần bấm thứ nhất đặt điểm đi A, lần thứ hai đặt điểm đến B.

### 5.1. F1 – Xem bản đồ

| Mã | Ca kiểm thử | Bước thực hiện | Dữ liệu | Kết quả mong đợi |
|---|---|---|---|---|
| FE-MAP-01 | Mở ứng dụng khi backend chạy | Mở http://localhost:5173 | Backend Quận 1 | Lúc đầu hiện "Đang tải dữ liệu bản đồ…", sau đó hiện bản đồ OSM và khung bao nét đứt màu xám quanh Quận 1. Thanh bên có logo "Bản đồ số", khẩu hiệu "Mỗi hành trình, một khởi đầu.", hai thẻ **Tìm đường** (đang chọn) và **Benchmark**, dòng "District 1, Ho Chi Minh City, Vietnam · 913 nút · 1.951 cạnh". Trên bản đồ có dòng "✦ Việt Nam / TP. Hồ Chí Minh / Quận 1" và "© OpenStreetMap contributors" |
| FE-MAP-02 | Mở ứng dụng khi backend tắt | 1. Tắt backend<br>2. Tải lại trang | Không có backend | Vùng bản đồ hiện "Không kết nối được backend tại http://localhost:8000" và nút **Thử lại**. Khung đỏ ở thanh bên hiện cùng thông báo. Nút **⌁ Tìm đường** bị vô hiệu |
| FE-MAP-03 | Thử lại sau khi bật backend | 1. Từ FE-MAP-02, bật backend<br>2. Bấm **Thử lại** | Backend Quận 1 | Bản đồ tải bình thường như FE-MAP-01, không cần tải lại trang |
| FE-MAP-04 | Về khu vực bản đồ | 1. Kéo bản đồ ra xa và thu nhỏ<br>2. Bấm **⌖ Về khu vực bản đồ** | Không có | Bản đồ quay về vừa khít khung bao Quận 1 |

### 5.2. F2 – Chọn điểm

| Mã | Ca kiểm thử | Bước thực hiện | Dữ liệu | Kết quả mong đợi |
|---|---|---|---|---|
| FE-PT-01 | Trạng thái ban đầu | Quan sát thanh bên sau khi tải | Không có | Ô ĐIỂM ĐI và ĐIỂM ĐẾN ghi "Chọn trên bản đồ", gợi ý "Bấm lên bản đồ để chọn điểm đi". Nút **⌁ Tìm đường**, **◇ So sánh cách tìm đường** và **Xóa tuyến** bị vô hiệu |
| FE-PT-02 | Chọn điểm đi | Bấm một điểm trong khung bao | Gần P1 | Ghim A màu xanh lá xuất hiện. Ô ĐIỂM ĐI lúc đầu hiện tạm "Địa điểm đã chọn" và "Chưa có địa chỉ chi tiết", khoảng 1 giây sau hiện tên và địa chỉ tra từ Nominatim. Gợi ý đổi thành "Đã chọn điểm đi · Bấm để chọn điểm đến". Nút Tìm đường vẫn vô hiệu, nút Xóa tuyến bật |
| FE-PT-03 | Chọn điểm đến | Bấm điểm thứ hai trong khung bao | Gần P2 | Ghim B màu đỏ xuất hiện, ô ĐIỂM ĐẾN hiện tên và địa chỉ. Gợi ý "Đã chọn 2 điểm · Có thể kéo ghim để điều chỉnh". Hiện khung "✧ Đã chọn hai điểm. Nhấn Tìm đường để xem kết quả.". Nút Tìm đường và So sánh bật |
| FE-PT-04 | Chọn lại cặp điểm | Bấm điểm thứ ba trên bản đồ | Bất kỳ | Ghim A chuyển tới điểm vừa bấm, ghim B bị xóa, kết quả cũ (nếu có) bị xóa |
| FE-PT-05 | Kéo ghim khi chưa tìm đường | Kéo ghim A hoặc B sang chỗ khác | Bất kỳ | Ghim nằm ở vị trí mới, tên và địa chỉ được tra lại, không tự gọi tìm đường |
| FE-PT-06 | Xem chi tiết địa điểm | Bấm vào tên địa điểm trong ô ĐIỂM ĐI | Đã có điểm A | Hộp thoại hiện tên và địa chỉ đầy đủ. Đóng được bằng nút **Đóng**, nút × hoặc bấm ra ngoài hộp thoại |
| FE-PT-07 | Không tra được địa chỉ | 1. DevTools > Network > chặn `nominatim.openstreetmap.org` (Block request domain)<br>2. Bấm một điểm mới | Bất kỳ | Ô điểm hiện "Vị trí đã chọn" và "Chưa xác định được địa chỉ (kiểm tra kết nối mạng)". Vẫn tìm đường được |
| FE-PT-08 | Xóa tuyến | Bấm **Xóa tuyến** khi đã có 2 điểm và kết quả | Bất kỳ | Hai ghim, tuyến, bảng số liệu bị xóa. Ô điểm trở về "Chọn trên bản đồ", nút Xóa tuyến bị vô hiệu |

### 5.3. F3 – Tìm đường

| Mã | Ca kiểm thử | Bước thực hiện | Dữ liệu | Kết quả mong đợi |
|---|---|---|---|---|
| FE-RT-01 | Thuật toán mặc định | Quan sát khối "Thuật toán" | Không có | Nút **A\*** đang được chọn |
| FE-RT-02 | Tìm đường bằng A\* | 1. Bấm gợi ý "Chợ Bến Thành", rồi "Nhà hát Thành phố Hồ Chí Minh"<br>2. Bấm **⌁ Tìm đường** | P1 → P2, A\* | Trong lúc chờ, nút hiện "Đang tìm đường…" (có thể chỉ thoáng qua) và các nút chạy bị vô hiệu. Sau đó hiện "✓ Đã tìm thấy tuyến đường", bảng cột **A\***: Độ dài đường đi **1,42 km**, Thời gian chạy dạng "x ms", Số nút đã duyệt **29**. Tuyến vẽ màu xanh dương. Có hai nét đứt xám nối ghim với đầu và cuối tuyến (phần gắn điểm) |
| FE-RT-03 | Đổi sang Dijkstra | 1. Từ FE-RT-02 bấm **Dijkstra**<br>2. Bấm **⌁ Tìm đường** | P1 → P2, Dijkstra | Bấm Dijkstra thì kết quả cũ bị xóa. Sau khi tìm: tuyến màu cam, Độ dài **1,42 km** (bằng A\*), Số nút đã duyệt **264** |
| FE-RT-04 | Tuyến dưới 1 km | Chọn gợi ý "Dinh Độc Lập" rồi "Nhà thờ Đức Bà Sài Gòn", tìm bằng A\* rồi Dijkstra | P3 → P4 | Độ dài hiển thị theo mét: **360 m**. Số nút đã duyệt 5 (A\*) và 13 (Dijkstra) |
| FE-RT-05 | Tuyến dài | Bấm gần P5 rồi gần P6 (Hình 4.3), tìm bằng A\* rồi Dijkstra | Gần P5 → P6 | Hai thuật toán cùng độ dài (khoảng 3,45 km nếu bấm đúng vị trí), A\* duyệt ít nút hơn Dijkstra (285 so với 748 tại đúng tọa độ) |
| FE-RT-06 | Kéo ghim sau khi đã có tuyến | Từ FE-RT-02 kéo ghim B sang một ngã tư khác | Bất kỳ trong khung bao | Ứng dụng tự tìm lại với thuật toán đang chọn, tuyến và bảng số liệu cập nhật mà không cần bấm nút |
| FE-RT-07 | Chọn lại điểm sau khi có tuyến | Từ FE-RT-02 bấm một điểm mới trên bản đồ | Bất kỳ | Tuyến và bảng số liệu bị xóa, điểm mới trở thành A |
| FE-RT-08 | Điểm trong khung bao nhưng xa đường | Bấm sát góc đông nam (góc dưới bên phải) bên trong khung nét đứt làm A, chọn B là Nhà hát Thành phố, bấm Tìm đường | Gần G1 → P2 | Vẫn tìm được tuyến. Nét đứt từ ghim A tới đầu tuyến dài hơn 1 km (khoảng 1,8 km tại G1), vì điểm được gắn về nút đường gần nhất. Độ dài trong bảng không tính đoạn nét đứt |
| FE-RT-09 | Bấm đúng thuật toán đang chọn | Đang chọn A\*, bấm lại **A\*** | Đã có kết quả | Không có gì thay đổi, kết quả vẫn giữ |

### 5.4. F4 – Xem nút đã duyệt

| Mã | Ca kiểm thử | Bước thực hiện | Dữ liệu | Kết quả mong đợi |
|---|---|---|---|---|
| FE-VS-01 | Ô chọn khi chưa có kết quả | Quan sát "Hiện các nút đã duyệt trên bản đồ" | Chưa tìm đường | Ô chọn bị vô hiệu |
| FE-VS-02 | Bật lớp nút đã duyệt (A\*) | Từ FE-RT-02, tích ô "Hiện các nút đã duyệt trên bản đồ" | P1 → P2, A\* | Các chấm nhỏ màu xanh dương nhạt xuất hiện dọc tuyến (29 chấm) |
| FE-VS-03 | Bật lớp nút đã duyệt (Dijkstra) | Từ FE-RT-03, tích ô | P1 → P2, Dijkstra | Các chấm màu cam lan rộng hơn A\* rõ rệt (264 chấm) |
| FE-VS-04 | Tắt lớp nút đã duyệt | Bỏ tích ô | Đang hiện chấm | Các chấm biến mất, bảng vẫn hiện Số nút đã duyệt |
| FE-VS-05 | Ghi chú lấy mẫu | Quan sát dưới bảng số liệu | Bản đồ Quận 1 | Không có dòng "Bản đồ chỉ vẽ … nút đã duyệt", vì Quận 1 chỉ có 913 nút, nhỏ hơn giới hạn 5.000 điểm. Ghi chú này chỉ xuất hiện trên bản đồ lớn; phần lấy mẫu đã có `test_visited_is_sampled` kiểm tra |

### 5.5. F5 – So sánh

| Mã | Ca kiểm thử | Bước thực hiện | Dữ liệu | Kết quả mong đợi |
|---|---|---|---|---|
| FE-CMP-01 | So sánh hai thuật toán | 1. Chọn P1, P2 bằng nút gợi ý<br>2. Bấm **◇ So sánh cách tìm đường** | P1 → P2 | Nút hiện "Đang so sánh…". Sau đó bảng có hai cột **Dijkstra** và **A\***: cùng 1,42 km, số nút 264 và 29. Hai tuyến cam và xanh chồng lên nhau (tuyến Dijkstra nét dày nằm dưới). Góc trái bản đồ có chú giải "Dijkstra, A\* · Cùng cặp điểm A/B". Dưới bảng có biểu đồ "So sánh hiệu năng" gồm "Thời gian chạy (ms)" và "Số nút đã duyệt", cột Dijkstra màu cam, A\* màu xanh |
| FE-CMP-02 | So sánh kèm nút đã duyệt | Từ FE-CMP-01 tích "Hiện các nút đã duyệt trên bản đồ" | P1 → P2 | Hiện cả chấm cam (Dijkstra, vùng rộng) và chấm xanh (A\*, vùng hẹp) |
| FE-CMP-03 | Kéo ghim trong chế độ so sánh | Từ FE-CMP-01 kéo ghim A | Bất kỳ | Ứng dụng tự chạy lại so sánh, vẫn hiện hai cột và biểu đồ |
| FE-CMP-04 | Đổi thuật toán sau khi so sánh | Từ FE-CMP-01 bấm **Dijkstra** | Bất kỳ | Kết quả so sánh bị xóa, chú giải và biểu đồ biến mất |
| FE-CMP-05 | Tìm đường đơn sau khi so sánh | Từ FE-CMP-01 bấm **⌁ Tìm đường** | P1 → P2 | Chỉ còn một cột của thuật toán đang chọn, chú giải và biểu đồ so sánh biến mất |

### 5.6. F6 – Tìm địa chỉ

| Mã | Ca kiểm thử | Bước thực hiện | Dữ liệu | Kết quả mong đợi |
|---|---|---|---|---|
| FE-ADR-01 | Ô tìm kiếm trống | Để trống ô, bấm **Tìm** | Chuỗi rỗng hoặc chỉ dấu cách | Không gửi yêu cầu, không có thông báo |
| FE-ADR-02 | Tìm địa chỉ có kết quả | Nhập "Chợ Bến Thành", bấm **Tìm** | "Chợ Bến Thành" | Nút đổi thành "Đang tìm…", sau đó hiện tối đa 5 kết quả, mỗi kết quả có tên và địa chỉ đầy đủ |
| FE-ADR-03 | Chọn một kết quả | Bấm kết quả đầu tiên của FE-ADR-02 | Chưa có điểm A | Danh sách kết quả đóng lại, bản đồ bay tới vị trí (mức thu phóng ít nhất 15), ghim A đặt tại đó, ô ĐIỂM ĐI hiện tên và địa chỉ của kết quả |
| FE-ADR-04 | Chọn kết quả làm điểm đến | Tìm "Nhà thờ Đức Bà" và chọn kết quả | Đã có A, chưa có B | Kết quả được đặt làm điểm đến B |
| FE-ADR-05 | Tìm liên tiếp quá nhanh | Bấm **Tìm**, ngay khi kết quả vừa hiện thì bấm **Tìm** lần nữa (trong vòng khoảng 1 giây kể từ lần bấm đầu) | Bất kỳ | Hiện "Vui lòng đợi ít nhất 1 giây giữa hai lần tìm kiếm.", không gửi yêu cầu thứ hai. Trong lúc đang tìm, nút **Tìm** bị khóa nên bấm thêm không có tác dụng |
| FE-ADR-06 | Không có kết quả | Nhập "xyzxyz123abc", bấm **Tìm** | Chuỗi vô nghĩa | Hiện "Không tìm thấy địa chỉ phù hợp tại Việt Nam." |
| FE-ADR-07 | Không gợi ý khi gõ | Mở DevTools > Network, gõ từng ký tự vào ô | Bất kỳ | Không có yêu cầu nào tới Nominatim cho tới khi bấm **Tìm** (đúng quy định sử dụng Nominatim) |
| FE-ADR-08 | Mất kết nối dịch vụ tìm kiếm | Chặn `nominatim.openstreetmap.org` như FE-PT-07, bấm **Tìm** | Bất kỳ | Hiện thông báo lỗi dưới ô tìm kiếm (ví dụ "Failed to fetch"), nút **Tìm** bật lại, ứng dụng không bị treo |
| FE-ADR-09 | Nút gợi ý hoạt động khi không có mạng tra cứu | Vẫn chặn Nominatim, bấm gợi ý "Chợ Bến Thành" rồi "Nhà hát Thành phố Hồ Chí Minh" | P1, P2 | Hai điểm được đặt với tên và địa chỉ có sẵn, không cần gọi Nominatim |
| FE-ADR-10 | Địa chỉ ngoài Quận 1 | 1. Tìm "Sân bay Tân Sơn Nhất", chọn kết quả làm A<br>2. Chọn B là Chợ Bến Thành<br>3. Bấm Tìm đường | Điểm ngoài khung bao | Ghim A nằm ngoài khung nét đứt. Sau khi bấm Tìm đường hiện lỗi "Tọa độ (…) nằm ngoài vùng bản đồ" với tọa độ của điểm A |

### 5.7. F7 – Benchmark

| Mã | Ca kiểm thử | Bước thực hiện | Dữ liệu | Kết quả mong đợi |
|---|---|---|---|---|
| FE-BM-01 | Mở thẻ Benchmark | Bấm thẻ **Benchmark** | Không có | Hiện tiêu đề "Đánh giá thực nghiệm (Benchmark)", ô "Số cặp điểm (1–500)" có giá trị 20, ô "Seed (tùy chọn)" trống với chữ mờ "ngẫu nhiên", nút **Chạy benchmark** |
| FE-BM-02 | Chạy với giá trị mặc định | Bấm **Chạy benchmark** | n = 20, seed trống | Hiện "Đang chạy benchmark…", các ô và nút bị khóa. Sau đó hiện "Đã đo 20/20 cặp điểm (seed X)." với X do server sinh; bảng "Chỉ số / Dijkstra / A\*" gồm Độ dài, Thời gian trung bình, Thời gian trung vị, Số nút đã duyệt; dòng "A\* chạy nhanh hơn Dijkstra ở k/20 cặp điểm."; nút **Tải CSV**; biểu đồ "Trung bình trên các cặp điểm" và biểu đồ phân tán "Số nút đã duyệt theo khoảng cách đường chim bay" |
| FE-BM-03 | Chạy như báo cáo (Hình 4.4) | Nhập số cặp 100, seed 42, bấm **Chạy benchmark** | n = 100, seed = 42 | "Đã đo 100/100 cặp điểm (seed 42).". Độ dài **2,26 km / 2,26 km**, Số nút đã duyệt **440,88 / 161,64**. Thời gian trung bình và trung vị của A\* thấp hơn Dijkstra (giá trị cụ thể tùy máy, xem PERF-01). Dòng "A\* chạy nhanh hơn Dijkstra ở …/100 cặp điểm" thường cho khoảng 91–95 |
| FE-BM-04 | Lặp lại cùng seed | Bấm **Chạy benchmark** lần nữa với n = 100, seed = 42 | Như FE-BM-03 | Độ dài và số nút đã duyệt giống hệt FE-BM-03, chỉ thời gian và số cặp A\* nhanh hơn có thể lệch nhẹ |
| FE-BM-05 | Tải CSV | Từ FE-BM-03 bấm **Tải CSV** | Kết quả seed 42 | Tải về tệp `benchmark-seed42.csv`, dòng đầu là `pair,start_node,goal_node,straight_m,algorithm,distance_m,runtime_ms,visited_count`, tiếp theo 200 dòng dữ liệu. Hai dòng đầu có `pair = 0`, `start_node = 7499880754`, `goal_node = 411923755`, lần lượt `dijkstra` và `astar` |
| FE-BM-06 | Biểu đồ phân tán | Quan sát biểu đồ "Số nút đã duyệt theo khoảng cách đường chim bay" của FE-BM-03 | 100 cặp | Trục ngang theo km, mỗi thuật toán một màu. Khi cự ly tăng, chấm cam (Dijkstra) nằm cao và tản rộng hơn chấm xanh (A\*), giống Hình 4.7 |
| FE-BM-07 | Số cặp ngoài khoảng | Nhập lần lượt 0, 501, 2.5 hoặc để trống, bấm chạy | Giá trị sai | Trình duyệt báo lỗi ngay tại ô nhập, không gửi yêu cầu tới backend |
| FE-BM-08 | Seed lẻ | Nhập seed 1.5, bấm chạy | seed = 1.5 | Không gửi yêu cầu. Trình duyệt báo lỗi tại ô seed hoặc giao diện hiện "Seed phải là số nguyên hoặc để trống." |
| FE-BM-09 | Seed quá lớn | Nhập seed 99999999999999999999, bấm chạy | Số vượt giới hạn số nguyên an toàn | Hiện "Seed phải là số nguyên hoặc để trống." |
| FE-BM-10 | Seed âm | Nhập n = 5, seed = -5, bấm chạy | seed = -5 | Chạy bình thường, hiện "Đã đo 5/5 cặp điểm (seed -5)." |
| FE-BM-11 | Backend tắt | Tắt backend, bấm **Chạy benchmark** | Không có backend | Hiện lỗi "Không kết nối được backend tại http://localhost:8000" |
| FE-BM-12 | Chuyển thẻ không mất kết quả | 1. Có tuyến ở thẻ Tìm đường và kết quả ở thẻ Benchmark<br>2. Chuyển qua lại giữa hai thẻ | Bất kỳ | Kết quả của cả hai thẻ vẫn còn nguyên |

### 5.8. F8 – Thông báo lỗi

| Mã | Ca kiểm thử | Bước thực hiện | Dữ liệu | Kết quả mong đợi |
|---|---|---|---|---|
| FE-ERR-01 | Điểm đi ngoài vùng bản đồ (Hình 4.2) | 1. Bấm điểm bên trái khung nét đứt làm A<br>2. Bấm điểm trong khung làm B<br>3. Bấm **⌁ Tìm đường** | Gần N1 → trong Quận 1 | Khung đỏ trong khối Thuật toán hiện "Tọa độ (10.775…, 106.676…) nằm ngoài vùng bản đồ" (tọa độ của điểm vừa bấm). Không có tuyến |
| FE-ERR-02 | Điểm đến ngoài vùng bản đồ | Như FE-ERR-01 nhưng A trong khung, B ngoài khung | Trong Quận 1 → ngoài | Thông báo lỗi nêu tọa độ của điểm đến |
| FE-ERR-03 | So sánh với điểm ngoài vùng | Từ FE-ERR-01 bấm **◇ So sánh cách tìm đường** | Như FE-ERR-01 | Cùng thông báo lỗi, không có bảng so sánh |
| FE-ERR-04 | Cả hai điểm ngoài vùng | Đặt cả A và B ngoài khung, bấm Tìm đường | Ngoài khung | Thông báo lỗi nêu tọa độ của điểm đi (điểm đi được kiểm tra trước) |
| FE-ERR-05 | Mất backend khi đang dùng | 1. Bản đồ đã tải, đã chọn 2 điểm<br>2. Tắt backend<br>3. Bấm **⌁ Tìm đường** | Không có backend | Hiện "Không kết nối được backend tại http://localhost:8000" |
| FE-ERR-06 | Lỗi được xóa khi chọn lại | Từ FE-ERR-01 bấm **Xóa tuyến** hoặc chọn điểm mới | Bất kỳ | Khung lỗi biến mất |

### 5.9. F9 – Tài khoản

Các ca FE-ACC-15 đến FE-ACC-22 dùng tài khoản tạo ở FE-ACC-06 (`test1@example.test`), để tài khoản mẫu giữ nguyên cho nhóm 5.10.

| Mã | Ca kiểm thử | Bước thực hiện | Dữ liệu | Kết quả mong đợi |
|---|---|---|---|---|
| FE-ACC-01 | Đăng nhập tài khoản mẫu | 1. Bấm **Đăng nhập** ở góc phải bản đồ<br>2. Nhập email, mật khẩu<br>3. Bấm **Đăng nhập** | `minhanh@example.test` / `123456789` | Hộp thoại đóng, thông báo "Xin chào Nguyễn Minh Anh!". Góc phải hiện chữ "N" (ảnh đại diện), tên "Nguyễn Minh Anh" và nút **Đăng xuất** |
| FE-ACC-02 | Sai mật khẩu | Như FE-ACC-01 với mật khẩu sai | `minhanh@example.test` / `sai12345` | Hiện "Email hoặc mật khẩu không đúng.", hộp thoại vẫn mở |
| FE-ACC-03 | Email chưa đăng ký | Đăng nhập với email lạ | `khongco@example.test` / `123456789` | Hiện "Email hoặc mật khẩu không đúng." |
| FE-ACC-04 | Email viết hoa | Đăng nhập với email viết hoa | `MinhAnh@Example.Test` / `123456789` | Đăng nhập thành công (email được chuẩn hóa về chữ thường) |
| FE-ACC-05 | Bỏ trống trường | Để trống email hoặc mật khẩu, bấm Đăng nhập | Trường trống | Trình duyệt báo trường bắt buộc, không gửi |
| FE-ACC-06 | Đăng ký tài khoản mới | 1. Bấm **Đăng ký**<br>2. Nhập họ tên, email, mật khẩu<br>3. Bấm **Đăng ký** | "Kiểm Thử Một", `test1@example.test`, `matkhau123` | Tài khoản được tạo và tự đăng nhập, thông báo "Xin chào Kiểm Thử Một!" |
| FE-ACC-07 | Mật khẩu đăng ký quá ngắn | Đăng ký với mật khẩu 7 ký tự | `1234567` | Trình duyệt báo cần ít nhất 8 ký tự, không tạo tài khoản |
| FE-ACC-08 | Email đã đăng ký | Đăng ký với email của tài khoản mẫu | `minhanh@example.test` | Hiện "Email này đã được đăng ký trong bản demo." |
| FE-ACC-09 | Họ tên chỉ có dấu cách | Đăng ký với họ tên là vài dấu cách | Tên "   " | Hiện "Nhập tên, email hợp lệ và mật khẩu tối thiểu 8 ký tự." |
| FE-ACC-10 | Chuyển giữa đăng nhập và đăng ký | Trong hộp thoại bấm "Đăng ký ngay", rồi "Đăng nhập" | Không có | Tiêu đề đổi giữa "Chào mừng trở lại" và "Tạo tài khoản", ô Họ và tên chỉ có khi đăng ký, thông báo lỗi cũ bị xóa |
| FE-ACC-11 | Đóng hộp thoại | Bấm × hoặc bấm ra ngoài hộp thoại | Không có | Hộp thoại đóng, không đăng nhập |
| FE-ACC-12 | Mật khẩu được băm | DevTools > Application > Local Storage > khóa `its-map-demo-accounts-v1` | Sau FE-ACC-06 | Mỗi tài khoản có `salt` và `hash` (PBKDF2), không có trường mật khẩu dạng chữ thường |
| FE-ACC-13 | Phiên đăng nhập | 1. Đăng nhập<br>2. Nhấn F5<br>3. Mở tab mới, gõ http://localhost:5173 | Tài khoản mẫu | Sau F5 vẫn đăng nhập. Tab mới chưa đăng nhập (phiên lưu trong `sessionStorage` theo từng tab) |
| FE-ACC-14 | Đăng xuất | Bấm **Đăng xuất** | Đang đăng nhập | Thông báo "Đã đăng xuất.", góc phải trở về nút **Đăng nhập** và **Đăng ký** |
| FE-ACC-15 | Sửa hồ sơ | 1. Bấm vào tên ở góc phải<br>2. Sửa họ tên, số điện thoại<br>3. Bấm **Lưu thay đổi** | Tên "Kiểm Thử Hai", SĐT `0901234567` | Hộp thoại "Thông tin tài khoản" đóng, thông báo "Đã cập nhật thông tin tài khoản.", góc phải hiện tên mới |
| FE-ACC-16 | Số điện thoại sai | Nhập SĐT không hợp lệ, bấm Lưu | `abc` | Hiện "Số điện thoại không hợp lệ." |
| FE-ACC-17 | Họ tên trống | Xóa họ tên, nhập vài dấu cách, bấm Lưu | Tên "   " | Hiện "Tên không được để trống." |
| FE-ACC-18 | Đổi ảnh đại diện hợp lệ | Bấm "Thay ảnh đại diện", chọn ảnh PNG/JPG/WebP dưới 350 KB, bấm Lưu | Ảnh 100 KB | Ảnh xem trước đổi ngay, sau khi lưu góc phải hiện ảnh mới |
| FE-ACC-19 | Ảnh quá lớn | Chọn ảnh trên 350 KB | Ảnh 1 MB | Hiện "Ảnh quá lớn. Chọn ảnh dưới 350 KB." |
| FE-ACC-20 | Sai định dạng ảnh | Trong hộp chọn tệp chọn "Tất cả tệp", chọn ảnh GIF | Tệp `.gif` | Hiện "Chỉ nhận PNG, JPG hoặc WebP." |
| FE-ACC-21 | Đổi sang email đã dùng | Đổi email thành email của tài khoản khác, bấm Lưu | `giahuy@example.test` | Hiện "Email đã được sử dụng.". Lưu ý: họ tên, số điện thoại và ảnh sửa cùng lúc vẫn được lưu trước khi báo lỗi email (thấy sau khi tải lại trang) |
| FE-ACC-22 | Đổi sang email mới | 1. Đổi email, bấm Lưu<br>2. Đăng xuất<br>3. Đăng nhập bằng email mới và mật khẩu cũ | `test2@example.test` / `matkhau123` | Đăng nhập thành công. Địa điểm yêu thích đã lưu trước đó (nếu có) chuyển theo email mới. Email cũ `test1@example.test` không đăng nhập được nữa |

### 5.10. F9 – Địa điểm yêu thích

Nếu muốn bắt đầu từ trạng thái sạch, xóa các khóa `its-map-demo-` trong Local Storage như mục 1.3 rồi tải lại trang. Tài khoản mẫu được tạo lại tự động.

| Mã | Ca kiểm thử | Bước thực hiện | Dữ liệu | Kết quả mong đợi |
|---|---|---|---|---|
| FE-FAV-01 | Mở yêu thích khi chưa đăng nhập | Bấm **☆ Yêu thích** | Chưa đăng nhập | Thông báo "Bạn cần đăng nhập để sử dụng địa điểm yêu thích." và hộp thoại đăng nhập mở ra |
| FE-FAV-02 | Lưu điểm khi chưa đăng nhập | 1. Chọn điểm A<br>2. Bấm ☆ cạnh ô ĐIỂM ĐI | Chưa đăng nhập | Thông báo "Đăng nhập để lưu địa điểm yêu thích." và hộp thoại đăng nhập mở ra |
| FE-FAV-03 | Lưu khi chưa chọn điểm | Đăng nhập, chưa chọn điểm, bấm ☆ cạnh ô ĐIỂM ĐI | Ô điểm trống | Thông báo "Hãy chọn địa điểm trên bản đồ trước." |
| FE-FAV-04 | Lưu điểm đi và điểm đến | 1. Đăng nhập `minhanh@example.test`<br>2. Chọn A là Chợ Bến Thành, B là Dinh Độc Lập<br>3. Bấm ☆ cạnh ĐIỂM ĐI, rồi ☆ cạnh ĐIỂM ĐẾN | P1, P3 | Mỗi lần hiện "Đang lấy địa chỉ để lưu…" rồi "Đã lưu địa điểm vào danh sách yêu thích." |
| FE-FAV-05 | Xem danh sách (Hình 4.6) | Bấm **☆ Yêu thích** | Sau FE-FAV-04 | Hộp thoại "☆ Địa điểm yêu thích", dòng "Danh sách đã lưu của Nguyễn Minh Anh", có 2 mục với tên và địa chỉ, mục lưu sau nằm trên |
| FE-FAV-06 | Không lưu trùng | Bấm ☆ cạnh ĐIỂM ĐI thêm lần nữa, mở lại danh sách | Cùng điểm P1 | Danh sách vẫn chỉ có 1 mục Chợ Bến Thành |
| FE-FAV-07 | Dùng địa điểm yêu thích | 1. Bấm **Xóa tuyến**<br>2. Mở danh sách, bấm mục Chợ Bến Thành<br>3. Mở lại danh sách, bấm mục Dinh Độc Lập<br>4. Bấm **⌁ Tìm đường** | Hai mục đã lưu | Sau bước 2 hộp thoại đóng, bản đồ bay tới vị trí, mục được đặt làm điểm A. Sau bước 3 mục thứ hai là điểm B. Bước 4 tìm được tuyến |
| FE-FAV-08 | Xóa địa điểm yêu thích | Trong danh sách bấm × ở một mục | Mục bất kỳ | Mục bị xóa khỏi danh sách |
| FE-FAV-09 | Danh sách trống | Xóa hết các mục | Không còn mục | Hiện "Chưa có địa điểm nào. Chọn điểm A hoặc B rồi nhấn ☆ để lưu." |
| FE-FAV-10 | Tách theo tài khoản | 1. Lưu vài mục với `minhanh@example.test`<br>2. Đăng xuất, đăng nhập `giahuy@example.test`, mở danh sách<br>3. Đăng xuất, đăng nhập lại `minhanh@example.test` | Hai tài khoản mẫu | Danh sách của Trần Gia Huy không có các mục của Minh Anh. Danh sách của Minh Anh vẫn còn sau khi đăng xuất và tải lại trang |
| FE-FAV-11 | Đóng thông báo | Bấm × trên khung thông báo | Đang có thông báo | Khung thông báo biến mất |

### 5.11. Chế độ dữ liệu giả

| Mã | Ca kiểm thử | Bước thực hiện | Dữ liệu | Kết quả mong đợi |
|---|---|---|---|---|
| FE-MOCK-01 | Bật dữ liệu giả | 1. Đặt `VITE_USE_MOCK=true` trong `FE/.env`<br>2. Tắt backend<br>3. Chạy lại `npm run dev`, mở trang | Không có backend | Bản đồ vẫn tải. Dòng thông tin ghi "District 1, Ho Chi Minh City, Vietnam (dữ liệu giả) · 2.481 nút · 5.683 cạnh" |
| FE-MOCK-02 | Tìm đường giả | Chọn 2 điểm, bấm **⌁ Tìm đường** | Bất kỳ | Hiện "Tuyến đường minh họa", hàng "Độ dài minh họa", Thời gian chạy và Số nút đã duyệt là "—", kèm dòng "Tuyến đường và các nút trên bản đồ là dữ liệu minh họa…". Tuyến là đường gấp khúc qua một góc |
| FE-MOCK-03 | So sánh giả | Bấm **◇ So sánh cách tìm đường** | Bất kỳ | Bảng hai cột, không hiện biểu đồ "So sánh hiệu năng" |
| FE-MOCK-04 | Benchmark vẫn gọi backend thật | Mở thẻ Benchmark, bấm chạy | Backend đang tắt | Hiện "Không kết nối được backend tại http://localhost:8000" |
| FE-MOCK-05 | Tắt dữ liệu giả | Đặt lại `VITE_USE_MOCK=false`, chạy lại `npm run dev` | Không có | Ứng dụng trở lại dùng backend thật (Vite chỉ đọc `.env` khi khởi động) |

### 5.12. Màn hình hẹp

| Mã | Ca kiểm thử | Bước thực hiện | Dữ liệu | Kết quả mong đợi |
|---|---|---|---|---|
| FE-RES-01 | Điện thoại | DevTools > Toggle device toolbar, chọn chiều rộng 375 px | iPhone hoặc 375 × 812 | Bố cục chuyển thành dọc: bản đồ ở trên (cao khoảng một nửa màn hình, từ 320 đến 490 px), thanh điều khiển ở dưới. Các nút Yêu thích, Đăng nhập, Đăng ký chuyển xuống mép dưới bản đồ. Vẫn chọn điểm, tìm đường, so sánh và mở hộp thoại được, không có thanh cuộn ngang |
| FE-RES-02 | Máy tính bảng | Đặt chiều rộng 800 px | 800 × 1024 | Vẫn bố cục hai cột, thanh bên hẹp lại, các nút trên bản đồ không che nhau |

---

## 6. Kịch bản đầu cuối

| Mã | Ca kiểm thử | Bước thực hiện | Dữ liệu | Kết quả mong đợi |
|---|---|---|---|---|
| E2E-01 | Kịch bản demo (docs/03 mục 6) | 1. Mở ứng dụng, đọc dòng thông tin bản đồ<br>2. Chọn hai điểm xa nhau gần P5 và P6<br>3. Tìm bằng Dijkstra, bật nút đã duyệt<br>4. Tìm bằng A\* trên cùng cặp<br>5. Bấm So sánh<br>6. Sang thẻ Benchmark, chạy 100 cặp, seed 42, tải CSV | P5 → P6; n = 100, seed = 42 | Bước 1 thấy 913 nút, 1.951 cạnh. Bước 3–4: cùng độ dài, vùng chấm của A\* hẹp hơn Dijkstra. Bước 5: bảng và biểu đồ hai thuật toán. Bước 6: kết quả như FE-BM-03 và tải được CSV |
| E2E-02 | Người dùng có tài khoản | 1. Đăng ký tài khoản mới<br>2. Tìm "Chợ Bến Thành" bằng ô tìm địa chỉ, chọn làm A<br>3. Bấm gợi ý "Nhà hát Thành phố Hồ Chí Minh" làm B<br>4. Lưu cả hai vào yêu thích<br>5. Đăng xuất, tải lại trang, đăng nhập lại<br>6. Xóa tuyến, chọn lại A, B từ danh sách yêu thích, bấm Tìm đường | Tài khoản mới, P1, P2 | Mọi bước không lỗi. Sau bước 5 danh sách yêu thích vẫn còn 2 mục. Bước 6 cho tuyến khoảng 1,4 km (tùy tọa độ Nominatim trả về) |
| E2E-03 | Xử lý lỗi xuyên suốt | 1. Mở ứng dụng khi backend tắt, bấm Thử lại sau khi bật backend<br>2. Chọn một điểm ngoài khung bao, tìm đường<br>3. Xóa tuyến, chọn lại hai điểm trong khung bao, tìm đường | N1, P1, P2 | Bước 1 hiện lỗi kết nối rồi tải được bản đồ. Bước 2 hiện lỗi "nằm ngoài vùng bản đồ". Bước 3 tìm đường thành công, khung lỗi biến mất |

---

## 7. Ghi nhận hiệu năng

Các ca này không có điều kiện đạt cứng, chỉ ghi lại số đo kèm cấu hình máy để đối chiếu với báo cáo.

| Mã | Ca kiểm thử | Bước thực hiện | Dữ liệu | Giá trị tham chiếu |
|---|---|---|---|---|
| PERF-01 | Thời gian thuật toán trên Quận 1 | Chạy API-28 ba lần, ghi `avg_runtime_ms` và `median_runtime_ms` | n = 100, seed = 42 | Bảng 4.7 (máy Linux): trung bình 1,51 / 0,78 ms, trung vị 1,48 / 0,44 ms (Dijkstra / A\*). Lần đo ngày 30/11/2026 trên máy Linux khác: 1,61–1,85 / 0,86–0,96 ms. Mục tiêu của tiểu luận: A\* dưới 1 ms |
| PERF-02 | Tỷ lệ cặp A\* nhanh hơn | Ghi `astar_faster_count` của PERF-01 | Như PERF-01 | Bảng 4.7: 95/100; Hình 4.4 (máy cá nhân): 91/100; dao động 94–95/100 khi chạy lại trên máy Linux |
| PERF-03 | Thời gian chạy pytest | `pytest -q`, ghi thời gian ở dòng cuối | 71 ca | Báo cáo: 1,15 giây; lần đo ngày 30/11/2026: 1,92 giây |
| PERF-04 | Thời gian khởi động khi có cache | Đo từ lúc chạy `uvicorn` tới khi `/health` phản hồi | Cache Quận 1 | Vài giây; mục 4.4.2: đọc GraphML và lọc liên thông mạnh có trung vị 0,143 giây |

---

## 8. Phần chưa kiểm được bằng tay

| Nội dung | Lý do | Kiểm bằng |
|---|---|---|
| Lỗi 404 "Không có đường đi giữa 2 điểm đã chọn" | Backend chỉ giữ thành phần liên thông mạnh lớn nhất nên mọi cặp nút trên Quận 1 đều có đường | `test_route_no_path`, `test_compare_errors[...-404]` |
| Lỗi 503 "Server chưa nạp bản đồ" | Khi không nạp được bản đồ thật, server dừng khởi động; chỉ trường hợp `NotImplementedError` mới giữ server chạy | `test_graph_not_loaded`, `test_comparison_endpoints_require_graph` |
| Lấy mẫu tối đa 5.000 nút đã duyệt | Quận 1 chỉ có 913 nút | `test_visited_is_sampled` |
| Benchmark không có cặp hợp lệ (`pair_count = 0`) | Mọi cặp nút trên Quận 1 đều có đường | `test_benchmark_without_reachable_pairs_is_bounded` |
| Quy tắc đo thời gian (5 lần, dừng khi từ 100 ms) | Không quan sát trực tiếp qua API | `test_run_algorithm_keeps_fastest_run` |
| Bidirectional Dijkstra | Đã cài và có test nhưng chưa đưa lên API và giao diện (mục 1.3.3 của báo cáo) | Các ca `[bidirectional]` trong `test_algorithms.py` |
| Lưu lịch sử, cơ sở dữ liệu, giả lập kẹt xe | Không có trong nhánh `main` | Không áp dụng |

---

## 9. Biên bản chạy kiểm thử

Người test sao chép bảng dưới đây vào báo cáo hoặc issue, điền kết quả từng nhóm. Ca không đạt ghi rõ mã ca, bước bị lỗi, ảnh chụp màn hình và thông báo hiện ra.

- Người kiểm thử:
- Ngày:
- Commit: `a4b005a`
- Máy, hệ điều hành, trình duyệt:
- Bản đồ: Quận 1, tệp `district-1-ho-chi-minh-city-vietnam.graphml` (913 nút, 1.951 cạnh)

| Nhóm | Số ca | Đạt | Không đạt | Bỏ qua | Ghi chú |
|---|---|---|---|---|---|
| AT – Tự động | 8 | | | | |
| API – Backend | 38 | | | | |
| FE-MAP – Xem bản đồ (F1) | 4 | | | | |
| FE-PT – Chọn điểm (F2) | 8 | | | | |
| FE-RT – Tìm đường (F3) | 9 | | | | |
| FE-VS – Nút đã duyệt (F4) | 5 | | | | |
| FE-CMP – So sánh (F5) | 5 | | | | |
| FE-ADR – Tìm địa chỉ (F6) | 10 | | | | |
| FE-BM – Benchmark (F7) | 12 | | | | |
| FE-ERR – Thông báo lỗi (F8) | 6 | | | | |
| FE-ACC – Tài khoản (F9) | 22 | | | | |
| FE-FAV – Yêu thích (F9) | 11 | | | | |
| FE-MOCK – Dữ liệu giả | 5 | | | | |
| FE-RES – Màn hình hẹp | 2 | | | | |
| E2E – Đầu cuối | 3 | | | | |
| PERF – Hiệu năng (ghi nhận) | 4 | | | | |
| **Tổng** | **152** | | | | |
