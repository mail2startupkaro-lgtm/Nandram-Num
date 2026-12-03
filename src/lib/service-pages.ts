/**
 * The service landing pages in the header "Services" menu (English + Hindi).
 * Each page sells one service from the `services` table (fee, what's included and delivery come from Admin → Services),
 * and adds SEO content, a free tool where it helps, and FAQs.
 */
import type { CalcKind } from '@/lib/seo/calculators';

type L = { en: string; hi: string };
type LL = { en: string[]; hi: string[] };
export interface ServicePage {
  slug: string; serviceCode: string; menu: L; menuSub: L; title: string; description: string; h1: L; intro: LL; forWho: LL;
  calculator?: { kind: CalcKind; title: L }; related: { href: string; label: L }[]; faq: { en: [string, string]; hi: [string, string] }[];
}

export const SERVICE_PAGES: ServicePage[] = [
  {
    slug: 'personal-numerology-report', serviceCode: 'SVC_PERSONAL_REPORT',
    menu: { en: 'Complete Life Report', hi: 'संपूर्ण जीवन रिपोर्ट' }, menuSub: { en: 'Your full chart, read by Acharya Nandram', hi: 'आचार्य नंदराम द्वारा पढ़ा गया आपका पूरा चार्ट' },
    title: 'Complete Life Report by Acharya Nandram',
    description: 'Complete life numerology report by Acharya Nandram: Moolank, Bhagyank, Lo Shu grid, name, mobile, Destiny Matrix, year forecast and remedies.',
    h1: { en: 'Complete Life Report', hi: 'संपूर्ण जीवन रिपोर्ट' },
    intro: {
      en: ['Free calculators show single numbers. A personal report reads all of them together – your date of birth, name and mobile number – the way an experienced numerologist does in a consultation.', 'Acharya Nandram prepares the report himself, answers up to three questions you send, and gives remedies you can actually follow in daily life.'],
      hi: ['मुफ़्त कैलकुलेटर अलग-अलग अंक दिखाते हैं। व्यक्तिगत रिपोर्ट इन सबको एक साथ पढ़ती है – आपकी जन्म तिथि, नाम और मोबाइल नंबर – जैसे एक अनुभवी अंक ज्योतिषी परामर्श में करता है।', 'आचार्य नंदराम यह रिपोर्ट स्वयं तैयार करते हैं, आपके भेजे गए अधिकतम तीन प्रश्नों के उत्तर देते हैं और ऐसे उपाय बताते हैं जिन्हें आप दैनिक जीवन में सच में अपना सकें।'],
    },
    forWho: { en: ['You are at a crossroads in career, business or relationships', 'You want one clear document for yourself or a family member', 'You have tried free tools and want a deeper, personal reading', 'You prefer guidance in Hindi, English or Hinglish'], hi: ['आप करियर, व्यवसाय या रिश्तों में किसी मोड़ पर हैं', 'आप अपने या परिवार के किसी सदस्य के लिए एक स्पष्ट दस्तावेज़ चाहते हैं', 'आपने मुफ़्त टूल आज़माए हैं और गहरी, व्यक्तिगत रीडिंग चाहते हैं', 'आप हिंदी, अंग्रेज़ी या हिंग्लिश में मार्गदर्शन पसंद करते हैं'] },
    related: [{ href: '/reading', label: { en: 'Try the free online reading', hi: 'मुफ़्त ऑनलाइन रीडिंग आज़माएँ' } }, { href: '/pricing', label: { en: 'Complete Life Report PDF plans', hi: 'संपूर्ण जीवन रिपोर्ट PDF प्लान' } }],
    faq: [
      { en: ['How is this different from the Complete Life Report plan?', 'The Complete Life Report follows a standard format. The personal report is prepared by Acharya Nandram himself and answers your own questions.'], hi: ['यह संपूर्ण जीवन रिपोर्ट प्लान से कैसे अलग है?', 'संपूर्ण जीवन रिपोर्ट एक मानक प्रारूप में होती है। व्यक्तिगत रिपोर्ट आचार्य नंदराम स्वयं तैयार करते हैं और आपके अपने प्रश्नों के उत्तर देती है।'] },
      { en: ['Do I need my time of birth?', 'No. Numerology works from the date of birth and name. Time and place of birth are optional.'], hi: ['क्या जन्म समय ज़रूरी है?', 'नहीं। अंक ज्योतिष जन्म तिथि और नाम से काम करता है। जन्म समय और स्थान वैकल्पिक हैं।'] },
      { en: ['Can I order a report for a family member?', 'Yes. Enter their name and date of birth while booking; the report is prepared for them.'], hi: ['क्या मैं परिवार के किसी सदस्य के लिए रिपोर्ट मँगा सकता हूँ?', 'हाँ। बुकिंग के समय उनका नाम और जन्म तिथि दर्ज करें; रिपोर्ट उन्हीं के लिए तैयार होगी।'] },
    ],
  },
  {
    slug: 'name-numerology', serviceCode: 'SVC_NAME_CORRECTION',
    menu: { en: 'Name Numerology', hi: 'नाम अंक ज्योतिष' }, menuSub: { en: 'Name analysis and spelling guidance', hi: 'नाम विश्लेषण और वर्तनी मार्गदर्शन' },
    title: 'Name Numerology & Name Correction – Acharya Nandram',
    description: 'Name numerology and name correction by Acharya Nandram: Chaldean name analysis and lucky spellings that match your Moolank and Bhagyank. Free name check.',
    h1: { en: 'Name Numerology & Name Correction', hi: 'नाम अंक ज्योतिष और नाम सुधार' },
    intro: {
      en: ['The name you use every day carries a number. When that number is friendly with your Moolank and Bhagyank, your efforts meet less resistance; when it clashes, small changes in spelling can help.', 'Check your name for free below. For a corrected spelling that still looks natural on your signature, documents and social media, book a name correction with Acharya Nandram.'],
      hi: ['जो नाम आप हर दिन उपयोग करते हैं, उसका एक अंक होता है। जब यह अंक आपके मूलांक और भाग्यांक का मित्र होता है तो प्रयासों में कम बाधा आती है; टकराव होने पर वर्तनी में छोटे बदलाव मदद कर सकते हैं।', 'नीचे अपना नाम मुफ़्त जाँचें। ऐसी सुधारी हुई वर्तनी के लिए जो आपके हस्ताक्षर, दस्तावेज़ों और सोशल मीडिया पर स्वाभाविक लगे, आचार्य नंदराम से नाम सुधार बुक करें।'],
    },
    forWho: { en: ['Your name number clashes with your date of birth', 'You are changing your name after marriage', 'Your name is your brand: professionals, artists, creators', 'You feel stuck despite hard work'], hi: ['आपका नामांक आपकी जन्म तिथि से टकराता है', 'विवाह के बाद आप अपना नाम बदल रही हैं', 'आपका नाम ही आपका ब्रांड है: पेशेवर, कलाकार, क्रिएटर', 'मेहनत के बावजूद आप अटका हुआ महसूस करते हैं'] },
    calculator: { kind: 'name', title: { en: 'Free name number check', hi: 'मुफ़्त नामांक जाँच' } },
    related: [{ href: '/calculators/name-numerology-calculator', label: { en: 'Name numerology calculator', hi: 'नाम अंक ज्योतिष कैलकुलेटर' } }, { href: '/business-name-numerology', label: { en: 'Business name numerology', hi: 'व्यवसाय नाम अंक ज्योतिष' } }],
    faq: [
      { en: ['Do I have to change my name legally?', 'Usually not. Most people use the corrected spelling in their signature, email, social media and visiting cards. Legal change is optional.'], hi: ['क्या मुझे क़ानूनी रूप से नाम बदलना होगा?', 'आमतौर पर नहीं। अधिकतर लोग सुधारी हुई वर्तनी अपने हस्ताक्षर, ईमेल, सोशल मीडिया और विज़िटिंग कार्ड में उपयोग करते हैं। क़ानूनी बदलाव वैकल्पिक है।'] },
      { en: ['Which system do you use?', 'The Chaldean system for the name number, with the Pythagorean system as a second check.'], hi: ['आप कौन-सी पद्धति उपयोग करते हैं?', 'नामांक के लिए कैल्डियन पद्धति, और दूसरी जाँच के लिए पाइथागोरियन पद्धति।'] },
      { en: ['How many spelling options will I get?', 'Three corrected spellings with their numbers, and advice on which one to use where.'], hi: ['मुझे कितने वर्तनी विकल्प मिलेंगे?', 'अंकों सहित तीन सुधारी हुई वर्तनियाँ, और यह सलाह कि कौन-सी कहाँ उपयोग करें।'] },
    ],
  },
  {
    slug: 'lo-shu-grid', serviceCode: 'SVC_LOSHU',
    menu: { en: 'Lo Shu Grid Analysis', hi: 'लो शू ग्रिड विश्लेषण' }, menuSub: { en: 'Calculator and interpretation', hi: 'कैलकुलेटर और व्याख्या' },
    title: 'Lo Shu Grid Calculator & Analysis – Missing Numbers',
    description: 'Make your Lo Shu grid free from your date of birth, understand missing and repeated numbers, planes and Raj Yog, and get a detailed analysis with remedies.',
    h1: { en: 'Lo Shu Grid: Calculator & Analysis', hi: 'लो शू ग्रिड: कैलकुलेटर और विश्लेषण' },
    intro: {
      en: ['The Lo Shu grid is a 3 × 3 magic square. Your birth-date digits, Moolank, Bhagyank and Kua number are placed in it to show which energies you have in plenty and which are missing.', 'A missing number is not bad luck – it shows a quality to develop. Make your grid below for free, then book a detailed analysis for the meaning of your exact grid and remedies for each missing number.'],
      hi: ['लो शू ग्रिड एक 3 × 3 जादुई वर्ग है। आपकी जन्म तिथि के अंक, मूलांक, भाग्यांक और कुआ अंक इसमें रखे जाते हैं, जिससे पता चलता है कि कौन-सी ऊर्जाएँ भरपूर हैं और कौन-सी अनुपस्थित।', 'अनुपस्थित अंक दुर्भाग्य नहीं है – यह विकसित करने योग्य गुण बताता है। नीचे अपना ग्रिड मुफ़्त बनाएँ, फिर अपने सटीक ग्रिड के अर्थ और हर अनुपस्थित अंक के उपायों के लिए विस्तृत विश्लेषण बुक करें।'],
    },
    forWho: { en: ['You have several missing numbers in your grid', 'You have a number repeated three times or more', 'You want to know your planes, arrows and Raj Yog', 'You want practical remedies for missing numbers'], hi: ['आपके ग्रिड में कई अंक अनुपस्थित हैं', 'आपके ग्रिड में कोई अंक तीन या अधिक बार है', 'आप अपने प्लेन, तीर और राज योग जानना चाहते हैं', 'आप अनुपस्थित अंकों के व्यावहारिक उपाय चाहते हैं'] },
    calculator: { kind: 'loshu', title: { en: 'Make your Lo Shu grid (free)', hi: 'अपना लो शू ग्रिड बनाएँ (मुफ़्त)' } },
    related: [{ href: '/calculators/kua-number-calculator', label: { en: 'Kua number calculator', hi: 'कुआ अंक कैलकुलेटर' } }, { href: '/mulank', label: { en: 'Mulank 1–9 meanings', hi: 'मूलांक 1–9 के अर्थ' } }],
    faq: [
      { en: ['Which numbers go into the Lo Shu grid?', 'Every non-zero digit of your date of birth, plus your Moolank, Bhagyank and Kua number, as used in Indian numerology.'], hi: ['लो शू ग्रिड में कौन-से अंक जाते हैं?', 'आपकी जन्म तिथि का हर शून्य-रहित अंक, साथ में मूलांक, भाग्यांक और कुआ अंक, जैसा भारतीय अंक ज्योतिष में होता है।'] },
      { en: ['Is a missing number a problem?', 'It shows a quality that needs conscious effort. Simple remedies – colours, placements and habits – help balance it.'], hi: ['क्या अनुपस्थित अंक समस्या है?', 'यह ऐसा गुण दिखाता है जिसके लिए सचेत प्रयास चाहिए। रंग, वस्तुओं का स्थान और आदतें जैसे सरल उपाय इसे संतुलित करते हैं।'] },
      { en: ['What is Raj Yog in the Lo Shu grid?', 'A complete line through the centre of the grid: 4-5-6 is the Golden Raj Yog (success) and 2-5-8 is the Silver Raj Yog (property). Each strengthens that area of life.'], hi: ['लो शू ग्रिड में राज योग क्या है?', 'ग्रिड के केंद्र से गुज़रने वाली पूरी रेखा: 4-5-6 स्वर्ण राज योग (सफलता) है और 2-5-8 रजत राज योग (संपत्ति) है। दोनों जीवन के उस क्षेत्र को मज़बूत करते हैं।'] },
    ],
  },
  {
    slug: 'mobile-number-numerology', serviceCode: 'SVC_MOBILE_NUMBER',
    menu: { en: 'Mobile Number Numerology', hi: 'मोबाइल नंबर अंक ज्योतिष' }, menuSub: { en: 'Lucky mobile number selection', hi: 'शुभ मोबाइल नंबर चयन' },
    title: 'Lucky Mobile Number Numerology – Acharya Nandram',
    description: 'Lucky mobile number by date of birth: Acharya Nandram checks your total, digit pairs and last four digits and helps you choose a number that suits you.',
    h1: { en: 'Lucky Mobile Number Numerology', hi: 'शुभ मोबाइल नंबर अंक ज्योतिष' },
    intro: {
      en: ['You use your mobile number many times a day, and in business it is how clients reach you. Its total should be friendly with your Moolank and Bhagyank, and difficult digit pairs such as 4-8 are best avoided.', 'Check your current number for free below. For help choosing a new number – or choosing between numbers your operator offers – book a mobile number selection.'],
      hi: ['आप अपना मोबाइल नंबर दिन में कई बार उपयोग करते हैं, और व्यवसाय में ग्राहक इसी से आप तक पहुँचते हैं। इसका योग आपके मूलांक और भाग्यांक का मित्र होना चाहिए, और 4-8 जैसी कठिन अंक-जोड़ियों से बचना अच्छा है।', 'नीचे अपना वर्तमान नंबर मुफ़्त जाँचें। नया नंबर चुनने – या ऑपरेटर द्वारा दिए गए नंबरों में से चुनने – में मदद के लिए मोबाइल नंबर चयन बुक करें।'],
    },
    forWho: { en: ['You are buying a new SIM or business number', 'Your current number scored low in the free check', 'You run a business and clients call you on mobile', 'You want to compare a few numbers before choosing'], hi: ['आप नया सिम या व्यवसायिक नंबर ले रहे हैं', 'मुफ़्त जाँच में आपके वर्तमान नंबर का स्कोर कम आया', 'आप व्यवसाय चलाते हैं और ग्राहक आपको मोबाइल पर कॉल करते हैं', 'आप चुनने से पहले कुछ नंबरों की तुलना करना चाहते हैं'] },
    calculator: { kind: 'mobile', title: { en: 'Free mobile number check', hi: 'मुफ़्त मोबाइल नंबर जाँच' } },
    related: [{ href: '/calculators/vehicle-number-numerology', label: { en: 'Vehicle number numerology', hi: 'वाहन नंबर अंक ज्योतिष' } }, { href: '/calculators/house-number-numerology', label: { en: 'House number numerology', hi: 'मकान नंबर अंक ज्योतिष' } }],
    faq: [
      { en: ['Which part of the mobile number matters most?', 'The total of all ten digits, the digit pairs and the last four digits, all compared with your date of birth.'], hi: ['मोबाइल नंबर का कौन-सा हिस्सा सबसे महत्वपूर्ण है?', 'सभी दस अंकों का योग, अंक-जोड़ियाँ और अंतिम चार अंक – सबकी तुलना आपकी जन्म तिथि से।'] },
      { en: ['Should I change my number if it scores low?', 'Not always. If changing is difficult, remedies and a supportive second number can help. We advise case by case.'], hi: ['यदि स्कोर कम आए तो क्या नंबर बदल दूँ?', 'हमेशा नहीं। यदि बदलना कठिन हो तो उपाय और एक सहायक दूसरा नंबर मदद कर सकते हैं। हम हर स्थिति के अनुसार सलाह देते हैं।'] },
      { en: ['Can you check numbers I have shortlisted?', 'Yes. Send up to five numbers in the notes while booking and we will tell you the best one for you.'], hi: ['क्या आप मेरे चुने हुए नंबर जाँच सकते हैं?', 'हाँ। बुकिंग के समय टिप्पणी में अधिकतम पाँच नंबर भेजें, हम बताएँगे कि आपके लिए कौन-सा सबसे अच्छा है।'] },
    ],
  },
  {
    slug: 'baby-name-numerology', serviceCode: 'SVC_BABY_NAME',
    menu: { en: 'Baby Name Suggestion', hi: 'शिशु नाम सुझाव' }, menuSub: { en: 'Lucky names for your baby\'s date of birth', hi: 'शिशु की जन्म तिथि के अनुसार शुभ नाम' },
    title: 'Baby Name Numerology – Lucky Baby Names by DOB',
    description: 'Baby name suggestions by numerology: meaningful names whose numbers suit your baby\'s date of birth, in your preferred letters, by Acharya Nandram.',
    h1: { en: 'Baby Name Numerology', hi: 'शिशु नाम अंक ज्योतिष' },
    intro: {
      en: [
        'A name stays with a child for life. In numerology, a name whose number is friendly with the child\'s Moolank and Bhagyank supports confidence, health and growth.',
        'Your child\'s nickname (pet name / calling name) is just as important as their formal school or birth-certificate name. In Vedic and Chaldean numerology, the name a child hears and responds to dozens of times every day at home creates their active daily sound vibration. If a nickname carries an unfriendly compound number, it can weaken the support of an auspicious formal name — which is why Acharya Nandram checks and harmonises both.',
        'Tell us the date of birth, whether you are choosing a Formal Name, a Nickname, or both, your preferred starting letters or sounds and any family traditions. Acharya Nandram shortlists meaningful names that suit the numbers – and you choose.',
      ],
      hi: [
        'नाम जीवनभर बच्चे के साथ रहता है। अंक ज्योतिष में ऐसा नाम जिसका अंक बच्चे के मूलांक और भाग्यांक का मित्र हो, आत्मविश्वास, स्वास्थ्य और विकास में सहायक होता है।',
        'बच्चे का निकनेम (पुकारने का नाम) भी उसके औपचारिक या स्कूल के नाम जितना ही महत्वपूर्ण होता है। वैदिक और कैल्डियन अंक ज्योतिष के अनुसार, घर में जिस नाम से बच्चे को दिन भर बार-बार पुकारा जाता है, वही उसकी सक्रिय दैनिक ध्वनि-तरंग (vibration) बनाता है। यदि निकनेम का अंक जन्म तिथि के अनुकूल न हो, तो वह शुभ औपचारिक नाम के सकारात्मक प्रभाव को भी कम कर सकता है — इसलिए आचार्य नंदराम दोनों नामों का सामंजस्य जाँचते हैं।',
        'हमें जन्म तिथि, औपचारिक नाम या निकनेम की आवश्यकता, आपके पसंदीदा आरंभिक अक्षर या ध्वनियाँ और पारिवारिक परंपराएँ बताएँ। आचार्य नंदराम अंकों के अनुकूल अर्थपूर्ण नाम चुनते हैं – और अंतिम चयन आप करते हैं।',
      ],
    },
    forWho: { en: ['Parents naming a newborn (Formal Name & Nickname)', 'Families following a starting-letter tradition', 'Parents who want a name that is modern and meaningful', 'Anyone checking a formal name or child nickname already chosen'], hi: ['नवजात का नाम (औपचारिक व निकनेम) रखने वाले माता-पिता', 'आरंभिक अक्षर की परंपरा मानने वाले परिवार', 'आधुनिक और अर्थपूर्ण नाम चाहने वाले माता-पिता', 'पहले से चुना हुआ औपचारिक नाम या निकनेम जाँचने वाले'] },
    calculator: { kind: 'name', title: { en: 'Check a name or nickname you like (free)', hi: 'पसंदीदा नाम या निकनेम जाँचें (मुफ़्त)' } },
    related: [{ href: '/name-numerology', label: { en: 'Name numerology', hi: 'नाम अंक ज्योतिष' } }, { href: '/calculators/moolank-calculator', label: { en: 'Moolank calculator', hi: 'मूलांक कैलकुलेटर' } }],
    faq: [
      { en: ['Why is a child\'s nickname important in numerology?', 'A child is called by their nickname dozens of times every day at home, so its sound vibration directly shapes their daily mood, confidence and energy. Checking both the Formal Name and Nickname ensures there is no hidden clash with their Moolank or Bhagyank.'], hi: ['अंक ज्योतिष में बच्चे का निकनेम (पुकारने का नाम) क्यों महत्वपूर्ण है?', 'घर में बच्चे को दिन में दर्जनों बार उसके निकनेम से पुकारा जाता है, इसलिए उस नाम की ध्वनि-ऊर्जा सीधे उसके स्वभाव, आत्मविश्वास और ऊर्जा को प्रभावित करती है। औपचारिक नाम और निकनेम दोनों की जाँच करने से मूलांक या भाग्यांक के साथ कोई टकराव नहीं रहता।'] },
      { en: ['Can you suggest names before the baby is born?', 'The date of birth is needed for an exact match. You can book now and send the date after the birth.'], hi: ['क्या बच्चे के जन्म से पहले नाम सुझा सकते हैं?', 'सटीक मेल के लिए जन्म तिथि ज़रूरी है। आप अभी बुक कर सकते हैं और जन्म के बाद तिथि भेज सकते हैं।'] },
      { en: ['Do you consider the starting letter from the horoscope?', 'Yes. Mention the letters or syllables suggested by your family astrologer and we will work within them.'], hi: ['क्या आप कुंडली के अनुसार आरंभिक अक्षर का ध्यान रखते हैं?', 'हाँ। अपने पारिवारिक ज्योतिषी द्वारा सुझाए अक्षर या शब्दांश बताएँ, हम उन्हीं में नाम चुनेंगे।'] },
      { en: ['How many names will I get?', 'Seven shortlisted names with meanings and their numbers, plus guidance for both formal name and nickname harmony.'], hi: ['मुझे कितने नाम मिलेंगे?', 'अर्थ और अंकों सहित सात चुने हुए नाम, साथ ही औपचारिक नाम और निकनेम के सामंजस्य का मार्गदर्शन।'] },
    ],
  },
  {
    slug: 'couple-compatibility-report', serviceCode: 'SVC_COUPLE',
    menu: { en: 'Couple Compatibility Report', hi: 'जोड़ी अनुकूलता रिपोर्ट' }, menuSub: { en: 'Marriage and relationship matching', hi: 'विवाह और रिश्ते का मिलान' },
    title: 'Couple Compatibility Report – Marriage Numerology',
    description: 'Numerology compatibility for marriage: Moolank, Bhagyank and name harmony, combined Lo Shu grid, favourable marriage dates and remedies, by Acharya Nandram.',
    h1: { en: 'Couple Compatibility Report', hi: 'जोड़ी अनुकूलता रिपोर्ट' },
    intro: {
      en: ['Numerology looks at how two people\'s numbers support or challenge each other: the Moolank shows day-to-day nature, the Bhagyank the direction of life, and the combined Lo Shu grid what each partner brings.', 'The report is useful before marriage or engagement and also for couples who want to understand each other better. It closes with favourable dates and simple remedies.'],
      hi: ['अंक ज्योतिष देखता है कि दो लोगों के अंक एक-दूसरे का साथ कैसे देते या चुनौती देते हैं: मूलांक रोज़मर्रा का स्वभाव, भाग्यांक जीवन की दिशा, और संयुक्त लो शू ग्रिड बताता है कि हर साथी क्या जोड़ता है।', 'यह रिपोर्ट विवाह या सगाई से पहले उपयोगी है, और उन दंपतियों के लिए भी जो एक-दूसरे को बेहतर समझना चाहते हैं। अंत में शुभ तिथियाँ और सरल उपाय दिए जाते हैं।'],
    },
    forWho: { en: ['Couples planning engagement or marriage', 'Families matching a proposal', 'Married couples facing repeated friction', 'Anyone choosing a wedding date'], hi: ['सगाई या विवाह की योजना बना रहे जोड़े', 'रिश्ते का मिलान कर रहे परिवार', 'बार-बार टकराव का सामना कर रहे विवाहित दंपति', 'विवाह की तिथि चुन रहे लोग'] },
    related: [{ href: '/reading', label: { en: 'Free couple reading', hi: 'मुफ़्त जोड़ी रीडिंग' } }, { href: '/mulank', label: { en: 'Mulank compatibility table', hi: 'मूलांक अनुकूलता तालिका' } }],
    faq: [
      { en: ['Is numerology matching the same as kundli matching?', 'No. Kundli matching uses the birth chart; numerology uses dates of birth and names. Many families use both.'], hi: ['क्या अंक ज्योतिष मिलान कुंडली मिलान जैसा ही है?', 'नहीं। कुंडली मिलान जन्म कुंडली से होता है; अंक ज्योतिष जन्म तिथि और नाम से। कई परिवार दोनों का उपयोग करते हैं।'] },
      { en: ['What if our numbers are not compatible?', 'Few couples are perfect matches. The report explains where care is needed and gives remedies for balance.'], hi: ['यदि हमारे अंक अनुकूल न हों तो?', 'बहुत कम जोड़ियों का पूर्ण मेल होता है। रिपोर्ट बताती है कि कहाँ सावधानी चाहिए और संतुलन के उपाय देती है।'] },
      { en: ['Do you suggest marriage dates?', 'Yes – favourable dates of the month and favourable years for both partners.'], hi: ['क्या आप विवाह की तिथियाँ सुझाते हैं?', 'हाँ – दोनों साथियों के लिए महीने की शुभ तिथियाँ और शुभ वर्ष।'] },
    ],
  },
  {
    slug: 'business-name-numerology', serviceCode: 'SVC_BUSINESS_NAME',
    menu: { en: 'Business Name Numerology', hi: 'व्यवसाय नाम अंक ज्योतिष' }, menuSub: { en: 'Brand names, launch dates, business numbers', hi: 'ब्रांड नाम, लॉन्च तिथि, व्यवसायिक अंक' },
    title: 'Business Name Numerology – Lucky Brand Name',
    description: 'Business name numerology by Acharya Nandram: check proposed company and brand names against the owner\'s date of birth, with lucky spellings and launch dates.',
    h1: { en: 'Business Name Numerology', hi: 'व्यवसाय नाम अंक ज्योतिष' },
    intro: {
      en: ['A business name is said thousands of times – by customers, on invoices and online. Numerology checks whether its number supports the owner\'s Moolank and Bhagyank before you register, print or launch.', 'Send the names you are considering. You get the best options with their numbers, spelling tweaks, launch dates and supportive totals for your business mobile number.'],
      hi: ['व्यवसाय का नाम हज़ारों बार बोला जाता है – ग्राहकों द्वारा, इनवॉइस पर और ऑनलाइन। पंजीकरण, छपाई या लॉन्च से पहले अंक ज्योतिष जाँचता है कि इसका अंक मालिक के मूलांक और भाग्यांक का साथ देता है या नहीं।', 'जिन नामों पर आप विचार कर रहे हैं, वे भेजें। आपको अंकों सहित सर्वोत्तम विकल्प, वर्तनी में सुधार, लॉन्च की तिथियाँ और व्यवसायिक मोबाइल नंबर के सहायक योग मिलेंगे।'],
    },
    forWho: { en: ['Founders registering a new company or shop', 'Businesses planning a rebrand', 'Professionals naming a clinic, studio or practice', 'Anyone choosing a launch date'], hi: ['नई कंपनी या दुकान पंजीकृत करने वाले संस्थापक', 'रीब्रांड की योजना बना रहे व्यवसाय', 'क्लिनिक, स्टूडियो या प्रैक्टिस का नाम रखने वाले पेशेवर', 'लॉन्च की तिथि चुन रहे लोग'] },
    calculator: { kind: 'name', title: { en: 'Check a business name (free)', hi: 'व्यवसाय का नाम जाँचें (मुफ़्त)' } },
    related: [{ href: '/name-numerology', label: { en: 'Personal name numerology', hi: 'व्यक्तिगत नाम अंक ज्योतिष' } }, { href: '/mobile-number-numerology', label: { en: 'Business mobile number', hi: 'व्यवसायिक मोबाइल नंबर' } }],
    faq: [
      { en: ['Whose date of birth is used?', 'The main owner\'s. For partnerships, mention every partner\'s date of birth in the notes.'], hi: ['किसकी जन्म तिथि उपयोग होती है?', 'मुख्य मालिक की। साझेदारी में टिप्पणी में हर साझेदार की जन्म तिथि लिखें।'] },
      { en: ['Can you check an existing business name?', 'Yes. If the number does not suit you, we suggest small spelling changes or a tagline rather than a full rename.'], hi: ['क्या आप मौजूदा व्यवसाय का नाम जाँच सकते हैं?', 'हाँ। यदि अंक अनुकूल न हो तो पूरा नाम बदलने के बजाय वर्तनी में छोटे बदलाव या टैगलाइन सुझाते हैं।'] },
      { en: ['Do you check domain and trademark availability?', 'No – please check those yourself or with your lawyer before finalising.'], hi: ['क्या आप डोमेन और ट्रेडमार्क की उपलब्धता जाँचते हैं?', 'नहीं – अंतिम निर्णय से पहले इन्हें स्वयं या अपने वकील से जाँचें।'] },
    ],
  },
  {
    slug: 'business-numerology-report', serviceCode: 'SVC_BUSINESS_COMPLETE',
    menu: { en: 'Complete Business Numerology Report', hi: 'संपूर्ण व्यवसाय अंक ज्योतिष रिपोर्ट' }, menuSub: { en: 'Name, brand, partners, growth cycle, CEO', hi: 'नाम, ब्रांड, साझेदार, विकास चक्र, सीईओ' },
    title: 'Complete Business Numerology Report – Acharya Nandram',
    description: 'Business numerology for name selection, brand name correction, startup dates, partner compatibility and entrepreneur numerology. Get your personalised report.',
    h1: { en: 'Complete Business Numerology Report', hi: 'संपूर्ण व्यवसाय अंक ज्योतिष रिपोर्ट' },
    intro: {
      en: ['Discover business numerology services for business name selection, brand name correction, startup dates, partnership compatibility and entrepreneur numerology. Get your personalized business numerology report.', 'One report covers the business and the person running it: Business Name Analysis, Business Name Correction, Brand & Logo Numerology, Business Partner Compatibility, a Business growth cycle forecast and a CEO Numerology Report – with remedies and a 90-day action plan, prepared by Acharya Nandram.'],
      hi: ['व्यवसाय नाम चयन, ब्रांड नाम सुधार, स्टार्टअप तिथि, साझेदारी अनुकूलता और उद्यमी अंक ज्योतिष के लिए व्यवसाय अंक ज्योतिष सेवाएँ जानें। अपनी व्यक्तिगत व्यवसाय अंक ज्योतिष रिपोर्ट प्राप्त करें।', 'एक ही रिपोर्ट में व्यवसाय और उसे चलाने वाले व्यक्ति, दोनों: व्यवसाय नाम विश्लेषण, व्यवसाय नाम सुधार, ब्रांड और लोगो अंक ज्योतिष, व्यवसाय साझेदार अनुकूलता, व्यवसाय विकास चक्र पूर्वानुमान और सीईओ अंक ज्योतिष रिपोर्ट – उपायों और 90-दिन की कार्य-योजना के साथ, आचार्य नंदराम द्वारा तैयार।'],
    },
    forWho: {
      en: ['Founders choosing a company, shop or brand name', 'Businesses planning a rebrand, new logo or name correction', 'Partners starting or restructuring a partnership', 'Owners planning an expansion, new branch or launch date', 'Entrepreneurs and CEOs who want a numerology view of their leadership'],
      hi: ['कंपनी, दुकान या ब्रांड का नाम चुन रहे संस्थापक', 'रीब्रांड, नया लोगो या नाम सुधार की योजना बना रहे व्यवसाय', 'साझेदारी शुरू या पुनर्गठित कर रहे साझेदार', 'विस्तार, नई शाखा या लॉन्च तिथि की योजना बना रहे मालिक', 'अपने नेतृत्व का अंक ज्योतिषीय दृष्टिकोण चाहने वाले उद्यमी और सीईओ'],
    },
    calculator: { kind: 'name', title: { en: 'Check a business name (free)', hi: 'व्यवसाय का नाम जाँचें (मुफ़्त)' } },
    related: [{ href: '/business-compatibility-numerology', label: { en: 'Which business suits you – 1000+ categories', hi: 'कौन-सा व्यवसाय शुभ – 1000+ श्रेणियाँ' } }, { href: '/business-name-numerology', label: { en: 'Business name numerology only', hi: 'केवल व्यवसाय नाम अंक ज्योतिष' } }, { href: '/blog/business-name-numerology-guide-lucky-company-name', label: { en: 'Guide: choosing a lucky business name', hi: 'मार्गदर्शिका: शुभ व्यवसाय नाम चुनना' } }],
    faq: [
      { en: ['What does the Complete Business Numerology Report include?', 'Business Name Analysis, Business Name Correction, Brand & Logo Numerology, Business Partner Compatibility, a 9-year Business growth cycle forecast and a CEO Numerology Report for the owner, with remedies and a 90-day action plan.'], hi: ['संपूर्ण व्यवसाय अंक ज्योतिष रिपोर्ट में क्या शामिल है?', 'व्यवसाय नाम विश्लेषण, व्यवसाय नाम सुधार, ब्रांड और लोगो अंक ज्योतिष, व्यवसाय साझेदार अनुकूलता, 9 वर्षों का व्यवसाय विकास चक्र पूर्वानुमान और मालिक के लिए सीईओ अंक ज्योतिष रिपोर्ट – उपायों और 90-दिन की कार्य-योजना के साथ।'] },
      { en: ['How is it different from Business Name Numerology?', 'Business Name Numerology checks names only. The complete report adds brand and logo guidance, every partner\'s compatibility, the business\'s own growth cycle from its opening date and the CEO pages.'], hi: ['यह व्यवसाय नाम अंक ज्योतिष से कैसे अलग है?', 'व्यवसाय नाम अंक ज्योतिष केवल नाम जाँचता है। संपूर्ण रिपोर्ट में ब्रांड और लोगो मार्गदर्शन, हर साझेदार की अनुकूलता, शुरुआत की तिथि से व्यवसाय का अपना विकास चक्र और सीईओ पृष्ठ भी हैं।'] },
      { en: ['What details do I need?', 'The owner\'s name and date of birth, the business names you use or are considering, and – if you have them – the type of business, the opening date, partners\' names and dates of birth, brand colours or tagline and the business mobile number.'], hi: ['मुझे कौन-से विवरण चाहिए?', 'मालिक का नाम और जन्म तिथि, जिन व्यवसाय नामों का आप उपयोग करते हैं या विचार कर रहे हैं, और – यदि हों तो – व्यवसाय का प्रकार, शुरुआत की तिथि, साझेदारों के नाम और जन्म तिथि, ब्रांड रंग या टैगलाइन और व्यवसायिक मोबाइल नंबर।'] },
      { en: ['Is this financial or legal advice?', 'No. Numerology guides names, timing and direction. Please check market demand, registration, trademarks and finances with the right professionals.'], hi: ['क्या यह वित्तीय या कानूनी सलाह है?', 'नहीं। अंक ज्योतिष नाम, समय और दिशा में मार्गदर्शन देता है। बाज़ार की माँग, पंजीकरण, ट्रेडमार्क और वित्त की जाँच उपयुक्त विशेषज्ञों से करें।'] },
    ],
  },
  {
    slug: 'business-compatibility-numerology', serviceCode: 'SVC_BUSINESS_COMPAT',
    menu: { en: 'Business Compatibility', hi: 'व्यवसाय अनुकूलता' }, menuSub: { en: 'Which business suits your DOB – 1000+ categories', hi: 'जन्म तिथि से कौन-सा व्यवसाय शुभ – 1000+ श्रेणियाँ' },
    title: 'Business Compatibility by Date of Birth – 1000+ Businesses',
    description: 'Which business suits you as per numerology? Your date of birth checked against 1000+ business categories, with ranking, timing, name and remedies. Report available.',
    h1: { en: 'Business Compatibility as per Date of Birth', hi: 'जन्म तिथि के अनुसार व्यवसाय अनुकूलता' },
    intro: {
      en: ['Two people can open the same shop in the same market and get very different results. In numerology, a business does well for you when its ruling numbers are friendly with your Moolank and Bhagyank and are present in your Lo Shu grid.', 'We score your date of birth and name against more than 1000 business categories – from a kirana store, café or boutique to a pharmacy, CA practice, software company, transport fleet or petrol pump – and Acharya Nandram prepares a report with your best matches, a verdict on the businesses you are already considering, the right years to start and practical remedies.'],
      hi: ['एक ही बाज़ार में एक ही दुकान खोलकर दो लोगों को बहुत अलग परिणाम मिल सकते हैं। अंक ज्योतिष में कोई व्यवसाय आपके लिए तब अच्छा चलता है जब उसके स्वामी अंक आपके मूलांक और भाग्यांक के मित्र हों और आपके लो शू ग्रिड में उपस्थित हों।', 'हम आपकी जन्म तिथि और नाम का 1000 से अधिक व्यवसाय श्रेणियों से मिलान करते हैं – किराना, कैफ़े या बुटीक से लेकर फ़ार्मेसी, CA प्रैक्टिस, सॉफ़्टवेयर कंपनी, ट्रांसपोर्ट या पेट्रोल पंप तक – और आचार्य नंदराम आपके सर्वोत्तम विकल्पों, आपके विचाराधीन व्यवसायों पर निर्णय, शुरुआत के सही वर्षों और व्यावहारिक उपायों के साथ रिपोर्ट तैयार करते हैं।'],
    },
    forWho: {
      en: ['You want to start a business but cannot decide which one', 'You are choosing between two or three business ideas', 'Your current business is not growing despite hard work', 'You are planning a second business, franchise or expansion', 'You are leaving a job and want a field that suits your numbers'],
      hi: ['आप व्यवसाय शुरू करना चाहते हैं पर तय नहीं कर पा रहे कि कौन-सा', 'आप दो-तीन व्यवसाय विचारों में से चुन रहे हैं', 'मेहनत के बावजूद आपका वर्तमान व्यवसाय नहीं बढ़ रहा', 'आप दूसरा व्यवसाय, फ़्रैंचाइज़ी या विस्तार की योजना बना रहे हैं', 'आप नौकरी छोड़कर ऐसा क्षेत्र चाहते हैं जो आपके अंकों के अनुकूल हो'],
    },
    related: [{ href: '/business-name-numerology', label: { en: 'Business name numerology', hi: 'व्यवसाय नाम अंक ज्योतिष' } }, { href: '/personal-year-consultancy', label: { en: 'Personal year – when to launch', hi: 'व्यक्तिगत वर्ष – कब शुरू करें' } }, { href: '/mobile-number-numerology', label: { en: 'Business mobile number', hi: 'व्यवसायिक मोबाइल नंबर' } }],
    faq: [
      { en: ['How do you find which business suits my date of birth?', 'Every business category is linked to its ruling planets and numbers (for example 5 Mercury for trade and communication, 6 Venus for beauty, food and luxury, 8 Saturn for property, oil and machinery). Each one is scored against your Bhagyank, Moolank, name number and the numbers present or missing in your Lo Shu grid, then adjusted for the capital and risk you are comfortable with.'], hi: ['आप कैसे पता करते हैं कि कौन-सा व्यवसाय मेरी जन्म तिथि के अनुकूल है?', 'हर व्यवसाय श्रेणी अपने स्वामी ग्रहों और अंकों से जुड़ी है (जैसे व्यापार और संचार के लिए 5 बुध, सौंदर्य, भोजन और विलासिता के लिए 6 शुक्र, संपत्ति, तेल और मशीनरी के लिए 8 शनि)। हर श्रेणी को आपके भाग्यांक, मूलांक, नामांक और लो शू ग्रिड में उपस्थित या अनुपस्थित अंकों से अंक दिए जाते हैं, फिर आपकी पूँजी और जोखिम क्षमता के अनुसार समायोजित किया जाता है।'] },
      { en: ['How many business categories are covered?', 'More than 1000 – retail and trading, food and hospitality, manufacturing, property and construction, IT and media, finance, education, health, agriculture, transport, security and more. You can search the full list on this page.'], hi: ['कितनी व्यवसाय श्रेणियाँ शामिल हैं?', '1000 से अधिक – खुदरा और व्यापार, भोजन और आतिथ्य, विनिर्माण, संपत्ति और निर्माण, IT और मीडिया, वित्त, शिक्षा, स्वास्थ्य, कृषि, परिवहन, सुरक्षा आदि। पूरी सूची आप इसी पृष्ठ पर खोज सकते हैं।'] },
      { en: ['My business is not in the list. Can you still check it?', 'Yes. Write it in the booking form; Acharya Nandram maps it to its ruling numbers and includes it in your report.'], hi: ['मेरा व्यवसाय सूची में नहीं है। क्या फिर भी जाँच होगी?', 'हाँ। बुकिंग फ़ॉर्म में लिखें; आचार्य नंदराम उसे उसके स्वामी अंकों से जोड़कर आपकी रिपोर्ट में शामिल करेंगे।'] },
      { en: ['Is this financial or investment advice?', 'No. Numerology shows which fields come naturally to you and when the timing is supportive. Please check market demand, licences and finances with the right professionals before investing.'], hi: ['क्या यह वित्तीय या निवेश सलाह है?', 'नहीं। अंक ज्योतिष बताता है कि कौन-से क्षेत्र आपके स्वभाव के अनुकूल हैं और कब समय सहायक है। निवेश से पहले बाज़ार की माँग, लाइसेंस और वित्त की जाँच उपयुक्त विशेषज्ञों से करें।'] },
      { en: ['Can partners get a joint business report?', 'Yes. Mention each partner\'s name and date of birth in the notes; Acharya Nandram checks each partner\'s numbers and notes which of your shortlisted businesses suit the partnership.'], hi: ['क्या साझेदार संयुक्त व्यवसाय रिपोर्ट ले सकते हैं?', 'हाँ। टिप्पणी में हर साझेदार का नाम और जन्म तिथि लिखें; आचार्य नंदराम हर साझेदार के अंक जाँचकर बताएँगे कि आपके चुने हुए व्यवसायों में से कौन-से साझेदारी के अनुकूल हैं।'] },
    ],
  },
  {
    slug: 'personal-year-consultancy', serviceCode: 'SVC_PERSONAL_YEAR',
    menu: { en: 'Personal Year Consultancy', hi: 'व्यक्तिगत वर्ष परामर्श' }, menuSub: { en: 'Plan the year ahead, month by month', hi: 'आने वाले वर्ष की माह-दर-माह योजना' },
    title: 'Personal Year Numerology Consultancy – Year Ahead',
    description: 'Personal year consultancy by Acharya Nandram: your year theme, month-by-month guidance, best dates for big decisions and remedies. Free calculator.',
    h1: { en: 'Personal Year Consultancy', hi: 'व्यक्तिगत वर्ष परामर्श' },
    intro: {
      en: ['Each year from birthday to birthday carries a number from 1 to 9 – a year to begin, to build, to rest, to finish. Working with that rhythm makes decisions easier and timing better.', 'Find your personal year free below. In a consultation Acharya Nandram maps the next twelve months for you and picks good dates for the decisions you are planning.'],
      hi: ['जन्मदिन से जन्मदिन तक हर वर्ष का 1 से 9 तक एक अंक होता है – शुरुआत, निर्माण, विश्राम या समापन का वर्ष। इस लय के साथ चलने से निर्णय आसान और समय बेहतर होता है।', 'नीचे अपना व्यक्तिगत वर्ष मुफ़्त जानें। परामर्श में आचार्य नंदराम आपके लिए अगले बारह महीनों का खाका बनाते हैं और आपके नियोजित निर्णयों के लिए अच्छी तिथियाँ चुनते हैं।'],
    },
    forWho: { en: ['You are planning a job change, move, launch or wedding', 'You start the year and want a clear plan', 'You feel the timing of your efforts is off', 'You want answers to your own questions'], hi: ['आप नौकरी बदलने, स्थान बदलने, लॉन्च या विवाह की योजना बना रहे हैं', 'वर्ष की शुरुआत में आप स्पष्ट योजना चाहते हैं', 'आपको लगता है कि आपके प्रयासों का समय ठीक नहीं बैठ रहा', 'आप अपने प्रश्नों के उत्तर चाहते हैं'] },
    calculator: { kind: 'personalYear', title: { en: 'Find your personal year (free)', hi: 'अपना व्यक्तिगत वर्ष जानें (मुफ़्त)' } },
    related: [{ href: '/calculators/personal-year-calculator', label: { en: 'Personal year calculator', hi: 'व्यक्तिगत वर्ष कैलकुलेटर' } }, { href: '/personal-numerology-report', label: { en: 'Personal numerology report', hi: 'व्यक्तिगत अंक ज्योतिष रिपोर्ट' } }],
    faq: [
      { en: ['When does my personal year change?', 'On your birthday – this site follows the traditional birthday-to-birthday method.'], hi: ['मेरा व्यक्तिगत वर्ष कब बदलता है?', 'आपके जन्मदिन पर – यह साइट पारंपरिक जन्मदिन-से-जन्मदिन विधि मानती है।'] },
      { en: ['How is the consultation done?', 'By phone or Telegram (@MYNUMEROLOGIST8) at a time agreed with you, with a written summary of the month-by-month guidance.'], hi: ['परामर्श कैसे होता है?', 'आपके साथ तय समय पर फ़ोन या Telegram (@MYNUMEROLOGIST8) द्वारा, माह-दर-माह मार्गदर्शन के लिखित सारांश के साथ।'] },
      { en: ['Which personal years are best for new beginnings?', 'Years 1, 3, 5 and 6 are usually supportive, but your Moolank and Bhagyank change the picture – that is what the consultation checks.'], hi: ['नई शुरुआत के लिए कौन-से व्यक्तिगत वर्ष अच्छे हैं?', 'वर्ष 1, 3, 5 और 6 सामान्यतः सहायक होते हैं, पर आपके मूलांक और भाग्यांक से तस्वीर बदलती है – परामर्श यही जाँचता है।'] },
    ],
  },
  {
    slug: 'signature-analysis', serviceCode: 'SVC_SIGNATURE',
    menu: { en: 'Signature Analysis', hi: 'हस्ताक्षर विश्लेषण' }, menuSub: { en: 'Read & correct your signature', hi: 'हस्ताक्षर की रीडिंग और सुधार' },
    title: 'Signature Analysis & Correction – Numerology + Graphology',
    description: 'Signature analysis by Acharya Nandram: baseline, slant, first letter, cutting strokes and your signed-name number checked, with a corrected signature, start dates and a PDF report. Free instant check.',
    h1: { en: 'Signature Analysis & Correction', hi: 'हस्ताक्षर विश्लेषण और सुधार' },
    intro: {
      en: ['You sign your name on cheques, contracts and forms thousands of times. In graphology the signature shows how you present yourself to the world – your confidence, energy and outlook – and in Indian numerology the name you sign carries its own number, which should be friendly to your Moolank and Bhagyank.', 'Acharya Nandram reads your signature on both levels: 11 visual features (baseline, slant, size, first letter, strokes cutting the name, ending, dots and more) and the numerology of your signed name and first letter. You receive a designed PDF report with a corrected signature, the best way to sign your name, start dates and a 21-day practice chart.'],
      hi: ['आप चेक, अनुबंध और फ़ॉर्म पर हज़ारों बार अपना नाम लिखते हैं। हस्तलेख विज्ञान में हस्ताक्षर दिखाता है कि आप दुनिया के सामने स्वयं को कैसे प्रस्तुत करते हैं – आपका आत्मविश्वास, ऊर्जा और दृष्टिकोण – और भारतीय अंक ज्योतिष में आप जो नाम लिखते हैं उसका अपना अंक होता है, जिसे आपके मूलांक और भाग्यांक का मित्र होना चाहिए।', 'आचार्य नंदराम आपके हस्ताक्षर को दोनों स्तरों पर पढ़ते हैं: 11 दृश्य विशेषताएँ (आधार रेखा, झुकाव, आकार, पहला अक्षर, नाम को काटती रेखाएँ, अंत, बिंदु आदि) और आपके हस्ताक्षर-नाम व पहले अक्षर का अंक ज्योतिष। आपको सुधारे हुए हस्ताक्षर, नाम लिखने के सबसे अच्छे तरीके, शुभ तिथियों और 21 दिन के अभ्यास चार्ट के साथ डिज़ाइन की हुई PDF रिपोर्ट मिलती है।'],
    },
    forWho: {
      en: ['Your work is good but recognition and growth are slow', 'You are starting a business, a new job or opening a bank account', 'Your signature falls downward, ends with a dot or has a line through the name', 'You sign only initials or a scribble and want something stronger', 'Your name was corrected and your signature should match it'],
      hi: ['आपका काम अच्छा है पर पहचान और प्रगति धीमी है', 'आप व्यवसाय, नई नौकरी या नया बैंक खाता शुरू कर रहे हैं', 'आपका हस्ताक्षर नीचे गिरता है, बिंदु पर ख़त्म होता है या नाम को कोई रेखा काटती है', 'आप केवल आद्याक्षर या घसीटा लिखते हैं और कुछ बेहतर चाहते हैं', 'आपके नाम में सुधार हुआ है और हस्ताक्षर उसी से मेल खाना चाहिए'],
    },
    related: [{ href: '/name-numerology', label: { en: 'Name correction', hi: 'नाम सुधार' } }, { href: '/personal-numerology-report', label: { en: 'Personal numerology report', hi: 'व्यक्तिगत अंक ज्योतिष रिपोर्ट' } }, { href: '/business-name-numerology', label: { en: 'Business name numerology', hi: 'व्यवसाय नाम अंक ज्योतिष' } }],
    faq: [
      { en: ['What do I need to send?', 'Your full name, the name as you sign it, date of birth and 2–3 photos of your normal signature on plain white paper (taken straight from above in good light). After booking you can send the photos on Telegram (@MYNUMEROLOGIST8).'], hi: ['मुझे क्या भेजना होगा?', 'आपका पूरा नाम, जैसे आप हस्ताक्षर में नाम लिखते हैं, जन्म तिथि और सादे सफ़ेद काग़ज़ पर आपके सामान्य हस्ताक्षर की 2–3 फ़ोटो (ऊपर से सीधी, अच्छी रोशनी में)। बुकिंग के बाद फ़ोटो Telegram (@MYNUMEROLOGIST8) पर भेज सकते हैं।'] },
      { en: ['What exactly is checked in my signature?', 'Baseline direction, slant, size, the first letter, legibility, pen pressure, underline or lines cutting the name, the ending stroke, dots and full stops, spacing and whether the signature is enclosed. Each is measured from the image and read by Acharya Nandram, then matched with the numerology of your signed name.'], hi: ['मेरे हस्ताक्षर में क्या-क्या जाँचा जाता है?', 'आधार रेखा की दिशा, झुकाव, आकार, पहला अक्षर, पठनीयता, क़लम का दबाव, अंडरलाइन या नाम को काटती रेखा, अंतिम स्ट्रोक, बिंदु और पूर्ण विराम, दूरी और हस्ताक्षर घेरे में है या नहीं। हर विशेषता चित्र से मापी जाती है और आचार्य नंदराम द्वारा पढ़ी जाती है, फिर आपके हस्ताक्षर-नाम के अंक ज्योतिष से मिलाई जाती है।'] },
      { en: ['Should I change my bank or legal signature?', 'Start the new signature on personal and new documents first. Change bank, PAN or legal signatures only through the proper process with the bank or office; the report tells you how to practise until the new signature is natural.'], hi: ['क्या मुझे बैंक या कानूनी हस्ताक्षर बदलना चाहिए?', 'नया हस्ताक्षर पहले व्यक्तिगत और नए दस्तावेज़ों पर शुरू करें। बैंक, PAN या कानूनी हस्ताक्षर केवल बैंक या कार्यालय की उचित प्रक्रिया से ही बदलें; रिपोर्ट बताती है कि नया हस्ताक्षर स्वाभाविक होने तक अभ्यास कैसे करें।'] },
      { en: ['How long until the new signature works?', 'Traditionally the new signature is practised daily for 21 days, starting on the day of your ruling planet. Results depend on your effort and circumstances – a signature supports you, it does not replace hard work.'], hi: ['नया हस्ताक्षर कितने समय में असर करता है?', 'परंपरागत रूप से नया हस्ताक्षर आपके स्वामी ग्रह के दिन से शुरू करके 21 दिन रोज़ अभ्यास किया जाता है। परिणाम आपके प्रयास और परिस्थितियों पर निर्भर करते हैं – हस्ताक्षर साथ देता है, मेहनत का स्थान नहीं लेता।'] },
      { en: ['Can I get the report in Hindi?', 'Yes – English, Hindi or Hinglish. Mention your choice in the notes when booking.'], hi: ['क्या रिपोर्ट हिंदी में मिल सकती है?', 'हाँ – अंग्रेज़ी, हिंदी या हिंग्लिश। बुकिंग करते समय टिप्पणी में अपनी पसंद लिखें।'] },
      { en: ['Is my signature kept private?', 'Yes. Your photos are used only to prepare your report and are not published or shared. The free check on this page runs entirely in your browser – the image is not uploaded.'], hi: ['क्या मेरा हस्ताक्षर निजी रहता है?', 'हाँ। आपकी फ़ोटो केवल आपकी रिपोर्ट तैयार करने के लिए उपयोग होती हैं, न प्रकाशित होती हैं न साझा। इस पृष्ठ की मुफ़्त जाँच पूरी तरह आपके ब्राउज़र में चलती है – चित्र अपलोड नहीं होता।'] },
    ],
  },
  {
    slug: 'destiny-matrix-analysis', serviceCode: 'SVC_DESTINY_MATRIX',
    menu: { en: 'Destiny Matrix Analysis', hi: 'डेस्टिनी मैट्रिक्स विश्लेषण' }, menuSub: { en: '22 arcana – purpose, money, love, karma', hi: '22 आर्काना – उद्देश्य, धन, प्रेम, कर्म' },
    title: 'Destiny Matrix Analysis by Date of Birth – Full Report',
    description: 'Destiny Matrix analysis by date of birth: free chart, then a full report on personality, talents, money and love channels, karmic tail, life purposes and timeline.',
    h1: { en: 'Destiny Matrix Analysis', hi: 'डेस्टिनी मैट्रिक्स विश्लेषण' },
    intro: {
      en: ['The Destiny Matrix turns your date of birth into 22 energies – the Major Arcana – placed on an eight-pointed star. Each point answers a real question: who you are, what you are good at, where money and love come from, which lesson you carry and what you are here to do.', 'See your chart free below. The full analysis reads every point in plain language, shows each energy in its bright and shadow form, and maps your life year by year from birth to 80 – with your current period and the next ten years.'],
      hi: ['डेस्टिनी मैट्रिक्स आपकी जन्म तिथि को 22 ऊर्जाओं – मेजर आर्काना – में बदलकर आठ-कोणीय तारे पर रखती है। हर बिंदु एक वास्तविक प्रश्न का उत्तर देता है: आप कौन हैं, आप किसमें अच्छे हैं, धन और प्रेम कहाँ से आते हैं, आप कौन-सी सीख लेकर आए हैं और आपका जीवन-कार्य क्या है।', 'नीचे अपना चार्ट मुफ़्त देखें। पूरा विश्लेषण हर बिंदु को सरल भाषा में पढ़ता है, हर ऊर्जा का उज्ज्वल और छाया रूप दिखाता है, और जन्म से 80 वर्ष तक आपका जीवन वर्ष-दर-वर्ष दिखाता है – आपकी वर्तमान अवधि और अगले दस वर्षों के साथ।'],
    },
    forWho: {
      en: ['You want to understand your purpose and natural talents', 'Money or relationships keep repeating the same pattern', 'You are at a turning point and want to know what this period of life is about', 'You enjoy Tarot or numerology and want the complete matrix explained', 'You want a deep, written report for yourself or a loved one'],
      hi: ['आप अपना उद्देश्य और स्वाभाविक प्रतिभा समझना चाहते हैं', 'धन या रिश्तों में एक ही पैटर्न बार-बार दोहराता है', 'आप जीवन के मोड़ पर हैं और जानना चाहते हैं कि यह अवधि किस बारे में है', 'आपको टैरो या अंक ज्योतिष पसंद है और आप पूरी मैट्रिक्स की व्याख्या चाहते हैं', 'आप अपने या किसी प्रियजन के लिए गहरी, लिखित रिपोर्ट चाहते हैं'],
    },
    related: [{ href: '/pythagorean-birth-chart', label: { en: 'Pythagorean birth chart', hi: 'पाइथागोरस जन्म चार्ट' } }, { href: '/personal-numerology-report', label: { en: 'Personal numerology report', hi: 'व्यक्तिगत अंक ज्योतिष रिपोर्ट' } }, { href: '/couple-compatibility-report', label: { en: 'Couple compatibility', hi: 'दंपति अनुकूलता' } }],
    faq: [
      { en: ['What is the Destiny Matrix?', 'A method created by Natalia Ladini that combines numerology with the 22 Major Arcana of the Tarot. Your day, month and year of birth become points on an eight-pointed star; every other point is a sum of two points, reduced to a number from 1 to 22.'], hi: ['डेस्टिनी मैट्रिक्स क्या है?', 'नतालिया लादिनी द्वारा बनाई गई पद्धति जो अंक ज्योतिष को टैरो के 22 मेजर आर्काना से जोड़ती है। आपका जन्म दिन, माह और वर्ष आठ-कोणीय तारे के बिंदु बनते हैं; हर दूसरा बिंदु दो बिंदुओं का योग है, जिसे 1 से 22 के बीच लाया जाता है।'] },
      { en: ['How accurate is your calculation?', 'We follow the original Ladini rules: numbers above 22 are reduced by adding their digits (not by subtracting 22, which some free calculators do and which gives a different chart). Our engine is checked against published worked examples for every point, the purposes, the health map and the life timeline.'], hi: ['आपकी गणना कितनी सटीक है?', 'हम मूल लादिनी नियमों का पालन करते हैं: 22 से बड़े अंकों को उनके अंक जोड़कर घटाया जाता है (22 घटाकर नहीं, जैसा कुछ मुफ़्त कैलकुलेटर करते हैं और जिससे चार्ट बदल जाता है)। हमारा इंजन हर बिंदु, उद्देश्य, स्वास्थ्य मानचित्र और जीवन समयरेखा के लिए प्रकाशित उदाहरणों से जाँचा गया है।'] },
      { en: ['Do I need my time or place of birth?', 'No. The Destiny Matrix uses only your date of birth.'], hi: ['क्या जन्म समय या स्थान चाहिए?', 'नहीं। डेस्टिनी मैट्रिक्स केवल आपकी जन्म तिथि का उपयोग करती है।'] },
      { en: ['What is the karmic tail?', 'The three numbers at the bottom of the chart. They describe a pattern you are here to work through – repeating its shadow side brings the same problems back, living its bright side frees you. The report explains yours and what to do.'], hi: ['कर्म-पूँछ क्या है?', 'चार्ट के नीचे के तीन अंक। ये वह पैटर्न बताते हैं जिस पर आपको काम करना है – इसका छाया पक्ष दोहराने से वही समस्याएँ लौटती हैं, उज्ज्वल पक्ष जीने से मुक्ति मिलती है। रिपोर्ट आपकी कर्म-पूँछ और उपाय बताती है।'] },
      { en: ['Is the health map medical advice?', 'No. It is traditional guidance about energy balance. For any health concern please see a qualified doctor.'], hi: ['क्या स्वास्थ्य मानचित्र चिकित्सा सलाह है?', 'नहीं। यह ऊर्जा संतुलन पर पारंपरिक मार्गदर्शन है। किसी भी स्वास्थ्य समस्या के लिए योग्य डॉक्टर से मिलें।'] },
    ],
  },
  {
    slug: 'pythagorean-birth-chart', serviceCode: 'SVC_BIRTH_CHART',
    menu: { en: 'Pythagorean Birth Chart', hi: 'पाइथागोरस जन्म चार्ट' }, menuSub: { en: 'Pythagoras Square – 9 qualities, 8 lines', hi: 'पाइथागोरस वर्ग – 9 गुण, 8 रेखाएँ' },
    title: 'Pythagorean Birth Chart (Pythagoras Square) Analysis',
    description: 'Pythagorean birth chart by date of birth: free Pythagoras Square, then a full analysis of your 9 qualities and 8 life lines – character, energy, health, talent and more.',
    h1: { en: 'Pythagorean Birth Chart Analysis', hi: 'पाइथागोरस जन्म चार्ट विश्लेषण' },
    intro: {
      en: ['The Pythagoras Square – also called the Psychomatrix – is a 3×3 birth chart built from your date of birth and four working numbers. How often each digit appears shows how strongly a quality lives in you: will, energy, interest, health, logic, practical skill, luck, duty and memory.', 'Build your square free below. The full analysis explains every cell and the eight life lines (purpose, family, habits, self-esteem, money, talent, spirituality and temperament), and gives simple practices for the qualities to develop.'],
      hi: ['पाइथागोरस वर्ग – जिसे साइकोमैट्रिक्स भी कहते हैं – आपकी जन्म तिथि और चार कार्य-अंकों से बना 3×3 जन्म चार्ट है। कोई अंक कितनी बार आता है, उससे पता चलता है कि कौन-सा गुण आपमें कितना मज़बूत है: इच्छाशक्ति, ऊर्जा, रुचि, स्वास्थ्य, तर्क, व्यावहारिक कौशल, भाग्य, कर्तव्य और स्मृति।', 'नीचे अपना वर्ग मुफ़्त बनाएँ। पूरा विश्लेषण हर खाने और आठ जीवन रेखाओं (उद्देश्य, परिवार, आदतें, आत्म-सम्मान, धन, प्रतिभा, आध्यात्मिकता और स्वभाव) की व्याख्या करता है और विकसित करने योग्य गुणों के लिए सरल अभ्यास देता है।'],
    },
    forWho: {
      en: ['You want a clear picture of your character and natural abilities', 'Parents who want to understand a child’s talents early', 'Choosing a career or study direction', 'You already know your Lo Shu grid and want a second, detailed view'],
      hi: ['आप अपने चरित्र और स्वाभाविक क्षमताओं की स्पष्ट तस्वीर चाहते हैं', 'माता-पिता जो बच्चे की प्रतिभा जल्दी समझना चाहते हैं', 'करियर या पढ़ाई की दिशा चुनना', 'आप अपनी लो शू ग्रिड जानते हैं और दूसरी, विस्तृत दृष्टि चाहते हैं'],
    },
    related: [{ href: '/destiny-matrix-analysis', label: { en: 'Destiny Matrix analysis', hi: 'डेस्टिनी मैट्रिक्स विश्लेषण' } }, { href: '/lo-shu-grid', label: { en: 'Lo Shu grid analysis', hi: 'लो शू ग्रिड विश्लेषण' } }, { href: '/personal-numerology-report', label: { en: 'Personal numerology report', hi: 'व्यक्तिगत अंक ज्योतिष रिपोर्ट' } }],
    faq: [
      { en: ['How is the Pythagoras Square different from the Lo Shu grid?', 'The Lo Shu grid places only the digits of your date of birth (plus Moolank and Bhagyank) in a magic-square layout. The Pythagoras Square adds four working numbers calculated from the date and reads each cell by how many times the digit appears, plus eight lines.'], hi: ['पाइथागोरस वर्ग लो शू ग्रिड से कैसे अलग है?', 'लो शू ग्रिड जादुई वर्ग के क्रम में केवल जन्म तिथि के अंक (और मूलांक, भाग्यांक) रखती है। पाइथागोरस वर्ग तिथि से निकले चार कार्य-अंक जोड़ता है, हर खाने को अंक कितनी बार आया उससे पढ़ता है, और आठ रेखाएँ भी देखता है।'] },
      { en: ['How are the working numbers calculated?', '1st = sum of all digits of the date; 2nd = sum of the digits of the 1st; 3rd = 1st minus twice the first digit of the day; 4th = sum of the digits of the 3rd. Zeros are not placed in the square.'], hi: ['कार्य-अंक कैसे निकलते हैं?', 'पहला = तिथि के सभी अंकों का योग; दूसरा = पहले के अंकों का योग; तीसरा = पहला घटा जन्म दिन के पहले अंक का दोगुना; चौथा = तीसरे के अंकों का योग। शून्य वर्ग में नहीं रखे जाते।'] },
      { en: ['I was born after 2000 and my square has many empty cells. Is that bad?', 'No. Dates of this century contain more zeros, so squares naturally have fewer digits. Empty cells show qualities to build through life – the report explains how.'], hi: ['मेरा जन्म 2000 के बाद हुआ और मेरे वर्ग में कई खाने खाली हैं। क्या यह बुरा है?', 'नहीं। इस शताब्दी की तिथियों में शून्य अधिक होते हैं, इसलिए वर्ग में स्वाभाविक रूप से कम अंक होते हैं। खाली खाने जीवन में विकसित करने वाले गुण दिखाते हैं – रिपोर्ट इसका तरीका बताती है।'] },
    ],
  },
  {
    slug: 'find-your-angel-number', serviceCode: 'SVC_ANGEL_NUMBER',
    menu: { en: 'Find Your Angel Number', hi: 'अपना एंजेल नंबर जानें' },
    menuSub: { en: 'Personal angel numbers & complete PDF report', hi: 'व्यक्तिगत एंजेल नंबर और संपूर्ण PDF रिपोर्ट' },
    title: 'Find Your Angel Number – Complete Report | Acharya Nandram',
    description: 'Find your personal angel numbers from your date of birth, decode recurring signs like 111, 222, 444 or 1111, check compatibility with your Bhagyank and get your complete PDF report.',
    h1: { en: 'Find Your Angel Number – Complete Report', hi: 'अपना एंजेल नंबर जानें – संपूर्ण रिपोर्ट' },
    intro: {
      en: [
        'Do you keep seeing repeating numbers like 111, 222, 444, 777 or 11:11 on clocks, bills and phone screens? In numerology, your date of birth also carries four lifelong personal angel numbers — your Life Path Angel, Mulank Angel, Birthday Mirror and current Personal Year Angel Number.',
        'Try the free angel number finder below, then book your Complete Report by Acharya Nandram: a full PDF reading decoding both your birth-chart angel numbers and the recurring signs you keep seeing, complete with compatibility scores, career/love meanings, Personal Questions Answered and daily remedies.',
      ],
      hi: [
        'क्या आपको घड़ी, बिल या फ़ोन स्क्रीन पर बार-बार 111, 222, 444, 777 या 11:11 जैसे अंक दिखते हैं? अंक ज्योतिष में आपकी जन्म तिथि से भी आपके चार व्यक्तिगत एंजेल नंबर निकलते हैं — जीवन-पथ एंजेल, मूलांक एंजेल, जन्मदिन एंजेल और वर्तमान व्यक्तिगत वर्ष एंजेल नंबर।',
        'नीचे मुफ़्त कैलकुलेटर आज़माएँ, फिर आचार्य नंदराम की संपूर्ण रिपोर्ट बुक करें: एक डिज़ाइन की हुई PDF जिसमें आपके जन्म एंजेल नंबर और बार-बार दिखने वाले संकेतों की संगति, करियर-प्रेम संदेश, व्यक्तिगत प्रश्नों के उत्तर और सरल उपाय मिलते हैं।',
      ],
    },
    forWho: {
      en: [
        'You keep noticing 111, 222, 444, 777, 1111 or a specific number repeatedly',
        'You want to discover your exact Life Path, Mulank & Personal Year angel numbers',
        'You want to know if a recurring number aligns with your Moolank & Bhagyank',
        'You are seeking clarity on love, career decisions or timing from recurring signs',
        'You want a complete written A4 PDF report with personalised remedies and Q&A',
      ],
      hi: [
        'आपको बार-बार 111, 222, 444, 777, 1111 या कोई विशेष अंक दिखाई दे रहा है',
        'आप अपने जीवन-पथ, मूलांक और व्यक्तिगत वर्ष के सटीक एंजेल नंबर जानना चाहते हैं',
        'आप जानना चाहते हैं कि बार-बार दिखने वाला अंक आपके मूलांक व भाग्यांक से मेल खाता है या नहीं',
        'आप प्रेम, करियर या सही समय के संकेतों पर स्पष्ट मार्गदर्शन चाहते हैं',
        'आप व्यक्तिगत उपायों और प्रश्नों के उत्तर सहित संपूर्ण A4 PDF रिपोर्ट चाहते हैं',
      ],
    },
    related: [
      { href: '/angel-numbers/calculator', label: { en: 'Angel number calculator', hi: 'एंजेल नंबर कैलकुलेटर' } },
      { href: '/angel-numbers', label: { en: 'All angel number meanings', hi: 'सभी एंजेल नंबरों के अर्थ' } },
      { href: '/personal-numerology-report', label: { en: 'Complete Life Report', hi: 'संपूर्ण जीवन रिपोर्ट' } },
    ],
    faq: [
      {
        en: ['How do you find my personal angel numbers from my date of birth?', 'We calculate four personal angel numbers from your birth chart: Life Path Angel (from Bhagyank), Mulank Angel (from day of birth), Birthday Mirror Angel (e.g. 14 → 1414), and Personal Year Angel (from your active birthday-to-birthday cycle).'],
        hi: ['जन्म तिथि से मेरे व्यक्तिगत एंजेल नंबर कैसे निकाले जाते हैं?', 'हम आपकी जन्म कुंडली से चार व्यक्तिगत एंजेल नंबर निकालते हैं: जीवन-पथ एंजेल (भाग्यांक से), मूलांक एंजेल (जन्म दिन से), जन्मदिन एंजेल (जैसे 14 → 1414) और वर्तमान व्यक्तिगत वर्ष एंजेल नंबर।'],
      },
      {
        en: ['Can I include the recurring angel numbers I keep seeing?', 'Yes. When booking, write any repeating numbers you keep noticing (such as 1111, 777, 505) in your questions/notes box — your Complete Report scores each one against your Bhagyank and explains what it is guiding you to do.'],
        hi: ['क्या मैं वे एंजेल नंबर लिख सकता हूँ जो मुझे बार-बार दिख रहे हैं?', 'हाँ। बुकिंग करते समय अपने प्रश्नों/टिप्पणी बॉक्स में बार-बार दिखने वाले अंक (जैसे 1111, 777, 505) लिखें — आपकी संपूर्ण रिपोर्ट हर अंक का भाग्यांक से मिलान और उसका सटीक संदेश समझाती है।'],
      },
      {
        en: ['Does an angel number mean the same thing for everyone?', 'No. Seeing 444 or 888 carries its universal root theme, but its effect on your life depends on whether that root digit is friendly, neutral or challenging for your Moolank and Bhagyank. That personal compatibility is explained in the report.'],
        hi: ['क्या हर व्यक्ति के लिए किसी एंजेल नंबर का अर्थ एक जैसा होता है?', 'नहीं। 444 या 888 का एक सामान्य अर्थ होता है, पर आपके जीवन पर उसका प्रभाव इस बात पर निर्भर करता है कि उसका मूल अंक आपके मूलांक व भाग्यांक का मित्र, सम या शत्रु है। रिपोर्ट यही व्यक्तिगत संगति बताती है।'],
      },
      {
        en: ['How fast is the Complete Report delivered and in what languages?', 'Your PDF report is delivered to your email and Telegram within 3 hours (and available in your My Reports dashboard), in English or Hindi.'],
        hi: ['संपूर्ण रिपोर्ट कितने समय में और किन भाषाओं में मिलती है?', 'आपकी PDF रिपोर्ट 3 घंटे के भीतर आपके ईमेल और Telegram पर भेज दी जाती है (और My Reports में भी उपलब्ध रहती है), अंग्रेज़ी या हिंदी में।'],
      },
    ],
  },
];

export const servicePageBySlug = (slug: string) => SERVICE_PAGES.find((p) => p.slug === slug);
export const servicePageByCode = (code: string) => SERVICE_PAGES.find((p) => p.serviceCode === code);
