import math
from PIL import Image, ImageDraw

def create_breeze_sun_cloud_icon(size=512):
    scale = 4
    W = size * scale
    H = size * scale

    # 1. 底板：极简高级深空曜石微蓝黑
    corner_radius = int(W * 0.225)
    
    base = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    base_draw = ImageDraw.Draw(base)

    for y in range(H):
        t = y / H
        r = int(24 * (1 - t) + 10 * t)
        g = int(36 * (1 - t) + 16 * t)
        b = int(54 * (1 - t) + 28 * t)
        base_draw.line([(0, y), (W, y)], fill=(r, g, b, 255))

    mask = Image.new("L", (W, H), 0)
    mask_draw = ImageDraw.Draw(mask)
    mask_draw.rounded_rectangle([0, 0, W, H], radius=corner_radius, fill=255)
    base.putalpha(mask)

    # 2. 扁平暖金太阳 (几何圆形 + 纯色光芒)
    sun_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sun_draw = ImageDraw.Draw(sun_layer)

    sun_cx, sun_cy = int(W * 0.63), int(H * 0.38)
    sun_r = int(W * 0.165)
    sun_color = (251, 191, 36, 255)

    sun_draw.ellipse([sun_cx - sun_r, sun_cy - sun_r, sun_cx + sun_r, sun_cy + sun_r], fill=sun_color)

    # 太阳光芒
    ray_length = int(W * 0.046)
    ray_dist = sun_r + int(W * 0.038)
    ray_width = int(W * 0.024)

    angles_deg = [-60, -30, 0, 30, 60, -90]
    for deg in angles_deg:
        rad = math.radians(deg)
        x1 = sun_cx + math.cos(rad) * ray_dist
        y1 = sun_cy + math.sin(rad) * ray_dist
        x2 = sun_cx + math.cos(rad) * (ray_dist + ray_length)
        y2 = sun_cy + math.sin(rad) * (ray_dist + ray_length)
        sun_draw.line([(x1, y1), (x2, y2)], fill=sun_color, width=ray_width)
        sun_draw.ellipse([x1 - ray_width/2, y1 - ray_width/2, x1 + ray_width/2, y1 + ray_width/2], fill=sun_color)
        sun_draw.ellipse([x2 - ray_width/2, y2 - ray_width/2, x2 + ray_width/2, y2 + ray_width/2], fill=sun_color)

    # 3. 几何云朵参数
    c1_cx, c1_cy, c1_r = int(W * 0.34), int(H * 0.58), int(W * 0.115)
    c2_cx, c2_cy, c2_r = int(W * 0.50), int(H * 0.46), int(W * 0.16)
    c3_cx, c3_cy, c3_r = int(W * 0.68), int(H * 0.55), int(W * 0.125)
    b_left = c1_cx - c1_r
    b_right = c3_cx + c3_r
    b_bottom = c1_cy + c1_r
    b_top = c1_cy - int(c1_r * 0.4)

    # 负空间隔离带
    gap_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gap_draw = ImageDraw.Draw(gap_layer)
    gap_w = int(W * 0.02)
    gap_color = (18, 28, 44, 255)

    gap_draw.ellipse([c1_cx - c1_r - gap_w, c1_cy - c1_r - gap_w, c1_cx + c1_r + gap_w, c1_cy + c1_r + gap_w], fill=gap_color)
    gap_draw.ellipse([c2_cx - c2_r - gap_w, c2_cy - c2_r - gap_w, c2_cx + c2_r + gap_w, c2_cy + c2_r + gap_w], fill=gap_color)
    gap_draw.ellipse([c3_cx - c3_r - gap_w, c3_cy - c3_r - gap_w, c3_cx + c3_r + gap_w, c3_cy + c3_r + gap_w], fill=gap_color)
    gap_draw.rounded_rectangle([b_left - gap_w, b_top - gap_w, b_right + gap_w, b_bottom + gap_w], radius=c1_r + gap_w, fill=gap_color)

    # 纯白云朵
    cloud_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    cloud_draw = ImageDraw.Draw(cloud_layer)
    cloud_color = (255, 255, 255, 255)

    cloud_draw.ellipse([c1_cx - c1_r, c1_cy - c1_r, c1_cx + c1_r, c1_cy + c1_r], fill=cloud_color)
    cloud_draw.ellipse([c2_cx - c2_r, c2_cy - c2_r, c2_cx + c2_r, c2_cy + c2_r], fill=cloud_color)
    cloud_draw.ellipse([c3_cx - c3_r, c3_cy - c3_r, c3_cx + c3_r, c3_cy + c3_r], fill=cloud_color)
    cloud_draw.rounded_rectangle([b_left, b_top, b_right, b_bottom], radius=c1_r, fill=cloud_color)

    # 4. 极简现代「风之微气流」线段 (Clean Minimalist Wind Streamlines)
    # 取消凌乱的圆圈回旋，使用 3 条长短交错、带有轻微圆角流线尾部的纯粹几何风线
    wind_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    wind_draw = ImageDraw.Draw(wind_layer)

    line_w = int(W * 0.024)
    # 颜色：清亮天青 #38bdf8 与 湖蓝 #60a5fa
    c_cyan = (56, 189, 248, 255)
    c_blue = (96, 165, 250, 240)

    # 风线 1 (上方主风线，从左向右贯通，右端微带上扬掠角)
    y1 = int(H * 0.74)
    x1_start, x1_end = int(W * 0.22), int(W * 0.75)
    # 绘制带圆角端点的主线
    wind_draw.rounded_rectangle([x1_start, y1 - line_w//2, x1_end, y1 + line_w//2], radius=line_w//2, fill=c_cyan)
    # 右端向上轻扬的微小气流撇角 (长约 0.05W，平滑利落)
    wind_draw.line([(x1_end, y1), (x1_end + int(W*0.04), y1 - int(W*0.035))], fill=c_cyan, width=line_w)
    wind_draw.ellipse([x1_end + int(W*0.04) - line_w/2, y1 - int(W*0.035) - line_w/2, x1_end + int(W*0.04) + line_w/2, y1 - int(W*0.035) + line_w/2], fill=c_cyan)

    # 风线 2 (下方次风线，长短错落，向右稍缩进，呈现流速差)
    y2 = int(H * 0.82)
    x2_start, x2_end = int(W * 0.32), int(W * 0.68)
    wind_draw.rounded_rectangle([x2_start, y2 - line_w//2, x2_end, y2 + line_w//2], radius=line_w//2, fill=c_blue)
    wind_draw.line([(x2_end, y2), (x2_end + int(W*0.03), y2 - int(W*0.025))], fill=c_blue, width=line_w)
    wind_draw.ellipse([x2_end + int(W*0.03) - line_w/2, y2 - int(W*0.025) - line_w/2, x2_end + int(W*0.03) + line_w/2, y2 - int(W*0.025) + line_w/2], fill=c_blue)

    # 风线 3 (左侧点缀的一小抹疾风微轨迹)
    y3 = int(H * 0.78)
    x3_start, x3_end = int(W * 0.16), int(W * 0.26)
    wind_draw.rounded_rectangle([x3_start, y3 - line_w//2, x3_end, y3 + line_w//2], radius=line_w//2, fill=(56, 189, 248, 180))

    # 5. 全层合成
    canvas = Image.alpha_composite(base, sun_layer)
    canvas = Image.alpha_composite(canvas, gap_layer)
    canvas = Image.alpha_composite(canvas, cloud_layer)
    canvas = Image.alpha_composite(canvas, wind_layer)
    canvas.putalpha(mask)

    return canvas.resize((size, size), Image.Resampling.LANCZOS)

if __name__ == "__main__":
    import os
    target_dir = "/Users/shavon/Documents/Default Project/smart-weather-app"
    
    icon_180 = create_breeze_sun_cloud_icon(180)
    icon_180.save(os.path.join(target_dir, "apple-touch-icon.png"), "PNG")
    
    icon_192 = create_breeze_sun_cloud_icon(192)
    icon_192.save(os.path.join(target_dir, "icon-192.png"), "PNG")

    icon_512 = create_breeze_sun_cloud_icon(512)
    icon_512.save(os.path.join(target_dir, "icon-512.png"), "PNG")

    icon_64 = create_breeze_sun_cloud_icon(64)
    icon_64.save(os.path.join(target_dir, "favicon.png"), "PNG")

    print("Ultra clean wind stream icons generated!")
