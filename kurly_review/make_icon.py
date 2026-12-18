"""앱 아이콘(icon.ico)을 그려서 만듭니다. 한 번만 실행하면 됩니다."""
import os

from PIL import Image, ImageDraw

S = 512
img = Image.new("RGBA", (S, S), (0, 0, 0, 0))

# 보라→분홍 그라데이션 둥근 사각형 배경
grad = Image.new("RGBA", (S, S))
gd = ImageDraw.Draw(grad)
top, bottom = (95, 0, 128), (255, 95, 162)
for y in range(S):
    t = y / S
    gd.line([(0, y), (S, y)], fill=tuple(int(a + (b - a) * t) for a, b in zip(top, bottom)) + (255,))
mask = Image.new("L", (S, S), 0)
ImageDraw.Draw(mask).rounded_rectangle([16, 16, S - 16, S - 16], radius=110, fill=255)
img.paste(grad, (0, 0), mask)

# 가운데 도넛 차트 (긍정 초록 / 부정 빨강 / 중립 회색)
d = ImageDraw.Draw(img)
box = [110, 110, S - 110, S - 110]
d.pieslice(box, -90, 205, fill=(34, 197, 94))
d.pieslice(box, 205, 245, fill=(244, 63, 94))
d.pieslice(box, 245, 270, fill=(203, 213, 225))
d.ellipse([190, 190, S - 190, S - 190], fill=(120, 30, 150))

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "icon.ico")
img.save(out, sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
print("saved", out)
