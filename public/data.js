// Content library. Amounts are Australian adult guide amounts (NHMRC nutrient reference values).
export const VITS = [
{n:"Vitamin A",s:"Retinol",t:"fat",job:"Eyes, skin, immunity",food:"Liver, eggs, orange veg, dairy",def:"Night blindness, dry eyes",rdi:"M 900 µg • W 700 µg",ul:"3,000 µg",warn:"Builds up in the body. High-dose retinol can harm an unborn baby. Avoid it if you are pregnant or trying."},
{n:"Vitamin C",s:"Ascorbic acid",t:"water",job:"Immunity, collagen, iron uptake",food:"Citrus, kiwi, capsicum, broccoli",def:"Scurvy, slow healing",rdi:"45 mg both",ul:"No UL set. 1,000 mg is a sensible cap"},
{n:"Vitamin D",s:"Calciferol / D3",t:"fat",job:"Bones, muscle, immunity",food:"Sun, oily fish, eggs",def:"Weak bones, muscle aches",rdi:"5–15 µg (goes up with age)",ul:"80 µg",warn:"Builds up in the body. Too much pushes calcium too high. A blood test shows if you need more."},
{n:"Vitamin E",s:"Alpha-tocopherol",t:"fat",job:"Antioxidant, cell protection",food:"Nuts, seeds, oils, avo",def:"Nerve / muscle issues (rare)",rdi:"M 10 mg • W 7 mg",ul:"300 mg"},
{n:"Vitamin K",s:"Phylloquinone",t:"fat",job:"Blood clotting, bones",food:"Leafy greens, oils",def:"Easy bruising / bleeding",rdi:"M 70 µg • W 60 µg",ul:"No UL set. On warfarin? Ask your doctor before changing intake"},
{n:"B1 — Thiamin",s:"Thiamin",t:"b water",job:"Energy, nerves, brain",food:"Whole grains, pork, legumes",def:"Beriberi, fatigue",rdi:"M 1.2 mg • W 1.1 mg",ul:"No UL set"},
{n:"B2 — Riboflavin",s:"Riboflavin",t:"b water",job:"Energy, red blood cells",food:"Milk, eggs, almonds",def:"Cracked lips, sore tongue",rdi:"M 1.3 mg • W 1.1 mg",ul:"No UL set"},
{n:"B3 — Niacin",s:"Nicotinic acid",t:"b water",job:"Energy, DNA repair",food:"Meat, fish, peanuts",def:"Pellagra",rdi:"M 16 mg • W 14 mg NE",ul:"35 mg (supplements)"},
{n:"B5 — Pantothenic Acid",s:"Pantothenate",t:"b water",job:"Helps turn food into energy",food:"Almost everywhere; eggs, avo",def:"Rare — fatigue, numbness",rdi:"AI M 6 mg • W 4 mg",ul:"No UL set"},
{n:"B6 — Pyridoxine",s:"Pyridoxal-5-phosphate",t:"b water",job:"Brain chemicals, immunity",food:"Poultry, fish, potato, banana",def:"Anaemia, confusion",rdi:"M 1.3–1.7 mg • W 1.3–1.5 mg",ul:"50 mg",warn:"Can damage nerves, sometimes below 50 mg a day. Add up every product you take. Tingling or numb hands or feet? Stop and see a doctor."},
{n:"B7 — Biotin",s:"Biotin",t:"b water",job:"Hair, skin, metabolism",food:"Eggs, nuts, sweet potato",def:"Hair loss, rash (rare)",rdi:"AI M 30 µg • W 25 µg",ul:"No UL set. Can skew blood tests, so tell your doctor"},
{n:"B9 — Folate",s:"Folic acid in supplements",t:"b water",job:"DNA, pregnancy, blood",food:"Leafy greens, legumes",def:"Anaemia, neural tube defects in pregnancy",rdi:"400 µg both (more in pregnancy)",ul:"1,000 µg folic acid"},
{n:"B12 — Cobalamin",s:"Cobalamin",t:"b water",job:"Nerves, blood, brain",food:"Meat, fish, dairy, eggs, fortified foods",def:"Nerve damage, anaemia. Vegans need a supplement or fortified food",rdi:"2.4 µg both",ul:"No UL set"},
{n:"B4 — Choline*",s:"Not a vitamin",t:"fake",job:"Old name. Now an essential nutrient for brain and liver",food:"Eggs, liver, soy",def:"Fatty liver",rdi:"AI M 550 mg • W 425 mg",ul:"3,500 mg",fake:1},
{n:"B8 — Inositol*",s:"Not a vitamin",t:"fake",job:"Old name. Your body makes it",food:"Fruit, beans, grains",def:"Not established",rdi:"No RDI",ul:"—",fake:1},
{n:"B10 — PABA*",s:"Not a vitamin",t:"fake",job:"Old name. Bacteria use it to make folate",food:"Grains, eggs, milk",def:"Not established",rdi:"No RDI",ul:"—",fake:1},
{n:"B11 — Folate variant*",s:"Not a vitamin",t:"fake",job:"Old name for part of the folate family",food:"As folate",def:"Not established",rdi:"No RDI — see B9",ul:"—",fake:1}
];

export const POINTS = [
["GV-20","Baihui","Top of head","Calm, focus"],
["Yintang","Third Eye","Between brows","Stress, headache, sleep"],
["GB-20","Fengchi","Base of skull, both sides","Neck tension, headache"],
["GB-21","Jianjing","Top of shoulder","Tight shoulders and neck",1],
["LI-4","Hegu","Hand web, thumb and index","Headache, tension",1],
["LI-11","Quchi","Outer elbow crease","Elbow and forearm ache"],
["PC-6","Neiguan","Inner wrist, 3 fingers up","Nausea, nerves"],
["HT-7","Shenmen","Wrist crease, little-finger side","Sleep, settling down"],
["LU-7","Lieque","Wrist, thumb side","Neck, cough"],
["ST-36","Zusanli","Below knee, outside of shin","Tired legs, gut"],
["SP-6","Sanyinjiao","Inner ankle, 4 fingers up","Sleep, gut",1],
["LV-3","Taichong","Top of foot, big toe web","Stress, irritability"],
["KI-3","Taixi","Inner ankle, Achilles gap","Back, grounding"],
["BL-40","Weizhong","Back of knee, centre","Lower back, hamstrings"],
["BL-60","Kunlun","Outer ankle, Achilles gap","Back and ankle ache",1],
["GV-26","Renzhong","Above lip, centre","Alertness"]
];
export const SEQS = [
["Quick reset — 2 min","Yintang → GV-20 → HT-7. Breathe slow the whole time."],
["Sleep wind-down","HT-7 → KI-3 → Yintang, then box breathing in bed."],
["Tradie recovery","Shoulders GB-21 → elbows LI-11 → back of knee BL-40 → legs ST-36."]
];

export const LIFTS = {
 squat:["Squat","Chair squat, goblet squat or barbell. Sit back, knees follow toes, chest up."],
 push:["Push-up","Wall, bench or floor. Body in one straight line. Lower slow."],
 row:["Row","Dumbbell, band or a loaded bag. Pull elbow to hip, squeeze the shoulder blade."],
 hinge:["Hip hinge","Deadlift pattern. Push hips back, flat back, load stays close."],
 press:["Overhead press","Ribs down, squeeze your glutes, press straight up."],
 carry:["Carry","Pick up something heavy and safe. Walk tall. Log steps as reps."],
 lunge:["Lunge","Long step, drop straight down. Hold a wall if you need to."],
 plank:["Plank","Elbows under shoulders, squeeze everything. Log seconds as reps."]
};
export const DAYS_AB = {A:["squat","push","row","carry"],B:["hinge","press","lunge","plank"]};

export const OLOGIES = [
["Biology","Biology, physiology, endocrinology, nutrition","Vitamins, hormones, fuel, water, gut, immunity."],
["Cognition","Psychology, neurology, NLP, hypnosis","Memory, focus, reframes, anchors, sleep."],
["Culture","Sociology, communication, articulation","Voice, tone, family, how you talk and are heard."],
["Purpose","Philosophy, teleology (the “why”)","Your goal, your mastery path, who you are helping."],
["Environment","Ecology, chronobiology, ergonomics","Light, timing, work setup, home, weather and seasons."]
];

export const HELP = [
["Emergency","000","Danger, chest pain, can't breathe, overdose"],
["Lifeline","13 11 14","Crisis support, 24/7"],
["13YARN","13 92 76","Aboriginal & Torres Strait Islander crisis support, 24/7"],
["Beyond Blue","1300 22 4636","Anxiety and low mood, 24/7"],
["Butterfly","1800 33 4673","Eating and body image support"],
["healthdirect","1800 022 222","Talk to a nurse, 24/7"],
["Poisons","13 11 26","Took too much of something, 24/7"]
];
