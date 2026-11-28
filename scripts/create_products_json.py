import json, os

os.makedirs('content/products', exist_ok=True)

# 1. ALL WE NEED VINTAGE OVERSIZED TEE
tee = {
    "handle": "all-we-need-vintage-oversized-tee",
    "slug": "all-we-need-tee",
    "title": "All We Need — Vintage Oversized Tee",
    "subtitle": "Vintage Oversized Graphic Tee",
    "collection": "All We Need",
    "drop": "First Drop",
    "gender": "Unisex",
    "color": "Sand (washed beige)",
    "printColor": "Espresso brown + grayscale cash-roll graphic",
    "price": {
        "value": 48.00,
        "formatted": "$48.00",
        "currency": "USD",
        "placeholder": True
    },
    "sizes": [
        {"id": "S", "label": "S", "available": True},
        {"id": "M", "label": "M", "available": True},
        {"id": "L", "label": "L", "available": True},
        {"id": "XL", "label": "XL", "available": True},
        {"id": "2XL", "label": "2XL", "available": True}
    ],
    "sizeChart": {
        "placeholder": True,
        "unit": "inches",
        "columns": ["Size", "Chest", "Length", "Shoulder", "Sleeve"],
        "rows": [
            ["S", "44.0", "28.5", "21.5", "8.5"],
            ["M", "46.5", "29.5", "22.5", "9.0"],
            ["L", "49.0", "30.5", "23.5", "9.5"],
            ["XL", "51.5", "31.5", "24.5", "10.0"],
            ["2XL", "54.0", "32.5", "25.5", "10.5"]
        ]
    },
    "shortLine": "Quiet on the front. Loud on the back. A sand-washed oversized tee with the name arched across the chest and a roll of hundreds spray-painted into the truth.",
    "oneLiner": "Quiet front. Loud back.",
    "poem": [
        "Washed in sand, worn like it's already yours.",
        "Up front, a name arched in espresso: quiet, certain, no noise.",
        "Turn around and the silence breaks:",
        "spray-paint letters bleeding at the edges,",
        "a roll of hundreds bound tight,",
        "one sentence everybody's thinking.",
        "Stack in silence. All we need is money."
    ],
    "description": "The All We Need Vintage Oversized Tee is built for the ones who stack in silence. A snow-washed, sand-toned 100% cotton blank with a boxy drop-shoulder fit, finished with our arched wordmark on the chest and a spray-paint 'All We Need Is Money' graphic with a cash roll on the back.",
    "whyYoullWantIt": [
        "Vintage snow-wash finish with a naturally lived-in, faded look",
        "Relaxed, oversized boxy fit with drop shoulders",
        "Soft 100% cotton with real weight (275 gsm)",
        "Front and back designs: understated from the front, a statement from the back",
        "Unisex, easy to style with baggy denim, cargos, or shorts"
    ],
    "specs": {
        "fitAndConstruction": {
            "Fit": "Oversized / boxy",
            "Neckline": "Round neck (crew)",
            "Sleeve style": "Drop shoulder",
            "Sleeve length": "Short sleeve",
            "Gender": "Unisex"
        },
        "fabric": {
            "Material": "100% cotton",
            "Fabric weight": "275 gsm (8.1 oz)",
            "Thickness": "Moderate",
            "Breathability": "Moderate",
            "Finish": "Snow wash (mineral wash, all-over distressed look)"
        },
        "style": {
            "Style": "Basics / Casual / Street",
            "Season": "Summer"
        },
        "print": {
            "Front": "'STACK IN SILENCE' arched wordmark, espresso brown",
            "Back": "'ALL WE NEED IS MONEY' spray-paint lettering + grayscale cash-roll graphic"
        }
    },
    "designBreakdown": [
        {
            "area": "Front",
            "title": "The Name",
            "caption": "The arched crown wordmark",
            "hotspot": "chest wordmark",
            "text": "'STACK IN SILENCE' wordmark, arched upward in curved, tapered blade-style serif lettering. Tall, sharp, and slightly stretched at the ends, sitting just below the collar in deep espresso brown."
        },
        {
            "area": "Back Lettering",
            "title": "The Truth",
            "caption": "Spray-paint block lettering",
            "hotspot": "back lettering",
            "text": "'ALL WE NEED IS MONEY' in heavy, spray-paint style block letters with soft, fuzzy airbrushed edges across the upper back."
        },
        {
            "area": "Back Centerpiece",
            "title": "The Roll",
            "caption": "Grayscale cash roll",
            "hotspot": "cash roll",
            "text": "A grayscale roll of hundred-dollar bills held with a rubber band, centered over the word 'NEED', creating a visual riddle you finish yourself."
        }
    ],
    "care": [
        "Machine wash at 30°C (gentle cycle)",
        "Do not bleach",
        "Tumble dry low",
        "Iron at low temperature; avoid ironing directly on the print",
        "Do not dry clean",
        "Wash inside out to keep the vintage print looking fresh"
    ],
    "customerNotes": {
        "wash": "Every tee goes through a mineral snow-wash, so no two pieces look exactly the same. Slight variations in shade and texture are part of the vintage character, not a flaw.",
        "fit": "Cut oversized with a boxy drop-shoulder shape. For a true oversized look, order your normal size. If you prefer a closer fit, size down."
    },
    "shippingAndReturns": {
        "placeholder": True,
        "shipping": "Orders are processed within 1–2 business days. Standard delivery within 3–5 business days across the US. Complimentary shipping on orders over $150.",
        "returns": "We accept returns of unworn, unwashed items with tags attached within 14 days of delivery. Return shipping is free on exchanges."
    },
    "seo": {
        "pageTitle": "All We Need Vintage Oversized Tee | Stack In Silence",
        "metaDescription": "Sand-washed 100% cotton oversized tee with an arched Stack In Silence wordmark and a spray-paint 'All We Need Is Money' cash-roll back graphic. Boxy drop-shoulder streetwear fit.",
        "keywords": "oversized graphic tee, vintage wash streetwear tee, money graphic tee, boxy fit t-shirt, Stack In Silence"
    },
    "images": {
        "front": "/assets/products/all-we-need-vintage-oversized-tee/front.png",
        "back": "/assets/products/all-we-need-vintage-oversized-tee/back.png",
        "frontAlt": "Sand-washed oversized tee with the 'Stack In Silence' arched wordmark in espresso brown on the chest",
        "backAlt": "Back of the oversized tee with spray-paint 'All We Need Is Money' lettering and a rolled stack of hundred-dollar bills"
    }
}

# 2. MONEY ROSE RESORT SHIRT
shirt = {
    "handle": "money-rose-resort-shirt",
    "slug": "money-rose-shirt",
    "title": "Money Rose Resort Shirt",
    "subtitle": "Camp Collar Button-Up Shirt",
    "collection": "All We Need",
    "drop": "First Drop",
    "gender": "Unisex",
    "color": "Sand / ecru body with black contrast collar",
    "printColor": "Espresso brown script, deep red rose with green leaves, cash-note details",
    "price": {
        "value": 64.00,
        "formatted": "$64.00",
        "currency": "USD",
        "placeholder": True
    },
    "sizes": [
        {"id": "S", "label": "S", "available": True},
        {"id": "M", "label": "M", "available": True},
        {"id": "L", "label": "L", "available": True},
        {"id": "XL", "label": "XL", "available": True},
        {"id": "2XL", "label": "2XL", "available": True}
    ],
    "sizeChart": {
        "placeholder": True,
        "unit": "inches",
        "columns": ["Size", "Chest", "Length", "Shoulder", "Sleeve"],
        "rows": [
            ["S", "43.0", "28.0", "19.5", "9.0"],
            ["M", "45.5", "29.0", "20.5", "9.5"],
            ["L", "48.0", "30.0", "21.5", "10.0"],
            ["XL", "50.5", "31.0", "22.5", "10.5"],
            ["2XL", "53.0", "32.0", "23.5", "11.0"]
        ]
    },
    "shortLine": "A sand-colored camp collar shirt with a black collar, a script that says what we're all thinking, and one red rose grown from cash.",
    "oneLiner": "Grown from cash, worn in silence.",
    "poem": [
        "Sand-colored cotton, a collar black as a closed door.",
        "Down the placket, a script that curls like ink on an old ledger:",
        "all we need is money, written the way we write what we never say aloud.",
        "Near the hem, one red rose, grown from banknotes, thorns still on the stem.",
        "Beauty and cost, the same flower.",
        "Wear it open. Stack in silence."
    ],
    "description": "The Money Rose Resort Shirt is the quiet flex of the All We Need line. A relaxed camp collar button-up in sand-toned cotton with a bold black contrast collar, finished with an ornate 'All We Need Is Money' script down the front, a red rose blooming from banknotes, and our small arched wordmark on the chest pocket.",
    "whyYoullWantIt": [
        "Color-block look: sand body with a black contrast collar",
        "Loose, straight H-line fit with drop shoulders for a relaxed streetwear shape",
        "Structured woven 100% cotton, breathable and easy for summer",
        "Classic button-front with a chest patch pocket and straight hem",
        "Unisex. Wear it open over a tee, or buttoned up with baggy trousers or shorts"
    ],
    "specs": {
        "fitAndConstruction": {
            "Fit": "Loose (H-line silhouette)",
            "Neckline": "Lapel (camp) collar, contrasting black",
            "Sleeve style": "Drop shoulder",
            "Sleeve length": "Short sleeve",
            "Closure": "Full button-front",
            "Pocket": "Chest patch pocket",
            "Hem": "Straight hem",
            "Gender": "Unisex"
        },
        "fabric": {
            "Material": "100% cotton (structured woven)",
            "Fabric weight": "200 gsm (5.9 oz)",
            "Thickness": "Moderate",
            "Breathability": "Moderate",
            "Finish": "Solid-dyed body with contrast black collar"
        },
        "style": {
            "Style": "Basics / Casual / Street / Vintage",
            "Season": "Summer"
        },
        "print": {
            "Front placket": "'All We Need Is Money' calligraphic script, espresso brown",
            "Front hem": "Red rose grown from banknotes with thorned stem and leaves",
            "Chest pocket": "Small arched 'STACK IN SILENCE' wordmark",
            "Back": "Plain with yoke seam and center box pleat"
        }
    },
    "designBreakdown": [
        {
            "area": "Placket Script",
            "title": "The Script",
            "caption": "Tattoo-style calligraphy",
            "hotspot": "placket script",
            "text": "'All We Need Is Money' in ornate, tattoo-style calligraphy with long swirling flourishes, running vertically down the placket in espresso brown."
        },
        {
            "area": "Lower Front",
            "title": "The Rose",
            "caption": "Banknote rose bloom",
            "hotspot": "rose",
            "text": "A deep red rose blooming from folded banknotes with a thorned botanical stem and green leaves near the hemline."
        },
        {
            "area": "Chest Pocket",
            "title": "The Signature",
            "caption": "Arched pocket embroidery",
            "hotspot": "pocket wordmark",
            "text": "A small arched 'STACK IN SILENCE' wordmark cleanly placed above the chest patch pocket in espresso brown."
        },
        {
            "area": "Neckline",
            "title": "The Contrast Collar",
            "caption": "Structured camp collar",
            "hotspot": "collar",
            "text": "A bold black camp collar providing graphic contrast against the sand-toned cotton body."
        }
    ],
    "care": [
        "Machine wash at 30°C (gentle cycle)",
        "Do not bleach",
        "Tumble dry low",
        "Iron at low temperature; avoid ironing directly on the print",
        "Do not dry clean",
        "Wash inside out and iron from reverse side to protect the detailed print"
    ],
    "customerNotes": {
        "color": "The body is solid-dyed cotton, so subtle shade differences between dye lots are natural and part of the garment's individual character.",
        "fit": "Cut loose with a straight, boxy H-line and drop shoulders. For the intended relaxed look, order your normal size. Size down for a trimmer tailored profile."
    },
    "shippingAndReturns": {
        "placeholder": True,
        "shipping": "Orders are processed within 1–2 business days. Standard delivery within 3–5 business days across the US. Complimentary shipping on orders over $150.",
        "returns": "We accept returns of unworn, unwashed items with tags attached within 14 days of delivery. Return shipping is free on exchanges."
    },
    "seo": {
        "pageTitle": "Money Rose Resort Shirt | Camp Collar Button-Up | Stack In Silence",
        "metaDescription": "Sand-toned 100% cotton camp collar button-up with a black contrast collar, a calligraphy 'All We Need Is Money' script and a red banknote rose. Loose drop-shoulder streetwear fit.",
        "keywords": "camp collar shirt, resort shirt, graphic button-up shirt, rose graphic shirt, streetwear short sleeve shirt, Stack In Silence"
    },
    "images": {
        "front": "/assets/products/money-rose-resort-shirt/front.png",
        "back": "/assets/products/money-rose-resort-shirt/back.png",
        "frontAlt": "Sand camp collar button-up shirt with a black collar, vertical 'All We Need Is Money' script, a red rose made from banknotes, and a small Stack In Silence wordmark on the chest pocket",
        "backAlt": "Back of the sand camp collar shirt with a black collar, plain with a yoke seam and center box pleat"
    }
}

# 3. STACK IN SILENCE ARCH LONGSLEEVE
longsleeve = {
    "handle": "stack-in-silence-arch-longsleeve",
    "slug": "arch-longsleeve",
    "title": "Stack In Silence Arch Longsleeve",
    "subtitle": "Vintage Script Longsleeve",
    "collection": "All We Need",
    "drop": "First Drop",
    "gender": "Unisex",
    "color": "Cream / bone white with a sunfade gradient",
    "printColor": "Espresso brown",
    "price": {
        "value": 52.00,
        "formatted": "$52.00",
        "currency": "USD",
        "placeholder": True
    },
    "sizes": [
        {"id": "S", "label": "S", "available": True},
        {"id": "M", "label": "M", "available": True},
        {"id": "L", "label": "L", "available": True},
        {"id": "XL", "label": "XL", "available": True},
        {"id": "2XL", "label": "2XL", "available": True}
    ],
    "sizeChart": {
        "placeholder": True,
        "unit": "inches",
        "columns": ["Size", "Chest", "Length", "Shoulder", "Sleeve"],
        "rows": [
            ["S", "43.5", "28.5", "20.5", "24.0"],
            ["M", "46.0", "29.5", "21.5", "24.5"],
            ["L", "48.5", "30.5", "22.5", "25.0"],
            ["XL", "51.0", "31.5", "23.5", "25.5"],
            ["2XL", "53.5", "32.5", "24.5", "26.0"]
        ]
    },
    "shortLine": "A sun-faded cream longsleeve with the name arched across the chest and an 'all we need is money' script winding down both sleeves.",
    "oneLiner": "The chest keeps the secret. The sleeves tell it.",
    "poem": [
        "Bone-white cotton, sun-faded like it's been lived in for years.",
        "Across the chest, a name arched like a doorway, espresso on cream:",
        "Stack In Silence, no volume needed.",
        "Down both arms, a script winds like ink on an old ledger,",
        "all we need is money, signed the way old money signs.",
        "The chest keeps the secret. The sleeves let it out.",
        "Stack in silence."
    ],
    "description": "The Stack In Silence Arch Longsleeve is built for the ones who stack in silence. A vintage-washed, midweight 100% cotton longsleeve with a sunfade gradient, a relaxed boxy cut, our arched wordmark on the chest, and a calligraphy 'All We Need Is Money' script winding down both sleeves.",
    "whyYoullWantIt": [
        "Vintage snow wash with a sunfade gradient for a lived-in, retro look",
        "Loose, boxy silhouette with a clean straight hem and straight cuffs",
        "Premium midweight cotton knit (230 gsm) with a ribbed crewneck collar",
        "Chest wordmark and full-length sleeve script: simple up front, detailed on the arms",
        "Unisex and easy to layer, great for spring and autumn, worn alone or under a jacket or open button-up"
    ],
    "specs": {
        "fitAndConstruction": {
            "Fit": "Loose / boxy",
            "Neckline": "Round neck (crew) with ribbed collar",
            "Sleeve length": "Long sleeve with straight cuffs",
            "Sleeve style": "Drop-shoulder relaxed cut",
            "Hem": "Straight hem",
            "Gender": "Unisex"
        },
        "fabric": {
            "Material": "100% cotton (knit)",
            "Fabric weight": "230 gsm (6.8 oz), midweight",
            "Thickness": "Moderate",
            "Breathability": "Moderate",
            "Finish": "Snow wash with sunfade gradient"
        },
        "style": {
            "Style": "Basics / Casual / Preppy / Sporty / Street",
            "Season": "Spring / Autumn"
        },
        "print": {
            "Front": "'STACK IN SILENCE' arched wordmark, espresso brown",
            "Sleeves": "'All We Need Is Money' calligraphic script down both sleeves, espresso brown",
            "Back": "Plain body with sunfade gradient, no print"
        }
    },
    "designBreakdown": [
        {
            "area": "Chest",
            "title": "The Arched Gate",
            "caption": "Arched blade-serif wordmark",
            "hotspot": "chest wordmark",
            "text": "'STACK IN SILENCE' arched upward in curved, tapered blade-style serif lettering. Tall, sharp, and stretched at the ends across the center chest."
        },
        {
            "area": "Both Sleeves",
            "title": "The Script",
            "caption": "Calligraphy sleeve flourishes",
            "hotspot": "sleeve script",
            "text": "Ornate, tattoo-style calligraphy with long swirling flourishes spelling out 'All We Need Is Money' running vertically down the full length of both sleeves."
        },
        {
            "area": "Fabric Body",
            "title": "The Sunfade",
            "caption": "Lived-in vintage gradient",
            "hotspot": "sunfade",
            "text": "A subtle, natural center sunfade gradient produced by individual snow washing, creating an authentic vintage lived-in tone."
        }
    ],
    "care": [
        "Machine wash at 30°C (gentle cycle)",
        "Do not bleach",
        "Tumble dry low",
        "Iron at low temperature; avoid ironing directly on the print",
        "Do not dry clean",
        "Wash inside out to protect the calligraphy print along the sleeves"
    ],
    "customerNotes": {
        "wash": "The vintage wash and sunfade gradient are finished piece by piece, so the placement and shade of the fade will vary slightly from the photos. That is part of the character, not a flaw.",
        "fit": "Cut loose and boxy. For the intended relaxed look, order your normal size. If you prefer a closer fit, size down."
    },
    "shippingAndReturns": {
        "placeholder": True,
        "shipping": "Orders are processed within 1–2 business days. Standard delivery within 3–5 business days across the US. Complimentary shipping on orders over $150.",
        "returns": "We accept returns of unworn, unwashed items with tags attached within 14 days of delivery. Return shipping is free on exchanges."
    },
    "seo": {
        "pageTitle": "Stack In Silence Arch Longsleeve | Vintage Script Longsleeve",
        "metaDescription": "Cream vintage-washed 100% cotton longsleeve with a sunfade gradient, an arched Stack In Silence wordmark on the chest and an 'All We Need Is Money' calligraphy script down both sleeves. Loose boxy streetwear fit.",
        "keywords": "vintage wash long sleeve tee, oversized longsleeve, script sleeve print, sunfade longsleeve, boxy fit long sleeve, Stack In Silence"
    },
    "images": {
        "front": "/assets/products/stack-in-silence-arch-longsleeve/front.png",
        "back": "/assets/products/stack-in-silence-arch-longsleeve/back.png",
        "frontAlt": "Cream vintage-washed longsleeve with the 'Stack In Silence' arched wordmark in espresso brown on the chest and calligraphy script down both sleeves",
        "backAlt": "Back of the cream longsleeve with a plain sun-faded body and calligraphy script running down both sleeves"
    }
}

for item in [tee, shirt, longsleeve]:
    path = os.path.join('content/products', f"{item['handle']}.json")
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(item, f, indent=2)
    print(f"Generated {path}")

print("All product JSONs created successfully.")
