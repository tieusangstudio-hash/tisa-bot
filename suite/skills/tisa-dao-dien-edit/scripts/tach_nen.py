#!/usr/bin/env python3
"""Tách chủ thể (người) khỏi nền và đo vị trí mặt.

Cách tách, tự chọn theo thứ tự:
  1. modnet  : onnxruntime + assets/mo-hinh/modnet.onnx (MODNet, Apache-2.0). Đẹp nhất, ~80–200 ms/khung.
  2. grabcut : OpenCV GrabCut quanh vùng người. Thô hơn, dùng khi không có onnxruntime.
  3. khong   : không tách được -> các lớp "sau người" tự chuyển thành lớp thường, có báo.

Dùng thử:  python tach_nen.py --vao video.mp4 --giay 2 --ra mat-na.png
"""
import argparse, os, sys
import numpy as np
from PIL import Image, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chung import ASSETS, mot_khung  # noqa: E402

MO_HINH = os.path.join(ASSETS, "mo-hinh", "modnet.onnx")


class TachNen:
    def __init__(self, cach="tu-dong", muot=0.55):
        self.cach = None
        self.truoc = None
        self.muot = muot
        if cach in ("tu-dong", "modnet"):
            try:
                import onnxruntime as ort
                if os.path.exists(MO_HINH):
                    so = ort.SessionOptions(); so.intra_op_num_threads = max(1, (os.cpu_count() or 2))
                    self.ss = ort.InferenceSession(MO_HINH, so, providers=["CPUExecutionProvider"])
                    self.ten_vao = self.ss.get_inputs()[0].name
                    self.cach = "modnet"
            except Exception:
                pass
        if self.cach is None and cach in ("tu-dong", "grabcut"):
            try:
                import cv2  # noqa
                self.cach = "grabcut"
            except Exception:
                pass
        if self.cach is None:
            self.cach = "khong"

    def lam_lai(self):
        self.truoc = None

    def mat_na(self, rgb):
        """rgb: numpy HxWx3 uint8 -> mặt nạ float32 HxW (0..1)."""
        h, w = rgb.shape[:2]
        if self.cach == "modnet":
            if h >= w:
                iw, ih = 288, int(round(288 * h / w / 32)) * 32
            else:
                ih, iw = 288, int(round(288 * w / h / 32)) * 32
            x = np.asarray(Image.fromarray(rgb).resize((iw, ih), Image.BILINEAR), np.float32) / 127.5 - 1
            m = self.ss.run(None, {self.ten_vao: x.transpose(2, 0, 1)[None]})[0][0, 0]
        elif self.cach == "grabcut":
            m = self._grabcut(rgb)
        else:
            return None
        if self.truoc is not None and self.truoc.shape == m.shape:
            m = self.muot * m + (1 - self.muot) * self.truoc  # giảm nháy giữa các khung
        self.truoc = m
        im = Image.fromarray((np.clip(m, 0, 1) * 255).astype(np.uint8)).resize((w, h), Image.BILINEAR)
        im = im.filter(ImageFilter.GaussianBlur(1.5))
        return np.asarray(im, np.float32) / 255.0

    def _grabcut(self, rgb):
        import cv2
        h, w = rgb.shape[:2]
        s = 320 / max(h, w)
        sm = cv2.resize(rgb, (int(w * s), int(h * s)))
        mask = np.full(sm.shape[:2], cv2.GC_PR_BGD, np.uint8)
        H, W = mask.shape
        mask[int(H * 0.25):, int(W * 0.18):int(W * 0.82)] = cv2.GC_PR_FGD
        mask[:, :int(W * 0.04)] = cv2.GC_BGD; mask[:, -int(W * 0.04):] = cv2.GC_BGD; mask[:int(H * 0.05), :] = cv2.GC_BGD
        bg = np.zeros((1, 65), np.float64); fg = np.zeros((1, 65), np.float64)
        try:
            cv2.grabCut(cv2.cvtColor(sm, cv2.COLOR_RGB2BGR), mask, None, bg, fg, 3, cv2.GC_INIT_WITH_MASK)
        except Exception:
            return np.zeros((H, W), np.float32)
        return np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 1.0, 0.0).astype(np.float32)


def hop_mat(mn, nguong=0.5):
    """Ước khung mặt từ mặt nạ người: đỉnh đầu -> cổ (chỗ hẹp nhất dưới đầu). Trả (x0,y0,x1,y1) hoặc None."""
    if mn is None:
        return None
    b = mn > nguong
    hang = np.where(b.any(1))[0]
    if len(hang) < 20:
        return None
    y0 = hang[0]; H = b.shape[0]
    rong = b.sum(1).astype(float)
    vung = rong[y0:min(H, y0 + int(H * 0.35))]
    if len(vung) < 10:
        return None
    dinh_dau = vung[: max(5, len(vung) // 2)].max()
    # cổ: hàng đầu tiên sau đỉnh rộng nhất của đầu mà chiều rộng tăng vọt (vai)
    i_max = int(np.argmax(vung[: max(5, len(vung) // 2)]))
    y_co = None
    for i in range(i_max, len(vung)):
        if vung[i] > dinh_dau * 1.6:
            y_co = y0 + i; break
    if y_co is None:
        y_co = y0 + int(dinh_dau * 1.35)
    cot = np.where(b[y0:y0 + max(5, int((y_co - y0) * 0.8))].any(0))[0]
    if len(cot) == 0:
        return None
    x0, x1 = cot[0], cot[-1]
    # bỏ phần tóc lố: mặt ~ 85% bề rộng đầu, giữa
    return (int(x0), int(y0), int(x1), int(y_co))


def hop_mat_cv2(rgb):
    try:
        import cv2
        p = os.path.join(cv2.data.haarcascades, "haarcascade_frontalface_default.xml")
        c = cv2.CascadeClassifier(p)
        g = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
        f = c.detectMultiScale(g, 1.1, 6, minSize=(int(min(g.shape) * 0.1),) * 2)
        if len(f) == 0:
            return None
        x, y, w, h = max(f, key=lambda r: r[2] * r[3])
        # mở rộng để gồm tóc và cằm
        return (int(x - w * 0.12), int(y - h * 0.35), int(x + w * 1.12), int(y + h * 1.15))
    except Exception:
        return None


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("--vao", required=True); a.add_argument("--giay", type=float, default=1.0)
    a.add_argument("--ra", default="mat-na.png"); a.add_argument("--cach", default="tu-dong")
    x = a.parse_args()
    t = TachNen(x.cach)
    im = mot_khung(x.vao, x.giay)
    mn = t.mat_na(np.asarray(im))
    print("cách tách:", t.cach)
    if mn is not None:
        Image.fromarray((mn * 255).astype(np.uint8)).save(x.ra)
        print("khung mặt (từ mặt nạ):", hop_mat(mn))
    print("khung mặt (OpenCV):", hop_mat_cv2(np.asarray(im)))
