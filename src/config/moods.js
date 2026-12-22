export const MOODS = [
  {
    id: 'sukoon',
    index: '01',
    name: 'Sukoon',
    devanagari: 'सुकून',
    englishLabel: 'Peaceful / Feel-Good',
    description: 'Warm, comforting dramas that feel like a deep breath.',
    color: '#6ca88a',
    secondaryColor: '#d4a24c',
    glowRgb: '108, 168, 138',
    intensityLabels: {
      low: 'Gentle, meditative slice-of-life',
      balanced: 'Heartwarming & uplifting crowd-pleaser',
      peak: 'Radiant, soul-stirring triumph'
    }
  },
  {
    id: 'aashiqui',
    index: '02',
    name: 'Aashiqui',
    devanagari: 'आशिक़ी',
    englishLabel: 'Romantic',
    description: 'Love stories, from tender glances to sweeping passion.',
    color: '#c45b6d',
    secondaryColor: '#9e4756',
    glowRgb: '196, 91, 109',
    intensityLabels: {
      low: 'Quiet, poetic longing & soft glances',
      balanced: 'Classic Bollywood charm & chemistry',
      peak: 'All-consuming, breathless romance'
    }
  },
  {
    id: 'josh',
    index: '03',
    name: 'Josh',
    devanagari: 'जोश',
    englishLabel: 'Energetic / Hype',
    description: 'High-octane action, sports, or mass entertainers.',
    color: '#d49a3a',
    secondaryColor: '#5b8a99',
    glowRgb: '212, 154, 58',
    intensityLabels: {
      low: 'Steady grit & quiet determination',
      balanced: 'Punchy, crowd-roaring momentum',
      peak: 'Maximum adrenaline & whistle-worthy hype'
    }
  },
  {
    id: 'hasna',
    index: '04',
    name: 'Hasna Zaroori Hai',
    devanagari: 'हँसना ज़रूरी है',
    englishLabel: 'Comedy',
    description: 'Laugh-out-loud humor, wit, and sharp satire.',
    color: '#cf7d4e',
    secondaryColor: '#d4a24c',
    glowRgb: '207, 125, 78',
    intensityLabels: {
      low: 'Dry wit & charming situational humor',
      balanced: 'Sharp satire & nonstop banter',
      peak: 'Unhinged, chaotic laugh-riot'
    }
  },
  {
    id: 'dimag',
    index: '05',
    name: 'Dimag Ki Batti',
    devanagari: 'दिमाग़ की बत्ती',
    englishLabel: 'Thrilling / Mind-Bending',
    description: 'Suspense, crime, and twisty mysteries.',
    color: '#7879b8',
    secondaryColor: '#9174b0',
    glowRgb: '120, 121, 184',
    intensityLabels: {
      low: 'Simmering noir & slow-burn intrigue',
      balanced: 'Tightly wound mystery & clever twists',
      peak: 'Edge-of-your-seat, relentless suspense'
    }
  },
  {
    id: 'aansu',
    index: '06',
    name: 'Aansu',
    devanagari: 'आँसू',
    englishLabel: 'Emotional / Cathartic',
    description: 'Deep, moving stories that stay with you.',
    color: '#6789ad',
    secondaryColor: '#7b8491',
    glowRgb: '103, 137, 173',
    intensityLabels: {
      low: 'Bittersweet ache & quiet reflection',
      balanced: 'Deeply moving family & life drama',
      peak: 'Shattering, cathartic emotional storm'
    }
  },
  {
    id: 'safar',
    index: '07',
    name: 'Safar',
    devanagari: 'सफ़र',
    englishLabel: 'Wanderlust / Coming-of-Age',
    description: 'Road trips, friendships, and self-discovery.',
    color: '#5a9e95',
    secondaryColor: '#c47b4b',
    glowRgb: '90, 158, 149',
    intensityLabels: {
      low: 'Unhurried journeys & quiet breakthroughs',
      balanced: 'Iconic road trips & friendship bonds',
      peak: 'Transformative, life-altering odyssey'
    }
  },
  {
    id: 'purane-din',
    index: '08',
    name: 'Purane Din',
    devanagari: 'पुराने दिन',
    englishLabel: 'Nostalgic / Retro',
    description: 'Timeless classics from the 70s–2000s.',
    color: '#c28b3e',
    secondaryColor: '#8c6239',
    glowRgb: '194, 139, 62',
    intensityLabels: {
      low: 'Gentle golden-era melody & warmth',
      balanced: 'Beloved evergreen family & masala',
      peak: 'Epic, larger-than-life retro legend'
    }
  }
];

export function getMoodById(id) {
  return MOODS.find((mood) => mood.id === id) || MOODS[0];
}
