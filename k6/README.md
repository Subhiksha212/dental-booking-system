# Grafana k6 Performance Test Suite

Reproduces the 6 load/stress/spike/endurance profiles against the rectified backend API, isolating pure HTTP latency (`http_req_duration`) from iteration think time (`sleep(0.5)`).

## Usage

```bash
# Health check (2 VUs, 16s)
k6 run -e K6_SCENARIO=health k6/dental_load_test.js

# Baseline (10 VUs, 1m)
k6 run -e K6_SCENARIO=baseline k6/dental_load_test.js

# Progressive Load (50 -> 500 VUs, 15.1m)
k6 run -e K6_SCENARIO=load k6/dental_load_test.js

# Stress (600 -> 1,000 VUs, 8.5m)
k6 run -e K6_SCENARIO=stress k6/dental_load_test.js

# Spike (20 -> 200 -> 20 VUs, 5.4m)
k6 run -e K6_SCENARIO=spike k6/dental_load_test.js

# Endurance (200 VUs, 33m)
k6 run -e K6_SCENARIO=endurance k6/dental_load_test.js
```
