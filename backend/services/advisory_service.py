"""
Practical, farmer-friendly agronomic guidance for every supported crop:
- Why it fits
- Fertilizer schedule (NPK + organic)
- Pest & disease watchouts + integrated pest management (IPM)
- Watering & visual 3D archetype hint (for the LushCropPlot scene)
- Season affinity tags
"""
from __future__ import annotations

CROP_ADVISORY: dict[str, dict] = {
    "rice": {
        "archetype": "paddy",
        "accent": "#68b07d",
        "seasons": ["Kharif", "Rabi", "Summer", "Autumn", "Winter", "Whole Year"],
        "summary": "Thrives in warm, humid conditions with steady water supply and fertile silt-loam soil.",
        "fertilizer": "Basal: 40 kg N + 24 kg P₂O₅ + 24 kg K₂O per acre with 4 tonnes FYM. Top-dress urea in two splits at tillering (25 DAS) and panicle initiation (50 DAS).",
        "pest": "Watch for stem borer, brown planthopper (BPH), and leaf blast. Use pheromone traps, avoid excess nitrogen, and apply neem oil (3 ml/L) at early infestation.",
        "irrigation": "Maintain 2–5 cm shallow standing water during vegetative growth; drain 10 days before harvest.",
    },
    "maize": {
        "archetype": "stalk",
        "accent": "#9ec26a",
        "seasons": ["Kharif", "Rabi", "Summer", "Whole Year"],
        "summary": "High-yielding cereal suited to well-drained loam with moderate rainfall and warm sunlight.",
        "fertilizer": "Apply 48 kg N + 24 kg P₂O₅ + 16 kg K₂O per acre. Put full P & K at sowing; split N across knee-high and tasseling stages.",
        "pest": "Monitor for fall armyworm and stem borer. Check whorls weekly; apply neem-based azadirachtin spray or recommended biological control (Bacillus thuringiensis) early.",
        "irrigation": "Critical stages: knee-high, tasseling, and silking. Avoid waterlogging in the first 3 weeks.",
    },
    "wheat": {
        "archetype": "grain",
        "accent": "#c8b56b",
        "seasons": ["Rabi", "Winter"],
        "summary": "Cool-season staple that performs best in fertile alluvial or black soils with crisp winter mornings.",
        "fertilizer": "Apply 50 kg N + 24 kg P₂O₅ + 16 kg K₂O per acre. Mix compost before sowing and top-dress remaining nitrogen after first irrigation.",
        "pest": "Watch for yellow/brown rust and aphids. Choose rust-tolerant seed varieties and inspect undersides of leaves during cloudy spells.",
        "irrigation": "Crown root initiation (21 DAS) is the most crucial irrigation, followed by tillering and grain-filling.",
    },
    "chickpea": {
        "archetype": "pulse",
        "accent": "#8bb174",
        "seasons": ["Rabi", "Winter"],
        "summary": "Drought-resilient pulse that fixes atmospheric nitrogen and thrives in cool, dry post-monsoon air.",
        "fertilizer": "Low nitrogen needed: 10 kg N + 20 kg P₂O₅ + 10 kg K₂O per acre. Treat seeds with Rhizobium and PSB biofertilizer before sowing.",
        "pest": "Guard against pod borer (Helicoverpa) and wilt. Install bird perches (10/acre), pheromone traps, and spray NSKE 5% at flowering.",
        "irrigation": "One light irrigation at pre-flowering and another at pod filling boosts yields sharply without excess moisture.",
    },
    "kidneybeans": {
        "archetype": "pulse",
        "accent": "#7da87b",
        "seasons": ["Kharif", "Rabi"],
        "summary": "Cool-to-moderate climate bean needing well-drained soil and steady phosphorus nutrition.",
        "fertilizer": "Apply 16 kg N + 28 kg P₂O₅ + 12 kg K₂O per acre with well-decomposed vermicompost.",
        "pest": "Watch for aphids, bean beetle, and anthracnose. Ensure good spacing for airflow and use neem soap spray if sucking pests appear.",
        "irrigation": "Keep soil evenly moist during flowering and pod set; never flood the root zone.",
    },
    "pigeonpeas": {
        "archetype": "shrub",
        "accent": "#76a86e",
        "seasons": ["Kharif", "Whole Year"],
        "summary": "Hardy, deep-rooted dal crop ideal for red and medium black soils with variable monsoon rains.",
        "fertilizer": "Apply 10 kg N + 20 kg P₂O₅ + 10 kg K₂O per acre with Rhizobium seed inoculation; great for intercropping with maize or groundnut.",
        "pest": "Pod borer and pod fly are key risks during flowering. Scout twice weekly and use NPV/neem sprays at bud initiation.",
        "irrigation": "Mostly rainfed; 1–2 protective irrigations during dry spells at pod development protect yield.",
    },
    "mothbeans": {
        "archetype": "pulse",
        "accent": "#a4be7b",
        "seasons": ["Kharif", "Summer"],
        "summary": "Exceptionally heat- and drought-tolerant legume built for sandy soils and low-rainfall belts.",
        "fertilizer": "Minimal requirement: 6 kg N + 16 kg P₂O₅ per acre plus 2 tonnes organic manure to improve sand moisture holding.",
        "pest": "Monitor for jassids, whitefly, and yellow mosaic virus. Remove infected plants early and maintain weed-free borders.",
        "irrigation": "Thrives rainfed; give light drip/sprinkler support only during prolonged dry heatwaves.",
    },
    "mungbean": {
        "archetype": "pulse",
        "accent": "#78b580",
        "seasons": ["Kharif", "Summer", "Rabi"],
        "summary": "Fast 60–70 day green gram ideal for warm weather and enriching soil nitrogen between main crops.",
        "fertilizer": "Apply 8 kg N + 18 kg P₂O₅ + 8 kg K₂O per acre; inoculate seed with Rhizobium for stronger nodulation.",
        "pest": "Watch for whitefly, thrips, and powdery mildew. Yellow sticky traps (6/acre) catch whiteflies early.",
        "irrigation": "Light irrigation at 20 DAS and flowering; avoid water standing after rain.",
    },
    "blackgram": {
        "archetype": "pulse",
        "accent": "#6aa173",
        "seasons": ["Kharif", "Rabi", "Summer"],
        "summary": "Short-duration urad bean that fits smoothly into multi-crop rotations across warm Indian plains.",
        "fertilizer": "Apply 10 kg N + 18 kg P₂O₅ + 10 kg K₂O per acre plus 2% DAP foliar spray at flowering.",
        "pest": "Check for hairy caterpillar, aphids, and leaf crinkle. Early neem oil spray prevents buildup.",
        "irrigation": "Drainage is critical; provide protective watering only at pod filling if soil dries.",
    },
    "lentil": {
        "archetype": "pulse",
        "accent": "#8ba870",
        "seasons": ["Rabi", "Winter"],
        "summary": "Low-input winter pulse thriving on residual soil moisture after kharif harvests.",
        "fertilizer": "Apply 8 kg N + 18 kg P₂O₅ + 8 kg K₂O per acre with Trichoderma seed treatment to guard roots.",
        "pest": "Monitor for aphids and rust during foggy spells; keep field weed-free for the first 40 days.",
        "irrigation": "Usually 1 light irrigation at 40–45 DAS is enough.",
    },
    "pomegranate": {
        "archetype": "orchard",
        "accent": "#659b78",
        "seasons": ["Whole Year", "Rabi", "Kharif"],
        "summary": "High-value arid/semi-arid fruit crop thriving in sunny heat with well-drained light to medium soils.",
        "fertilizer": "Per mature tree: 20 kg FYM + split NPK via drip fertigation (higher K during fruit sizing for sweetness).",
        "pest": "Guard against fruit borer, thrips, and bacterial blight. Prune dead twigs, sanitize shears, and use light traps.",
        "irrigation": "Drip irrigation every 2–4 days saves 50% water and prevents fruit cracking.",
    },
    "banana": {
        "archetype": "tropical",
        "accent": "#52a375",
        "seasons": ["Whole Year"],
        "summary": "Heavy-feeding tropical crop rewarding rich alluvial soil, warm humidity, and steady potassium.",
        "fertilizer": "Split high K + N every 45 days (≈110 g N, 35 g P₂O₅, 150 g K₂O per plant/cycle) with mulched organic compost.",
        "pest": "Watch for pseudostem weevil, Sigatoka leaf spot, and Panama wilt. Use tissue-culture disease-free suckers.",
        "irrigation": "Frequent light drip irrigation keeps roots moist without suffocation.",
    },
    "mango": {
        "archetype": "orchard",
        "accent": "#4f8f69",
        "seasons": ["Whole Year", "Summer"],
        "summary": "Iconic Indian orchard crop loving warm sunny summers, dry flowering spells, and deep well-drained soil.",
        "fertilizer": "Apply compost + balanced NPK in a ring basin after harvest; add micronutrient boron/zinc foliar spray before flowering.",
        "pest": "Monitor mango hoppers, fruit flies, and powdery mildew. Hang methyl eugenol fruit-fly traps (4/acre) before ripening.",
        "irrigation": "Avoid watering during active flowering; irrigate lightly every 10–14 days during fruit development.",
    },
    "grapes": {
        "archetype": "vine",
        "accent": "#6ba67d",
        "seasons": ["Whole Year", "Rabi"],
        "summary": "High-return vineyard crop needing well-drained soil, rich P & K nutrition, and sunny dry ripening.",
        "fertilizer": "Balanced drip fertigation focused on phosphorus pre-bloom and high potassium + magnesium during berry development.",
        "pest": "Watch for powdery/downy mildew and thrips after morning dew. Canopy pruning improves airflow.",
        "irrigation": "Precision drip irrigation adjusted tightly around pruning and bunch ripening.",
    },
    "watermelon": {
        "archetype": "vine",
        "accent": "#5fa16c",
        "seasons": ["Summer", "Whole Year"],
        "summary": "Fast-growing warm-season vine suited to sandy/loamy riverbeds with bright sunshine.",
        "fertilizer": "Basal FYM + 30 kg N + 20 kg P₂O₅ + 20 kg K₂O per acre; boost potash during fruit enlargement.",
        "pest": "Watch for red pumpkin beetle, fruit fly, and powdery mildew. Mulch beds and install pheromone traps.",
        "irrigation": "Regular drip watering until fruit reaches full size; taper slightly before harvest for higher sweetness.",
    },
    "muskmelon": {
        "archetype": "vine",
        "accent": "#8cb876",
        "seasons": ["Summer", "Whole Year"],
        "summary": "Heat-loving summer melon thriving in warm, dry, sandy-loam soils with strong drainage.",
        "fertilizer": "Apply 25 kg N + 18 kg P₂O₅ + 20 kg K₂O per acre plus well-rotted FYM at bed preparation.",
        "pest": "Guard against fruit fly, aphids, and downy mildew. Avoid wetting leaves late in the evening.",
        "irrigation": "Drip every 3–5 days; reduce water as netting forms on the rind.",
    },
    "apple": {
        "archetype": "orchard",
        "accent": "#5d9973",
        "seasons": ["Whole Year", "Autumn"],
        "summary": "Temperate hill orchard crop needing cool winters (chilling hours) and well-drained mountain loam.",
        "fertilizer": "Apply FYM in winter basin plus balanced NPK split around bud break and fruit set.",
        "pest": "Watch for scab, codling moth, and woolly aphid. Follow winter dormant pruning and clean fallen leaves.",
        "irrigation": "Moderate moisture during bloom and fruit expansion; mulch around tree basins.",
    },
    "orange": {
        "archetype": "orchard",
        "accent": "#6ca368",
        "seasons": ["Whole Year", "Winter"],
        "summary": "Citrus orchard favorite thriving in subtropical warmth, well-drained soil, and balanced micronutrients.",
        "fertilizer": "Apply annual compost + split NPK; include foliar zinc, boron, and iron sprays for vibrant fruit quality.",
        "pest": "Watch for citrus psylla, leaf miner, and aphids. Prune dead shoots and use neem oil sprays early.",
        "irrigation": "Light basin/drip watering; never let water pool near the trunk collar.",
    },
    "papaya": {
        "archetype": "tropical",
        "accent": "#5da87a",
        "seasons": ["Whole Year"],
        "summary": "Rapid-fruiting tropical crop rewarding fertile, well-drained soil and warm humid air year-round.",
        "fertilizer": "Feed every 2 months with balanced NPK + organic manure and boron for smooth, firm fruit.",
        "pest": "Guard against mealybug, ring spot virus, and collar rot. Maintain crisp drainage around stems.",
        "irrigation": "Consistent light moisture; raised beds prevent root rot during heavy rains.",
    },
    "coconut": {
        "archetype": "palm",
        "accent": "#4a8e6c",
        "seasons": ["Whole Year"],
        "summary": "Coastal & humid-tropic palm thriving with abundant rainfall, warm air, and steady organic mulching.",
        "fertilizer": "Per palm/year: 25–30 kg green manure/FYM + split NPK + magnesium & boron in circular basin trenches.",
        "pest": "Watch for rhinoceros beetle and red palm weevil. Keep crowns clean and use pheromone bucket traps.",
        "irrigation": "Mulch with coconut husks and drip-irrigate during dry summer months.",
    },
    "cotton": {
        "archetype": "shrub",
        "accent": "#7da38a",
        "seasons": ["Kharif", "Whole Year"],
        "summary": "Flagship fiber crop for black & medium soils—deep roots, warm days, and dry boll-opening weather.",
        "fertilizer": "Apply 40 kg N + 20 kg P₂O₅ + 20 kg K₂O per acre; split nitrogen across squaring and boll formation.",
        "pest": "Scout weekly for pink bollworm, whitefly, and jassids. Use pheromone traps, border trap crops (marigold), and avoid broad-spectrum early sprays.",
        "irrigation": "Critical at flowering and boll development; avoid excess moisture once bolls crack open.",
    },
    "jute": {
        "archetype": "stalk",
        "accent": "#5b9e70",
        "seasons": ["Kharif"],
        "summary": "Monsoon fiber champion suited to warm, humid eastern alluvial plains with generous rainfall.",
        "fertilizer": "Apply 24 kg N + 12 kg P₂O₅ + 12 kg K₂O per acre with compost worked in prior to sowing.",
        "pest": "Check for semilooper and stem weevil. Timely thinning and weed control reduce pest shelter.",
        "irrigation": "Mostly rainfed; ensure drainage during prolonged cyclones or flash floods.",
    },
    "coffee": {
        "archetype": "shrub",
        "accent": "#4c8062",
        "seasons": ["Whole Year"],
        "summary": "Shade-grown plantation crop thriving on misty highland slopes with organic, slightly acidic soil.",
        "fertilizer": "Apply lime as needed to keep pH ~6.0–6.5, plus split NPK + coffee-pulp compost before and after monsoon.",
        "pest": "Monitor for coffee berry borer, white stem borer, and leaf rust. Maintain healthy shade canopy and timely harvesting.",
        "irrigation": "Blossom shower irrigation triggers uniform flowering in drier years.",
    },
}

DEFAULT_ADVISORY = {
    "archetype": "stalk",
    "accent": "#5fa382",
    "seasons": ["Kharif", "Rabi", "Whole Year"],
    "summary": "Well-matched to your local soil profile and seasonal temperature-moisture balance.",
    "fertilizer": "Incorporate 3–4 tonnes organic compost/FYM per acre before sowing, then split NPK based on a local Soil Health Card.",
    "pest": "Install yellow sticky and pheromone traps early, scout leaf undersides weekly, and start with neem-based bio-sprays.",
    "irrigation": "Use drip or furrow irrigation tuned to soil moisture; keep roots well-drained after heavy rain.",
}


def get_crop_advisory(crop_name: str) -> dict:
    return CROP_ADVISORY.get((crop_name or "").strip().lower(), DEFAULT_ADVISORY)


def get_water_need(crop_name: str) -> str:
    key = (crop_name or "").strip().lower()
    if key in ("rice", "banana", "jute", "papaya", "coconut", "sugarcane"):
        return "High"
    if key in ("chickpea", "lentil", "mothbeans", "mungbean", "blackgram", "pigeonpeas", "muskmelon", "watermelon", "pomegranate"):
        return "Low – Moderate"
    return "Moderate"


def build_care_plan(crop_name: str) -> dict:
    """
    Returns a detailed stage-by-stage fertilizer schedule + pest/disease protection plan
    for Page 7 (Crop Care), auto-generated from agronomic guidance for each crop.
    """
    key = (crop_name or "").strip().lower()
    adv = get_crop_advisory(key)
    water = get_water_need(key)

    is_legume = key in ("chickpea", "kidneybeans", "pigeonpeas", "mothbeans", "mungbean", "blackgram", "lentil")
    is_fruit = key in ("banana", "mango", "grapes", "pomegranate", "apple", "orange", "papaya", "coconut")

    if is_legume:
        fert_stages = [
            {"stage": "Basal / Sowing", "timing": "Day 0 (Land prep)", "inputs": "4–5 t FYM + Rhizobium/PSB seed treatment + 10 kg DAP", "dosage": "10–15 kg N + 20 kg P₂O₅ / acre", "organic": "Vermicompost (800 kg/acre) + Neem cake (100 kg/acre)"},
            {"stage": "Vegetative", "timing": "20–25 DAS", "inputs": "Light foliar micronutrients (Zinc/Boron) if leaves pale", "dosage": "2 g/L foliar spray", "organic": "Panchagavya 3% or Jeevamrutha drench"},
            {"stage": "Flowering", "timing": "40–45 DAS", "inputs": "2% DAP foliar spray + 10 kg MOP if soil K low", "dosage": "8 kg DAP in 400 L water / acre", "organic": "Seaweed extract foliar spray (2 ml/L)"},
            {"stage": "Maturity", "timing": "Pod filling", "inputs": "Avoid excess nitrogen; maintain light protective moisture", "dosage": "No top-dressing needed", "organic": "Mulch crop residue to retain moisture"},
        ]
    elif is_fruit:
        fert_stages = [
            {"stage": "Basal / Pit Prep", "timing": "Pre-monsoon / Planting", "inputs": "Compost + Single Super Phosphate (SSP) + Neem cake", "dosage": "15–20 kg FYM + 250 g SSP / plant", "organic": "Enriched Trichoderma FYM + bone meal"},
            {"stage": "Vegetative", "timing": "30–60 day splits", "inputs": "Urea + MOP via ring basin or drip fertigation", "dosage": "Balanced N:K (1:1.2) split dose", "organic": "Vermicompost + liquid bio-NPK consortium"},
            {"stage": "Flowering", "timing": "Bud initiation", "inputs": "Boron + Zinc foliar spray + Phosphorus boost", "dosage": "1.5 g/L Solubor + 2 g/L ZnSO₄", "organic": "Fish amino acid / humic acid drip"},
            {"stage": "Maturity", "timing": "Fruit sizing", "inputs": "Potassium-rich SOP (0:0:50) for size & sweetness", "dosage": "5–8 kg SOP / acre via drip", "organic": "Wood ash / banana-peel compost tea"},
        ]
    else:
        fert_stages = [
            {"stage": "Basal / Sowing", "timing": "Day 0 (At sowing)", "inputs": "Well-rotted FYM + DAP + MOP + 1/3 Urea", "dosage": "25 kg Urea + 45 kg DAP + 25 kg MOP / acre", "organic": "3–4 t FYM + 500 kg Vermicompost + Azotobacter"},
            {"stage": "Vegetative", "timing": "25–30 DAS", "inputs": "First Urea top-dressing after light weeding", "dosage": "25–30 kg Urea / acre", "organic": "Neem-coated compost top-dress + Jeevamrutha"},
            {"stage": "Flowering", "timing": "50–55 DAS", "inputs": "Final Urea split + 10 kg MOP + Boron/Zinc spray", "dosage": "20 kg Urea + 10 kg MOP / acre", "organic": "Liquid seaweed / 3% Panchagavya spray"},
            {"stage": "Maturity", "timing": "Grain / fiber filling", "inputs": "Stop nitrogen; light irrigation only if soil cracks", "dosage": "Foliar KNO₃ (1%) only if stressed", "organic": "Retain straw mulch for next cycle"},
        ]

    pest_cards = [
        {
            "name": "Early Sucking Pests (Aphids / Thrips / Whitefly)",
            "risk": "Moderate · Warm dry spells",
            "organic": "Yellow sticky traps (6–8/acre) + Neem oil 1500 ppm (3 ml/L water) sprayed early morning.",
            "chemical": "Imidacloprid 17.8% SL (0.3 ml/L) only if threshold crosses 8–10 insects/leaf.",
            "safety": "Wear gloves & mask; avoid spraying while bees are actively foraging.",
            "waiting_period": "7–10 days before harvest",
        },
        {
            "name": "Caterpillars / Borers (Stem or Pod Borer)",
            "risk": "High · Flowering to fruiting",
            "organic": "Pheromone traps (4–5/acre) + Bacillus thuringiensis (Bt, 2 g/L) or NSKE 5% spray.",
            "chemical": "Emamectin benzoate 5% SG (0.4 g/L) or Chlorantraniliprole (0.3 ml/L) if severe.",
            "safety": "Rotate chemical groups to prevent resistance; spray strictly downwind.",
            "waiting_period": "10–14 days before harvest",
        },
        {
            "name": "Fungal Spots / Wilt / Mildew",
            "risk": "Moderate · Humid / cloudy weeks",
            "organic": "Trichoderma viride seed & soil treatment (5 g/kg seed); improve row airflow & drainage.",
            "chemical": "Copper oxychloride (2.5 g/L) or Azoxystrobin (1 ml/L) upon first lesion sightings.",
            "safety": "Do not mix fungicides directly with alkaline soaps; store locked away from children.",
            "waiting_period": "7 days before harvest",
        },
    ]

    return {
        "crop_name": crop_name.title(),
        "water_need": water,
        "summary": adv["summary"],
        "fertilizer_summary": adv["fertilizer"],
        "pest_summary": adv["pest"],
        "irrigation": adv["irrigation"],
        "fertilizer_stages": fert_stages,
        "pest_cards": pest_cards,
        "disclaimer": "Verify exact dosage with your local Krishi Vigyan Kendra (KVK) or agronomist before spraying.",
    }
