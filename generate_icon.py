import math
from PIL import Image, ImageDraw

def create_minimal_flat_weather_icon(size=512):
    scale = 4
    W = size * scale
    H = size * scale

    # 1. 底板：极简高级深空曜石微蓝黑底板
    corner_radius = int(W * 0.225)
    
    base = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    base_draw = ImageDraw.Draw(base)

    for y in range(H):
        t = y / H
        # 高级深邃色调
        r = int(24 * (1 - t) + 10 * t)
        g = int(36 * (1 - t) + 16 * t)
        b = int(54 * (1 - t) + 28 * t)
        base_draw.line([(0, y), (W, y)], fill=(r, g, b, 255))

    mask = Image.new("L", (W, H), 0)
    mask_draw = ImageDraw.Draw(mask)
    mask_draw.rounded_rectangle([0, 0, W, H], radius=corner_radius, fill=255)
    base.putalpha(mask)

    # 整体组合中心点向中央略微微调平衡
    # 2. 极简扁平太阳 (金黄几何圆)
    sun_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sun_draw = ImageDraw.Draw(sun_layer)

    # 太阳中心
    sun_cx, sun_cy = int(W * 0.63), int(H * 0.39)
    sun_r = int(W * 0.17)

    # 太阳本体：充满活力的纯正亮金黄 (#f59e0b / #fbbf24)
    sun_draw.ellipse([sun_cx - sun_r, sun_cy - sun_r, sun_cx + sun_r, sun_cy + sun_r], fill=(251, 191, 36, 255))

    # 几何放射光芒：8条光芒均匀分布在右上方与顶部
    ray_length = int(W * 0.046)
    ray_dist = sun_r + int(W * 0.038)
    ray_width = int(W * 0.024)
    ray_color = (251, 191, 36, 255)

    # 遍历各角度光芒，精准排除被云遮挡的左下和右下方
    angles_deg = [-60, -30, 0, 30, 60, -90]
    for deg in angles_deg:
        rad = math.radians(deg)
        x1 = sun_cx + math.cos(rad) * ray_dist
        y1 = sun_cy + math.sin(rad) * ray_dist
        x2 = sun_cx + math.cos(rad) * (ray_dist + ray_length)
        y2 = sun_cy + math.sin(rad) * (ray_dist + ray_length)
        sun_draw.line([(x1, y1), (x2, y2)], fill=ray_color, width=ray_width)
        sun_draw.ellipse([x1 - ray_width/2, y1 - ray_width/2, x1 + ray_width/2, y1 + ray_width/2], fill=ray_color)
        sun_draw.ellipse([x2 - ray_width/2, y2 - ray_width/2, x2 + ray_width/2, y2 + ray_width/2], fill=ray_color)

    # 3. 极简现代扁平云朵 (标准几何比例，左低、中高、右收)
    cloud_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    cloud_draw = ImageDraw.Draw(cloud_layer)

    # 云朵参数
    # 左圆
    c1_cx, c1_cy, c1_r = int(W * 0.34), int(H * 0.61), int(W * 0.12)
    # 中间主圆 (挺拔饱满)
    c2_cx, c2_cy, c2_r = int(W * 0.50), int(H * 0.49), int(W * 0.165)
    # 右侧圆 (与太阳衔接自然)
    c3_cx, c3_cy, c3_r = int(W * 0.68), int(H * 0.58), int(W * 0.13)
    # 底部横向基座胶囊
    b_left = c1_cx - c1_r
    b_right = c3_cx + c3_r
    b_bottom = c1_cy + c1_r
    b_top = c1_cy - int(c1_r * 0.4)

    # 4. 纯净极简隔离间隙 (Negative Space Gap 镂空)
    # 这一圈深底色透明镂空，是国际顶尖平面设计中用于处理图层交错的灵魂手法
    gap_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gap_draw = ImageDraw.Draw(gap_layer)
    gap_w = int(W * 0.02) # 留白宽度

    # 用与底板相同的深底色作为隔离带
    gap_color = (18, 28, 44, 255)
    gap_draw.ellipse([c1_cx - c1_r - gap_w, c1_cy - c1_r - gap_w, c1_cx + c1_r + gap_w, c1_cy + c1_r + gap_w], fill=gap_color)
    gap_draw.ellipse([c2_cx - c2_r - gap_w, c2_cy - c2_r - gap_w, c2_cx + c2_r + gap_w, c2_cy + c2_r + gap_w], fill=gap_color)
    gap_draw.ellipse([c3_cx - c3_r - gap_w, c3_cy - c3_r - gap_w, c3_cx + c3_r + gap_w, c3_cy + c3_r + gap_w], fill=gap_color)
    gap_draw.rounded_rectangle([b_left - gap_w, b_top - gap_w, b_right + gap_w, b_bottom + gap_w], radius=c1_r + gap_w, fill=gap_color)

    # 5. 纯白扁平几何云
    cloud_color = (255, 255, 255, 255)
    cloud_draw.ellipse([c1_cx - c1_r, c1_cy - c1_r, c1_cx + c1_r, c1_cy + c1_r], fill=cloud_color)
    cloud_draw.ellipse([c2_cx - c2_r, c2_cy - c2_r, c2_cx + c2_r, c2_cy + c2_r], fill=cloud_color)
    cloud_draw.ellipse([c3_cx - c3_r, c3_cy - c3_r, c3_cx + c3_r, c3_cy + c3_r], fill=cloud_color)
    cloud_draw.rounded_rectangle([b_left, b_top, b_right, b_bottom], radius=c1_r, fill=cloud_color)

    # 全层纯粹合成
    canvas = Image.alpha_composite(base, sun_layer)
    canvas = Image.alpha_composite(canvas, gap_layer)
    canvas = Image.alpha_composite(canvas, cloud_layer)
    canvas.putalpha(mask)

    return canvas.resize((size, size), Image.Resampling.LANCZOS)

if __name__ == "__main__":
    import os
    target_dir = "/Users/shavon/Documents/Default Project/smart-weather-app"
    
    icon_180 = create_minimal_flat_weather_icon(180)
    icon_180.save(os.path.join(target_dir, "apple-touch-icon.png"), "PNG")
    
    icon_192 = create_minimal_flat_weather_icon(192)
    icon_192.save(os.path.join(target_dir, "icon-192.png"), "PNG")

    icon_512 = create_minimal_flat_weather_icon(512)
    icon_512.save(os.path.join(target_dir, "icon-512.png"), "PNG")

    icon_64 = create_minimal_flat_weather_icon(64)
    icon_64.save(os.path.join(target_dir, "favicon.png"), "PNG")

    print("Refined minimal flat icons generated successfully!")
