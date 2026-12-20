#!/usr/bin/env python3
"""Máy chủ cấp mã tạm, chỉ để smoke_test.py thử đủ đường kích hoạt của máy mới (GitHub Actions).

Chạy đúng mã của server/tisa_kich_hoat.py với một thư mục dữ liệu tạm, chỉ nghe trên máy này. Khoá ký tự sinh nên mã
cấp ở đây không dùng được với máy chủ thật.

    python suite/thu_may_chu_ma.py <cổng> <thư mục tạm>
"""
import os
import sys
from pathlib import Path

cong, tam = int(sys.argv[1]), sys.argv[2]
os.environ["TISA_STATE_DIR"] = tam
os.environ.pop("TISA_KICH_HOAT_MAY_CHU", None)
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "server"))

import uvicorn  # noqa: E402
from fastapi import FastAPI  # noqa: E402
import tisa_kich_hoat  # noqa: E402

app = FastAPI()
tisa_kich_hoat.lam_may_chu()
tisa_kich_hoat.gan(app)
uvicorn.run(app, host="127.0.0.1", port=cong, log_level="warning")
