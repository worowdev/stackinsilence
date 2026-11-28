import os
from PIL import Image

TEE_DIR = 'public/assets/products/all-we-need-vintage-oversized-tee'
TEE_SRC = 'assets/products/all-we-need-vintage-oversized-tee'
LS_DIR = 'public/assets/products/stack-in-silence-arch-longsleeve'
LS_SRC = 'assets/products/stack-in-silence-arch-longsleeve'

att5 = r'C:/Users/yusuf/.gemini/antigravity/brain/2e176f6e-0daf-4425-ae43-ff36dadbc594/.user_uploaded/media_1795891058059_d2626fc3.jpg'
att7 = r'C:/Users/yusuf/.gemini/antigravity/brain/2e176f6e-0daf-4425-ae43-ff36dadbc594/.user_uploaded/media_1795891129034_a0a169be.jpg'
att9 = r'C:/Users/yusuf/.gemini/antigravity/brain/2e176f6e-0daf-4425-ae43-ff36dadbc594/.user_uploaded/media_1795891213697_1dcda02b.png'
att11 = r'C:/Users/yusuf/.gemini/antigravity/brain/2e176f6e-0daf-4425-ae43-ff36dadbc594/.user_uploaded/media_1795891256015_2f8ed904.png'

def save_variants(src_path, dirs, name):
    img = Image.open(src_path)
    if img.mode not in ('RGB', 'RGBA'):
        img = img.convert('RGB')
    ext = os.path.splitext(src_path)[1].lower()
    w, h = img.size

    for d in dirs:
        os.makedirs(d, exist_ok=True)
        img.save(os.path.join(d, f'{name}{ext}'))
        img.save(os.path.join(d, f'{name}.webp'), 'WEBP', quality=90)
        for target_w in [480, 960, 1600]:
            target_h = int(h * (target_w / w))
            resized = img.resize((target_w, target_h), Image.Resampling.LANCZOS)
            resized.save(os.path.join(d, f'{name}-{target_w}.webp'), 'WEBP', quality=88)

print('Processing Longsleeve model-back...')
save_variants(att5, [LS_DIR, LS_SRC], 'model-back')

print('Processing Tee model-back...')
save_variants(att7, [TEE_DIR, TEE_SRC], 'model-back')

print('Processing Longsleeve model-front...')
save_variants(att9, [LS_DIR, LS_SRC], 'model-front')

print('Processing Tee model-front...')
save_variants(att11, [TEE_DIR, TEE_SRC], 'model-front')

print('Done updating images!')
