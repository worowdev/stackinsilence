import os
import shutil
import base64
import io
from PIL import Image

USER_UPLOADED_DIR = r'C:\Users\yusuf\.gemini\antigravity\brain\2e176f6e-0daf-4425-ae43-ff36dadbc594\.user_uploaded'
ARTIFACT_DIR = r'C:\Users\yusuf\.gemini\antigravity\brain\2e176f6e-0daf-4425-ae43-ff36dadbc594'

PRODUCTS_CONFIG = {
    'all-we-need-vintage-oversized-tee': {
        'flat_front': 'media_1795884055539_61910c9b.png',
        'flat_back': 'media_1795884072403_75f5324d.png',
        'model_front': 'media_1795885140930_34f9edd7.png',
        'model_back': os.path.join(ARTIFACT_DIR, 'nobg_media_1795884076966_eb1534d2.png'),
        'details': [
            {
                'id': 'chest-wordmark',
                'source': 'flat_front',
                # Bounding box roughly centered on chest logo
                'crop_box': (280, 320, 744, 620),
                'caption': 'Chest Wordmark',
                'hotspot': 'front'
            },
            {
                'id': 'back-lettering',
                'source': 'flat_back',
                'crop_box': (300, 280, 724, 720),
                'caption': 'Back Lettering',
                'hotspot': 'back'
            },
            {
                'id': 'cash-roll',
                'source': 'flat_back',
                'crop_box': (380, 400, 644, 620),
                'caption': 'Cash Roll',
                'hotspot': 'back'
            }
        ]
    },
    'stack-in-silence-arch-longsleeve': {
        'flat_front': 'media_1795884072733_5ea35d36.png',
        'flat_back': 'media_1795884072839_dece2f45.png',
        'model_front': 'media_1795885140778_251edf95.png',
        'model_back': os.path.join(ARTIFACT_DIR, 'nobg_media_1795884077543_e8f06a9a.png'),
        'model_side': 'media_1795884073179_00fe296c.png',
        'flat_angled': 'media_1795884078387_1ec23333.png',
        'details': [
            {
                'id': 'chest-wordmark',
                'source': 'flat_front',
                'crop_box': (320, 360, 680, 600),
                'caption': 'Chest Wordmark',
                'hotspot': 'front'
            },
            {
                'id': 'sleeve-script',
                'source': 'flat_front',
                'crop_box': (60, 380, 240, 700),
                'caption': 'Sleeve Script',
                'hotspot': 'sleeves'
            },
            {
                'id': 'sunfade',
                'source': 'flat_front',
                'crop_box': (350, 450, 650, 720),
                'caption': 'Sunfade Wash',
                'hotspot': 'fabric'
            }
        ]
    },
    'money-rose-resort-shirt': {
        'flat_front': 'media_1795884074618_069e1920.png',
        'flat_back': 'media_1795884073251_3e447e23.png',
        'model_front': 'media_1795884074212_6173ddfe.png',
        'model_back': 'media_1795884073231_8c57a4d2.png',
        'details': [
            {
                'id': 'placket-script',
                'source': 'flat_front',
                'crop_box': (300, 280, 480, 760),
                'caption': 'Placket Script',
                'hotspot': 'placket'
            },
            {
                'id': 'rose',
                'source': 'flat_front',
                'crop_box': (520, 550, 740, 780),
                'caption': 'The Rose',
                'hotspot': 'rose'
            },
            {
                'id': 'pocket-wordmark',
                'source': 'flat_front',
                'crop_box': (550, 380, 680, 510),
                'caption': 'Pocket Wordmark',
                'hotspot': 'pocket'
            },
            {
                'id': 'collar',
                'source': 'flat_front',
                'crop_box': (380, 110, 620, 300),
                'caption': 'Obsidian Collar',
                'hotspot': 'collar'
            }
        ]
    }
}

def make_lqip(img):
    tiny = img.copy()
    tiny.thumbnail((24, 24), Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    tiny.save(buf, format='WEBP', quality=25)
    return 'data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode('utf-8')

def save_variants(im, base_out_path):
    os.makedirs(os.path.dirname(base_out_path), exist_ok=True)
    # Save original PNG
    png_path = base_out_path + '.png'
    im.save(png_path, format='PNG', optimize=True)
    
    # Save original full-res WebP
    webp_path = base_out_path + '.webp'
    im.save(webp_path, format='WEBP', quality=88, method=4)
    
    # Responsive variants at 480, 960, 1600
    widths = [480, 960, 1600]
    for w in widths:
        if w < im.width:
            h = int(im.height * (w / im.width))
            resized = im.resize((w, h), Image.Resampling.LANCZOS)
        else:
            resized = im
        resized.save(f'{base_out_path}-{w}.webp', format='WEBP', quality=85, method=4)
        
    lqip = make_lqip(im)
    clean_rel = base_out_path.replace("public/", "").replace("\\", "/")
    return {
        'width': im.width,
        'height': im.height,
        'lqip': lqip,
        'url': f'/{clean_rel}.webp',
        'srcSet': f'/{clean_rel}-480.webp 480w, /{clean_rel}-960.webp 960w, /{clean_rel}-1600.webp 1600w'
    }

print('Reprocessing all images from authentic user uploads...')
for handle, cfg in PRODUCTS_CONFIG.items():
    print(f'\n--- Processing {handle} ---')
    public_dir = os.path.join('public', 'assets', 'products', handle)
    assets_dir = os.path.join('assets', 'products', handle)
    
    # Ensure directories exist
    os.makedirs(os.path.join(public_dir, 'details'), exist_ok=True)
    os.makedirs(os.path.join(assets_dir, 'details'), exist_ok=True)

    loaded_images = {}
    for key, filename in cfg.items():
        if key == 'details':
            continue
        filepath = filename if os.path.isabs(filename) else os.path.join(USER_UPLOADED_DIR, filename)
        im = Image.open(filepath).convert('RGBA')
        loaded_images[key] = im

    # 1. Front (Flat Front as default crisp still)
    front_im = loaded_images['flat_front']
    front_info = save_variants(front_im, os.path.join('public', 'assets', 'products', handle, 'front'))
    save_variants(front_im, os.path.join('assets', 'products', handle, 'front'))

    # 2. Back (Flat Back as default crisp still)
    back_im = loaded_images['flat_back']
    back_info = save_variants(back_im, os.path.join('public', 'assets', 'products', handle, 'back'))
    save_variants(back_im, os.path.join('assets', 'products', handle, 'back'))

    # 3. Model Front
    if 'model_front' in loaded_images:
        mf_im = loaded_images['model_front']
        save_variants(mf_im, os.path.join('public', 'assets', 'products', handle, 'model-front'))
        save_variants(mf_im, os.path.join('assets', 'products', handle, 'model-front'))

    # 4. Model Back
    if 'model_back' in loaded_images:
        mb_im = loaded_images['model_back']
        save_variants(mb_im, os.path.join('public', 'assets', 'products', handle, 'model-back'))
        save_variants(mb_im, os.path.join('assets', 'products', handle, 'model-back'))

    # 5. Model Side (if any)
    if 'model_side' in loaded_images:
        ms_im = loaded_images['model_side']
        save_variants(ms_im, os.path.join('public', 'assets', 'products', handle, 'model-side'))
        save_variants(ms_im, os.path.join('assets', 'products', handle, 'model-side'))

    # 6. Flat Angled (if any)
    if 'flat_angled' in loaded_images:
        fa_im = loaded_images['flat_angled']
        save_variants(fa_im, os.path.join('public', 'assets', 'products', handle, 'flat-angled'))
        save_variants(fa_im, os.path.join('assets', 'products', handle, 'flat-angled'))

    # 7. Details / Crops
    details_info = []
    for d in cfg['details']:
        src_im = loaded_images[d['source']]
        crop = src_im.crop(d['crop_box'])
        # Upscale to at least 900px on long side if smaller
        max_dim = max(crop.width, crop.height)
        if max_dim < 900:
            scale = 900.0 / max_dim
            crop = crop.resize((int(crop.width * scale), int(crop.height * scale)), Image.Resampling.LANCZOS)
        
        d_out = os.path.join('public', 'assets', 'products', handle, 'details', d['id'])
        c_info = save_variants(crop, d_out)
        save_variants(crop, os.path.join('assets', 'products', handle, 'details', d['id']))
        c_info['id'] = d['id']
        c_info['caption'] = d['caption']
        c_info['hotspot'] = d['hotspot']
        details_info.append(c_info)

    print(f'Finished processing images and {len(details_info)} detail crops for {handle}')
