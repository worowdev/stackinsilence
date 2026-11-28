import os, json, base64
import numpy as np
from PIL import Image

USER_UPLOADED = r'C:\Users\yusuf\.gemini\antigravity\brain\2e176f6e-0daf-4425-ae43-ff36dadbc594\.user_uploaded'

PRODUCTS = [
    {
        'handle': 'all-we-need-vintage-oversized-tee',
        'front_src': os.path.join(USER_UPLOADED, 'media_1795630229504_a30a0908.png'),
        'back_src': os.path.join(USER_UPLOADED, 'media_1795630229476_b012a2f3.png'),
        'crops': [
            {
                'id': 'chest-wordmark',
                'caption': 'The arched crown wordmark',
                'src': 'front',
                'box': (300, 310, 540, 714)
            },
            {
                'id': 'back-lettering',
                'caption': 'Spray-paint block lettering',
                'src': 'back',
                'box': (280, 310, 680, 714)
            },
            {
                'id': 'cash-roll',
                'caption': 'Grayscale cash roll',
                'src': 'back',
                'box': (380, 400, 610, 624)
            }
        ]
    },
    {
        'handle': 'money-rose-resort-shirt',
        'front_src': os.path.join(USER_UPLOADED, 'media_1795630229536_eaa7714f.png'),
        'back_src': os.path.join(USER_UPLOADED, 'media_1795630229558_0cc37f15.png'),
        'crops': [
            {
                'id': 'placket-script',
                'caption': 'Tattoo-style calligraphy',
                'src': 'front',
                'box': (400, 300, 920, 460)
            },
            {
                'id': 'rose',
                'caption': 'Banknote rose bloom',
                'src': 'front',
                'box': (660, 480, 920, 670)
            },
            {
                'id': 'pocket-wordmark',
                'caption': 'Arched pocket embroidery',
                'src': 'front',
                'box': (530, 500, 680, 650)
            },
            {
                'id': 'collar',
                'caption': 'Structured camp collar',
                'src': 'front',
                'box': (200, 360, 440, 664)
            }
        ]
    },
    {
        'handle': 'stack-in-silence-arch-longsleeve',
        'front_src': os.path.join(USER_UPLOADED, 'media_1795630229457_35d3d79d.png'),
        'back_src': os.path.join(USER_UPLOADED, 'media_1795630229406_7d47c115.png'),
        'crops': [
            {
                'id': 'chest-wordmark',
                'caption': 'Arched blade-serif wordmark',
                'src': 'front',
                'box': (320, 310, 580, 714)
            },
            {
                'id': 'sleeve-script',
                'caption': 'Calligraphy sleeve flourishes',
                'src': 'front',
                'box': (360, 60, 800, 250)
            },
            {
                'id': 'sunfade',
                'caption': 'Lived-in vintage gradient',
                'src': 'front',
                'box': (450, 350, 750, 674)
            }
        ]
    }
]

WIDTHS = [480, 960, 1600]

def process_image(pil_img, out_base_path):
    orig_w, orig_h = pil_img.size
    
    # Save original PNG
    png_path = f'{out_base_path}.png'
    pil_img.save(png_path, 'PNG', optimize=True)
    
    # Default WebP
    webp_path = f'{out_base_path}.webp'
    pil_img.save(webp_path, 'WEBP', quality=90, method=4)
    
    # Responsive WebP variants at 480, 960, 1600
    srcset_parts = []
    for w in WIDTHS:
        h = int(round(orig_h * (w / float(orig_w))))
        resized = pil_img.resize((w, h), Image.Resampling.LANCZOS)
        w_path = f'{out_base_path}-{w}.webp'
        resized.save(w_path, 'WEBP', quality=88, method=4)
        
        # Relative public URL
        rel_url = '/' + w_path.replace('public/', '').replace('\\', '/')
        srcset_parts.append(f'{rel_url} {w}w')
        
    # Low-Quality Blur-Up Placeholder (LQIP)
    tiny_w = 24
    tiny_h = max(1, int(round(orig_h * (tiny_w / float(orig_w)))))
    tiny_img = pil_img.resize((tiny_w, tiny_h), Image.Resampling.BILINEAR)
    tiny_path = f'{out_base_path}-lqip.webp'
    tiny_img.save(tiny_path, 'WEBP', quality=30)
    
    with open(tiny_path, 'rb') as f:
        data_uri = f'data:image/webp;base64,{base64.b64encode(f.read()).decode()}'
        
    public_default_url = '/' + webp_path.replace('public/', '').replace('\\', '/')
    public_png_url = '/' + png_path.replace('public/', '').replace('\\', '/')
    
    return {
        'width': orig_w,
        'height': orig_h,
        'url': public_default_url,
        'pngUrl': public_png_url,
        'lqip': data_uri,
        'srcSet': ', '.join(srcset_parts)
    }

for prod in PRODUCTS:
    handle = prod['handle']
    pub_dir = f'public/assets/products/{handle}'
    details_dir = f'{pub_dir}/details'
    os.makedirs(pub_dir, exist_ok=True)
    os.makedirs(details_dir, exist_ok=True)
    
    root_dir = f'assets/products/{handle}'
    os.makedirs(root_dir, exist_ok=True)
    os.makedirs(f'{root_dir}/details', exist_ok=True)
    
    print(f'Processing {handle}...')
    front_img = Image.open(prod['front_src']).convert('RGBA')
    back_img = Image.open(prod['back_src']).convert('RGBA')
    
    # 1. Front still
    front_info = process_image(front_img, f'{pub_dir}/front')
    front_img.save(f'{root_dir}/front.png')
    
    # 2. Back still
    back_info = process_image(back_img, f'{pub_dir}/back')
    back_img.save(f'{root_dir}/back.png')
    
    # 3. Crops
    crops_meta = []
    for c in prod['crops']:
        cid = c['id']
        cap = c['caption']
        src_img = front_img if c['src'] == 'front' else back_img
        
        y0, x0, y1, x1 = c['box']
        cropped = src_img.crop((x0, y0, x1, y1))
        
        # High resolution upscale to guarantee >= 900px long side
        cw, ch = cropped.size
        long_side = max(cw, ch)
        target_long = max(900, long_side)
        scale = target_long / float(long_side)
        new_w = int(round(cw * scale))
        new_h = int(round(ch * scale))
        sharp_crop = cropped.resize((new_w, new_h), Image.Resampling.LANCZOS)
        
        crop_base = f'{details_dir}/{cid}'
        crop_info = process_image(sharp_crop, crop_base)
        sharp_crop.save(f'{root_dir}/details/{cid}.png')
        
        crop_info['id'] = cid
        crop_info['caption'] = cap
        crop_info['hotspot'] = c['id']
        crop_info['isGeneratedCrop'] = True
        crops_meta.append(crop_info)
        print(f'  Generated crop {cid} ({new_w}x{new_h})')
        
    json_path = f'content/products/{handle}.json'
    if os.path.exists(json_path):
        with open(json_path, 'r', encoding='utf-8') as f:
            data = json.load(f)
            
        data['galleryImages'] = {
            'front': front_info,
            'back': back_info,
            'details': crops_meta
        }
        
        with open(json_path, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2)
        print(f'Updated {json_path} with gallery metadata.')

print('ALL PRODUCT IMAGES AND CROPS COMPLETED SUCCESSFULLY.')
