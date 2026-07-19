import type { SystemRecipe } from '@/types'

export const systemRecipes: SystemRecipe[] = [
  {
    "id": "v60-hario-basic-250",
    "slug": "v60-hario-basic-250",
    "schemaVersion": 1,
    "title": "Hario V60 B\u00e1sica - 1 Taza",
    "shortDescription": "Receta oficial de Hario para V60.",
    "method": "v60",
    "sourceType": "manufacturer_official",
    "sourceName": "Hario V60 Basic Recipe",
    "verificationStatus": "verified",
    "doseG": 15,
    "brewWaterG": 250,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 250,
    "ratio": 16.666666666666668,
    "temperatureC": 94,
    "grindCategory": "medium_fine",
    "grindDescription": "Similar a sal fina, sin llegar a espresso.",
    "filterType": "Papel c\u00f3nico V60",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 150,
    "targetTimeMaxSeconds": 180,
    "servings": 1,
    "difficulty": "beginner",
    "sensoryProfile": [
      "limpio",
      "equilibrado",
      "arom\u00e1tico"
    ],
    "recommendedRoastLevels": [
      "light",
      "medium_light",
      "medium"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "v60-hario-basic-250-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "rinse_filter",
        "title": "Preparaci\u00f3n",
        "instruction": "Enjuagar el filtro y precalentar el dripper y la taza."
      },
      {
        "id": "v60-hario-basic-250-step-2",
        "order": 2,
        "atSeconds": 0,
        "action": "add_coffee",
        "title": "Caf\u00e9",
        "instruction": "A\u00f1adir 15 g de caf\u00e9 y nivelar la cama."
      },
      {
        "id": "v60-hario-basic-250-step-3",
        "order": 3,
        "atSeconds": 0,
        "action": "bloom",
        "title": "Bloom",
        "instruction": "Agregar 30 g de agua, procurando mojar todo el caf\u00e9.",
        "targetTotalWaterG": 30,
        "endSeconds": 30
      },
      {
        "id": "v60-hario-basic-250-step-4",
        "order": 4,
        "atSeconds": 30,
        "action": "pour",
        "title": "Primer vertido",
        "instruction": "Verter en espiral hasta 100 g.",
        "targetTotalWaterG": 100
      },
      {
        "id": "v60-hario-basic-250-step-5",
        "order": 5,
        "atSeconds": 60,
        "action": "pour",
        "title": "Segundo vertido",
        "instruction": "Al descender parcialmente el nivel, verter hasta 175 g.",
        "targetTotalWaterG": 175
      },
      {
        "id": "v60-hario-basic-250-step-6",
        "order": 6,
        "atSeconds": 100,
        "action": "pour",
        "title": "Tercer vertido",
        "instruction": "Completar hasta 250 g.",
        "targetTotalWaterG": 250
      },
      {
        "id": "v60-hario-basic-250-step-7",
        "order": 7,
        "atSeconds": 140,
        "action": "drawdown",
        "title": "Drenaje",
        "instruction": "Dejar drenar y retirar antes de superar aproximadamente 3 minutos.",
        "targetTotalWaterG": 250,
        "endSeconds": 180
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true,
    "brewerVariant": "Hario V60 01 o 02"
  },
  {
    "id": "v60-hario-basic-500",
    "slug": "v60-hario-basic-500",
    "schemaVersion": 1,
    "title": "Hario V60 B\u00e1sica - 2 Tazas",
    "shortDescription": "Versi\u00f3n escalada de la receta b\u00e1sica de Hario.",
    "method": "v60",
    "sourceType": "normalized_adaptation",
    "sourceName": "Hario V60 Basic Recipe",
    "verificationStatus": "normalized",
    "doseG": 30,
    "brewWaterG": 500,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 500,
    "ratio": 16.666666666666668,
    "temperatureC": 94,
    "grindCategory": "medium",
    "grindDescription": "Molienda media para soportar el mayor volumen.",
    "filterType": "Papel c\u00f3nico V60",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 180,
    "targetTimeMaxSeconds": 225,
    "servings": 2,
    "difficulty": "beginner",
    "sensoryProfile": [
      "balanceado",
      "dulce",
      "limpio"
    ],
    "recommendedRoastLevels": [
      "light",
      "medium_light",
      "medium"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "v60-hario-basic-500-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "rinse_filter",
        "title": "Preparaci\u00f3n",
        "instruction": "Enjuagar el filtro."
      },
      {
        "id": "v60-hario-basic-500-step-2",
        "order": 2,
        "atSeconds": 0,
        "action": "add_coffee",
        "title": "Caf\u00e9",
        "instruction": "Agregar 30 g de caf\u00e9."
      },
      {
        "id": "v60-hario-basic-500-step-3",
        "order": 3,
        "atSeconds": 0,
        "action": "bloom",
        "title": "Bloom",
        "instruction": "Bloom con 60 g durante 40 segundos.",
        "targetTotalWaterG": 60,
        "endSeconds": 40
      },
      {
        "id": "v60-hario-basic-500-step-4",
        "order": 4,
        "atSeconds": 40,
        "action": "pour",
        "title": "Segundo vertido",
        "instruction": "Verter hasta 200 g.",
        "targetTotalWaterG": 200
      },
      {
        "id": "v60-hario-basic-500-step-5",
        "order": 5,
        "atSeconds": 70,
        "action": "pour",
        "title": "Tercer vertido",
        "instruction": "Verter hasta 300 g.",
        "targetTotalWaterG": 300
      },
      {
        "id": "v60-hario-basic-500-step-6",
        "order": 6,
        "atSeconds": 100,
        "action": "pour",
        "title": "Cuarto vertido",
        "instruction": "Llegar a 400 g.",
        "targetTotalWaterG": 400
      },
      {
        "id": "v60-hario-basic-500-step-7",
        "order": 7,
        "atSeconds": 130,
        "action": "pour",
        "title": "\u00daltimo vertido",
        "instruction": "Completar 500 g.",
        "targetTotalWaterG": 500
      },
      {
        "id": "v60-hario-basic-500-step-8",
        "order": 8,
        "atSeconds": 160,
        "action": "drawdown",
        "title": "Drenaje",
        "instruction": "Dejar drenar hasta aproximadamente 3:30.",
        "targetTotalWaterG": 500,
        "endSeconds": 225
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true
  },
  {
    "id": "v60-kasuya-46-balanced",
    "slug": "v60-kasuya-46-balanced",
    "schemaVersion": 1,
    "title": "Tetsu Kasuya 4:6 - Balanceada",
    "shortDescription": "Receta del campe\u00f3n mundial 2016.",
    "method": "v60",
    "sourceType": "creator_method",
    "sourceName": "4:6 Method",
    "verificationStatus": "normalized",
    "doseG": 20,
    "brewWaterG": 300,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 300,
    "ratio": 15.0,
    "temperatureC": 92,
    "grindCategory": "coarse",
    "grindDescription": "M\u00e1s gruesa que una receta V60 convencional.",
    "filterType": "Papel c\u00f3nico V60",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 195,
    "targetTimeMaxSeconds": 225,
    "servings": 1,
    "difficulty": "intermediate",
    "sensoryProfile": [
      "balanceado",
      "dulce",
      "cuerpo_medio"
    ],
    "recommendedRoastLevels": [
      "light",
      "medium_light"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "v60-kasuya-46-balanced-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "rinse_filter",
        "title": "Preparaci\u00f3n",
        "instruction": "Enjuagar el filtro."
      },
      {
        "id": "v60-kasuya-46-balanced-step-2",
        "order": 2,
        "atSeconds": 0,
        "action": "add_coffee",
        "title": "Caf\u00e9",
        "instruction": "A\u00f1adir 20 g de caf\u00e9 grueso."
      },
      {
        "id": "v60-kasuya-46-balanced-step-3",
        "order": 3,
        "atSeconds": 0,
        "action": "bloom",
        "title": "Vertido 1",
        "instruction": "Verter 60 g.",
        "targetTotalWaterG": 60,
        "endSeconds": 45
      },
      {
        "id": "v60-kasuya-46-balanced-step-4",
        "order": 4,
        "atSeconds": 45,
        "action": "pour",
        "title": "Vertido 2",
        "instruction": "Verter hasta 120 g.",
        "targetTotalWaterG": 120,
        "endSeconds": 90
      },
      {
        "id": "v60-kasuya-46-balanced-step-5",
        "order": 5,
        "atSeconds": 90,
        "action": "pour",
        "title": "Vertido 3",
        "instruction": "Verter hasta 180 g.",
        "targetTotalWaterG": 180,
        "endSeconds": 135
      },
      {
        "id": "v60-kasuya-46-balanced-step-6",
        "order": 6,
        "atSeconds": 135,
        "action": "pour",
        "title": "Vertido 4",
        "instruction": "Verter hasta 240 g.",
        "targetTotalWaterG": 240,
        "endSeconds": 180
      },
      {
        "id": "v60-kasuya-46-balanced-step-7",
        "order": 7,
        "atSeconds": 180,
        "action": "pour",
        "title": "Vertido 5",
        "instruction": "Verter hasta 300 g.",
        "targetTotalWaterG": 300,
        "endSeconds": 225
      },
      {
        "id": "v60-kasuya-46-balanced-step-8",
        "order": 8,
        "atSeconds": 225,
        "action": "drawdown",
        "title": "Drenaje",
        "instruction": "Retirar cuando termine el drenaje.",
        "targetTotalWaterG": 300,
        "endSeconds": 225
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true,
    "sourceAuthor": "Tetsu Kasuya",
    "sourceYear": 2016
  },
  {
    "id": "v60-kasuya-46-sweet",
    "slug": "v60-kasuya-46-sweet",
    "schemaVersion": 1,
    "title": "Tetsu Kasuya 4:6 - \u00c9nfasis Dulzor",
    "shortDescription": "Variante del m\u00e9todo 4:6.",
    "method": "v60",
    "sourceType": "normalized_adaptation",
    "sourceName": "4:6 Method",
    "verificationStatus": "normalized",
    "doseG": 20,
    "brewWaterG": 300,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 300,
    "ratio": 15.0,
    "temperatureC": 92,
    "grindCategory": "coarse",
    "grindDescription": "Molienda gruesa.",
    "filterType": "Papel c\u00f3nico V60",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 195,
    "targetTimeMaxSeconds": 225,
    "servings": 1,
    "difficulty": "intermediate",
    "sensoryProfile": [
      "dulce",
      "redondo",
      "acidez_suave"
    ],
    "recommendedRoastLevels": [
      "light",
      "medium_light"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "v60-kasuya-46-sweet-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "bloom",
        "title": "Vertido 1",
        "instruction": "Verter 50 g.",
        "targetTotalWaterG": 50,
        "endSeconds": 45
      },
      {
        "id": "v60-kasuya-46-sweet-step-2",
        "order": 2,
        "atSeconds": 45,
        "action": "pour",
        "title": "Vertido 2",
        "instruction": "Verter hasta 120 g.",
        "targetTotalWaterG": 120,
        "endSeconds": 90
      },
      {
        "id": "v60-kasuya-46-sweet-step-3",
        "order": 3,
        "atSeconds": 90,
        "action": "pour",
        "title": "Vertido 3",
        "instruction": "Verter hasta 180 g.",
        "targetTotalWaterG": 180,
        "endSeconds": 135
      },
      {
        "id": "v60-kasuya-46-sweet-step-4",
        "order": 4,
        "atSeconds": 135,
        "action": "pour",
        "title": "Vertido 4",
        "instruction": "Verter hasta 240 g.",
        "targetTotalWaterG": 240,
        "endSeconds": 180
      },
      {
        "id": "v60-kasuya-46-sweet-step-5",
        "order": 5,
        "atSeconds": 180,
        "action": "pour",
        "title": "Vertido 5",
        "instruction": "Verter hasta 300 g.",
        "targetTotalWaterG": 300,
        "endSeconds": 225
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true,
    "sourceAuthor": "Tetsu Kasuya"
  },
  {
    "id": "v60-kasuya-46-bright",
    "slug": "v60-kasuya-46-bright",
    "schemaVersion": 1,
    "title": "Tetsu Kasuya 4:6 - \u00c9nfasis Acidez",
    "shortDescription": "Variante del m\u00e9todo 4:6.",
    "method": "v60",
    "sourceType": "normalized_adaptation",
    "sourceName": "4:6 Method",
    "verificationStatus": "normalized",
    "doseG": 20,
    "brewWaterG": 300,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 300,
    "ratio": 15.0,
    "temperatureC": 92,
    "grindCategory": "coarse",
    "grindDescription": "Molienda gruesa.",
    "filterType": "Papel c\u00f3nico V60",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 195,
    "targetTimeMaxSeconds": 225,
    "servings": 1,
    "difficulty": "intermediate",
    "sensoryProfile": [
      "brillante",
      "floral",
      "acidez_definida"
    ],
    "recommendedRoastLevels": [
      "light",
      "medium_light"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "v60-kasuya-46-bright-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "bloom",
        "title": "Vertido 1",
        "instruction": "Verter 70 g.",
        "targetTotalWaterG": 70,
        "endSeconds": 45
      },
      {
        "id": "v60-kasuya-46-bright-step-2",
        "order": 2,
        "atSeconds": 45,
        "action": "pour",
        "title": "Vertido 2",
        "instruction": "Verter hasta 120 g.",
        "targetTotalWaterG": 120,
        "endSeconds": 90
      },
      {
        "id": "v60-kasuya-46-bright-step-3",
        "order": 3,
        "atSeconds": 90,
        "action": "pour",
        "title": "Vertido 3",
        "instruction": "Verter hasta 180 g.",
        "targetTotalWaterG": 180,
        "endSeconds": 135
      },
      {
        "id": "v60-kasuya-46-bright-step-4",
        "order": 4,
        "atSeconds": 135,
        "action": "pour",
        "title": "Vertido 4",
        "instruction": "Verter hasta 240 g.",
        "targetTotalWaterG": 240,
        "endSeconds": 180
      },
      {
        "id": "v60-kasuya-46-bright-step-5",
        "order": 5,
        "atSeconds": 180,
        "action": "pour",
        "title": "Vertido 5",
        "instruction": "Verter hasta 300 g.",
        "targetTotalWaterG": 300,
        "endSeconds": 225
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true,
    "sourceAuthor": "Tetsu Kasuya"
  },
  {
    "id": "v60-hoffmann-ultimate-500",
    "slug": "v60-hoffmann-ultimate-500",
    "schemaVersion": 1,
    "title": "Ultimate V60 - Lote de 500 g",
    "shortDescription": "T\u00e9cnica definitiva para V60 por James Hoffmann.",
    "method": "v60",
    "sourceType": "creator_method",
    "sourceName": "Ultimate V60 Technique",
    "verificationStatus": "normalized",
    "doseG": 30,
    "brewWaterG": 500,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 500,
    "ratio": 16.666666666666668,
    "temperatureC": 100,
    "grindCategory": "medium_fine",
    "grindDescription": "Media-fina.",
    "filterType": "Papel c\u00f3nico V60",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 180,
    "targetTimeMaxSeconds": 225,
    "servings": 2,
    "difficulty": "intermediate",
    "sensoryProfile": [
      "alta_extracci\u00f3n",
      "claridad",
      "dulzor"
    ],
    "recommendedRoastLevels": [
      "light",
      "medium_light"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "v60-hoffmann-ultimate-500-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "bloom",
        "title": "Bloom",
        "instruction": "Bloom con 60 g.",
        "targetTotalWaterG": 60,
        "endSeconds": 45
      },
      {
        "id": "v60-hoffmann-ultimate-500-step-2",
        "order": 2,
        "atSeconds": 45,
        "action": "pour",
        "title": "Fase 1",
        "instruction": "Verter hasta 300 g.",
        "targetTotalWaterG": 300,
        "endSeconds": 75
      },
      {
        "id": "v60-hoffmann-ultimate-500-step-3",
        "order": 3,
        "atSeconds": 75,
        "action": "pour",
        "title": "Fase 2",
        "instruction": "Continuar hasta 500 g.",
        "targetTotalWaterG": 500,
        "endSeconds": 105
      },
      {
        "id": "v60-hoffmann-ultimate-500-step-4",
        "order": 4,
        "atSeconds": 105,
        "action": "swirl",
        "title": "Agitaci\u00f3n",
        "instruction": "Giro suave del dripper.",
        "targetTotalWaterG": 500,
        "endSeconds": 115
      },
      {
        "id": "v60-hoffmann-ultimate-500-step-5",
        "order": 5,
        "atSeconds": 115,
        "action": "drawdown",
        "title": "Drenaje",
        "instruction": "Buscar cama plana.",
        "targetTotalWaterG": 500,
        "endSeconds": 225
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true,
    "sourceAuthor": "James Hoffmann"
  },
  {
    "id": "v60-hoffmann-ultimate-250",
    "slug": "v60-hoffmann-ultimate-250",
    "schemaVersion": 1,
    "title": "Ultimate V60 - 250 g",
    "shortDescription": "T\u00e9cnica escalada para una taza.",
    "method": "v60",
    "sourceType": "normalized_adaptation",
    "sourceName": "Ultimate V60 Technique",
    "verificationStatus": "normalized",
    "doseG": 15,
    "brewWaterG": 250,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 250,
    "ratio": 16.666666666666668,
    "temperatureC": 98,
    "grindCategory": "medium_fine",
    "grindDescription": "Media-fina.",
    "filterType": "Papel c\u00f3nico V60",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 150,
    "targetTimeMaxSeconds": 195,
    "servings": 1,
    "difficulty": "intermediate",
    "sensoryProfile": [
      "limpio",
      "dulce",
      "definido"
    ],
    "recommendedRoastLevels": [
      "light",
      "medium_light"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "v60-hoffmann-ultimate-250-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "bloom",
        "title": "Bloom",
        "instruction": "Bloom con 45 g.",
        "targetTotalWaterG": 45,
        "endSeconds": 45
      },
      {
        "id": "v60-hoffmann-ultimate-250-step-2",
        "order": 2,
        "atSeconds": 45,
        "action": "pour",
        "title": "Fase 1",
        "instruction": "Verter hasta 150 g.",
        "targetTotalWaterG": 150,
        "endSeconds": 75
      },
      {
        "id": "v60-hoffmann-ultimate-250-step-3",
        "order": 3,
        "atSeconds": 75,
        "action": "pour",
        "title": "Fase 2",
        "instruction": "Continuar hasta 250 g.",
        "targetTotalWaterG": 250,
        "endSeconds": 105
      },
      {
        "id": "v60-hoffmann-ultimate-250-step-4",
        "order": 4,
        "atSeconds": 105,
        "action": "swirl",
        "title": "Agitaci\u00f3n",
        "instruction": "Agitar suavemente.",
        "targetTotalWaterG": 250,
        "endSeconds": 115
      },
      {
        "id": "v60-hoffmann-ultimate-250-step-5",
        "order": 5,
        "atSeconds": 115,
        "action": "drawdown",
        "title": "Drenaje",
        "instruction": "Buscar cama plana.",
        "targetTotalWaterG": 250,
        "endSeconds": 195
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true,
    "sourceAuthor": "James Hoffmann"
  },
  {
    "id": "v60-rao-gagne-374",
    "slug": "v60-rao-gagne-374",
    "schemaVersion": 1,
    "title": "V60 de Alta Extracci\u00f3n",
    "shortDescription": "Orientada a caf\u00e9s claros.",
    "method": "v60",
    "sourceType": "creator_method",
    "sourceName": "Rao-inspired V60",
    "verificationStatus": "normalized",
    "doseG": 22,
    "brewWaterG": 374,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 374,
    "ratio": 17.0,
    "temperatureC": 100,
    "grindCategory": "medium_fine",
    "grindDescription": "Media-fina.",
    "filterType": "Papel c\u00f3nico V60",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 220,
    "targetTimeMaxSeconds": 255,
    "servings": 1,
    "difficulty": "advanced",
    "sensoryProfile": [
      "alta_extracci\u00f3n",
      "claridad",
      "intensidad"
    ],
    "recommendedRoastLevels": [
      "light"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "v60-rao-gagne-374-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "bloom",
        "title": "Bloom",
        "instruction": "Bloom con 77 g.",
        "targetTotalWaterG": 77,
        "endSeconds": 68
      },
      {
        "id": "v60-rao-gagne-374-step-2",
        "order": 2,
        "atSeconds": 68,
        "action": "pour",
        "title": "Fase 1",
        "instruction": "Completar hasta 200 g.",
        "targetTotalWaterG": 200,
        "endSeconds": 105
      },
      {
        "id": "v60-rao-gagne-374-step-3",
        "order": 3,
        "atSeconds": 105,
        "action": "pour",
        "title": "Fase 2",
        "instruction": "Completar hasta 374 g.",
        "targetTotalWaterG": 374,
        "endSeconds": 140
      },
      {
        "id": "v60-rao-gagne-374-step-4",
        "order": 4,
        "atSeconds": 140,
        "action": "swirl",
        "title": "Giro Rao",
        "instruction": "Giro suave.",
        "targetTotalWaterG": 374,
        "endSeconds": 150
      },
      {
        "id": "v60-rao-gagne-374-step-5",
        "order": 5,
        "atSeconds": 150,
        "action": "drawdown",
        "title": "Drenaje",
        "instruction": "Drenar hasta 4 minutos.",
        "targetTotalWaterG": 374,
        "endSeconds": 255
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true,
    "sourceAuthor": "Jonathan Gagn\u00e9 / Scott Rao"
  },
  {
    "id": "v60-counter-culture-500",
    "slug": "v60-counter-culture-500",
    "schemaVersion": 1,
    "title": "Counter Culture V60",
    "shortDescription": "M\u00e9todo simple.",
    "method": "v60",
    "sourceType": "roaster_guide",
    "sourceName": "Counter Culture Coffee",
    "verificationStatus": "normalized",
    "doseG": 30,
    "brewWaterG": 500,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 500,
    "ratio": 16.666666666666668,
    "temperatureC": 93,
    "grindCategory": "medium_fine",
    "grindDescription": "Media-fina.",
    "filterType": "Papel c\u00f3nico V60",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 210,
    "targetTimeMaxSeconds": 240,
    "servings": 2,
    "difficulty": "beginner",
    "sensoryProfile": [
      "balanceado",
      "limpio",
      "consistente"
    ],
    "recommendedRoastLevels": [
      "medium_light",
      "medium"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "v60-counter-culture-500-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "bloom",
        "title": "Bloom",
        "instruction": "Bloom con 60 g.",
        "targetTotalWaterG": 60,
        "endSeconds": 30
      },
      {
        "id": "v60-counter-culture-500-step-2",
        "order": 2,
        "atSeconds": 30,
        "action": "pour",
        "title": "Fase 1",
        "instruction": "Verter hasta 200 g.",
        "targetTotalWaterG": 200,
        "endSeconds": 60
      },
      {
        "id": "v60-counter-culture-500-step-3",
        "order": 3,
        "atSeconds": 60,
        "action": "pour",
        "title": "Fase 2",
        "instruction": "Verter hasta 300 g.",
        "targetTotalWaterG": 300,
        "endSeconds": 90
      },
      {
        "id": "v60-counter-culture-500-step-4",
        "order": 4,
        "atSeconds": 90,
        "action": "pour",
        "title": "Fase 3",
        "instruction": "Llegar a 500 g.",
        "targetTotalWaterG": 500,
        "endSeconds": 120
      },
      {
        "id": "v60-counter-culture-500-step-5",
        "order": 5,
        "atSeconds": 120,
        "action": "drawdown",
        "title": "Drenaje",
        "instruction": "Finalizar.",
        "targetTotalWaterG": 500,
        "endSeconds": 240
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true
  },
  {
    "id": "v60-five-pour-300",
    "slug": "v60-five-pour-300",
    "schemaVersion": 1,
    "title": "V60 de Cinco Vertidos",
    "shortDescription": "Estilo competencia.",
    "method": "v60",
    "sourceType": "normalized_adaptation",
    "sourceName": "Five-pour method",
    "verificationStatus": "normalized",
    "doseG": 20,
    "brewWaterG": 300,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 300,
    "ratio": 15.0,
    "temperatureC": 93,
    "grindCategory": "medium",
    "grindDescription": "Media.",
    "filterType": "Papel c\u00f3nico V60",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 165,
    "targetTimeMaxSeconds": 210,
    "servings": 1,
    "difficulty": "intermediate",
    "sensoryProfile": [
      "brillante",
      "complejo",
      "arom\u00e1tico"
    ],
    "recommendedRoastLevels": [
      "light",
      "medium_light"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "v60-five-pour-300-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "bloom",
        "title": "Bloom",
        "instruction": "Verter 60 g.",
        "targetTotalWaterG": 60,
        "endSeconds": 45
      },
      {
        "id": "v60-five-pour-300-step-2",
        "order": 2,
        "atSeconds": 45,
        "action": "pour",
        "title": "Vertido 2",
        "instruction": "Verter hasta 120 g.",
        "targetTotalWaterG": 120,
        "endSeconds": 75
      },
      {
        "id": "v60-five-pour-300-step-3",
        "order": 3,
        "atSeconds": 75,
        "action": "pour",
        "title": "Vertido 3",
        "instruction": "Verter hasta 180 g.",
        "targetTotalWaterG": 180,
        "endSeconds": 105
      },
      {
        "id": "v60-five-pour-300-step-4",
        "order": 4,
        "atSeconds": 105,
        "action": "pour",
        "title": "Vertido 4",
        "instruction": "Verter hasta 240 g.",
        "targetTotalWaterG": 240,
        "endSeconds": 135
      },
      {
        "id": "v60-five-pour-300-step-5",
        "order": 5,
        "atSeconds": 135,
        "action": "pour",
        "title": "Vertido 5",
        "instruction": "Verter hasta 300 g.",
        "targetTotalWaterG": 300,
        "endSeconds": 210
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true
  },
  {
    "id": "v60-flash-brew-500",
    "slug": "v60-flash-brew-500",
    "schemaVersion": 1,
    "title": "V60 Flash Brew",
    "shortDescription": "Refrescante.",
    "method": "v60",
    "sourceType": "normalized_adaptation",
    "sourceName": "Counter Culture Flash Brew",
    "verificationStatus": "normalized",
    "doseG": 30,
    "brewWaterG": 335,
    "bypassWaterG": 0,
    "iceG": 165,
    "totalWaterG": 500,
    "ratio": 16.666666666666668,
    "temperatureC": 93,
    "grindCategory": "medium_fine",
    "grindDescription": "Media-fina.",
    "filterType": "Papel c\u00f3nico V60",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 165,
    "targetTimeMaxSeconds": 210,
    "servings": 2,
    "difficulty": "intermediate",
    "sensoryProfile": [
      "fr\u00edo",
      "brillante"
    ],
    "recommendedRoastLevels": [
      "light",
      "medium_light"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "v60-flash-brew-500-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "bloom",
        "title": "Bloom",
        "instruction": "Bloom con 60 g.",
        "targetTotalWaterG": 60,
        "endSeconds": 40
      },
      {
        "id": "v60-flash-brew-500-step-2",
        "order": 2,
        "atSeconds": 40,
        "action": "pour",
        "title": "Vertido 2",
        "instruction": "Verter hasta 180 g.",
        "targetTotalWaterG": 180,
        "endSeconds": 80
      },
      {
        "id": "v60-flash-brew-500-step-3",
        "order": 3,
        "atSeconds": 80,
        "action": "pour",
        "title": "Vertido 3",
        "instruction": "Verter hasta 260 g.",
        "targetTotalWaterG": 260,
        "endSeconds": 120
      },
      {
        "id": "v60-flash-brew-500-step-4",
        "order": 4,
        "atSeconds": 120,
        "action": "pour",
        "title": "Vertido 4",
        "instruction": "Completar 335 g.",
        "targetTotalWaterG": 335,
        "endSeconds": 160
      },
      {
        "id": "v60-flash-brew-500-step-5",
        "order": 5,
        "atSeconds": 160,
        "action": "swirl",
        "title": "Enfriado",
        "instruction": "Agitar sobre hielo.",
        "targetTotalWaterG": 335,
        "endSeconds": 210
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true
  },
  {
    "id": "v60-mugen-single-pour-300",
    "slug": "v60-mugen-single-pour-300",
    "schemaVersion": 1,
    "title": "Hario Mugen - Vertido \u00danico",
    "shortDescription": "M\u00e9todo simple.",
    "method": "v60",
    "sourceType": "normalized_adaptation",
    "sourceName": "Hario Mugen",
    "verificationStatus": "normalized",
    "doseG": 20,
    "brewWaterG": 300,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 300,
    "ratio": 15.0,
    "temperatureC": 93,
    "grindCategory": "medium",
    "grindDescription": "Media.",
    "filterType": "Papel c\u00f3nico V60",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 120,
    "targetTimeMaxSeconds": 180,
    "servings": 1,
    "difficulty": "beginner",
    "sensoryProfile": [
      "dulce",
      "simple"
    ],
    "recommendedRoastLevels": [
      "medium",
      "medium_dark"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "v60-mugen-single-pour-300-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "pour",
        "title": "Vertido \u00fanico",
        "instruction": "Verter 300 g de una vez.",
        "targetTotalWaterG": 300,
        "endSeconds": 60
      },
      {
        "id": "v60-mugen-single-pour-300-step-2",
        "order": 2,
        "atSeconds": 60,
        "action": "drawdown",
        "title": "Drenaje",
        "instruction": "Esperar drenaje.",
        "targetTotalWaterG": 300,
        "endSeconds": 180
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true,
    "brewerVariant": "Hario V60 Mugen"
  },
  {
    "id": "chemex-official-500",
    "slug": "chemex-official-500",
    "schemaVersion": 1,
    "title": "Chemex Cl\u00e1sica - 500 g",
    "shortDescription": "Receta oficial.",
    "method": "chemex",
    "sourceType": "manufacturer_official",
    "sourceName": "Chemex Classic",
    "verificationStatus": "verified",
    "doseG": 30,
    "brewWaterG": 500,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 500,
    "ratio": 16.666666666666668,
    "temperatureC": 94,
    "grindCategory": "medium_coarse",
    "grindDescription": "Media gruesa.",
    "filterType": "Chemex Bonded",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 240,
    "targetTimeMaxSeconds": 300,
    "servings": 2,
    "difficulty": "beginner",
    "sensoryProfile": [
      "muy_limpio",
      "floral"
    ],
    "recommendedRoastLevels": [
      "light",
      "medium_light"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "chemex-official-500-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "bloom",
        "title": "Bloom",
        "instruction": "Bloom con 60 g.",
        "targetTotalWaterG": 60,
        "endSeconds": 40
      },
      {
        "id": "chemex-official-500-step-2",
        "order": 2,
        "atSeconds": 40,
        "action": "pour",
        "title": "Fase 1",
        "instruction": "Verter hasta 250 g.",
        "targetTotalWaterG": 250,
        "endSeconds": 120
      },
      {
        "id": "chemex-official-500-step-3",
        "order": 3,
        "atSeconds": 120,
        "action": "pour",
        "title": "Fase 2",
        "instruction": "Completar 500 g.",
        "targetTotalWaterG": 500,
        "endSeconds": 240
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true
  },
  {
    "id": "chemex-stumptown-700",
    "slug": "chemex-stumptown-700",
    "schemaVersion": 1,
    "title": "Chemex Stumptown",
    "shortDescription": "Receta grande.",
    "method": "chemex",
    "sourceType": "roaster_guide",
    "sourceName": "Stumptown",
    "verificationStatus": "normalized",
    "doseG": 42,
    "brewWaterG": 700,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 700,
    "ratio": 16.666666666666668,
    "temperatureC": 96,
    "grindCategory": "medium_coarse",
    "grindDescription": "Media gruesa.",
    "filterType": "Chemex Bonded",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 240,
    "targetTimeMaxSeconds": 300,
    "servings": 3,
    "difficulty": "intermediate",
    "sensoryProfile": [
      "floral",
      "balanceado"
    ],
    "recommendedRoastLevels": [
      "medium_light",
      "medium"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "chemex-stumptown-700-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "bloom",
        "title": "Bloom",
        "instruction": "Bloom con 150 g.",
        "targetTotalWaterG": 150,
        "endSeconds": 45
      },
      {
        "id": "chemex-stumptown-700-step-2",
        "order": 2,
        "atSeconds": 45,
        "action": "pour",
        "title": "Fase 1",
        "instruction": "Verter hasta 450 g.",
        "targetTotalWaterG": 450,
        "endSeconds": 105
      },
      {
        "id": "chemex-stumptown-700-step-3",
        "order": 3,
        "atSeconds": 105,
        "action": "pour",
        "title": "Fase 2",
        "instruction": "Completar 700 g.",
        "targetTotalWaterG": 700,
        "endSeconds": 240
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true
  },
  {
    "id": "chemex-blue-bottle-600",
    "slug": "chemex-blue-bottle-600",
    "schemaVersion": 1,
    "title": "Chemex Blue Bottle",
    "shortDescription": "600 g.",
    "method": "chemex",
    "sourceType": "roaster_guide",
    "sourceName": "Blue Bottle",
    "verificationStatus": "normalized",
    "doseG": 40,
    "brewWaterG": 600,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 600,
    "ratio": 15.0,
    "temperatureC": 96,
    "grindCategory": "medium_coarse",
    "grindDescription": "Media gruesa.",
    "filterType": "Chemex Bonded",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 270,
    "targetTimeMaxSeconds": 330,
    "servings": 2,
    "difficulty": "intermediate",
    "sensoryProfile": [
      "claridad",
      "arom\u00e1tico"
    ],
    "recommendedRoastLevels": [
      "medium_light",
      "medium"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "chemex-blue-bottle-600-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "bloom",
        "title": "Bloom",
        "instruction": "Bloom con 80 g.",
        "targetTotalWaterG": 80,
        "endSeconds": 45
      },
      {
        "id": "chemex-blue-bottle-600-step-2",
        "order": 2,
        "atSeconds": 45,
        "action": "pour",
        "title": "Fase 1",
        "instruction": "Verter hasta 300 g.",
        "targetTotalWaterG": 300,
        "endSeconds": 120
      },
      {
        "id": "chemex-blue-bottle-600-step-3",
        "order": 3,
        "atSeconds": 120,
        "action": "pour",
        "title": "Fase 2",
        "instruction": "Completar 600 g.",
        "targetTotalWaterG": 600,
        "endSeconds": 225
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true
  },
  {
    "id": "chemex-counter-culture-750",
    "slug": "chemex-counter-culture-750",
    "schemaVersion": 1,
    "title": "Counter Culture Chemex",
    "shortDescription": "750 g.",
    "method": "chemex",
    "sourceType": "roaster_guide",
    "sourceName": "Counter Culture",
    "verificationStatus": "normalized",
    "doseG": 45,
    "brewWaterG": 750,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 750,
    "ratio": 16.666666666666668,
    "temperatureC": 93,
    "grindCategory": "medium_coarse",
    "grindDescription": "Media gruesa.",
    "filterType": "Chemex Bonded",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 240,
    "targetTimeMaxSeconds": 300,
    "servings": 3,
    "difficulty": "beginner",
    "sensoryProfile": [
      "balanceado",
      "gran_volumen"
    ],
    "recommendedRoastLevels": [
      "medium"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "chemex-counter-culture-750-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "bloom",
        "title": "Bloom",
        "instruction": "Bloom con 100 g.",
        "targetTotalWaterG": 100,
        "endSeconds": 30
      },
      {
        "id": "chemex-counter-culture-750-step-2",
        "order": 2,
        "atSeconds": 30,
        "action": "pour",
        "title": "Fase 1",
        "instruction": "Verter hasta 200 g.",
        "targetTotalWaterG": 200,
        "endSeconds": 60
      },
      {
        "id": "chemex-counter-culture-750-step-3",
        "order": 3,
        "atSeconds": 60,
        "action": "pour",
        "title": "Fase 2",
        "instruction": "Verter hasta 300 g.",
        "targetTotalWaterG": 300,
        "endSeconds": 90
      },
      {
        "id": "chemex-counter-culture-750-step-4",
        "order": 4,
        "atSeconds": 90,
        "action": "pour",
        "title": "Fase 3",
        "instruction": "Completar 750 g.",
        "targetTotalWaterG": 750,
        "endSeconds": 240
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true
  },
  {
    "id": "chemex-peets-800",
    "slug": "chemex-peets-800",
    "schemaVersion": 1,
    "title": "Peet's Chemex",
    "shortDescription": "800 g.",
    "method": "chemex",
    "sourceType": "roaster_guide",
    "sourceName": "Peet's",
    "verificationStatus": "normalized",
    "doseG": 55,
    "brewWaterG": 800,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 800,
    "ratio": 14.545454545454545,
    "temperatureC": 93,
    "grindCategory": "medium_coarse",
    "grindDescription": "Media gruesa.",
    "filterType": "Chemex Bonded",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 270,
    "targetTimeMaxSeconds": 330,
    "servings": 3,
    "difficulty": "intermediate",
    "sensoryProfile": [
      "intenso",
      "cuerpo_medio"
    ],
    "recommendedRoastLevels": [
      "medium_dark",
      "dark"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "chemex-peets-800-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "bloom",
        "title": "Bloom",
        "instruction": "Bloom con 100 g.",
        "targetTotalWaterG": 100,
        "endSeconds": 30
      },
      {
        "id": "chemex-peets-800-step-2",
        "order": 2,
        "atSeconds": 30,
        "action": "pour",
        "title": "Vertidos",
        "instruction": "Completar 800 g.",
        "targetTotalWaterG": 800,
        "endSeconds": 180
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true
  },
  {
    "id": "chemex-starbucks-720",
    "slug": "chemex-starbucks-720",
    "schemaVersion": 1,
    "title": "Starbucks Chemex",
    "shortDescription": "720 g.",
    "method": "chemex",
    "sourceType": "roaster_guide",
    "sourceName": "Starbucks",
    "verificationStatus": "normalized",
    "doseG": 45,
    "brewWaterG": 720,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 720,
    "ratio": 16.0,
    "temperatureC": 93,
    "grindCategory": "medium",
    "grindDescription": "Media.",
    "filterType": "Chemex Bonded",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 240,
    "targetTimeMaxSeconds": 330,
    "servings": 3,
    "difficulty": "beginner",
    "sensoryProfile": [
      "redondo",
      "consistente"
    ],
    "recommendedRoastLevels": [
      "medium",
      "medium_dark"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "chemex-starbucks-720-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "bloom",
        "title": "Bloom",
        "instruction": "Saturar.",
        "targetTotalWaterG": 100,
        "endSeconds": 30
      },
      {
        "id": "chemex-starbucks-720-step-2",
        "order": 2,
        "atSeconds": 30,
        "action": "pour",
        "title": "Vertidos",
        "instruction": "Completar 720 g.",
        "targetTotalWaterG": 720,
        "endSeconds": 240
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true
  },
  {
    "id": "chemex-fellow-elixr-350",
    "slug": "chemex-fellow-elixr-350",
    "schemaVersion": 1,
    "title": "Chemex Fellow / Elixr",
    "shortDescription": "350 g.",
    "method": "chemex",
    "sourceType": "roaster_guide",
    "sourceName": "Fellow / Elixr",
    "verificationStatus": "normalized",
    "doseG": 22,
    "brewWaterG": 350,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 350,
    "ratio": 15.909090909090908,
    "temperatureC": 96,
    "grindCategory": "medium_coarse",
    "grindDescription": "Media gruesa.",
    "filterType": "Chemex Bonded",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 150,
    "targetTimeMaxSeconds": 180,
    "servings": 1,
    "difficulty": "intermediate",
    "sensoryProfile": [
      "floral",
      "delicado"
    ],
    "recommendedRoastLevels": [
      "light"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "chemex-fellow-elixr-350-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "bloom",
        "title": "Bloom",
        "instruction": "Bloom hasta 100 g.",
        "targetTotalWaterG": 100,
        "endSeconds": 30
      },
      {
        "id": "chemex-fellow-elixr-350-step-2",
        "order": 2,
        "atSeconds": 30,
        "action": "pour",
        "title": "Fase 1",
        "instruction": "Verter hasta 250 g.",
        "targetTotalWaterG": 250,
        "endSeconds": 90
      },
      {
        "id": "chemex-fellow-elixr-350-step-3",
        "order": 3,
        "atSeconds": 90,
        "action": "pour",
        "title": "Fase 2",
        "instruction": "Completar 350 g.",
        "targetTotalWaterG": 350,
        "endSeconds": 150
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true
  },
  {
    "id": "chemex-flash-brew-500",
    "slug": "chemex-flash-brew-500",
    "schemaVersion": 1,
    "title": "Chemex Flash Brew",
    "shortDescription": "500 g con hielo.",
    "method": "chemex",
    "sourceType": "normalized_adaptation",
    "sourceName": "Flash Brew",
    "verificationStatus": "normalized",
    "doseG": 30,
    "brewWaterG": 365,
    "bypassWaterG": 0,
    "iceG": 135,
    "totalWaterG": 500,
    "ratio": 16.666666666666668,
    "temperatureC": 93,
    "grindCategory": "medium",
    "grindDescription": "Media.",
    "filterType": "Chemex Bonded",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 210,
    "targetTimeMaxSeconds": 270,
    "servings": 2,
    "difficulty": "intermediate",
    "sensoryProfile": [
      "fr\u00edo",
      "limpio"
    ],
    "recommendedRoastLevels": [
      "light",
      "medium_light"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "chemex-flash-brew-500-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "bloom",
        "title": "Bloom",
        "instruction": "Bloom con 60 g.",
        "targetTotalWaterG": 60,
        "endSeconds": 30
      },
      {
        "id": "chemex-flash-brew-500-step-2",
        "order": 2,
        "atSeconds": 30,
        "action": "pour",
        "title": "Fase 1",
        "instruction": "Verter hasta 200 g.",
        "targetTotalWaterG": 200,
        "endSeconds": 90
      },
      {
        "id": "chemex-flash-brew-500-step-3",
        "order": 3,
        "atSeconds": 90,
        "action": "pour",
        "title": "Fase 2",
        "instruction": "Completar 365 g.",
        "targetTotalWaterG": 365,
        "endSeconds": 210
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true
  },
  {
    "id": "kalita-counter-culture-500",
    "slug": "kalita-counter-culture-500",
    "schemaVersion": 1,
    "title": "Counter Culture Kalita",
    "shortDescription": "500 g.",
    "method": "kalita_wave",
    "sourceType": "roaster_guide",
    "sourceName": "Counter Culture",
    "verificationStatus": "normalized",
    "doseG": 30,
    "brewWaterG": 500,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 500,
    "ratio": 16.666666666666668,
    "temperatureC": 93,
    "grindCategory": "medium",
    "grindDescription": "Media.",
    "filterType": "Kalita Wave",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 210,
    "targetTimeMaxSeconds": 240,
    "servings": 2,
    "difficulty": "beginner",
    "sensoryProfile": [
      "balanceado",
      "consistente"
    ],
    "recommendedRoastLevels": [
      "medium_light",
      "medium"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "kalita-counter-culture-500-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "bloom",
        "title": "Bloom",
        "instruction": "Bloom con 60 g.",
        "targetTotalWaterG": 60,
        "endSeconds": 30
      },
      {
        "id": "kalita-counter-culture-500-step-2",
        "order": 2,
        "atSeconds": 30,
        "action": "pour",
        "title": "Fase 1",
        "instruction": "Verter hasta 200 g.",
        "targetTotalWaterG": 200,
        "endSeconds": 60
      },
      {
        "id": "kalita-counter-culture-500-step-3",
        "order": 3,
        "atSeconds": 60,
        "action": "pour",
        "title": "Fase 2",
        "instruction": "Verter hasta 300 g.",
        "targetTotalWaterG": 300,
        "endSeconds": 90
      },
      {
        "id": "kalita-counter-culture-500-step-4",
        "order": 4,
        "atSeconds": 90,
        "action": "pour",
        "title": "Fase 3",
        "instruction": "Completar 500 g.",
        "targetTotalWaterG": 500,
        "endSeconds": 210
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true
  },
  {
    "id": "kalita-tinker-360",
    "slug": "kalita-tinker-360",
    "schemaVersion": 1,
    "title": "Tinker Kalita",
    "shortDescription": "360 g.",
    "method": "kalita_wave",
    "sourceType": "roaster_guide",
    "sourceName": "Tinker",
    "verificationStatus": "normalized",
    "doseG": 21,
    "brewWaterG": 360,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 360,
    "ratio": 17.142857142857142,
    "temperatureC": 96,
    "grindCategory": "medium",
    "grindDescription": "Media.",
    "filterType": "Kalita Wave",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 210,
    "targetTimeMaxSeconds": 240,
    "servings": 1,
    "difficulty": "beginner",
    "sensoryProfile": [
      "dulce",
      "balanceado"
    ],
    "recommendedRoastLevels": [
      "light",
      "medium_light"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "kalita-tinker-360-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "bloom",
        "title": "Bloom",
        "instruction": "Bloom con 50 g.",
        "targetTotalWaterG": 50,
        "endSeconds": 40
      },
      {
        "id": "kalita-tinker-360-step-2",
        "order": 2,
        "atSeconds": 40,
        "action": "pour",
        "title": "Fase 1",
        "instruction": "Verter hasta 150 g.",
        "targetTotalWaterG": 150,
        "endSeconds": 90
      },
      {
        "id": "kalita-tinker-360-step-3",
        "order": 3,
        "atSeconds": 90,
        "action": "pour",
        "title": "Fase 2",
        "instruction": "Verter hasta 250 g.",
        "targetTotalWaterG": 250,
        "endSeconds": 140
      },
      {
        "id": "kalita-tinker-360-step-4",
        "order": 4,
        "atSeconds": 140,
        "action": "pour",
        "title": "Fase 3",
        "instruction": "Completar 360 g.",
        "targetTotalWaterG": 360,
        "endSeconds": 210
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true
  },
  {
    "id": "kalita-april-two-pour-200",
    "slug": "kalita-april-two-pour-200",
    "schemaVersion": 1,
    "title": "April Flat-bottom",
    "shortDescription": "200 g.",
    "method": "kalita_wave",
    "sourceType": "normalized_adaptation",
    "sourceName": "April",
    "verificationStatus": "normalized",
    "doseG": 13,
    "brewWaterG": 200,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 200,
    "ratio": 15.384615384615385,
    "temperatureC": 92,
    "grindCategory": "medium",
    "grindDescription": "Media.",
    "filterType": "Kalita Wave",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 130,
    "targetTimeMaxSeconds": 170,
    "servings": 1,
    "difficulty": "intermediate",
    "sensoryProfile": [
      "dulce",
      "definido"
    ],
    "recommendedRoastLevels": [
      "light"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "kalita-april-two-pour-200-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "pour",
        "title": "Fase 1",
        "instruction": "Verter 100 g.",
        "targetTotalWaterG": 100,
        "endSeconds": 35
      },
      {
        "id": "kalita-april-two-pour-200-step-2",
        "order": 2,
        "atSeconds": 35,
        "action": "pour",
        "title": "Fase 2",
        "instruction": "Verter 100 g restantes.",
        "targetTotalWaterG": 200,
        "endSeconds": 130
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true
  },
  {
    "id": "kalita-155-250",
    "slug": "kalita-155-250",
    "schemaVersion": 1,
    "title": "Kalita 155 Una Taza",
    "shortDescription": "250 g.",
    "method": "kalita_wave",
    "sourceType": "normalized_adaptation",
    "sourceName": "Kalita 155",
    "verificationStatus": "normalized",
    "doseG": 15,
    "brewWaterG": 250,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 250,
    "ratio": 16.666666666666668,
    "temperatureC": 94,
    "grindCategory": "medium",
    "grindDescription": "Media.",
    "filterType": "Kalita 155",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 150,
    "targetTimeMaxSeconds": 195,
    "servings": 1,
    "difficulty": "beginner",
    "sensoryProfile": [
      "equilibrado",
      "dulce"
    ],
    "recommendedRoastLevels": [
      "medium_light",
      "medium"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "kalita-155-250-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "bloom",
        "title": "Bloom",
        "instruction": "Bloom con 40 g.",
        "targetTotalWaterG": 40,
        "endSeconds": 35
      },
      {
        "id": "kalita-155-250-step-2",
        "order": 2,
        "atSeconds": 35,
        "action": "pour",
        "title": "Fase 1",
        "instruction": "Verter hasta 100 g.",
        "targetTotalWaterG": 100,
        "endSeconds": 60
      },
      {
        "id": "kalita-155-250-step-3",
        "order": 3,
        "atSeconds": 60,
        "action": "pour",
        "title": "Fase 2",
        "instruction": "Llegar a 150 g.",
        "targetTotalWaterG": 150,
        "endSeconds": 90
      },
      {
        "id": "kalita-155-250-step-4",
        "order": 4,
        "atSeconds": 90,
        "action": "pour",
        "title": "Fase 3",
        "instruction": "Llegar a 200 g.",
        "targetTotalWaterG": 200,
        "endSeconds": 120
      },
      {
        "id": "kalita-155-250-step-5",
        "order": 5,
        "atSeconds": 120,
        "action": "pour",
        "title": "Fase 4",
        "instruction": "Completar 250 g.",
        "targetTotalWaterG": 250,
        "endSeconds": 150
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true
  },
  {
    "id": "kalita-185-four-pulse-320",
    "slug": "kalita-185-four-pulse-320",
    "schemaVersion": 1,
    "title": "Kalita 185 Pulsos",
    "shortDescription": "320 g.",
    "method": "kalita_wave",
    "sourceType": "normalized_adaptation",
    "sourceName": "Kalita 185",
    "verificationStatus": "normalized",
    "doseG": 20,
    "brewWaterG": 320,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 320,
    "ratio": 16.0,
    "temperatureC": 94,
    "grindCategory": "medium",
    "grindDescription": "Media.",
    "filterType": "Kalita 185",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 180,
    "targetTimeMaxSeconds": 225,
    "servings": 1,
    "difficulty": "intermediate",
    "sensoryProfile": [
      "cuerpo_medio",
      "dulce"
    ],
    "recommendedRoastLevels": [
      "medium_light",
      "medium"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "kalita-185-four-pulse-320-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "bloom",
        "title": "Bloom",
        "instruction": "Verter 60 g.",
        "targetTotalWaterG": 60,
        "endSeconds": 45
      },
      {
        "id": "kalita-185-four-pulse-320-step-2",
        "order": 2,
        "atSeconds": 45,
        "action": "pour",
        "title": "Fase 1",
        "instruction": "Verter hasta 140 g.",
        "targetTotalWaterG": 140,
        "endSeconds": 80
      },
      {
        "id": "kalita-185-four-pulse-320-step-3",
        "order": 3,
        "atSeconds": 80,
        "action": "pour",
        "title": "Fase 2",
        "instruction": "Verter hasta 220 g.",
        "targetTotalWaterG": 220,
        "endSeconds": 115
      },
      {
        "id": "kalita-185-four-pulse-320-step-4",
        "order": 4,
        "atSeconds": 115,
        "action": "pour",
        "title": "Fase 3",
        "instruction": "Completar 320 g.",
        "targetTotalWaterG": 320,
        "endSeconds": 180
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true
  },
  {
    "id": "kalita-rich-fruit-400",
    "slug": "kalita-rich-fruit-400",
    "schemaVersion": 1,
    "title": "Kalita Rica y Frutal",
    "shortDescription": "400 g.",
    "method": "kalita_wave",
    "sourceType": "normalized_adaptation",
    "sourceName": "Kalita",
    "verificationStatus": "normalized",
    "doseG": 25,
    "brewWaterG": 400,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 400,
    "ratio": 16.0,
    "temperatureC": 96,
    "grindCategory": "medium",
    "grindDescription": "Media.",
    "filterType": "Kalita Wave",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 195,
    "targetTimeMaxSeconds": 240,
    "servings": 2,
    "difficulty": "intermediate",
    "sensoryProfile": [
      "fruta_madura",
      "chocolate"
    ],
    "recommendedRoastLevels": [
      "medium"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "kalita-rich-fruit-400-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "bloom",
        "title": "Bloom",
        "instruction": "Bloom con 60 g.",
        "targetTotalWaterG": 60,
        "endSeconds": 40
      },
      {
        "id": "kalita-rich-fruit-400-step-2",
        "order": 2,
        "atSeconds": 40,
        "action": "pour",
        "title": "Fase 1",
        "instruction": "Verter hasta 160 g.",
        "targetTotalWaterG": 160,
        "endSeconds": 100
      },
      {
        "id": "kalita-rich-fruit-400-step-3",
        "order": 3,
        "atSeconds": 100,
        "action": "pour",
        "title": "Fase 2",
        "instruction": "Verter hasta 280 g.",
        "targetTotalWaterG": 280,
        "endSeconds": 150
      },
      {
        "id": "kalita-rich-fruit-400-step-4",
        "order": 4,
        "atSeconds": 150,
        "action": "pour",
        "title": "Fase 3",
        "instruction": "Completar 400 g.",
        "targetTotalWaterG": 400,
        "endSeconds": 195
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true
  },
  {
    "id": "kalita-flash-brew-500",
    "slug": "kalita-flash-brew-500",
    "schemaVersion": 1,
    "title": "Kalita Flash Brew",
    "shortDescription": "500 g.",
    "method": "kalita_wave",
    "sourceType": "normalized_adaptation",
    "sourceName": "Counter Culture",
    "verificationStatus": "normalized",
    "doseG": 30,
    "brewWaterG": 335,
    "bypassWaterG": 0,
    "iceG": 165,
    "totalWaterG": 500,
    "ratio": 16.666666666666668,
    "temperatureC": 93,
    "grindCategory": "medium_fine",
    "grindDescription": "Media fina.",
    "filterType": "Kalita Wave",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 180,
    "targetTimeMaxSeconds": 225,
    "servings": 2,
    "difficulty": "intermediate",
    "sensoryProfile": [
      "fr\u00edo",
      "jugoso"
    ],
    "recommendedRoastLevels": [
      "light",
      "medium_light"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "kalita-flash-brew-500-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "bloom",
        "title": "Bloom",
        "instruction": "Bloom con 60 g.",
        "targetTotalWaterG": 60,
        "endSeconds": 45
      },
      {
        "id": "kalita-flash-brew-500-step-2",
        "order": 2,
        "atSeconds": 45,
        "action": "pour",
        "title": "Fase 1",
        "instruction": "Verter hasta 160 g.",
        "targetTotalWaterG": 160,
        "endSeconds": 90
      },
      {
        "id": "kalita-flash-brew-500-step-3",
        "order": 3,
        "atSeconds": 90,
        "action": "pour",
        "title": "Fase 2",
        "instruction": "Verter hasta 250 g.",
        "targetTotalWaterG": 250,
        "endSeconds": 135
      },
      {
        "id": "kalita-flash-brew-500-step-4",
        "order": 4,
        "atSeconds": 135,
        "action": "pour",
        "title": "Fase 3",
        "instruction": "Completar 335 g.",
        "targetTotalWaterG": 335,
        "endSeconds": 180
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true
  },
  {
    "id": "kalita-medium-dark-360",
    "slug": "kalita-medium-dark-360",
    "schemaVersion": 1,
    "title": "Kalita Tueste Oscuro",
    "shortDescription": "360 g.",
    "method": "kalita_wave",
    "sourceType": "normalized_adaptation",
    "sourceName": "brew.it.again()",
    "verificationStatus": "normalized",
    "doseG": 24,
    "brewWaterG": 360,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 360,
    "ratio": 15.0,
    "temperatureC": 88,
    "grindCategory": "medium_coarse",
    "grindDescription": "Media gruesa.",
    "filterType": "Kalita Wave",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 165,
    "targetTimeMaxSeconds": 210,
    "servings": 1,
    "difficulty": "beginner",
    "sensoryProfile": [
      "chocolate",
      "caramelo"
    ],
    "recommendedRoastLevels": [
      "medium",
      "medium_dark",
      "dark"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "kalita-medium-dark-360-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "bloom",
        "title": "Bloom",
        "instruction": "Bloom con 50 g.",
        "targetTotalWaterG": 50,
        "endSeconds": 30
      },
      {
        "id": "kalita-medium-dark-360-step-2",
        "order": 2,
        "atSeconds": 30,
        "action": "pour",
        "title": "Fase 1",
        "instruction": "Verter hasta 160 g.",
        "targetTotalWaterG": 160,
        "endSeconds": 90
      },
      {
        "id": "kalita-medium-dark-360-step-3",
        "order": 3,
        "atSeconds": 90,
        "action": "pour",
        "title": "Fase 2",
        "instruction": "Verter hasta 260 g.",
        "targetTotalWaterG": 260,
        "endSeconds": 130
      },
      {
        "id": "kalita-medium-dark-360-step-4",
        "order": 4,
        "atSeconds": 130,
        "action": "pour",
        "title": "Fase 3",
        "instruction": "Completar 360 g.",
        "targetTotalWaterG": 360,
        "endSeconds": 165
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true
  },
  {
    "id": "aeropress-stumptown-220",
    "slug": "aeropress-stumptown-220",
    "schemaVersion": 1,
    "title": "Stumptown AeroPress",
    "shortDescription": "220 g.",
    "method": "aeropress",
    "sourceType": "roaster_guide",
    "sourceName": "Stumptown",
    "verificationStatus": "normalized",
    "doseG": 17,
    "brewWaterG": 220,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 220,
    "ratio": 12.941176470588236,
    "temperatureC": 96,
    "grindCategory": "fine",
    "grindDescription": "Fina.",
    "filterType": "AeroPress",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 105,
    "targetTimeMaxSeconds": 120,
    "servings": 1,
    "difficulty": "beginner",
    "sensoryProfile": [
      "dulce",
      "cuerpo_alto"
    ],
    "recommendedRoastLevels": [
      "medium_light",
      "medium"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "aeropress-stumptown-220-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "pour",
        "title": "Verter",
        "instruction": "Verter 220 g.",
        "targetTotalWaterG": 220,
        "endSeconds": 10
      },
      {
        "id": "aeropress-stumptown-220-step-2",
        "order": 2,
        "atSeconds": 10,
        "action": "stir",
        "title": "Remover",
        "instruction": "Saturar.",
        "targetTotalWaterG": 220,
        "endSeconds": 75
      },
      {
        "id": "aeropress-stumptown-220-step-3",
        "order": 3,
        "atSeconds": 75,
        "action": "stir",
        "title": "Remover 2",
        "instruction": "Retirar y remover.",
        "targetTotalWaterG": 220,
        "endSeconds": 90
      },
      {
        "id": "aeropress-stumptown-220-step-4",
        "order": 4,
        "atSeconds": 90,
        "action": "press",
        "title": "Presionar",
        "instruction": "Presionar lento.",
        "targetTotalWaterG": 220,
        "endSeconds": 120
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true,
    "brewerOrientation": "upright"
  },
  {
    "id": "aeropress-wac-2021-tuomas",
    "slug": "aeropress-wac-2021-tuomas",
    "schemaVersion": 1,
    "title": "Tuomas Merikanto WAC 2021",
    "shortDescription": "200 g.",
    "method": "aeropress",
    "sourceType": "championship",
    "sourceName": "WAC",
    "verificationStatus": "normalized",
    "doseG": 18,
    "brewWaterG": 200,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 200,
    "ratio": 11.11111111111111,
    "temperatureC": 80,
    "grindCategory": "medium_coarse",
    "grindDescription": "Media gruesa.",
    "filterType": "AeroPress (x2)",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 120,
    "targetTimeMaxSeconds": 150,
    "servings": 1,
    "difficulty": "advanced",
    "sensoryProfile": [
      "dulce",
      "suave"
    ],
    "recommendedRoastLevels": [
      "light"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "aeropress-wac-2021-tuomas-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "pour",
        "title": "Verter",
        "instruction": "Agregar 50 g.",
        "targetTotalWaterG": 50,
        "endSeconds": 10
      },
      {
        "id": "aeropress-wac-2021-tuomas-step-2",
        "order": 2,
        "atSeconds": 10,
        "action": "stir",
        "title": "Remover",
        "instruction": "Remover suavemente.",
        "targetTotalWaterG": 50,
        "endSeconds": 15
      },
      {
        "id": "aeropress-wac-2021-tuomas-step-3",
        "order": 3,
        "atSeconds": 15,
        "action": "pour",
        "title": "Completar",
        "instruction": "Completar 200 g.",
        "targetTotalWaterG": 200,
        "endSeconds": 30
      },
      {
        "id": "aeropress-wac-2021-tuomas-step-4",
        "order": 4,
        "atSeconds": 50,
        "action": "stir",
        "title": "Remover",
        "instruction": "Remover tres veces.",
        "targetTotalWaterG": 200,
        "endSeconds": 60
      },
      {
        "id": "aeropress-wac-2021-tuomas-step-5",
        "order": 5,
        "atSeconds": 60,
        "action": "attach_cap",
        "title": "Tapa",
        "instruction": "Colocar tapa.",
        "targetTotalWaterG": 200,
        "endSeconds": 100
      },
      {
        "id": "aeropress-wac-2021-tuomas-step-6",
        "order": 6,
        "atSeconds": 100,
        "action": "flip",
        "title": "Invertir",
        "instruction": "Invertir.",
        "targetTotalWaterG": 200,
        "endSeconds": 105
      },
      {
        "id": "aeropress-wac-2021-tuomas-step-7",
        "order": 7,
        "atSeconds": 105,
        "action": "press",
        "title": "Presionar",
        "instruction": "Presionar.",
        "targetTotalWaterG": 200,
        "endSeconds": 120
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true,
    "sourceAuthor": "Tuomas Merikanto",
    "sourceYear": 2021,
    "brewerOrientation": "inverted"
  },
  {
    "id": "aeropress-wac-2021-maru",
    "slug": "aeropress-wac-2021-maru",
    "schemaVersion": 1,
    "title": "Maru Mallee WAC 2021",
    "shortDescription": "186 g.",
    "method": "aeropress",
    "sourceType": "championship",
    "sourceName": "WAC",
    "verificationStatus": "normalized",
    "doseG": 18,
    "brewWaterG": 150,
    "bypassWaterG": 0,
    "iceG": 36,
    "totalWaterG": 186,
    "ratio": 10.333333333333334,
    "temperatureC": 93,
    "grindCategory": "medium_coarse",
    "grindDescription": "Media gruesa.",
    "filterType": "AeroPress",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 135,
    "targetTimeMaxSeconds": 195,
    "servings": 1,
    "difficulty": "advanced",
    "sensoryProfile": [
      "intenso",
      "balanceado"
    ],
    "recommendedRoastLevels": [
      "light"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "aeropress-wac-2021-maru-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "pour",
        "title": "Verter",
        "instruction": "Verter 150 g.",
        "targetTotalWaterG": 150,
        "endSeconds": 12
      },
      {
        "id": "aeropress-wac-2021-maru-step-2",
        "order": 2,
        "atSeconds": 12,
        "action": "stir",
        "title": "Remover",
        "instruction": "Remover firmemente 20 veces.",
        "targetTotalWaterG": 150,
        "endSeconds": 30
      },
      {
        "id": "aeropress-wac-2021-maru-step-3",
        "order": 3,
        "atSeconds": 110,
        "action": "flip",
        "title": "Invertir",
        "instruction": "Invertir y girar.",
        "targetTotalWaterG": 150,
        "endSeconds": 115
      },
      {
        "id": "aeropress-wac-2021-maru-step-4",
        "order": 4,
        "atSeconds": 115,
        "action": "press",
        "title": "Presionar",
        "instruction": "Presionar.",
        "targetTotalWaterG": 150,
        "endSeconds": 135
      },
      {
        "id": "aeropress-wac-2021-maru-step-5",
        "order": 5,
        "atSeconds": 135,
        "action": "add_bypass",
        "title": "Bypass",
        "instruction": "A\u00f1adir 36 g agua ambiente.",
        "targetTotalWaterG": 186,
        "endSeconds": 195
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true,
    "sourceAuthor": "Maru Mallee",
    "sourceYear": 2021,
    "brewerOrientation": "inverted"
  },
  {
    "id": "aeropress-wac-2021-brandon",
    "slug": "aeropress-wac-2021-brandon",
    "schemaVersion": 1,
    "title": "Brandon Smith WAC 2021",
    "shortDescription": "220 g.",
    "method": "aeropress",
    "sourceType": "championship",
    "sourceName": "WAC",
    "verificationStatus": "normalized",
    "doseG": 18,
    "brewWaterG": 140,
    "bypassWaterG": 80,
    "iceG": 0,
    "totalWaterG": 220,
    "ratio": 12.222222222222221,
    "temperatureC": 88,
    "grindCategory": "medium",
    "grindDescription": "Media.",
    "filterType": "AeroPress",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 120,
    "targetTimeMaxSeconds": 210,
    "servings": 1,
    "difficulty": "advanced",
    "sensoryProfile": [
      "dulce",
      "concentrado"
    ],
    "recommendedRoastLevels": [
      "light"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "aeropress-wac-2021-brandon-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "pour",
        "title": "Verter",
        "instruction": "Verter 140 g.",
        "targetTotalWaterG": 140,
        "endSeconds": 10
      },
      {
        "id": "aeropress-wac-2021-brandon-step-2",
        "order": 2,
        "atSeconds": 10,
        "action": "stir",
        "title": "Remover",
        "instruction": "Remover 5 veces.",
        "targetTotalWaterG": 140,
        "endSeconds": 20
      },
      {
        "id": "aeropress-wac-2021-brandon-step-3",
        "order": 3,
        "atSeconds": 85,
        "action": "flip",
        "title": "Invertir",
        "instruction": "Invertir.",
        "targetTotalWaterG": 140,
        "endSeconds": 90
      },
      {
        "id": "aeropress-wac-2021-brandon-step-4",
        "order": 4,
        "atSeconds": 90,
        "action": "press",
        "title": "Presionar",
        "instruction": "Presionar.",
        "targetTotalWaterG": 140,
        "endSeconds": 120
      },
      {
        "id": "aeropress-wac-2021-brandon-step-5",
        "order": 5,
        "atSeconds": 120,
        "action": "add_bypass",
        "title": "Bypass",
        "instruction": "A\u00f1adir 80 g de bypass.",
        "targetTotalWaterG": 220,
        "endSeconds": 210
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true,
    "sourceAuthor": "Brandon Smith",
    "sourceYear": 2021,
    "brewerOrientation": "inverted"
  },
  {
    "id": "aeropress-wac-2019-wendelien",
    "slug": "aeropress-wac-2019-wendelien",
    "schemaVersion": 1,
    "title": "Wendelien van Bunnik WAC 2019",
    "shortDescription": "220 g.",
    "method": "aeropress",
    "sourceType": "championship",
    "sourceName": "WAC",
    "verificationStatus": "normalized",
    "doseG": 30,
    "brewWaterG": 100,
    "bypassWaterG": 120,
    "iceG": 0,
    "totalWaterG": 220,
    "ratio": 7.333333333333333,
    "temperatureC": 92,
    "grindCategory": "coarse",
    "grindDescription": "Gruesa.",
    "filterType": "Aesir paper",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 60,
    "targetTimeMaxSeconds": 120,
    "servings": 1,
    "difficulty": "advanced",
    "sensoryProfile": [
      "concentrado",
      "dulce"
    ],
    "recommendedRoastLevels": [
      "light"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "aeropress-wac-2019-wendelien-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "pour",
        "title": "Verter",
        "instruction": "Verter 100 g.",
        "targetTotalWaterG": 100,
        "endSeconds": 10
      },
      {
        "id": "aeropress-wac-2019-wendelien-step-2",
        "order": 2,
        "atSeconds": 10,
        "action": "stir",
        "title": "Remover",
        "instruction": "Remover firmemente 20 veces.",
        "targetTotalWaterG": 100,
        "endSeconds": 20
      },
      {
        "id": "aeropress-wac-2019-wendelien-step-3",
        "order": 3,
        "atSeconds": 40,
        "action": "flip",
        "title": "Invertir",
        "instruction": "Invertir y presionar.",
        "targetTotalWaterG": 100,
        "endSeconds": 60
      },
      {
        "id": "aeropress-wac-2019-wendelien-step-4",
        "order": 4,
        "atSeconds": 60,
        "action": "add_bypass",
        "title": "Bypass",
        "instruction": "A\u00f1adir 120 g de bypass.",
        "targetTotalWaterG": 220,
        "endSeconds": 120
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true,
    "sourceAuthor": "Wendelien van Bunnik",
    "sourceYear": 2019,
    "brewerOrientation": "inverted"
  },
  {
    "id": "aeropress-wac-2018-carolina",
    "slug": "aeropress-wac-2018-carolina",
    "schemaVersion": 1,
    "title": "Carolina Ibarra Garay WAC 2018",
    "shortDescription": "200 g.",
    "method": "aeropress",
    "sourceType": "championship",
    "sourceName": "WAC",
    "verificationStatus": "normalized",
    "doseG": 34.9,
    "brewWaterG": 100,
    "bypassWaterG": 60,
    "iceG": 40,
    "totalWaterG": 200,
    "ratio": 5.730659025787966,
    "temperatureC": 85,
    "grindCategory": "coarse",
    "grindDescription": "Gruesa.",
    "filterType": "AeroPress",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 90,
    "targetTimeMaxSeconds": 120,
    "servings": 1,
    "difficulty": "advanced",
    "sensoryProfile": [
      "concentrado",
      "suave"
    ],
    "recommendedRoastLevels": [
      "light"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "aeropress-wac-2018-carolina-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "pour",
        "title": "Verter",
        "instruction": "Verter 100 g.",
        "targetTotalWaterG": 100,
        "endSeconds": 30
      },
      {
        "id": "aeropress-wac-2018-carolina-step-2",
        "order": 2,
        "atSeconds": 30,
        "action": "stir",
        "title": "Remover",
        "instruction": "Remover vigorosamente.",
        "targetTotalWaterG": 100,
        "endSeconds": 60
      },
      {
        "id": "aeropress-wac-2018-carolina-step-3",
        "order": 3,
        "atSeconds": 60,
        "action": "flip",
        "title": "Invertir",
        "instruction": "Invertir y presionar.",
        "targetTotalWaterG": 100,
        "endSeconds": 90
      },
      {
        "id": "aeropress-wac-2018-carolina-step-4",
        "order": 4,
        "atSeconds": 90,
        "action": "add_bypass",
        "title": "Bypass",
        "instruction": "A\u00f1adir 60 g a 85C y 40 g ambiente.",
        "targetTotalWaterG": 200,
        "endSeconds": 120
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true,
    "sourceAuthor": "Carolina Ibarra Garay",
    "sourceYear": 2018,
    "brewerOrientation": "inverted"
  },
  {
    "id": "aeropress-wac-2018-xiaobo",
    "slug": "aeropress-wac-2018-xiaobo",
    "schemaVersion": 1,
    "title": "Xiaobo Zhang WAC 2018",
    "shortDescription": "220 g.",
    "method": "aeropress",
    "sourceType": "championship",
    "sourceName": "WAC",
    "verificationStatus": "normalized",
    "doseG": 31,
    "brewWaterG": 170,
    "bypassWaterG": 50,
    "iceG": 0,
    "totalWaterG": 220,
    "ratio": 7.096774193548387,
    "temperatureC": 80,
    "grindCategory": "very_coarse",
    "grindDescription": "Muy gruesa.",
    "filterType": "Kalita 95 mm",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 75,
    "targetTimeMaxSeconds": 120,
    "servings": 1,
    "difficulty": "advanced",
    "sensoryProfile": [
      "complejo",
      "concentrado"
    ],
    "recommendedRoastLevels": [
      "light"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "aeropress-wac-2018-xiaobo-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "pour",
        "title": "Verter",
        "instruction": "Verter 100 g.",
        "targetTotalWaterG": 100,
        "endSeconds": 15
      },
      {
        "id": "aeropress-wac-2018-xiaobo-step-2",
        "order": 2,
        "atSeconds": 15,
        "action": "stir",
        "title": "Remover",
        "instruction": "Remover.",
        "targetTotalWaterG": 100,
        "endSeconds": 30
      },
      {
        "id": "aeropress-wac-2018-xiaobo-step-3",
        "order": 3,
        "atSeconds": 30,
        "action": "pour",
        "title": "Verter",
        "instruction": "A\u00f1adir 70 g y 1 g fino.",
        "targetTotalWaterG": 170,
        "endSeconds": 45
      },
      {
        "id": "aeropress-wac-2018-xiaobo-step-4",
        "order": 4,
        "atSeconds": 45,
        "action": "press",
        "title": "Presionar",
        "instruction": "Presionar.",
        "targetTotalWaterG": 170,
        "endSeconds": 90
      },
      {
        "id": "aeropress-wac-2018-xiaobo-step-5",
        "order": 5,
        "atSeconds": 90,
        "action": "add_bypass",
        "title": "Bypass",
        "instruction": "A\u00f1adir 50 g bypass.",
        "targetTotalWaterG": 220,
        "endSeconds": 120
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true,
    "sourceAuthor": "Xiaobo Zhang",
    "sourceYear": 2018,
    "brewerOrientation": "inverted"
  },
  {
    "id": "aeropress-wac-2018-evgeni",
    "slug": "aeropress-wac-2018-evgeni",
    "schemaVersion": 1,
    "title": "Evgeni Pinchukov WAC 2018",
    "shortDescription": "230 g.",
    "method": "aeropress",
    "sourceType": "championship",
    "sourceName": "WAC",
    "verificationStatus": "normalized",
    "doseG": 15,
    "brewWaterG": 230,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 230,
    "ratio": 15.333333333333334,
    "temperatureC": 80,
    "grindCategory": "coarse",
    "grindDescription": "Gruesa.",
    "filterType": "AeroPress (x2)",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 90,
    "targetTimeMaxSeconds": 135,
    "servings": 1,
    "difficulty": "intermediate",
    "sensoryProfile": [
      "ligero",
      "limpio"
    ],
    "recommendedRoastLevels": [
      "light"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "aeropress-wac-2018-evgeni-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "bloom",
        "title": "Bloom",
        "instruction": "A\u00f1adir 50 g y remover.",
        "targetTotalWaterG": 50,
        "endSeconds": 30
      },
      {
        "id": "aeropress-wac-2018-evgeni-step-2",
        "order": 2,
        "atSeconds": 30,
        "action": "pour",
        "title": "Verter",
        "instruction": "A\u00f1adir 180 g.",
        "targetTotalWaterG": 230,
        "endSeconds": 65
      },
      {
        "id": "aeropress-wac-2018-evgeni-step-3",
        "order": 3,
        "atSeconds": 65,
        "action": "stir",
        "title": "Remover",
        "instruction": "Remover.",
        "targetTotalWaterG": 230,
        "endSeconds": 80
      },
      {
        "id": "aeropress-wac-2018-evgeni-step-4",
        "order": 4,
        "atSeconds": 80,
        "action": "press",
        "title": "Presionar",
        "instruction": "Presionar sin comprimir todo.",
        "targetTotalWaterG": 230,
        "endSeconds": 135
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true,
    "sourceAuthor": "Evgeni Pinchukov",
    "sourceYear": 2018,
    "brewerOrientation": "upright"
  },
  {
    "id": "aeropress-wac-2017-paulina",
    "slug": "aeropress-wac-2017-paulina",
    "schemaVersion": 1,
    "title": "Paulina Miczka WAC 2017",
    "shortDescription": "330 g.",
    "method": "aeropress",
    "sourceType": "championship",
    "sourceName": "WAC",
    "verificationStatus": "normalized",
    "doseG": 35,
    "brewWaterG": 150,
    "bypassWaterG": 180,
    "iceG": 0,
    "totalWaterG": 330,
    "ratio": 9.428571428571429,
    "temperatureC": 84,
    "grindCategory": "coarse",
    "grindDescription": "Gruesa.",
    "filterType": "AeroPress",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 95,
    "targetTimeMaxSeconds": 135,
    "servings": 2,
    "difficulty": "advanced",
    "sensoryProfile": [
      "concentrado",
      "arom\u00e1tico"
    ],
    "recommendedRoastLevels": [
      "light"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "aeropress-wac-2017-paulina-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "pour",
        "title": "Verter",
        "instruction": "A\u00f1adir 150 g.",
        "targetTotalWaterG": 150,
        "endSeconds": 15
      },
      {
        "id": "aeropress-wac-2017-paulina-step-2",
        "order": 2,
        "atSeconds": 15,
        "action": "stir",
        "title": "Remover",
        "instruction": "Remover.",
        "targetTotalWaterG": 150,
        "endSeconds": 35
      },
      {
        "id": "aeropress-wac-2017-paulina-step-3",
        "order": 3,
        "atSeconds": 65,
        "action": "flip",
        "title": "Invertir",
        "instruction": "Invertir y presionar.",
        "targetTotalWaterG": 150,
        "endSeconds": 95
      },
      {
        "id": "aeropress-wac-2017-paulina-step-4",
        "order": 4,
        "atSeconds": 95,
        "action": "add_bypass",
        "title": "Bypass",
        "instruction": "A\u00f1adir bypass.",
        "targetTotalWaterG": 330,
        "endSeconds": 135
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true,
    "sourceAuthor": "Paulina Miczka",
    "sourceYear": 2017,
    "brewerOrientation": "inverted"
  },
  {
    "id": "aeropress-wac-2017-yusuke",
    "slug": "aeropress-wac-2017-yusuke",
    "schemaVersion": 1,
    "title": "Yusuke Narisawa WAC 2017",
    "shortDescription": "245 g.",
    "method": "aeropress",
    "sourceType": "championship",
    "sourceName": "WAC",
    "verificationStatus": "normalized",
    "doseG": 29.5,
    "brewWaterG": 170,
    "bypassWaterG": 75,
    "iceG": 0,
    "totalWaterG": 245,
    "ratio": 8.305084745762711,
    "temperatureC": 85,
    "grindCategory": "coarse",
    "grindDescription": "Gruesa.",
    "filterType": "AeroPress (x2)",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 110,
    "targetTimeMaxSeconds": 135,
    "servings": 1,
    "difficulty": "advanced",
    "sensoryProfile": [
      "intenso",
      "complejo"
    ],
    "recommendedRoastLevels": [
      "light"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "aeropress-wac-2017-yusuke-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "pour",
        "title": "Verter",
        "instruction": "A\u00f1adir 70 g y remover 20x.",
        "targetTotalWaterG": 70,
        "endSeconds": 20
      },
      {
        "id": "aeropress-wac-2017-yusuke-step-2",
        "order": 2,
        "atSeconds": 20,
        "action": "pour",
        "title": "Verter",
        "instruction": "A\u00f1adir 100 g.",
        "targetTotalWaterG": 170,
        "endSeconds": 40
      },
      {
        "id": "aeropress-wac-2017-yusuke-step-3",
        "order": 3,
        "atSeconds": 40,
        "action": "flip",
        "title": "Invertir",
        "instruction": "Invertir y presionar.",
        "targetTotalWaterG": 170,
        "endSeconds": 110
      },
      {
        "id": "aeropress-wac-2017-yusuke-step-4",
        "order": 4,
        "atSeconds": 110,
        "action": "add_bypass",
        "title": "Bypass",
        "instruction": "A\u00f1adir bypass.",
        "targetTotalWaterG": 245,
        "endSeconds": 135
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true,
    "sourceAuthor": "Yusuke Narisawa",
    "sourceYear": 2017,
    "brewerOrientation": "inverted"
  },
  {
    "id": "aeropress-wac-2016-filip",
    "slug": "aeropress-wac-2016-filip",
    "schemaVersion": 1,
    "title": "Filip Kucharczyk WAC 2016",
    "shortDescription": "270 g.",
    "method": "aeropress",
    "sourceType": "championship",
    "sourceName": "WAC",
    "verificationStatus": "normalized",
    "doseG": 35,
    "brewWaterG": 150,
    "bypassWaterG": 120,
    "iceG": 0,
    "totalWaterG": 270,
    "ratio": 7.714285714285714,
    "temperatureC": 81,
    "grindCategory": "very_coarse",
    "grindDescription": "Muy gruesa.",
    "filterType": "AeroPress",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 90,
    "targetTimeMaxSeconds": 120,
    "servings": 1,
    "difficulty": "advanced",
    "sensoryProfile": [
      "concentrado",
      "dulce"
    ],
    "recommendedRoastLevels": [
      "light"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "aeropress-wac-2016-filip-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "pour",
        "title": "Verter",
        "instruction": "Verter 150 g.",
        "targetTotalWaterG": 150,
        "endSeconds": 15
      },
      {
        "id": "aeropress-wac-2016-filip-step-2",
        "order": 2,
        "atSeconds": 15,
        "action": "stir",
        "title": "Remover",
        "instruction": "Remover.",
        "targetTotalWaterG": 150,
        "endSeconds": 30
      },
      {
        "id": "aeropress-wac-2016-filip-step-3",
        "order": 3,
        "atSeconds": 60,
        "action": "flip",
        "title": "Invertir",
        "instruction": "Invertir y presionar.",
        "targetTotalWaterG": 150,
        "endSeconds": 90
      },
      {
        "id": "aeropress-wac-2016-filip-step-4",
        "order": 4,
        "atSeconds": 90,
        "action": "add_bypass",
        "title": "Bypass",
        "instruction": "A\u00f1adir bypass.",
        "targetTotalWaterG": 270,
        "endSeconds": 120
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true,
    "sourceAuthor": "Filip Kucharczyk",
    "sourceYear": 2016,
    "brewerOrientation": "inverted"
  },
  {
    "id": "aeropress-wac-2014-shuichi",
    "slug": "aeropress-wac-2014-shuichi",
    "schemaVersion": 1,
    "title": "Shuichi Sasaki WAC 2014",
    "shortDescription": "250 g.",
    "method": "aeropress",
    "sourceType": "championship",
    "sourceName": "WAC",
    "verificationStatus": "normalized",
    "doseG": 16.5,
    "brewWaterG": 250,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 250,
    "ratio": 15.151515151515152,
    "temperatureC": 78,
    "grindCategory": "coarse",
    "grindDescription": "Gruesa.",
    "filterType": "AeroPress",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 100,
    "targetTimeMaxSeconds": 135,
    "servings": 1,
    "difficulty": "advanced",
    "sensoryProfile": [
      "suave",
      "delicado"
    ],
    "recommendedRoastLevels": [
      "light"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "aeropress-wac-2014-shuichi-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "bloom",
        "title": "Bloom",
        "instruction": "A\u00f1adir 40 g.",
        "targetTotalWaterG": 40,
        "endSeconds": 25
      },
      {
        "id": "aeropress-wac-2014-shuichi-step-2",
        "order": 2,
        "atSeconds": 25,
        "action": "stir",
        "title": "Remover",
        "instruction": "Remover.",
        "targetTotalWaterG": 40,
        "endSeconds": 30
      },
      {
        "id": "aeropress-wac-2014-shuichi-step-3",
        "order": 3,
        "atSeconds": 30,
        "action": "pour",
        "title": "Verter",
        "instruction": "A\u00f1adir 210 g.",
        "targetTotalWaterG": 250,
        "endSeconds": 50
      },
      {
        "id": "aeropress-wac-2014-shuichi-step-4",
        "order": 4,
        "atSeconds": 50,
        "action": "stir",
        "title": "Remover",
        "instruction": "Remover.",
        "targetTotalWaterG": 250,
        "endSeconds": 55
      },
      {
        "id": "aeropress-wac-2014-shuichi-step-5",
        "order": 5,
        "atSeconds": 55,
        "action": "press",
        "title": "Presionar",
        "instruction": "Presionar lento.",
        "targetTotalWaterG": 250,
        "endSeconds": 135
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true,
    "sourceAuthor": "Shuichi Sasaki",
    "sourceYear": 2014,
    "brewerOrientation": "upright"
  },
  {
    "id": "french-press-stumptown-850",
    "slug": "french-press-stumptown-850",
    "schemaVersion": 1,
    "title": "Stumptown French Press",
    "shortDescription": "850 g.",
    "method": "french_press",
    "sourceType": "roaster_guide",
    "sourceName": "Stumptown",
    "verificationStatus": "normalized",
    "doseG": 56,
    "brewWaterG": 850,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 850,
    "ratio": 15.178571428571429,
    "temperatureC": 96,
    "grindCategory": "coarse",
    "grindDescription": "Gruesa.",
    "filterType": "Metal mesh",
    "filterCount": 0,
    "filterRinsed": false,
    "targetTimeMinSeconds": 240,
    "targetTimeMaxSeconds": 270,
    "servings": 3,
    "difficulty": "beginner",
    "sensoryProfile": [
      "cuerpo_alto",
      "chocolate"
    ],
    "recommendedRoastLevels": [
      "medium",
      "medium_dark"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "french-press-stumptown-850-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "pour",
        "title": "Fase 1",
        "instruction": "Verter 450 g.",
        "targetTotalWaterG": 450,
        "endSeconds": 60
      },
      {
        "id": "french-press-stumptown-850-step-2",
        "order": 2,
        "atSeconds": 60,
        "action": "stir",
        "title": "Remover",
        "instruction": "Remover.",
        "targetTotalWaterG": 450,
        "endSeconds": 70
      },
      {
        "id": "french-press-stumptown-850-step-3",
        "order": 3,
        "atSeconds": 70,
        "action": "pour",
        "title": "Fase 2",
        "instruction": "Completar 850 g.",
        "targetTotalWaterG": 850,
        "endSeconds": 240
      },
      {
        "id": "french-press-stumptown-850-step-4",
        "order": 4,
        "atSeconds": 240,
        "action": "press",
        "title": "Presionar",
        "instruction": "Presionar lento.",
        "targetTotalWaterG": 850,
        "endSeconds": 270
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true
  },
  {
    "id": "french-press-counter-culture-800",
    "slug": "french-press-counter-culture-800",
    "schemaVersion": 1,
    "title": "Counter Culture French Press",
    "shortDescription": "800 g.",
    "method": "french_press",
    "sourceType": "roaster_guide",
    "sourceName": "Counter Culture",
    "verificationStatus": "normalized",
    "doseG": 45,
    "brewWaterG": 800,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 800,
    "ratio": 17.77777777777778,
    "temperatureC": 96,
    "grindCategory": "medium_coarse",
    "grindDescription": "Media gruesa.",
    "filterType": "Metal mesh",
    "filterCount": 0,
    "filterRinsed": false,
    "targetTimeMinSeconds": 360,
    "targetTimeMaxSeconds": 390,
    "servings": 3,
    "difficulty": "beginner",
    "sensoryProfile": [
      "suave",
      "cuerpo_medio"
    ],
    "recommendedRoastLevels": [
      "medium_light",
      "medium"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "french-press-counter-culture-800-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "pour",
        "title": "Verter",
        "instruction": "Verter 800 g.",
        "targetTotalWaterG": 800,
        "endSeconds": 30
      },
      {
        "id": "french-press-counter-culture-800-step-2",
        "order": 2,
        "atSeconds": 30,
        "action": "stir",
        "title": "Remover",
        "instruction": "Remover.",
        "targetTotalWaterG": 800,
        "endSeconds": 360
      },
      {
        "id": "french-press-counter-culture-800-step-3",
        "order": 3,
        "atSeconds": 360,
        "action": "press",
        "title": "Presionar",
        "instruction": "Presionar.",
        "targetTotalWaterG": 800,
        "endSeconds": 390
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true
  },
  {
    "id": "french-press-hoffmann-500",
    "slug": "french-press-hoffmann-500",
    "schemaVersion": 1,
    "title": "Hoffmann French Press",
    "shortDescription": "500 g.",
    "method": "french_press",
    "sourceType": "creator_method",
    "sourceName": "Ultimate French Press Technique",
    "verificationStatus": "normalized",
    "doseG": 30,
    "brewWaterG": 500,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 500,
    "ratio": 16.666666666666668,
    "temperatureC": 100,
    "grindCategory": "medium",
    "grindDescription": "Media.",
    "filterType": "Metal mesh",
    "filterCount": 0,
    "filterRinsed": false,
    "targetTimeMinSeconds": 540,
    "targetTimeMaxSeconds": 720,
    "servings": 2,
    "difficulty": "intermediate",
    "sensoryProfile": [
      "limpio",
      "cuerpo_medio"
    ],
    "recommendedRoastLevels": [
      "light",
      "medium_light"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "french-press-hoffmann-500-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "pour",
        "title": "Verter",
        "instruction": "Verter 500 g.",
        "targetTotalWaterG": 500,
        "endSeconds": 240
      },
      {
        "id": "french-press-hoffmann-500-step-2",
        "order": 2,
        "atSeconds": 240,
        "action": "stir",
        "title": "Romper",
        "instruction": "Romper costra.",
        "targetTotalWaterG": 500,
        "endSeconds": 250
      },
      {
        "id": "french-press-hoffmann-500-step-3",
        "order": 3,
        "atSeconds": 250,
        "action": "wait",
        "title": "Esperar",
        "instruction": "Esperar 5 minutos m\u00e1s.",
        "targetTotalWaterG": 500,
        "endSeconds": 540
      },
      {
        "id": "french-press-hoffmann-500-step-4",
        "order": 4,
        "atSeconds": 540,
        "action": "press",
        "title": "Presionar",
        "instruction": "Bajar \u00e9mbolo a superficie.",
        "targetTotalWaterG": 500,
        "endSeconds": 720
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true,
    "sourceAuthor": "James Hoffmann"
  },
  {
    "id": "french-press-peets-880",
    "slug": "french-press-peets-880",
    "schemaVersion": 1,
    "title": "Peet's French Press",
    "shortDescription": "880 g.",
    "method": "french_press",
    "sourceType": "normalized_adaptation",
    "sourceName": "Peet's",
    "verificationStatus": "normalized",
    "doseG": 55,
    "brewWaterG": 880,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 880,
    "ratio": 16.0,
    "temperatureC": 93,
    "grindCategory": "coarse",
    "grindDescription": "Gruesa.",
    "filterType": "Metal mesh",
    "filterCount": 0,
    "filterRinsed": false,
    "targetTimeMinSeconds": 240,
    "targetTimeMaxSeconds": 300,
    "servings": 3,
    "difficulty": "beginner",
    "sensoryProfile": [
      "intenso",
      "cuerpo_alto"
    ],
    "recommendedRoastLevels": [
      "dark"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "french-press-peets-880-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "pour",
        "title": "Verter",
        "instruction": "Verter 880 g.",
        "targetTotalWaterG": 880,
        "endSeconds": 30
      },
      {
        "id": "french-press-peets-880-step-2",
        "order": 2,
        "atSeconds": 30,
        "action": "stir",
        "title": "Remover",
        "instruction": "Remover.",
        "targetTotalWaterG": 880,
        "endSeconds": 240
      },
      {
        "id": "french-press-peets-880-step-3",
        "order": 3,
        "atSeconds": 240,
        "action": "press",
        "title": "Presionar",
        "instruction": "Presionar.",
        "targetTotalWaterG": 880,
        "endSeconds": 300
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true
  },
  {
    "id": "origami-stumptown-340",
    "slug": "origami-stumptown-340",
    "schemaVersion": 1,
    "title": "Origami Stumptown",
    "shortDescription": "340 g.",
    "method": "origami",
    "sourceType": "roaster_guide",
    "sourceName": "Stumptown",
    "verificationStatus": "normalized",
    "doseG": 21,
    "brewWaterG": 340,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 340,
    "ratio": 16.19047619047619,
    "temperatureC": 96,
    "grindCategory": "medium_fine",
    "grindDescription": "Media fina.",
    "filterType": "Origami conical filter",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 180,
    "targetTimeMaxSeconds": 195,
    "servings": 1,
    "difficulty": "intermediate",
    "sensoryProfile": [
      "limpio",
      "balanceado"
    ],
    "recommendedRoastLevels": [
      "medium_light",
      "medium"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "origami-stumptown-340-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "bloom",
        "title": "Bloom",
        "instruction": "Bloom con 50 g.",
        "targetTotalWaterG": 50,
        "endSeconds": 45
      },
      {
        "id": "origami-stumptown-340-step-2",
        "order": 2,
        "atSeconds": 45,
        "action": "pour",
        "title": "Fase 1",
        "instruction": "Verter hasta 200 g.",
        "targetTotalWaterG": 200,
        "endSeconds": 90
      },
      {
        "id": "origami-stumptown-340-step-3",
        "order": 3,
        "atSeconds": 90,
        "action": "pour",
        "title": "Fase 2",
        "instruction": "Verter hasta 280 g.",
        "targetTotalWaterG": 280,
        "endSeconds": 120
      },
      {
        "id": "origami-stumptown-340-step-4",
        "order": 4,
        "atSeconds": 120,
        "action": "pour",
        "title": "Fase 3",
        "instruction": "Completar 340 g.",
        "targetTotalWaterG": 340,
        "endSeconds": 180
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true,
    "brewerVariant": "Origami Medium"
  },
  {
    "id": "orea-v3-one-pour-200",
    "slug": "orea-v3-one-pour-200",
    "schemaVersion": 1,
    "title": "OREA V3 Un Vertido",
    "shortDescription": "200 g.",
    "method": "orea",
    "sourceType": "manufacturer_official",
    "sourceName": "OREA V3 Guides",
    "verificationStatus": "verified",
    "doseG": 12,
    "brewWaterG": 200,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 200,
    "ratio": 16.666666666666668,
    "temperatureC": 94,
    "grindCategory": "fine",
    "grindDescription": "Fina.",
    "filterType": "OREA Wave",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 90,
    "targetTimeMaxSeconds": 120,
    "servings": 1,
    "difficulty": "beginner",
    "sensoryProfile": [
      "r\u00e1pido",
      "brillante"
    ],
    "recommendedRoastLevels": [
      "light"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "orea-v3-one-pour-200-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "pour",
        "title": "Vertido",
        "instruction": "Verter 200 g.",
        "targetTotalWaterG": 200,
        "endSeconds": 90
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true,
    "brewerVariant": "OREA V3"
  },
  {
    "id": "orea-v3-flash-300",
    "slug": "orea-v3-flash-300",
    "schemaVersion": 1,
    "title": "OREA V3 Flash Brew",
    "shortDescription": "300 g.",
    "method": "orea",
    "sourceType": "manufacturer_official",
    "sourceName": "OREA V3 Guides",
    "verificationStatus": "verified",
    "doseG": 18,
    "brewWaterG": 160,
    "bypassWaterG": 0,
    "iceG": 140,
    "totalWaterG": 300,
    "ratio": 16.666666666666668,
    "temperatureC": 94,
    "grindCategory": "medium",
    "grindDescription": "Media.",
    "filterType": "OREA Wave",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 100,
    "targetTimeMaxSeconds": 140,
    "servings": 1,
    "difficulty": "intermediate",
    "sensoryProfile": [
      "fr\u00edo",
      "brillante"
    ],
    "recommendedRoastLevels": [
      "light"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "orea-v3-flash-300-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "pour",
        "title": "Fase 1",
        "instruction": "Verter hasta 40 g.",
        "targetTotalWaterG": 40,
        "endSeconds": 40
      },
      {
        "id": "orea-v3-flash-300-step-2",
        "order": 2,
        "atSeconds": 40,
        "action": "pour",
        "title": "Fase 2",
        "instruction": "Verter hasta 80 g.",
        "targetTotalWaterG": 80,
        "endSeconds": 60
      },
      {
        "id": "orea-v3-flash-300-step-3",
        "order": 3,
        "atSeconds": 60,
        "action": "pour",
        "title": "Fase 3",
        "instruction": "Verter hasta 120 g.",
        "targetTotalWaterG": 120,
        "endSeconds": 80
      },
      {
        "id": "orea-v3-flash-300-step-4",
        "order": 4,
        "atSeconds": 80,
        "action": "pour",
        "title": "Fase 4",
        "instruction": "Completar 160 g.",
        "targetTotalWaterG": 160,
        "endSeconds": 140
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true
  },
  {
    "id": "hario-mugen-switch-weihong-competition",
    "slug": "hario-mugen-switch-weihong-competition",
    "schemaVersion": 1,
    "title": "Mugen Switch Weihong - Competencia",
    "shortDescription": "200 g.",
    "method": "hario_switch",
    "sourceType": "championship",
    "sourceName": "Weihong Recipe",
    "verificationStatus": "normalized",
    "doseG": 15,
    "brewWaterG": 200,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 200,
    "ratio": 13.333333333333334,
    "temperatureC": 80,
    "grindCategory": "medium",
    "grindDescription": "Media.",
    "filterType": "Papel",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 180,
    "targetTimeMaxSeconds": 190,
    "servings": 1,
    "difficulty": "advanced",
    "sensoryProfile": [
      "acidez_definida",
      "dulzor"
    ],
    "recommendedRoastLevels": [
      "light"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "hario-mugen-switch-weihong-competition-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "pour",
        "title": "Fase 1",
        "instruction": "Verter 50 g a 80C.",
        "targetTotalWaterG": 50,
        "endSeconds": 40
      },
      {
        "id": "hario-mugen-switch-weihong-competition-step-2",
        "order": 2,
        "atSeconds": 40,
        "action": "close_valve",
        "title": "Cerrar",
        "instruction": "Cerrar v\u00e1lvula.",
        "targetTotalWaterG": 50,
        "endSeconds": 50
      },
      {
        "id": "hario-mugen-switch-weihong-competition-step-3",
        "order": 3,
        "atSeconds": 50,
        "action": "pour",
        "title": "Fase 2",
        "instruction": "A\u00f1adir 150 g a 92C.",
        "targetTotalWaterG": 200,
        "endSeconds": 130
      },
      {
        "id": "hario-mugen-switch-weihong-competition-step-4",
        "order": 4,
        "atSeconds": 130,
        "action": "open_valve",
        "title": "Abrir",
        "instruction": "Abrir v\u00e1lvula.",
        "targetTotalWaterG": 200,
        "endSeconds": 180
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true,
    "sourceAuthor": "Weihong Zhang",
    "sourceYear": 2024,
    "brewerVariant": "Hario Mugen Switch",
    "valveStartState": "open"
  },
  {
    "id": "hario-mugen-switch-weihong-everyday",
    "slug": "hario-mugen-switch-weihong-everyday",
    "schemaVersion": 1,
    "title": "Mugen Switch Weihong - Cotidiana",
    "shortDescription": "240 g.",
    "method": "hario_switch",
    "sourceType": "manufacturer_official",
    "sourceName": "Weihong Recipe",
    "verificationStatus": "verified",
    "doseG": 16,
    "brewWaterG": 240,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 240,
    "ratio": 15.0,
    "temperatureC": 92,
    "grindCategory": "medium_coarse",
    "grindDescription": "Media gruesa.",
    "filterType": "Papel",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 200,
    "targetTimeMaxSeconds": 220,
    "servings": 1,
    "difficulty": "intermediate",
    "sensoryProfile": [
      "dulce",
      "balanceado"
    ],
    "recommendedRoastLevels": [
      "medium_light"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "hario-mugen-switch-weihong-everyday-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "pour",
        "title": "Fase 1",
        "instruction": "Verter 50 g.",
        "targetTotalWaterG": 50,
        "endSeconds": 40
      },
      {
        "id": "hario-mugen-switch-weihong-everyday-step-2",
        "order": 2,
        "atSeconds": 40,
        "action": "close_valve",
        "title": "Cerrar",
        "instruction": "Cerrar v\u00e1lvula.",
        "targetTotalWaterG": 50,
        "endSeconds": 50
      },
      {
        "id": "hario-mugen-switch-weihong-everyday-step-3",
        "order": 3,
        "atSeconds": 50,
        "action": "pour",
        "title": "Fase 2",
        "instruction": "Completar 240 g.",
        "targetTotalWaterG": 240,
        "endSeconds": 120
      },
      {
        "id": "hario-mugen-switch-weihong-everyday-step-4",
        "order": 4,
        "atSeconds": 120,
        "action": "open_valve",
        "title": "Abrir",
        "instruction": "Abrir v\u00e1lvula.",
        "targetTotalWaterG": 240,
        "endSeconds": 200
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true,
    "sourceAuthor": "Weihong Zhang",
    "sourceYear": 2024,
    "valveStartState": "open"
  },
  {
    "id": "clever-hoffmann-water-first-250",
    "slug": "clever-hoffmann-water-first-250",
    "schemaVersion": 1,
    "title": "Clever Dripper - Agua Primero",
    "shortDescription": "250 g.",
    "method": "clever_dripper",
    "sourceType": "creator_method",
    "sourceName": "Ultimate Clever Dripper",
    "verificationStatus": "normalized",
    "doseG": 15,
    "brewWaterG": 250,
    "bypassWaterG": 0,
    "iceG": 0,
    "totalWaterG": 250,
    "ratio": 16.666666666666668,
    "temperatureC": 100,
    "grindCategory": "medium_fine",
    "grindDescription": "Media fina.",
    "filterType": "Papel trapezoidal",
    "filterCount": 1,
    "filterRinsed": true,
    "targetTimeMinSeconds": 180,
    "targetTimeMaxSeconds": 225,
    "servings": 1,
    "difficulty": "beginner",
    "sensoryProfile": [
      "dulce",
      "limpio"
    ],
    "recommendedRoastLevels": [
      "light",
      "medium_light"
    ],
    "equipment": [],
    "steps": [
      {
        "id": "clever-hoffmann-water-first-250-step-1",
        "order": 1,
        "atSeconds": 0,
        "action": "add_water",
        "title": "Agua",
        "instruction": "A\u00f1adir 250 g.",
        "targetTotalWaterG": 250,
        "endSeconds": 10
      },
      {
        "id": "clever-hoffmann-water-first-250-step-2",
        "order": 2,
        "atSeconds": 10,
        "action": "add_coffee",
        "title": "Caf\u00e9",
        "instruction": "A\u00f1adir 15 g de caf\u00e9.",
        "targetTotalWaterG": 250,
        "endSeconds": 20
      },
      {
        "id": "clever-hoffmann-water-first-250-step-3",
        "order": 3,
        "atSeconds": 20,
        "action": "stir",
        "title": "Remover",
        "instruction": "Saturar.",
        "targetTotalWaterG": 250,
        "endSeconds": 120
      },
      {
        "id": "clever-hoffmann-water-first-250-step-4",
        "order": 4,
        "atSeconds": 120,
        "action": "stir",
        "title": "Romper",
        "instruction": "Romper costra.",
        "targetTotalWaterG": 250,
        "endSeconds": 150
      },
      {
        "id": "clever-hoffmann-water-first-250-step-5",
        "order": 5,
        "atSeconds": 150,
        "action": "drawdown",
        "title": "Drenaje",
        "instruction": "Drenar.",
        "targetTotalWaterG": 250,
        "endSeconds": 225
      }
    ],
    "adjustmentTips": [],
    "notes": [],
    "isSystemRecipe": true,
    "isEditable": false,
    "isPublished": true,
    "sourceAuthor": "James Hoffmann"
  }
]

export function validateSystemRecipes(recipes: SystemRecipe[]) {
  if (recipes.length !== 50) throw new Error('Se requieren exactamente 50 recetas')
  const ids = new Set<string>()
  const slugs = new Set<string>()
  for (const recipe of recipes) {
    if (recipe.doseG <= 0) throw new Error('doseG must be > 0')
    if (recipe.totalWaterG <= 0) throw new Error('totalWaterG must be > 0')
    if (Math.abs(recipe.ratio - recipe.totalWaterG / recipe.doseG) >= 0.02) throw new Error('ratio is incorrect')
    if (recipe.steps.length === 0) throw new Error('must have steps')
    if (recipe.steps.length > 20) throw new Error('too many steps')
    if (recipe.targetTimeMinSeconds > recipe.targetTimeMaxSeconds) throw new Error('invalid time range')
    if (ids.has(recipe.id)) throw new Error('duplicate id: ' + recipe.id)
    ids.add(recipe.id)
    if (slugs.has(recipe.slug)) throw new Error('duplicate slug: ' + recipe.slug)
    slugs.add(recipe.slug)
    if (!recipe.isSystemRecipe) throw new Error('must be system recipe')
    if (recipe.isEditable) throw new Error('cannot be editable')
    const calcTotal = recipe.brewWaterG + recipe.bypassWaterG + (recipe.roomTemperatureWaterG || 0) + recipe.iceG
    if (recipe.totalWaterG !== calcTotal) throw new Error('total water mismatch')
    if (recipe.temperatureC !== undefined && (recipe.temperatureC < 0 || recipe.temperatureC > 100)) throw new Error('invalid temp')
    if (recipe.method === 'aeropress' && !recipe.brewerOrientation) throw new Error('aeropress needs orientation')
    if (recipe.method === 'hario_switch' && !recipe.valveStartState) throw new Error('switch needs valve state')
    if (recipe.sourceType === 'championship' && (!recipe.sourceAuthor || !recipe.sourceYear)) throw new Error('champ needs author and year')
    let prevWater = 0
    const forbiddenTerms = ['criterio', 'criterios de aceptación', 'prompt', 'implement', 'trunc', 'code', 'match /']
    for (const s of recipe.steps) {
      if (s.instruction.length > 300) throw new Error('instruction too long')
      const lowerInstr = s.instruction.toLowerCase()
      for (const term of forbiddenTerms) {
        if (lowerInstr.includes(term)) throw new Error('contaminated step instruction')
      }
      if (s.targetTotalWaterG !== undefined) {
        if (s.targetTotalWaterG < prevWater) throw new Error('water goes backwards')
        if (s.targetTotalWaterG > recipe.totalWaterG) throw new Error('water exceeds total')
        prevWater = s.targetTotalWaterG
      }
    }
  }
}
