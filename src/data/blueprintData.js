export const DEFAULT_PROFILE = {
  displayName: "Uziah",
  heightCm: 165,
  startWeightKg: 102.8,
  goalWeightKg: 70,
  ninetyDayTargetLossKg: 11,
  calorieTarget: 1950,
  proteinTarget: 160,
  carbTarget: 195,
  fatTarget: 60,
  waterTargetMl: 2750,
  sleepTargetHours: 7.5,
  gymStartDate: "2027-01-05", // Jan 5 launch after Dec 21–Jan 4 Holiday Phase
  gymDaysMode: "MWF", // "MWF" (Mon/Wed/Fri) or "TTS" (Tue/Thu/Sat)
  updatedAt: 0
};

export const WORKOUT_TEMPLATES = {
  primer: {
    id: "primer",
    shortName: "Joint Primer",
    title: "15-Min Holiday Bodyweight Joint Primer",
    subtitle: "Zero Equipment • Siquijor / Condo Morning Circuit",
    durationMins: 15,
    warmup: [
      "1 minute easy marching in place + shoulder circles + gentle ankle/knee swings.",
      "Move smoothly—this wakes up your knees, hips, and upper back so you hit Anytime Fitness on Jan 5 with zero crushing soreness."
    ],
    safetyNote:
      "Breathe steadily on every rep (exhale as you push/stand, inhale as you lower). Never hold your breath.",
    exercises: [
      {
        id: "primer_chair_squat",
        order: "1",
        name: "Chair / Bed Sit-to-Stand Squats",
        equipment: "Sturdy chair or bed edge",
        defaultSets: 3,
        repRange: "12",
        targetTopReps: 12,
        restSeconds: 45,
        bodyweightOnly: true,
        howTo: [
          "Stand in front of a sturdy chair with feet shoulder-width apart and toes slightly turned out.",
          "Push your hips back and sit down gently until you lightly tap the seat—do not plop.",
          "Drive through your mid-foot and heels to stand tall while exhaling."
        ],
        jointCue: "Wakes up quads and glutes while keeping knees 100% pain-free."
      },
      {
        id: "primer_incline_pushup",
        order: "2",
        name: "Incline Push-Ups",
        equipment: "Sturdy table, kitchen counter, or bed frame",
        defaultSets: 3,
        repRange: "8–12",
        targetTopReps: 12,
        restSeconds: 60,
        bodyweightOnly: true,
        howTo: [
          "Place hands slightly wider than shoulder-width on a sturdy table or counter.",
          "Keep your body in a straight plank line from head to heels, elbows tucked ~45° from ribs.",
          "Lower chest toward the edge over 2 seconds, then press back up while exhaling."
        ],
        jointCue: "Higher surface = easier on wrists & shoulders; lower surface = harder."
      },
      {
        id: "primer_glute_bridge",
        order: "3",
        name: "Floor Glute Bridges",
        equipment: "Floor / mat / firm bed",
        defaultSets: 3,
        repRange: "15",
        targetTopReps: 15,
        restSeconds: 45,
        bodyweightOnly: true,
        howTo: [
          "Lie on your back with knees bent and feet flat hip-width apart.",
          "Drive through your heels to lift your hips until knees, hips, and shoulders form a straight line.",
          "Squeeze glutes hard for 1 full second at the top, then lower with control."
        ],
        jointCue: "Activates glutes and decompresses/protects your lower back."
      },
      {
        id: "primer_backpack_row",
        order: "4",
        name: "Loaded Backpack One-Arm Rows",
        equipment: "Backpack with books/water bottles + chair support",
        defaultSets: 3,
        repRange: "12 / arm",
        targetTopReps: 12,
        restSeconds: 60,
        bodyweightOnly: false,
        howTo: [
          "Load a backpack with books or full water bottles (5–10 kg).",
          "Brace one hand on a chair with a flat back, grab the backpack top handle, and pull your elbow back toward your hip.",
          "Pause 1 second squeezing your lat, then lower slowly. Complete both arms."
        ],
        jointCue: "Chair support takes all pressure off your lower spine."
      },
      {
        id: "primer_plank",
        order: "5",
        name: "Forearm or Incline Plank",
        equipment: "Floor mat or elevated on bench/bed",
        defaultSets: 2,
        repRange: "30 sec",
        targetTopReps: 30,
        isTimedSeconds: true,
        restSeconds: 45,
        bodyweightOnly: true,
        howTo: [
          "Prop onto forearms (or incline on bed/table), elbows stacked directly under shoulders.",
          "Squeeze glutes and brace abs like preparing for a light tap to the stomach.",
          "Take calm, steady breaths for the entire 30 seconds."
        ],
        jointCue: "Blood-pressure rule: NEVER hold your breath during planks!"
      }
    ]
  },

  workoutA: {
    id: "workoutA",
    shortName: "Workout A",
    title: "Workout A: V-Taper Width, Upper Chest & Knee-Safe Quads",
    subtitle: "Anytime Fitness • ~55–60 Mins • Full Body Split A",
    durationMins: 58,
    warmup: [
      "5 mins Stationary Bike or Gentle Incline Treadmill Walk (easy nasal breathing to warm lungs & knees).",
      "1 light warm-up set (50% working weight × 10 reps) before your first leg, chest, and back exercise."
    ],
    safetyNote:
      "Blood Pressure & Knee Rule: Start with Leg Curls FIRST to pump blood into hamstrings and cushion the knee joint. Exhale smoothly as you push/pull; never hold your breath.",
    exercises: [
      {
        id: "a_leg_curl",
        order: "1",
        name: "Seated or Lying Leg Curl Machine",
        equipment: "Leg Curl Machine (Seated preferred)",
        defaultSets: 3,
        repRange: "10–12",
        targetTopReps: 12,
        restSeconds: 75,
        howTo: [
          "Adjust pad so it sits just above your ankles/Achilles and align knee joint with machine pivot.",
          "Curl weight smoothly all the way back and squeeze hamstrings for 1 full second.",
          "Control the weight back up over 2–3 seconds—don't let the stack slam."
        ],
        jointCue: "Do this FIRST every Workout A! Warm hamstrings stabilize and cushion your knees for Leg Press."
      },
      {
        id: "a_leg_press",
        order: "2",
        name: "45° Leg Press (or Horizontal Machine Leg Press)",
        equipment: "45° Sled Leg Press or Seated Leg Press Machine",
        defaultSets: 3,
        repRange: "10–12",
        targetTopReps: 12,
        restSeconds: 105,
        howTo: [
          "Place feet shoulder-width apart and MEDIUM-HIGH on the platform so glutes share the load.",
          "Keep your lower back and tailbone glued flat against the pad—lower only as deep as pain-free.",
          "Exhale steadily as you drive through your heels; keep a soft micro-bend at the top (never snap-lock knees)."
        ],
        jointCue: "Higher foot placement prevents sharp forward knee travel; flat lower back protects spine."
      },
      {
        id: "a_incline_press",
        order: "3",
        name: "Incline Dumbbell Press",
        equipment: "30° Incline Bench + Dumbbells (or Incline Chest Press Machine)",
        defaultSets: 3,
        repRange: "8–10",
        targetTopReps: 10,
        restSeconds: 90,
        howTo: [
          "Set bench to 30° (usually 2 notches up—not too steep!).",
          "Tuck shoulder blades back and down into the pad; elbows angled ~45° from torso.",
          "Lower dumbbells under control to upper chest level, then press up while exhaling."
        ],
        jointCue: "Builds the aesthetic upper-chest shelf without straining front delts."
      },
      {
        id: "a_lat_pulldown",
        order: "4",
        name: "Wide / Neutral-Grip Lat Pulldown",
        equipment: "Lat Pulldown Cable Station (Wide bar or MAG neutral grip)",
        defaultSets: 3,
        month2ExtraSet: true,
        repRange: "10–12",
        targetTopReps: 12,
        restSeconds: 90,
        howTo: [
          "Lock thighs snugly under the knee pad and keep chest proud.",
          "Drive your elbows down toward your hips, pulling the bar to your upper chest/collarbone.",
          "Pause briefly, then let your lats stretch all the way up under control without swinging backward."
        ],
        jointCue: "Primary V-Taper builder! Think 'elbows into back pockets' rather than pulling purely with biceps."
      },
      {
        id: "a_lateral_raise",
        order: "5",
        name: "Dumbbell or Cable Lateral Raises",
        equipment: "Light Dumbbells or Low Cable Cuff/Handle",
        defaultSets: 3,
        month2ExtraSet: true,
        repRange: "12–15",
        targetTopReps: 15,
        restSeconds: 60,
        howTo: [
          "Use light weight with strict zero-momentum control and a slight bend in elbows.",
          "Sweep arms out wide to the sides (slightly forward in the scapular plane) up to shoulder height.",
          "Lower smoothly over 2 seconds without resting completely at your thighs."
        ],
        jointCue: "Key move for wider shoulders and an instant narrower-waist illusion."
      },
      {
        id: "a_tricep_pushdown",
        order: "6A",
        name: "Cable Rope Tricep Pushdowns (Superset w/ 6B)",
        equipment: "High Cable + Rope Attachment",
        defaultSets: 2,
        repRange: "12–15",
        targetTopReps: 15,
        restSeconds: 30,
        howTo: [
          "Pin your upper arms/elbows tightly against your ribs—only your forearms move.",
          "Press the rope down and spread the ends slightly apart at the bottom while squeezing triceps.",
          "Move straight into Dumbbell Hammer Curls after 30s!"
        ],
        jointCue: "Elbow-friendly arm finisher."
      },
      {
        id: "a_hammer_curl",
        order: "6B",
        name: "Dumbbell Hammer Curls",
        equipment: "Dumbbells",
        defaultSets: 2,
        repRange: "10–12",
        targetTopReps: 12,
        restSeconds: 60,
        howTo: [
          "Hold dumbbells with a neutral grip (palms facing each other, thumbs pointing up).",
          "Curl up smoothly without swinging your torso, squeeze at the top, and lower over 2 seconds."
        ],
        jointCue: "Neutral thumb-up grip builds thick biceps & forearms with zero wrist strain."
      }
    ]
  },

  workoutB: {
    id: "workoutB",
    shortName: "Workout B",
    title: "Workout B: Back Thickness, Shoulders & Posterior Chain",
    subtitle: "Anytime Fitness • ~55–60 Mins • Full Body Split B",
    durationMins: 58,
    warmup: [
      "5 mins Stationary Bike or Gentle Incline Treadmill Walk (easy nasal breathing).",
      "1 light warm-up set (50% weight × 10 reps) before RDL, Chest-Supported Row, and Chest Press."
    ],
    safetyNote:
      "Controlled depth & spine support: Use a bench/box target on Goblet Squats and chest/back pads on Rows & Shoulder Press so knees and lower back take zero risky strain.",
    exercises: [
      {
        id: "b_db_rdl",
        order: "1",
        name: "Dumbbell Romanian Deadlift (RDL)",
        equipment: "Pair of Dumbbells",
        defaultSets: 3,
        repRange: "10–12",
        targetTopReps: 12,
        restSeconds: 90,
        howTo: [
          "Stand tall holding dumbbells against the front of your thighs with a soft 15° bend in your knees.",
          "Push your hips STRAIGHT BACK like closing a car door with your glutes, shaving dumbbells down your thighs/mid-shins.",
          "Stop as soon as you feel a deep hamstring stretch (keep back flat!), then drive hips forward to stand."
        ],
        jointCue: "Zero knee strain! Only go as low as your hamstrings allow with a flat spine (mid-shin is plenty)."
      },
      {
        id: "b_goblet_squat",
        order: "2",
        name: "Goblet Squat to a Bench/Box (or Machine Leg Press)",
        equipment: "1 Dumbbell + Flat Bench (or Leg Press Machine)",
        defaultSets: 3,
        repRange: "10–12",
        targetTopReps: 12,
        restSeconds: 90,
        howTo: [
          "Hold 1 dumbbell vertically tight against your chest, standing just in front of a flat bench.",
          "Sit hips back and down until you lightly touch the bench (controls exact depth safely!), keeping chest tall.",
          "Exhale and drive strongly through mid-foot/heels to stand up."
        ],
        jointCue: "Touching the bench guarantees safe, repeatable knee depth every single rep."
      },
      {
        id: "b_chest_supported_row",
        order: "3",
        name: "Chest-Supported Row Machine (or Seated Cable Row)",
        equipment: "Chest-Supported Row Machine or Seated Cable Row",
        defaultSets: 3,
        repRange: "10–12",
        targetTopReps: 12,
        restSeconds: 90,
        howTo: [
          "Press your chest firmly against the pad so your lower back does zero work.",
          "Pull handles back, squeezing your shoulder blades together for 1 second at peak contraction.",
          "Extend arms forward slowly to feel your mid-back stretch."
        ],
        jointCue: "Chest pad protects your lower back 100% while building thick upper-back posture."
      },
      {
        id: "b_machine_chest_press",
        order: "4",
        name: "Machine Chest Press (or Flat Dumbbell Press)",
        equipment: "Converging Chest Press Machine or Flat Bench + Dumbbells",
        defaultSets: 3,
        repRange: "10–12",
        targetTopReps: 12,
        restSeconds: 90,
        howTo: [
          "Set seat height so handles line up with mid-chest; retract shoulder blades against the backrest.",
          "Lower smoothly over 2 seconds, then press forward with a strong exhale.",
          "Leave ~2 clean reps in the tank—never grind to ugly failure."
        ],
        jointCue: "Smooth cadence keeps blood pressure steady and shoulder joints happy."
      },
      {
        id: "b_shoulder_press",
        order: "5",
        name: "Seated Dumbbell or Machine Shoulder Press",
        equipment: "High-Back Bench (~75–80°) + Dumbbells, or Shoulder Press Machine",
        defaultSets: 3,
        repRange: "10–12",
        targetTopReps: 12,
        restSeconds: 90,
        howTo: [
          "Sit upright against a high-back bench with elbows angled slightly forward (~30° in front of torso, not flared straight out).",
          "Press overhead while exhaling; lower down to ear/chin level under control."
        ],
        jointCue: "Stop around ear/chin level at the bottom so tight shoulders stay completely comfortable."
      },
      {
        id: "b_face_pulls",
        order: "6",
        name: "Cable Face Pulls",
        equipment: "Upper-Chest Height Cable + Rope Attachment",
        defaultSets: 3,
        repRange: "12–15",
        targetTopReps: 15,
        restSeconds: 60,
        howTo: [
          "Set cable pulley at upper-chest or eye height using a rope attachment.",
          "Pull the center of the rope toward your forehead/eyes while pulling your hands wide apart (external rotation).",
          "Pause 1 second squeezing rear delts and upper back."
        ],
        jointCue: "Fixes rounded laptop/study posture and bulletproofing your rotator cuffs!"
      },
      {
        id: "b_plank",
        order: "7",
        name: "Elbow Plank (Bench-Elevated or Floor)",
        equipment: "Floor Mat or Flat Bench",
        defaultSets: 2,
        repRange: "30–45 sec",
        targetTopReps: 45,
        isTimedSeconds: true,
        restSeconds: 60,
        howTo: [
          "Stack elbows under shoulders, squeeze glutes tight, and keep ribs tucked.",
          "Breathe continuously and evenly for 30–45 seconds."
        ],
        jointCue: "Never hold your breath—steady breathing keeps blood pressure calm."
      }
    ]
  }
};

export const MEAL_PRESETS = [
  {
    id: "preset_meal1_scramble",
    slot: "Breakfast",
    name: "Condo Egg & Tomato Scramble + Chicken + Banana",
    subtitle: "3 eggs w/ tomato & onion + 100g leftover chicken + 1 banana",
    calories: 410,
    protein: 37,
    carbs: 28,
    fat: 16,
    sodiumLevel: "low",
    coachTip: "Blueprint Meal 1! High protein morning anchor that crushes midday cravings.",
    items: [
      { name: "3 Whole Eggs w/ Tomato & Onion", portion: "3 eggs", calories: 225, protein: 19, carbs: 3, fat: 15 },
      { name: "Shredded Rotisserie/Cooked Chicken Breast", portion: "100g", calories: 95, protein: 17, carbs: 0, fat: 1 },
      { name: "Medium Banana", portion: "1 piece", calories: 90, protein: 1, carbs: 25, fat: 0 }
    ]
  },
  {
    id: "preset_meal2_hainanese",
    slot: "Lunch",
    name: "One-Pot Hainanese Rice-Cooker Chicken + 1 Cup Rice",
    subtitle: "200g ginger-garlic chicken breast + steamed pechay/cabbage + 1 flat cup rice",
    calories: 560,
    protein: 54,
    carbs: 50,
    fat: 12,
    sodiumLevel: "low",
    coachTip: "Cook Once, Eat Twice staple! Eat half your chicken & pechay FIRST before your first bite of rice.",
    items: [
      { name: "Seasoned Chicken Breast (Ginger, Garlic, Light Soy)", portion: "200g raw (~150g cooked)", calories: 330, protein: 48, carbs: 2, fat: 11 },
      { name: "Steamed Bok Choy / Cabbage", portion: "2 fists", calories: 30, protein: 2, carbs: 4, fat: 0 },
      { name: "Cooked White Rice", portion: "1 flat cup", calories: 200, protein: 4, carbs: 44, fat: 1 }
    ]
  },
  {
    id: "preset_meal3_rotisserie",
    slot: "Dinner",
    name: "Rotisserie Chicken Shortcut + ¾ Cup Rice + Veggies",
    subtitle: "¼ rotisserie chicken (skin peeled off) + cucumber/tomato + ¾ cup rice",
    calories: 470,
    protein: 47,
    carbs: 38,
    fat: 12,
    sodiumLevel: "moderate",
    coachTip: "Zero-cook condo dinner! Peeling off most of the skin saves ~130 kcal of grease while keeping 47g protein.",
    items: [
      { name: "¼ Rotisserie Chicken (Skin Removed)", portion: "1 quarter breast/wing", calories: 295, protein: 43, carbs: 2, fat: 11 },
      { name: "Sliced Cucumber & Tomatoes", portion: "2 fists", calories: 25, protein: 1, carbs: 3, fat: 0 },
      { name: "Cooked White Rice", portion: "3/4 cup", calories: 150, protein: 3, carbs: 33, fat: 1 }
    ]
  },
  {
    id: "preset_calamansi_chicken",
    slot: "Dinner",
    name: "Electric-Pan Garlic Calamansi Chicken + ¾ Cup Rice",
    subtitle: "200g chicken fillet seared w/ 1 tsp oil, calamansi, garlic & cabbage + ¾ cup rice",
    calories: 505,
    protein: 50,
    carbs: 39,
    fat: 14,
    sodiumLevel: "low",
    coachTip: "Fresh calamansi + garlic packs huge flavor with minimal sodium—great for blood pressure!",
    items: [
      { name: "Garlic Calamansi Chicken Fillet (1 tsp oil)", portion: "200g raw", calories: 325, protein: 45, carbs: 2, fat: 13 },
      { name: "Sautéed Shredded Cabbage", portion: "2 fists", calories: 30, protein: 2, carbs: 4, fat: 0 },
      { name: "Cooked White Rice", portion: "3/4 cup", calories: 150, protein: 3, carbs: 33, fat: 1 }
    ]
  },
  {
    id: "preset_night_armor_chicken",
    slot: "Night Armor",
    name: "Night Armor: 150g Chicken Strips + Coke Zero",
    subtitle: "Anti-binge late-night study protein mini-meal + cold Coke Zero",
    calories: 245,
    protein: 36,
    carbs: 2,
    fat: 9,
    sodiumLevel: "low",
    coachTip: "Night Armor deployed! Kills late-night study cravings without spiking blood sugar.",
    items: [
      { name: "Pan-Seared / Leftover Chicken Strips", portion: "150g", calories: 245, protein: 36, carbs: 2, fat: 9 },
      { name: "Cold Coke Zero", portion: "1 can", calories: 0, protein: 0, carbs: 0, fat: 0 }
    ]
  },
  {
    id: "preset_night_armor_eggs",
    slot: "Night Armor",
    name: "Night Armor: 2 Boiled Eggs + 1 Apple",
    subtitle: "Quick zero-prep evening study armor",
    calories: 235,
    protein: 13,
    carbs: 24,
    fat: 10,
    sodiumLevel: "low",
    coachTip: "Fiber + whole-egg protein keeps you satisfied until sleep.",
    items: [
      { name: "Hard-Boiled Eggs", portion: "2 eggs", calories: 150, protein: 13, carbs: 1, fat: 10 },
      { name: "Fresh Apple", portion: "1 medium", calories: 85, protein: 0, carbs: 23, fat: 0 }
    ]
  },
  {
    id: "preset_mcdo_swap",
    slot: "Dinner",
    name: "Emergency McDo Swap (2pc Chicken + 1 Rice + Coke Zero)",
    subtitle: "Half fried skin peeled off, light gravy, skip fries • Saves 750+ kcal!",
    calories: 605,
    protein: 46,
    carbs: 54,
    fat: 22,
    sodiumLevel: "high",
    coachTip: "Blueprint Fast-Food Swap! Saved ~750 kcal vs. extra rice & large fries. Drink an extra 500ml water for sodium.",
    items: [
      { name: "2 pcs Chicken McDo (Half Skin Removed, Light Gravy)", portion: "2 pieces", calories: 405, protein: 42, carbs: 10, fat: 21 },
      { name: "Plain White Rice", portion: "1 serving", calories: 200, protein: 4, carbs: 44, fat: 1 },
      { name: "Coke Zero", portion: "1 cup", calories: 0, protein: 0, carbs: 0, fat: 0 }
    ]
  },
  {
    id: "preset_province_plate",
    slot: "Lunch",
    name: "Province Plate: Tinola / Grilled Fish + 1 Fist Rice",
    subtitle: "Lean ulam & broth veggies + 1 fist rice + cold water",
    calories: 520,
    protein: 42,
    carbs: 48,
    fat: 15,
    sodiumLevel: "moderate",
    coachTip: "Perfect Siquijor / Sunday family meal balance—high protein ulam with controlled rice.",
    items: [
      { name: "Grilled Fish / Chicken Tinola w/ Veggies", portion: "2 palms meat + veggies", calories: 330, protein: 38, carbs: 6, fat: 14 },
      { name: "White Rice", portion: "1 fist (~1 cup)", calories: 190, protein: 4, carbs: 42, fat: 1 }
    ]
  }
];

export const CONDO_RECIPES = [
  {
    title: "1. One-Pot Hainanese Rice-Cooker Chicken (Cook Once, Eat Twice)",
    gear: "Rice Cooker Only",
    macros: "~560 kcal • 54g Protein per half",
    steps: [
      "Wash uncooked rice as usual in the rice cooker pot.",
      "Place 400g raw chicken breast directly ON TOP of the uncooked rice + water (season with salt, black pepper, crushed garlic, ginger slices, 1 tbsp light soy sauce).",
      "Press Cook. Toss washed pechay/bok choy or shredded cabbage in during the last 5 minutes to steam.",
      "Eat half the chicken (200g) + 1 flat cup rice for Lunch; save the second half in 1 small bowl for Dinner!"
    ]
  },
  {
    title: "2. Electric-Pan Garlic Calamansi Chicken",
    gear: "Electric Skillet / Induction Pan",
    macros: "~505 kcal • 50g Protein (w/ ¾ cup rice)",
    steps: [
      "Dice 400g chicken fillet; marinate 5 mins in calamansi juice, minced garlic, black pepper, and a splash of light soy sauce.",
      "Sear in electric pan with 1 measured tsp oil for 6–7 minutes.",
      "Toss shredded cabbage directly into the pan for the final 2 minutes. Split into 2 meals!"
    ]
  },
  {
    title: "3. 5-Minute Egg & Tomato Scramble (Meal 1)",
    gear: "Electric Skillet",
    macros: "~410 kcal • 37g Protein",
    steps: [
      "Sauté 1 chopped tomato + onion for 1 minute in your electric pan.",
      "Pour in 3 whisked eggs + 100g leftover shredded rotisserie chicken (or drained tuna in water).",
      "Pair with 1 banana—zero rice needed in the morning."
    ]
  },
  {
    title: "4. Zero-Cook Rotisserie Shortcut",
    gear: "Zero Cooking",
    macros: "~470 kcal • 47g Protein",
    steps: [
      "Grab a supermarket rotisserie chicken / lechon manok.",
      "Take ¼ chicken (breast/wing), peel off most of the fatty skin, and pair with sliced raw cucumber/tomatoes + ½–¾ cup rice."
    ]
  }
];

export const CARDIO_PRESETS = [
  {
    id: "pickleball_doubles",
    title: "Pickleball Session (PikPikol / Ulrak)",
    defaultMins: 90,
    kcalPerMin: 6.5,
    badge: "Knee-Friendly Court Cardio",
    note: "Counts heavily toward your daily Samsung Watch step goal!"
  },
  {
    id: "brisk_walk",
    title: "Brisk Walk / Post-Meal Walks",
    defaultMins: 30,
    kcalPerMin: 4.8,
    badge: "Insulin & BP Control",
    note: "10m walk right after lunch/dinner drops blood sugar spikes by up to 30%."
  },
  {
    id: "incline_treadmill",
    title: "Incline Treadmill / Stationary Bike",
    defaultMins: 25,
    kcalPerMin: 6.0,
    badge: "Zero Knee Impact",
    note: "Steady nasal/conversational pace—skip pavement jogging for now."
  },
  {
    id: "badminton_swim",
    title: "Badminton / Swimming Session",
    defaultMins: 60,
    kcalPerMin: 6.2,
    badge: "Active Fun",
    note: "Hydrate well with cold water after session."
  }
];

export const CONDO_GROCERY_LIST = [
  "1.5–2 kg raw chicken breast or skinless thigh fillets",
  "1–2 trays of whole eggs",
  "1 supermarket rotisserie chicken (zero-cook backup)",
  "Low-sodium canned tuna in water/brine (emergency backup)",
  "Cabbage & Bok Choy / Pechay (steams in 5 mins)",
  "Cucumbers & Tomatoes (zero-cook veggies, tiny fridge footprint)",
  "Bananas & Apples (Meal 1 + Night Armor)",
  "Garlic, ginger, calamansi, black pepper, light soy sauce",
  "Coke Zero cans/bottles"
];

/**
 * Computes the exact daily blueprint schedule & coaching briefing for any YYYY-MM-DD date.
 */
export function getDailyPlanForDate(dateStr, profile = DEFAULT_PROFILE) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dateObj = new Date(y, m - 1, d, 12, 0, 0);
  const dayOfWeek = dateObj.getDay(); // 0=Sun, 1=Mon ... 6=Sat
  const dayNames = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday"
  ];
  const dayName = dayNames[dayOfWeek];

  const gymStartStr = profile?.gymStartDate || "2027-01-05";
  const [gy, gm, gd] = gymStartStr.split("-").map(Number);
  const gymStartObj = new Date(gy, gm - 1, gd, 12, 0, 0);

  const gymMode = profile?.gymDaysMode === "TTS" ? "TTS" : "MWF";
  const gymDayIndices = gymMode === "TTS" ? [2, 4, 6] : [1, 3, 5];
  const gymSlotIndex = gymDayIndices.indexOf(dayOfWeek); // -1 if not a gym day, else 0, 1, 2
  const isGymDay = gymSlotIndex !== -1;

  // Holiday / Pre-Season Phase (before Jan 5, 2027)
  if (dateObj < gymStartObj) {
    const mmdd = `${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const isFeastDay = ["12-24", "12-25", "12-31", "01-01"].includes(mmdd);

    return {
      phaseCode: "PHASE_B",
      phaseBadge: "Phase B • Holiday & Siquijor Runway",
      weekLabel: isFeastDay ? "Holiday Feast Day" : "Pre-Season Runway",
      dayName,
      isFeastDay,
      stepGoal: 7000,
      sleepGoal: 8.0,
      recommendedWorkoutId: isGymDay ? "primer" : null,
      missionTitle: isGymDay
        ? "15-Min Bodyweight Joint Primer + 7,000 Steps"
        : isFeastDay
        ? "Enjoy Family Feast Guilt-Free + Easy Walk"
        : "Active Holiday Walk / Swim + 7.5–8.5h Sleep",
      missionSummary: isGymDay
        ? "Quick 15-minute zero-equipment morning circuit so your knees, glutes, and upper body arrive ready for Anytime Fitness on Jan 5."
        : "Focus on sleep recovery (drops blood pressure & cravings fast) and exploring/walking 6,500–8,000 steps.",
      nutritionRuleTitle: isFeastDay
        ? "Feast Night Rule (Guilt-Free!)"
        : "Ordinary Holiday Day Portion Rule",
      nutritionRuleBody: isFeastDay
        ? "Eat lean meat/seafood FIRST (go easy on crispy lechon skin & sweet glazes), stick to 1 serving of rice, and enjoy ONE plate of your favorite dessert instead of grazing for 4 hours."
        : "Fill your plate mostly with ulam (grilled fish/seafood, tinola/sinigang, eggs, roasted chicken) + 1 fist of rice + cold water. Skip sugary juice/soda pitchers.",
      weighInDay: dayOfWeek === 1 || dayOfWeek === 5,
      isGroceryDay: false,
      isSundayCheckIn: dayOfWeek === 0,
      monthNumber: 0,
      postLiftCardioNote: null
    };
  }

  // Phase C: 12-Week Cebu Transformation (Jan 5 onward)
  const diffDays = Math.floor((dateObj - gymStartObj) / (1000 * 60 * 60 * 24));
  const weekNumber = Math.max(1, Math.floor(diffDays / 7) + 1);
  const monthNumber = weekNumber <= 4 ? 1 : weekNumber <= 8 ? 2 : 3;

  const stepGoal =
    monthNumber === 1 ? 7000 : monthNumber === 2 ? 8500 : 9500;

  const monthTitle =
    monthNumber === 1
      ? "Month 1: Foundation & De-Bloat"
      : monthNumber === 2
      ? "Month 2: V-Taper & Strength Surge (+1 Lat/Delt Set)"
      : "Month 3: Athletic Definition (+10m Post-Lift Incline Walk)";

  // Odd weeks: A - B - A | Even weeks: B - A - B
  const isOddWeek = weekNumber % 2 === 1;
  let recommendedWorkoutId = null;
  if (isGymDay) {
    if (isOddWeek) {
      recommendedWorkoutId = gymSlotIndex === 1 ? "workoutB" : "workoutA";
    } else {
      recommendedWorkoutId = gymSlotIndex === 1 ? "workoutA" : "workoutB";
    }
  }

  const workoutLabel =
    recommendedWorkoutId === "workoutA"
      ? "Workout A (V-Taper, Upper Chest & Quads)"
      : "Workout B (Back Thickness, Shoulders & Posterior)";

  let missionTitle = "";
  let missionSummary = "";
  let nutritionRuleTitle = "3 Condo Plates + Night Armor";
  let nutritionRuleBody =
    "Eat half your veggies & chicken FIRST before rice, then walk 10 mins after lunch/dinner.";

  if (isGymDay) {
    missionTitle = `Anytime Fitness: ${workoutLabel}`;
    missionSummary =
      gymSlotIndex === 0
        ? "Fasted morning weigh-in + 500ml water. Focus on crisp, joint-safe form and smooth exhales on every rep."
        : gymSlotIndex === 1
        ? "Mid-week lifting session! Try to beat last session by +1 clean rep on your main lifts."
        : "Strong finish to the lifting week! Going out tonight? Eat protein before leaving or use the McDo Swap.";
    nutritionRuleBody =
      "1 flat cup rice at Lunch, ½–1 cup rice at Dinner, 160g protein target, plus Night Armor if studying late.";
  } else if (dayOfWeek === 4 || (gymMode === "TTS" && dayOfWeek === 3)) {
    missionTitle = "Active Recovery: Pickleball or Brisk Walk";
    missionSummary =
      "No lifting today—hit Ulrak / PikPikol pickleball with friends or a 30-min brisk walk to crush your Samsung Watch step target.";
    nutritionRuleBody =
      "Keep dinner rice to ½–¾ cup on non-lifting days and hit 2.5–3L cold water.";
  } else if (dayOfWeek === 6) {
    missionTitle = "Pickleball / Easy Walk + Condo Grocery Restock";
    missionSummary =
      "Active play around Cebu + weekly family grocery restock so next week's meals take zero willpower.";
    nutritionRuleTitle = "Saturday Restock & Lean Fuel";
  } else if (dayOfWeek === 0) {
    missionTitle = "Church, Rest Walk & Weekly Sunday Check-In";
    missionSummary =
      "Full muscle recovery day. Light walk + generate your 4-line Weekly Sunday Check-In tonight!";
    nutritionRuleTitle = "Sunday Family Lunch Rule";
    nutritionRuleBody =
      "Light high-protein breakfast (eggs/chicken, no rice) to save buffer → Grilled/roasted meat or seafood + 1 plain rice + Coke Zero/water at family lunch.";
  } else {
    missionTitle = `Recovery & Steps (${stepGoal.toLocaleString()} Watch Steps)`;
    missionSummary =
      "10-min post-lunch walk + 20-min afternoon walk. Let muscles rebuild and prioritize 7.5–8 hours of sleep.";
    nutritionRuleBody =
      "3 Condo Meals + Night Armor (~1,950 kcal, 160g P). Keep dinner rice to ½–¾ cup on non-gym days.";
  }

  return {
    phaseCode: "PHASE_C",
    phaseBadge: `Week ${weekNumber} • ${monthTitle}`,
    weekLabel: `Week ${weekNumber} of 12`,
    dayName,
    isFeastDay: false,
    stepGoal,
    sleepGoal: 7.5,
    recommendedWorkoutId,
    missionTitle,
    missionSummary,
    nutritionRuleTitle,
    nutritionRuleBody,
    weighInDay: dayOfWeek === 1 || dayOfWeek === 3 || dayOfWeek === 5,
    isGroceryDay: dayOfWeek === 6,
    isSundayCheckIn: dayOfWeek === 0,
    monthNumber,
    postLiftCardioNote:
      isGymDay && monthNumber >= 3
        ? "Month 3 Finisher: Add a 10-min easy incline treadmill walk right after lifting!"
        : null
  };
}
