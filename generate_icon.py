import math
from PIL import Image, ImageDraw

def create_classic_standard_weather_icon(size=512):
    # 使用 4 倍超采样渲染最经典纯正的矢量级 Apple 晴空蓝天云朵
    scale = 4
    W = size * scale
    H = size * scale

    # 1. 经典清澈明媚的晴空蓝天渐变 (Classic Azure Blue Sky)
    corner_radius = int(W * 0.225)
    
    base = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    base_draw = ImageDraw.Draw(base)

    for y in range(H):
        t = y / H
        # 顶部明朗天蓝 (14, 138, 222) -> 底部晴朗天青 (56, 189, 248)
        r = int(14 * (1 - t) + 56 * t)
        g = int(136 * (1 - t) + 189 * t)
        b = int(224 * (1 - t) + 248 * t)
        base_draw.line([(0, y), (W, y)], fill=(r, g, b, 255))

    mask = Image.new("L", (W, H), 0)
    mask_draw = ImageDraw.Draw(mask)
    mask_draw.rounded_rectangle([0, 0, W, H], radius=corner_radius, fill=255)
    base.putalpha(mask)

    # 2. 温暖灿烂的纯金太阳 (Golden Sun)
    sun_cx, sun_cy = int(W * 0.64), int(H * 0.38)
    sun_r = int(W * 0.165)
    sun_color = (255, 184, 0, 255) # 纯正金黄太阳 #ffb800

    sun_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sun_draw = ImageDraw.Draw(sun_layer)
    sun_draw.ellipse([sun_cx - sun_r, sun_cy - sun_r, sun_cx + sun_r, sun_cy + sun_r], fill=sun_color)

    # 规整现代几何光芒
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

    # 3. 经典国际标准云朵结构 (Classic Standard Vector Cloud)
    # 比例严谨、结构纯净、百看不厌的 3 圆弧 + 平滑底胶囊
    c1_cx, c1_cy, c1_r = int(W * 0.34), int(H * 0.58), int(W * 0.115) # 左圆
    c2_cx, c2_cy, c2_r = int(W * 0.50), int(H * 0.46), int(W * 0.16)  # 中主峰
    c3_cx, c3_cy, c3_r = int(W * 0.68), int(H * 0.55), int(W * 0.125) # 右圆
    b_left = c1_cx - c1_r
    b_right = c3_cx + c3_r
    b_bottom = c1_cy + c1_r
    b_top = c1_cy - int(c1_r * 0.4)

    # 4. 蓝天隔离带 (太阳与云朵之间纯净隔离)
    gap_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gap_draw = ImageDraw.Draw(gap_layer)
    gap_w = int(W * 0.022)
    gap_color = (24, 150, 230, 255)

    gap_draw.ellipse([c1_cx - c1_r - gap_w, c1_cy - c1_r - gap_w, c1_cx + c1_r + gap_w, c1_cy + c1_r + gap_w], fill=gap_color)
    gap_draw.ellipse([c2_cx - c2_r - gap_w, c2_cy - c2_r - gap_w, c2_cx + c2_r + gap_w, c2_cy + c2_r + gap_w], fill=gap_color)
    gap_draw.ellipse([c3_cx - c3_r - gap_w, c3_cy - c3_r - gap_w, c3_cx + c3_r + gap_w, c3_cy + c3_r + gap_w], fill=gap_color)
    gap_draw.rounded_rectangle([b_left - gap_w, b_top - gap_w, b_right + gap_w, b_bottom + gap_w], radius=c1_r + gap_w, fill=gap_color)

    # 5. 纯白经典标准云 (Pure White Classic Cloud)
    cloud_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    cloud_draw = ImageDraw.Draw(cloud_layer)
    pure_white = (255, 255, 255, 255)

    cloud_draw.ellipse([c1_cx - c1_r, c1_cy - c1_r, c1_cx + c1_r, c1_cy + c1_r], fill=pure_white)
    cloud_draw.ellipse([c2_cx - c2_r, c2_cy - c2_r, c2_cx + c2_r, c2_cy + c2_r], fill=pure_white)
    cloud_draw.ellipse([c3_cx - c3_r, c3_cy - c3_r, c3_cx + c3_r, c3_cy + c3_r], fill=pure_white)
    cloud_draw.rounded_rectangle([b_left, b_top, b_right, b_bottom], radius=c1_r, fill=pure_white)

    # 6. 纯白轻盈微风流线 (Sleek Breeze Lines)
    wind_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    wind_draw = ImageDraw.Draw(wind_layer)

    line_w = int(W * 0.024)
    wind_white_1 = (255, 255, 255, 255)
    wind_white_2 = (255, 255, 255, 210)
    wind_white_3 = (255, 255, 255, 170)

    # 主风线 (长线右端微扬)
    y1 = int(H * 0.74)
    x1_start, x1_end = int(W * 0.22), int(W * 0.75)
    wind_draw.rounded_rectangle([x1_start, y1 - line_w//2, x1_end, y1 + line_w//2], radius=line_w//2, fill=wind_white_1)
    wind_draw.line([(x1_end, y1), (x1_end + int(W*0.04), y1 - int(W*0.035))], fill=wind_white_1, width=line_w)
    wind_draw.ellipse([x1_end + int(W*0.04) - line_w/2, y1 - int(W*0.035) - line_w/2, x1_end + int(W*0.04) + line_w/2, y1 - int(W*0.035) + line_w/2], fill=wind_white_1)

    # 次风线 (错落伴随)
    y2 = int(H * 0.82)
    x2_start, x2_end = int(W * 0.32), int(W * 0.68)
    wind_draw.rounded_rectangle([x2_start, y2 - line_w//2, x2_end, y2 + line_w//2], radius=line_w//2, fill=wind_white_2)
    wind_draw.line([(x2_end, y2), (x2_end + int(W*0.03), y2 - int(W*0.025))], fill=wind_white_2, width=line_w)
    wind_draw.ellipse([x2_end + int(W*0.03) - line_w/2, y2 - int(W*0.025) - line_w/2, x2_end + int(W*0.03) + line_w/2, y2 - int(W*0.025) + line_w/2], fill=wind_white_2)

    # 点缀风线 (左侧疾风小轨迹)
    y3 = int(H * 0.78)
    x3_start, x3_end = int(W * 0.16), int(W * 0.26)
    wind_draw.rounded_rectangle([x3_start, y3 - line_w//2, x3_end, y3 + line_w//2], radius=line_w//2, fill=wind_white_3)

    # 7. 全层合成
    canvas = Image.alpha_composite(base, sun_layer)
    canvas = Image.alpha_composite(canvas, gap_layer)
    canvas = Image.alpha_composite(canvas, cloud_layer)
    canvas = Image.alpha_composite(canvas, wind_layer)
    canvas.putalpha(mask)

    return canvas.resize((size, size), Image.Resampling.LANCZOS)

if __name__ == "__main__":
    import os
    target_dir = "/Users/shavon/Documents/Default Project/smart-weather-app"
    
    icon_180 = create_classic_standard_weather_icon(180)
    icon_180.save(os.path.join(target_dir, "apple-touch-icon.png"), "PNG")
    
    icon_192 = create_classic_standard_weather_icon(192)
    icon_192.save(os.path.join(target_dir, "icon-192.png"), "PNG")

    icon_512 = create_classic_standard_weather_icon(512)
    icon_512.save(os.path.join(target_dir, "icon-512.png"), "PNG")

    icon_64 = create_classic_standard_weather_icon(64)
    icon_64.save(os.path.join(target_dir, "favicon.png"), "PNG")

    print("Classic standard weather icons restored successfully!")
