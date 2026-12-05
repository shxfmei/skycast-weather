import math
from PIL import Image, ImageDraw, ImageFilter

def create_apple_weather_icon(size=512):
    scale = 2
    W = size * scale
    H = size * scale

    # 1. 经典 iOS 灵动蓝天渐变底板 (湛蓝向深邃青蓝过度)
    corner_radius = int(W * 0.225)
    
    base = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    base_draw = ImageDraw.Draw(base)

    for y in range(H):
        t = y / H
        r = int(32 * (1 - t) + 12 * t)
        g = int(80 * (1 - t) + 26 * t)
        b = int(164 * (1 - t) + 64 * t)
        base_draw.line([(0, y), (W, y)], fill=(r, g, b, 255))

    mask = Image.new("L", (W, H), 0)
    mask_draw = ImageDraw.Draw(mask)
    mask_draw.rounded_rectangle([0, 0, W, H], radius=corner_radius, fill=255)
    base.putalpha(mask)

    # 2. 太阳暖金光晕
    glow_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    glow_draw = ImageDraw.Draw(glow_layer)
    glow_draw.ellipse([W*0.35, -H*0.1, W*1.2, H*0.7], fill=(251, 191, 36, 110))
    glow_layer = glow_layer.filter(ImageFilter.GaussianBlur(int(45 * scale)))
    base = Image.alpha_composite(base, glow_layer)
    base.putalpha(mask)

    # 3. 太阳本体 (Sun)
    sun_cx, sun_cy = int(W * 0.65), int(H * 0.38)
    sun_r = int(W * 0.17)

    sun_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sun_draw = ImageDraw.Draw(sun_layer)
    sun_draw.ellipse([sun_cx - sun_r*1.35, sun_cy - sun_r*1.35, sun_cx + sun_r*1.35, sun_cy + sun_r*1.35], fill=(251, 146, 60, 90))
    sun_layer = sun_layer.filter(ImageFilter.GaussianBlur(int(15 * scale)))

    sun_solid = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sun_s_draw = ImageDraw.Draw(sun_solid)
    for i in range(sun_r, 0, -1):
        ratio = 1 - (i / sun_r)
        r = 255
        g = int(175 + 75 * ratio)
        b = int(20 + 80 * ratio)
        sun_s_draw.ellipse([sun_cx - i, sun_cy - i, sun_cx + i, sun_cy + i], fill=(r, g, b, 255))
    sun_layer = Image.alpha_composite(sun_layer, sun_solid)

    # 4. 云朵柔和半透明阴影 (Soft Shadow under Cloud)
    shadow_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    shadow_draw = ImageDraw.Draw(shadow_layer)

    def draw_cloud(d, fill_color, off_x=0, off_y=0):
        # 饱满、圆润的云朵结构
        d.ellipse([W*0.22 + off_x, H*0.46 + off_y, W*0.44 + off_x, H*0.68 + off_y], fill=fill_color)
        d.ellipse([W*0.36 + off_x, H*0.34 + off_y, W*0.66 + off_x, H*0.64 + off_y], fill=fill_color)
        d.ellipse([W*0.56 + off_x, H*0.42 + off_y, W*0.78 + off_x, H*0.66 + off_y], fill=fill_color)
        d.rounded_rectangle([W*0.23 + off_x, H*0.50 + off_y, W*0.77 + off_x, H*0.68 + off_y], radius=int(W*0.09), fill=fill_color)

    # 阴影下移
    draw_cloud(shadow_draw, (4, 12, 28, 90), off_x=0, off_y=int(14 * scale))
    shadow_layer = shadow_layer.filter(ImageFilter.GaussianBlur(int(12 * scale)))

    # 5. 云朵本体层：洁白无瑕的立体白云 (Pure Crisp White Cloud)
    cloud_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    cloud_draw = ImageDraw.Draw(cloud_layer)
    # 画纯白云朵
    draw_cloud(cloud_draw, (255, 255, 255, 255))

    # 云朵下部淡淡的微蓝立体阴影 (仅在底部极微弱透出)
    cloud_shade = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    cs_draw = ImageDraw.Draw(cloud_shade)
    cs_draw.rounded_rectangle([W*0.23, H*0.58, W*0.77, H*0.68], radius=int(W*0.05), fill=(210, 230, 250, 110))
    cloud_shade = cloud_shade.filter(ImageFilter.GaussianBlur(int(6 * scale)))

    # 将微蓝阴影只叠加在纯白云朵内部
    # 方法：取 cloud_layer 的 alpha，合成时使用
    cloud_combined = Image.alpha_composite(cloud_layer, cloud_shade)
    # 强制将透明区域切除
    cloud_mask = cloud_layer.split()[3]
    # 保留纯白云朵的边缘
    final_cloud = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    final_cloud.paste(cloud_combined, (0, 0), cloud_mask)

    # 6. 晶莹微气象天青水滴 (Crisp Cyan Raindrop)
    drop_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    drop_draw = ImageDraw.Draw(drop_layer)

    def draw_raindrop(cx, cy, r_w, r_h, color):
        drop_draw.ellipse([cx - r_w, cy - r_h//2, cx + r_w, cy + r_h//2], fill=color)
        drop_draw.polygon([(cx - r_w + 1, cy), (cx + r_w - 1, cy), (cx, cy - r_h)], fill=color)

    # 第一颗水滴 (明亮天青蓝)
    d1_x, d1_y = int(W * 0.42), int(H * 0.77)
    d1_w, d1_h = int(W * 0.052), int(H * 0.088)
    draw_raindrop(d1_x, d1_y, d1_w, d1_h, (56, 189, 248, 255))

    # 第二颗水滴 (清亮湖水蓝)
    d2_x, d2_y = int(W * 0.60), int(H * 0.75)
    d2_w, d2_h = int(W * 0.042), int(H * 0.07)
    draw_raindrop(d2_x, d2_y, d2_w, d2_h, (96, 165, 250, 245))

    # 水滴发光
    drop_glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dg_draw = ImageDraw.Draw(drop_glow)
    dg_draw.ellipse([d1_x - d1_w*1.4, d1_y - d1_h*0.7, d1_x + d1_w*1.4, d1_y + d1_h*0.7], fill=(56, 189, 248, 110))
    dg_draw.ellipse([d2_x - d2_w*1.4, d2_y - d2_h*0.7, d2_x + d2_w*1.4, d2_y + d2_h*0.7], fill=(96, 165, 250, 90))
    drop_glow = drop_glow.filter(ImageFilter.GaussianBlur(int(5 * scale)))

    drop_final = Image.alpha_composite(drop_glow, drop_layer)

    # 7. 全层合成
    canvas = Image.alpha_composite(base, sun_layer)
    canvas = Image.alpha_composite(canvas, shadow_layer)
    canvas = Image.alpha_composite(canvas, final_cloud)
    canvas = Image.alpha_composite(canvas, drop_final)
    canvas.putalpha(mask)

    return canvas.resize((size, size), Image.Resampling.LANCZOS)

if __name__ == "__main__":
    import os
    target_dir = "/Users/shavon/Documents/Default Project/smart-weather-app"
    
    icon_180 = create_apple_weather_icon(180)
    icon_180.save(os.path.join(target_dir, "apple-touch-icon.png"), "PNG")
    
    icon_192 = create_apple_weather_icon(192)
    icon_192.save(os.path.join(target_dir, "icon-192.png"), "PNG")

    icon_512 = create_apple_weather_icon(512)
    icon_512.save(os.path.join(target_dir, "icon-512.png"), "PNG")

    icon_64 = create_apple_weather_icon(64)
    icon_64.save(os.path.join(target_dir, "favicon.png"), "PNG")

    print("Crisp White Cloud Icons regenerated perfectly!")
