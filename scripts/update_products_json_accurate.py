import json
import os

configs = {
    'all-we-need-vintage-oversized-tee': {
        'galleryImages': {
            'front': {
                'url': '/assets/products/all-we-need-vintage-oversized-tee/front.webp',
                'srcSet': '/assets/products/all-we-need-vintage-oversized-tee/front-480.webp 480w, /assets/products/all-we-need-vintage-oversized-tee/front-960.webp 960w, /assets/products/all-we-need-vintage-oversized-tee/front-1600.webp 1600w',
                'width': 1024,
                'height': 1024,
                'label': 'Flat Lay Front'
            },
            'back': {
                'url': '/assets/products/all-we-need-vintage-oversized-tee/back.webp',
                'srcSet': '/assets/products/all-we-need-vintage-oversized-tee/back-480.webp 480w, /assets/products/all-we-need-vintage-oversized-tee/back-960.webp 960w, /assets/products/all-we-need-vintage-oversized-tee/back-1600.webp 1600w',
                'width': 1024,
                'height': 1024,
                'label': 'Flat Lay Back'
            },
            'views': [
                {
                    'id': 'flat-front',
                    'label': 'Flat Lay Front',
                    'url': '/assets/products/all-we-need-vintage-oversized-tee/front.webp',
                    'srcSet': '/assets/products/all-we-need-vintage-oversized-tee/front-480.webp 480w, /assets/products/all-we-need-vintage-oversized-tee/front-960.webp 960w, /assets/products/all-we-need-vintage-oversized-tee/front-1600.webp 1600w',
                    'type': 'front'
                },
                {
                    'id': 'flat-back',
                    'label': 'Flat Lay Back',
                    'url': '/assets/products/all-we-need-vintage-oversized-tee/back.webp',
                    'srcSet': '/assets/products/all-we-need-vintage-oversized-tee/back-480.webp 480w, /assets/products/all-we-need-vintage-oversized-tee/back-960.webp 960w, /assets/products/all-we-need-vintage-oversized-tee/back-1600.webp 1600w',
                    'type': 'back'
                },
                {
                    'id': 'model-front',
                    'label': 'Model Front',
                    'url': '/assets/products/all-we-need-vintage-oversized-tee/model-front.webp',
                    'srcSet': '/assets/products/all-we-need-vintage-oversized-tee/model-front-480.webp 480w, /assets/products/all-we-need-vintage-oversized-tee/model-front-960.webp 960w, /assets/products/all-we-need-vintage-oversized-tee/model-front-1600.webp 1600w',
                    'type': 'front'
                },
                {
                    'id': 'model-back',
                    'label': 'Model Back',
                    'url': '/assets/products/all-we-need-vintage-oversized-tee/model-back.webp',
                    'srcSet': '/assets/products/all-we-need-vintage-oversized-tee/model-back-480.webp 480w, /assets/products/all-we-need-vintage-oversized-tee/model-back-960.webp 960w, /assets/products/all-we-need-vintage-oversized-tee/model-back-1600.webp 1600w',
                    'type': 'back'
                }
            ],
            'details': [
                {
                    'id': 'chest-wordmark',
                    'caption': 'Chest Wordmark',
                    'hotspot': 'front',
                    'url': '/assets/products/all-we-need-vintage-oversized-tee/details/chest-wordmark.webp',
                    'srcSet': '/assets/products/all-we-need-vintage-oversized-tee/details/chest-wordmark-480.webp 480w, /assets/products/all-we-need-vintage-oversized-tee/details/chest-wordmark-960.webp 960w, /assets/products/all-we-need-vintage-oversized-tee/details/chest-wordmark-1600.webp 1600w'
                },
                {
                    'id': 'back-lettering',
                    'caption': 'Back Lettering',
                    'hotspot': 'back',
                    'url': '/assets/products/all-we-need-vintage-oversized-tee/details/back-lettering.webp',
                    'srcSet': '/assets/products/all-we-need-vintage-oversized-tee/details/back-lettering-480.webp 480w, /assets/products/all-we-need-vintage-oversized-tee/details/back-lettering-960.webp 960w, /assets/products/all-we-need-vintage-oversized-tee/details/back-lettering-1600.webp 1600w'
                },
                {
                    'id': 'cash-roll',
                    'caption': 'Cash Roll',
                    'hotspot': 'back',
                    'url': '/assets/products/all-we-need-vintage-oversized-tee/details/cash-roll.webp',
                    'srcSet': '/assets/products/all-we-need-vintage-oversized-tee/details/cash-roll-480.webp 480w, /assets/products/all-we-need-vintage-oversized-tee/details/cash-roll-960.webp 960w, /assets/products/all-we-need-vintage-oversized-tee/details/cash-roll-1600.webp 1600w'
                }
            ]
        }
    },
    'stack-in-silence-arch-longsleeve': {
        'galleryImages': {
            'front': {
                'url': '/assets/products/stack-in-silence-arch-longsleeve/front.webp',
                'srcSet': '/assets/products/stack-in-silence-arch-longsleeve/front-480.webp 480w, /assets/products/stack-in-silence-arch-longsleeve/front-960.webp 960w, /assets/products/stack-in-silence-arch-longsleeve/front-1600.webp 1600w',
                'width': 1024,
                'height': 1024,
                'label': 'Flat Lay Front'
            },
            'back': {
                'url': '/assets/products/stack-in-silence-arch-longsleeve/back.webp',
                'srcSet': '/assets/products/stack-in-silence-arch-longsleeve/back-480.webp 480w, /assets/products/stack-in-silence-arch-longsleeve/back-960.webp 960w, /assets/products/stack-in-silence-arch-longsleeve/back-1600.webp 1600w',
                'width': 1024,
                'height': 1024,
                'label': 'Flat Lay Back'
            },
            'views': [
                {
                    'id': 'flat-front',
                    'label': 'Flat Lay Front',
                    'url': '/assets/products/stack-in-silence-arch-longsleeve/front.webp',
                    'srcSet': '/assets/products/stack-in-silence-arch-longsleeve/front-480.webp 480w, /assets/products/stack-in-silence-arch-longsleeve/front-960.webp 960w, /assets/products/stack-in-silence-arch-longsleeve/front-1600.webp 1600w',
                    'type': 'front'
                },
                {
                    'id': 'flat-back',
                    'label': 'Flat Lay Back',
                    'url': '/assets/products/stack-in-silence-arch-longsleeve/back.webp',
                    'srcSet': '/assets/products/stack-in-silence-arch-longsleeve/back-480.webp 480w, /assets/products/stack-in-silence-arch-longsleeve/back-960.webp 960w, /assets/products/stack-in-silence-arch-longsleeve/back-1600.webp 1600w',
                    'type': 'back'
                },
                {
                    'id': 'model-front',
                    'label': 'Model Front',
                    'url': '/assets/products/stack-in-silence-arch-longsleeve/model-front.webp',
                    'srcSet': '/assets/products/stack-in-silence-arch-longsleeve/model-front-480.webp 480w, /assets/products/stack-in-silence-arch-longsleeve/model-front-960.webp 960w, /assets/products/stack-in-silence-arch-longsleeve/model-front-1600.webp 1600w',
                    'type': 'front'
                },
                {
                    'id': 'model-back',
                    'label': 'Model Back',
                    'url': '/assets/products/stack-in-silence-arch-longsleeve/model-back.webp',
                    'srcSet': '/assets/products/stack-in-silence-arch-longsleeve/model-back-480.webp 480w, /assets/products/stack-in-silence-arch-longsleeve/model-back-960.webp 960w, /assets/products/stack-in-silence-arch-longsleeve/model-back-1600.webp 1600w',
                    'type': 'back'
                },
                {
                    'id': 'model-side',
                    'label': 'Model Side Profile',
                    'url': '/assets/products/stack-in-silence-arch-longsleeve/model-side.webp',
                    'srcSet': '/assets/products/stack-in-silence-arch-longsleeve/model-side-480.webp 480w, /assets/products/stack-in-silence-arch-longsleeve/model-side-960.webp 960w, /assets/products/stack-in-silence-arch-longsleeve/model-side-1600.webp 1600w',
                    'type': 'front'
                },
                {
                    'id': 'flat-angled',
                    'label': 'Flat Lay Folded',
                    'url': '/assets/products/stack-in-silence-arch-longsleeve/flat-angled.webp',
                    'srcSet': '/assets/products/stack-in-silence-arch-longsleeve/flat-angled-480.webp 480w, /assets/products/stack-in-silence-arch-longsleeve/flat-angled-960.webp 960w, /assets/products/stack-in-silence-arch-longsleeve/flat-angled-1600.webp 1600w',
                    'type': 'front'
                }
            ],
            'details': [
                {
                    'id': 'chest-wordmark',
                    'caption': 'Chest Wordmark',
                    'hotspot': 'front',
                    'url': '/assets/products/stack-in-silence-arch-longsleeve/details/chest-wordmark.webp',
                    'srcSet': '/assets/products/stack-in-silence-arch-longsleeve/details/chest-wordmark-480.webp 480w, /assets/products/stack-in-silence-arch-longsleeve/details/chest-wordmark-960.webp 960w, /assets/products/stack-in-silence-arch-longsleeve/details/chest-wordmark-1600.webp 1600w'
                },
                {
                    'id': 'sleeve-script',
                    'caption': 'Sleeve Script',
                    'hotspot': 'sleeves',
                    'url': '/assets/products/stack-in-silence-arch-longsleeve/details/sleeve-script.webp',
                    'srcSet': '/assets/products/stack-in-silence-arch-longsleeve/details/sleeve-script-480.webp 480w, /assets/products/stack-in-silence-arch-longsleeve/details/sleeve-script-960.webp 960w, /assets/products/stack-in-silence-arch-longsleeve/details/sleeve-script-1600.webp 1600w'
                },
                {
                    'id': 'sunfade',
                    'caption': 'Sunfade Wash',
                    'hotspot': 'fabric',
                    'url': '/assets/products/stack-in-silence-arch-longsleeve/details/sunfade.webp',
                    'srcSet': '/assets/products/stack-in-silence-arch-longsleeve/details/sunfade-480.webp 480w, /assets/products/stack-in-silence-arch-longsleeve/details/sunfade-960.webp 960w, /assets/products/stack-in-silence-arch-longsleeve/details/sunfade-1600.webp 1600w'
                }
            ]
        }
    },
    'money-rose-resort-shirt': {
        'galleryImages': {
            'front': {
                'url': '/assets/products/money-rose-resort-shirt/front.webp',
                'srcSet': '/assets/products/money-rose-resort-shirt/front-480.webp 480w, /assets/products/money-rose-resort-shirt/front-960.webp 960w, /assets/products/money-rose-resort-shirt/front-1600.webp 1600w',
                'width': 1024,
                'height': 1024,
                'label': 'Flat Lay Front'
            },
            'back': {
                'url': '/assets/products/money-rose-resort-shirt/back.webp',
                'srcSet': '/assets/products/money-rose-resort-shirt/back-480.webp 480w, /assets/products/money-rose-resort-shirt/back-960.webp 960w, /assets/products/money-rose-resort-shirt/back-1600.webp 1600w',
                'width': 1024,
                'height': 1024,
                'label': 'Flat Lay Back'
            },
            'views': [
                {
                    'id': 'flat-front',
                    'label': 'Flat Lay Front',
                    'url': '/assets/products/money-rose-resort-shirt/front.webp',
                    'srcSet': '/assets/products/money-rose-resort-shirt/front-480.webp 480w, /assets/products/money-rose-resort-shirt/front-960.webp 960w, /assets/products/money-rose-resort-shirt/front-1600.webp 1600w',
                    'type': 'front'
                },
                {
                    'id': 'flat-back',
                    'label': 'Flat Lay Back',
                    'url': '/assets/products/money-rose-resort-shirt/back.webp',
                    'srcSet': '/assets/products/money-rose-resort-shirt/back-480.webp 480w, /assets/products/money-rose-resort-shirt/back-960.webp 960w, /assets/products/money-rose-resort-shirt/back-1600.webp 1600w',
                    'type': 'back'
                },
                {
                    'id': 'model-front',
                    'label': 'Model Front',
                    'url': '/assets/products/money-rose-resort-shirt/model-front.webp',
                    'srcSet': '/assets/products/money-rose-resort-shirt/model-front-480.webp 480w, /assets/products/money-rose-resort-shirt/model-front-960.webp 960w, /assets/products/money-rose-resort-shirt/model-front-1600.webp 1600w',
                    'type': 'front'
                },
                {
                    'id': 'model-back',
                    'label': 'Model Back',
                    'url': '/assets/products/money-rose-resort-shirt/model-back.webp',
                    'srcSet': '/assets/products/money-rose-resort-shirt/model-back-480.webp 480w, /assets/products/money-rose-resort-shirt/model-back-960.webp 960w, /assets/products/money-rose-resort-shirt/model-back-1600.webp 1600w',
                    'type': 'back'
                }
            ],
            'details': [
                {
                    'id': 'placket-script',
                    'caption': 'Placket Script',
                    'hotspot': 'placket',
                    'url': '/assets/products/money-rose-resort-shirt/details/placket-script.webp',
                    'srcSet': '/assets/products/money-rose-resort-shirt/details/placket-script-480.webp 480w, /assets/products/money-rose-resort-shirt/details/placket-script-960.webp 960w, /assets/products/money-rose-resort-shirt/details/placket-script-1600.webp 1600w'
                },
                {
                    'id': 'rose',
                    'caption': 'The Rose',
                    'hotspot': 'rose',
                    'url': '/assets/products/money-rose-resort-shirt/details/rose.webp',
                    'srcSet': '/assets/products/money-rose-resort-shirt/details/rose-480.webp 480w, /assets/products/money-rose-resort-shirt/details/rose-960.webp 960w, /assets/products/money-rose-resort-shirt/details/rose-1600.webp 1600w'
                },
                {
                    'id': 'pocket-wordmark',
                    'caption': 'Pocket Wordmark',
                    'hotspot': 'pocket',
                    'url': '/assets/products/money-rose-resort-shirt/details/pocket-wordmark.webp',
                    'srcSet': '/assets/products/money-rose-resort-shirt/details/pocket-wordmark-480.webp 480w, /assets/products/money-rose-resort-shirt/details/pocket-wordmark-960.webp 960w, /assets/products/money-rose-resort-shirt/details/pocket-wordmark-1600.webp 1600w'
                },
                {
                    'id': 'collar',
                    'caption': 'Obsidian Collar',
                    'hotspot': 'collar',
                    'url': '/assets/products/money-rose-resort-shirt/details/collar.webp',
                    'srcSet': '/assets/products/money-rose-resort-shirt/details/collar-480.webp 480w, /assets/products/money-rose-resort-shirt/details/collar-960.webp 960w, /assets/products/money-rose-resort-shirt/details/collar-1600.webp 1600w'
                }
            ]
        }
    }
}

for handle, data in configs.items():
    fpath = os.path.join('content', 'products', f'{handle}.json')
    with open(fpath, 'r', encoding='utf-8') as f:
        prod = json.load(f)
    prod['galleryImages'] = data['galleryImages']
    with open(fpath, 'w', encoding='utf-8') as f:
        json.dump(prod, f, indent=2)
    print(f'Updated {fpath}')
