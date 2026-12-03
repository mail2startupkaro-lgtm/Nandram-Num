/**
 * Hero copy for each service landing page (English + Hindi).
 * `hook` is the benefit line under the H1 – it speaks to the visitor's problem, not the product.
 * The bullet points under it come from Admin → Services ("What's included"), so they always match what is sold.
 */
type L = { en: string; hi: string };
export type HeroIcon = 'user' | 'type' | 'grid' | 'phone' | 'baby' | 'heart' | 'store' | 'building' | 'briefcase' | 'calendar' | 'pen' | 'label' | 'matrix' | 'square';
export interface ServiceHero { icon: HeroIcon; tag: L; hook: L; freeTitle: L; leadLabels?: { name?: L; dob?: L } }

const FREE_DOB: L = { en: 'See your Moolank & Bhagyank in 30 seconds', hi: '30 सेकंड में अपना मूलांक और भाग्यांक देखें' };

export const SERVICE_HERO: Record<string, ServiceHero> = {
  'personal-numerology-report': {
    icon: 'user', tag: { en: 'Your complete numerology chart', hi: 'आपका संपूर्ण अंक ज्योतिष चार्ट' },
    hook: {
      en: 'Stop guessing why things feel stuck. Unlock the hidden numbers shaping your career, money, marriage & next 3 years – with easy remedies prepared personally for you by Acharya Nandram.',
      hi: 'अटकलों में समय न गँवाएँ। जानिए वे सटीक अंक जो आपके करियर, धन, विवाह और अगले 3 वर्षों को दिशा दे रहे हैं – आचार्य नंदराम द्वारा स्वयं तैयार सरल और बिना ख़र्च के उपायों के साथ।',
    },
    freeTitle: FREE_DOB,
  },
  'name-numerology': {
    icon: 'type', tag: { en: 'Chaldean name analysis', hi: 'कैल्डियन नाम विश्लेषण' },
    hook: {
      en: 'Every time your name is spoken or signed, it either attracts success or quietly creates delays. Upgrade to a lucky spelling that matches your birth numbers – naturally and effortlessly.',
      hi: 'हर बार जब आपका नाम बोला या लिखा जाता है, वह या तो सफलता खींचता है या अनजानी रुकावटें लाता है। अपने जन्म अंकों से मेल खाती ऐसी शुभ वर्तनी पाइए जो बिल्कुल स्वाभाविक लगे।',
    },
    freeTitle: { en: 'Start free – see your birth numbers first', hi: 'मुफ़्त शुरुआत – पहले अपने जन्म अंक देखें' },
  },
  'lo-shu-grid': {
    icon: 'grid', tag: { en: 'Lo Shu magic square', hi: 'लो शू जादुई वर्ग' },
    hook: {
      en: 'Repeating delays in money, love or peace often trace back to missing numbers in your birth grid. See your complete Lo Shu chart and fix every hidden gap with simple daily remedies.',
      hi: 'धन, रिश्ते या मन की शांति में बार-बार आने वाली देरी अक्सर जन्म ग्रिड के लुप्त अंकों से जुड़ी होती है। अपनी पूरी लो शू ग्रिड देखें और हर कमी को सरल दैनिक उपायों से संतुलित करें।',
    },
    freeTitle: FREE_DOB,
  },
  'mobile-number-numerology': {
    icon: 'phone', tag: { en: 'Mobile number numerology', hi: 'मोबाइल नंबर अंक ज्योतिष' },
    hook: {
      en: 'Your mobile number shapes every call, deal, UPI payment and opportunity. Check if your current number is blocking your growth – or pick a lucky number built for wealth and peace.',
      hi: 'आपका मोबाइल नंबर हर कॉल, सौदे, UPI और अवसर पर असर डालता है। जानें कि आपका मौजूदा नंबर आपकी तरक्की रोक तो नहीं रहा – और धन व शांति के लिए शुभ नंबर चुनें।',
    },
    freeTitle: FREE_DOB,
  },
  'baby-name-numerology': {
    icon: 'baby', tag: { en: 'For your little one', hi: 'आपके नन्हे-मुन्ने के लिए' },
    hook: {
      en: 'Give your child a lifelong gift: a meaningful name and nickname perfectly tuned to their date of birth for confidence, health, wisdom and good fortune.',
      hi: 'अपने बच्चे को जीवन भर का अनमोल उपहार दें: ऐसा अर्थपूर्ण नाम और निकनेम जो आत्मविश्वास, स्वास्थ्य, ज्ञान और सौभाग्य के लिए उनकी जन्म तिथि से पूरी तरह मेल खाए।',
    },
    freeTitle: { en: "See your baby's numbers – free", hi: 'शिशु के अंक देखें – मुफ़्त' },
    leadLabels: {
      name: { en: 'Baby Current Name', hi: 'शिशु का वर्तमान नाम' },
      dob: { en: 'Baby Date of Birth', hi: 'शिशु की जन्म तिथि' },
    },
  },
  'couple-compatibility-report': {
    icon: 'heart', tag: { en: 'Marriage & relationships', hi: 'विवाह और संबंध' },
    hook: {
      en: 'Before you commit – or to heal an existing bond – discover how your numbers attract, clash and support each other, plus practical remedies for lasting harmony.',
      hi: 'रिश्ते को आगे बढ़ाने से पहले – या मौजूदा बंधन को मज़बूत करने के लिए – जानिए आपके अंक कहाँ जुड़ते हैं, कहाँ टकराते हैं, और स्थायी सामंजस्य के सरल उपाय।',
    },
    freeTitle: { en: 'Check your own numbers first – free', hi: 'पहले अपने अंक जाँचें – मुफ़्त' },
  },
  'business-name-numerology': {
    icon: 'store', tag: { en: 'Before you register or print', hi: 'रजिस्टर या प्रिंट कराने से पहले' },
    hook: {
      en: 'Your brand name is printed, searched and spoken thousands of times. Choose a lucky business name aligned with the owner’s birth chart to attract steady clients, trust and profit.',
      hi: 'आपके व्यवसाय का नाम हज़ारों बार बोला, खोजा और छापा जाता है। ऐसा शुभ नाम चुनें जो मालिक के जन्म चार्ट से मेल खाकर लगातार ग्राहक, विश्वास और मुनाफ़ा आकर्षित करे।',
    },
    freeTitle: { en: "See the owner's numbers – free", hi: 'मालिक के अंक देखें – मुफ़्त' },
  },
  'business-numerology-report': {
    icon: 'building', tag: { en: 'For owners & founders', hi: 'मालिकों और संस्थापकों के लिए' },
    hook: {
      en: 'Avoid costly missteps in your business. Align your company name, brand colours, partners, mobile number and launch timing in one complete, founder-focused report.',
      hi: 'व्यवसाय में महँगी गलतियों से बचें। कंपनी का नाम, ब्रांड रंग, साझेदार, मोबाइल नंबर और सही शुरुआत समय – सब एक संपूर्ण बिज़नेस रिपोर्ट में संरेखित करें।',
    },
    freeTitle: { en: "See the owner's numbers – free", hi: 'मालिक के अंक देखें – मुफ़्त' },
  },
  'business-compatibility-numerology': {
    icon: 'briefcase', tag: { en: 'Career & business choice', hi: 'करियर और व्यवसाय का चुनाव' },
    hook: {
      en: 'Before investing your savings, discover which industries, job roles or business models are naturally lucky for your date of birth – and which ones drain your time and capital.',
      hi: 'अपनी मेहनत की पूँजी लगाने से पहले जानिए कि आपकी जन्म तिथि किस उद्योग, नौकरी या व्यापार के लिए स्वाभाविक रूप से शुभ है – और किससे बचना बेहतर है।',
    },
    freeTitle: FREE_DOB,
  },
  'personal-year-consultancy': {
    icon: 'calendar', tag: { en: 'Birthday to birthday', hi: 'जन्मदिन से जन्मदिन तक' },
    hook: {
      en: 'Timing decides whether hard work pays off or stalls. Get your birthday-to-birthday Personal Year, Month & Day roadmap so you launch, invest and act at the exact lucky window.',
      hi: 'सही समय तय करता है कि मेहनत कब रंग लाएगी। अपना जन्मदिन-से-जन्मदिन व्यक्तिगत वर्ष, माह और दिन का रोडमैप पाएँ – ताकि आप शुभ समय पर ही बड़ा कदम उठाएँ।',
    },
    freeTitle: FREE_DOB,
  },
  'signature-analysis': {
    icon: 'pen', tag: { en: 'Graphology × Numerology', hi: 'हस्तलेख विज्ञान × अंक ज्योतिष' },
    hook: {
      en: 'Every time you sign your name, your subconscious puts your self-worth, ambition, and hidden fears on paper. Discover the unseen blocks holding your money and authority back – and rewire your signature for confidence, trust, and breakthrough growth.',
      hi: 'हर बार जब आप हस्ताक्षर करते हैं, आपका अवचेतन मन आपका आत्म-विश्वास, महत्वाकांक्षा और छिपी हुई रुकावटें कागज़ पर उतार देता है। जानिए कौन-सा अनदेखा संकेत आपके धन और सफलता को रोक रहा है – और अपने हस्ताक्षर को आत्मविश्वास व प्रगति का माध्यम बनाएँ।',
    },
    freeTitle: FREE_DOB,
  },
  'destiny-matrix-analysis': {
    icon: 'matrix', tag: { en: '22 arcana · Ladini method', hi: '22 आर्काना · लादिनी पद्धति' },
    hook: {
      en: 'Your date of birth hides a complete blueprint of your wealth channel, love blocks, karmic debts and life purpose. Decode your 22-Arcana Destiny Matrix with practical remedies today.',
      hi: 'आपकी जन्म तिथि में आपके धन चैनल, प्रेम में बाधाओं, कर्मिक ऋण और जीवन उद्देश्य का पूरा नक्शा छिपा है। आज ही अपने 22-आर्काना डेस्टिनी मैट्रिक्स और उसके सरल उपाय जानें।',
    },
    freeTitle: FREE_DOB,
  },
  'pythagorean-birth-chart': {
    icon: 'square', tag: { en: 'Pythagoras Square · Psychomatrix', hi: 'पाइथागोरस वर्ग · साइकोमैट्रिक्स' },
    hook: {
      en: 'Uncover your natural talents, character strengths and missing energies across all 9 cells & 8 life lines – and learn simple daily habits to balance your weakest traits.',
      hi: 'सभी 9 खानों और 8 जीवन रेखाओं के माध्यम से अपनी जन्मजात प्रतिभा, स्वभाव और कमजोरियों को पहचानें – और उन्हें संतुलित करने की आसान दैनिक आदतें जानें।',
    },
    freeTitle: FREE_DOB,
  },
  'find-your-angel-number': {
    icon: 'matrix', tag: { en: 'Angel Signs × Birth Chart', hi: 'एंजेल संकेत × जन्म कुंडली' },
    hook: {
      en: 'Keep seeing 111, 222, 444, 777 or 11:11? Discover your 4 personal angel numbers from your date of birth, see which recurring numbers truly align with your Bhagyank, and unlock your Complete Report PDF.',
      hi: 'क्या आपको बार-बार 111, 222, 444, 777 या 11:11 दिख रहे हैं? अपनी जन्म तिथि से अपने 4 व्यक्तिगत एंजेल नंबर जानें, अपने भाग्यांक से उनकी संगति जाँचें और संपूर्ण PDF रिपोर्ट पाएँ।',
    },
    freeTitle: FREE_DOB,
  },
};

const FALLBACK: ServiceHero = { icon: 'user', tag: { en: 'Personal numerology', hi: 'व्यक्तिगत अंक ज्योतिष' }, hook: { en: 'Clear, practical guidance from your numbers – prepared personally for you.', hi: 'आपके अंकों से स्पष्ट, व्यावहारिक मार्गदर्शन – आपके लिए स्वयं तैयार।' }, freeTitle: FREE_DOB };
export const heroFor = (slug: string): ServiceHero => SERVICE_HERO[slug] ?? FALLBACK;
