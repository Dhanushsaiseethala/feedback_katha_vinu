/**
 * Starting content for the 10 temples: names, video and the 10 "About the temple" lines.
 *
 * STATUS: NEEDS REVIEW. Every line is loaded with review status "NEEDS_REVIEW"
 * and must be checked by the temple authorities / an admin before approval.
 *  - Legends begin with "According to tradition" (Telugu: "సంప్రదాయం ప్రకారం").
 *  - No invented dates, kings or numbers (only numbers from the brief or well
 *    known names such as "twelve Jyotirlingas").
 * The feedback questions are in feedback-questions.ts (the same for every temple).
 */

export interface SeedTemple {
  slug: string;
  nameEn: string;
  nameTe: string;
  videoId: string;
  linesEn: string[];
  linesTe: string[];
}

export const TEMPLES: SeedTemple[] = [
  // ---------------------------------------------------------------- Tirupati
  {
    slug: "tirupati",
    nameEn: "Sri Venkateswara Swamy Temple, Tirumala",
    nameTe: "శ్రీ వేంకటేశ్వర స్వామి ఆలయం, తిరుమల",
    videoId: "YBBHTuZddiE",
    linesEn: [
      "The temple stands on the Tirumala hills, known as the seven hills.",
      "The main deity is Lord Venkateswara, a form of Lord Vishnu.",
      "Devotees also call the Lord Srinivasa and Balaji.",
      "According to tradition, the seven hills are the seven hoods of Adisesha, the serpent on whom Lord Vishnu rests.",
      "The golden tower over the sanctum is called Ananda Nilayam.",
      "According to tradition, the Lord came to these hills to bless devotees in the Kali Yuga.",
      "The saint-poet Annamacharya composed many songs in praise of Lord Venkateswara.",
      "The Tirupati laddu is the famous prasadam (sacred offering) of this temple.",
      "Brahmotsavam is the grand annual festival of the temple.",
      "During Brahmotsavam, the Lord is taken in procession on different vahanams (sacred carriers).",
    ],
    linesTe: [
      "ఈ ఆలయం ఏడు కొండలుగా పేరుపొందిన తిరుమల కొండలపై ఉంది.",
      "ఇక్కడి ప్రధాన దైవం శ్రీ మహావిష్ణువు రూపమైన శ్రీ వేంకటేశ్వర స్వామి.",
      "భక్తులు స్వామిని శ్రీనివాసుడు, బాలాజీ అని కూడా పిలుస్తారు.",
      "సంప్రదాయం ప్రకారం, ఏడు కొండలు శ్రీ మహావిష్ణువు శయనించే ఆదిశేషుని ఏడు పడగలు.",
      "గర్భాలయంపై ఉన్న బంగారు విమానాన్ని ఆనంద నిలయం అంటారు.",
      "సంప్రదాయం ప్రకారం, కలియుగంలో భక్తులను అనుగ్రహించడానికి స్వామి ఈ కొండలపై వెలిశారు.",
      "భక్త కవి అన్నమాచార్యులు శ్రీ వేంకటేశ్వర స్వామిని కీర్తిస్తూ ఎన్నో కీర్తనలు రచించారు.",
      "తిరుపతి లడ్డూ ఈ ఆలయపు ప్రసిద్ధ ప్రసాదం.",
      "బ్రహ్మోత్సవాలు ఈ ఆలయపు వార్షిక మహోత్సవం.",
      "బ్రహ్మోత్సవాలలో స్వామిని వివిధ వాహనాలపై ఊరేగిస్తారు.",
    ],
  },

  // --------------------------------------------------------------- Srisailam
  {
    slug: "srisailam",
    nameEn: "Bhramaramba Mallikarjuna Swamy Temple",
    nameTe: "భ్రమరాంబ మల్లికార్జున స్వామి ఆలయం",
    videoId: "13r-P8hDG48",
    linesEn: [
      "The temple is at Srisailam in the Nallamala hills, near the Krishna river.",
      "Lord Shiva is worshipped here as Sri Mallikarjuna Swamy.",
      "Goddess Parvati is worshipped here as Sri Bhramaramba Devi.",
      "Srisailam is one of the twelve Jyotirlingas of Lord Shiva.",
      "It is also one of the Shakti Peethas of the Goddess.",
      "It is a rare holy place that is both a Jyotirlinga and a Shakti Peetha.",
      "According to tradition, the Goddess took the form of a bee (bhramara), so she is called Bhramaramba.",
      "According to tradition, the name Mallikarjuna is linked to the jasmine flower (mallika).",
      "The temple is surrounded by the forests of the Nallamala hills.",
      "Maha Shivaratri is the most important festival of the temple.",
    ],
    linesTe: [
      "ఈ ఆలయం నల్లమల కొండలలో, కృష్ణా నదికి సమీపంలో ఉన్న శ్రీశైలంలో ఉంది.",
      "ఇక్కడ పరమశివుడు శ్రీ మల్లికార్జున స్వామిగా పూజలందుకుంటున్నారు.",
      "ఇక్కడ పార్వతీదేవి శ్రీ భ్రమరాంబ దేవిగా పూజలందుకుంటున్నారు.",
      "శ్రీశైలం పరమశివుని పన్నెండు జ్యోతిర్లింగాలలో ఒకటి.",
      "ఇది అమ్మవారి శక్తి పీఠాలలో కూడా ఒకటి.",
      "జ్యోతిర్లింగం, శక్తి పీఠం రెండూ ఒకేచోట ఉన్న అరుదైన పుణ్యక్షేత్రం ఇది.",
      "సంప్రదాయం ప్రకారం, అమ్మవారు భ్రమర (తుమ్మెద) రూపం ధరించారు, అందుకే ఆమెను భ్రమరాంబ అంటారు.",
      "సంప్రదాయం ప్రకారం, మల్లికార్జున అనే పేరు మల్లిక (మల్లె పువ్వు)తో ముడిపడి ఉంది.",
      "ఆలయం చుట్టూ నల్లమల కొండల అడవులు ఉన్నాయి.",
      "మహా శివరాత్రి ఈ ఆలయపు అతి ముఖ్యమైన పండుగ.",
    ],
  },

  // ------------------------------------------------------------ Kanaka Durga
  {
    slug: "kanaka-durga",
    nameEn: "Kanaka Durga Temple, Vijayawada",
    nameTe: "కనకదుర్గ ఆలయం, విజయవాడ",
    videoId: "2k84vGTUntI",
    linesEn: [
      "The temple stands on Indrakeeladri hill in Vijayawada.",
      "The hill rises on the banks of the Krishna river.",
      "The presiding deity is Goddess Kanaka Durga.",
      "According to tradition, the Goddess defeated the demon Mahishasura.",
      "For this victory, she is praised as Mahishasura Mardini.",
      "According to tradition, Arjuna performed penance on this hill to please Lord Shiva.",
      "According to tradition, Lord Shiva blessed Arjuna here with the Pasupata weapon.",
      "Lord Shiva is also worshipped on the hill as Sri Malleswara Swamy.",
      "Dasara (Navaratri) is the biggest festival of the temple.",
      "During Dasara, the Goddess is decorated in a different form (alankaram) each day.",
    ],
    linesTe: [
      "ఈ ఆలయం విజయవాడలోని ఇంద్రకీలాద్రి కొండపై ఉంది.",
      "ఈ కొండ కృష్ణా నది ఒడ్డున ఉంది.",
      "ఇక్కడి అధిష్ఠాన దేవత శ్రీ కనకదుర్గమ్మ.",
      "సంప్రదాయం ప్రకారం, అమ్మవారు మహిషాసురుడనే రాక్షసుడిని సంహరించారు.",
      "ఈ విజయం వల్ల అమ్మవారిని మహిషాసురమర్దిని అని కీర్తిస్తారు.",
      "సంప్రదాయం ప్రకారం, పరమశివుని ప్రసన్నం చేసుకోవడానికి అర్జునుడు ఈ కొండపై తపస్సు చేశాడు.",
      "సంప్రదాయం ప్రకారం, పరమశివుడు ఇక్కడ అర్జునుడికి పాశుపతాస్త్రాన్ని అనుగ్రహించారు.",
      "ఈ కొండపై పరమశివుడు శ్రీ మల్లేశ్వర స్వామిగా కూడా పూజలందుకుంటున్నారు.",
      "దసరా (నవరాత్రులు) ఈ ఆలయపు అతి పెద్ద పండుగ.",
      "దసరా సమయంలో అమ్మవారిని ప్రతి రోజూ ఒక్కో రూపంలో (అలంకారంలో) అలంకరిస్తారు.",
    ],
  },

  // ------------------------------------------------------------ Srikalahasti
  {
    slug: "srikalahasti",
    nameEn: "Srikalahasteeswara Temple",
    nameTe: "శ్రీకాళహస్తీశ్వర ఆలయం",
    videoId: "cc0NJY8Rt24",
    linesEn: [
      "The temple is in the town of Srikalahasti, on the banks of the Swarnamukhi river.",
      "Lord Shiva is worshipped here as Sri Kalahasteeswara.",
      "Goddess Parvati is worshipped here as Sri Gnana Prasunambika.",
      "The linga here is the Vayu (air) linga, linked to the element of air.",
      "According to tradition, a lamp in the sanctum flickers as if moved by air.",
      "The name joins Sri (spider), Kala (snake) and Hasti (elephant).",
      "According to tradition, a spider, a snake and an elephant worshipped Lord Shiva here and attained liberation (moksha).",
      "According to tradition, the hunter Kannappa offered his own eyes to Lord Shiva.",
      "Kannappa is remembered as a great devotee for his pure and simple devotion.",
      "The temple is well known for the Rahu-Ketu puja.",
    ],
    linesTe: [
      "ఈ ఆలయం స్వర్ణముఖి నది ఒడ్డున ఉన్న శ్రీకాళహస్తి పట్టణంలో ఉంది.",
      "ఇక్కడ పరమశివుడు శ్రీ కాళహస్తీశ్వరుడిగా పూజలందుకుంటున్నారు.",
      "ఇక్కడ పార్వతీదేవి శ్రీ జ్ఞాన ప్రసూనాంబగా పూజలందుకుంటున్నారు.",
      "ఇక్కడి లింగం వాయు తత్వానికి ప్రతీక అయిన వాయు లింగం.",
      "సంప్రదాయం ప్రకారం, గర్భాలయంలోని ఒక దీపం గాలికి కదులుతున్నట్లుగా రెపరెపలాడుతుంది.",
      "ఈ పేరులో శ్రీ (సాలెపురుగు), కాళ (పాము), హస్తి (ఏనుగు) కలిసి ఉన్నాయి.",
      "సంప్రదాయం ప్రకారం, ఒక సాలెపురుగు, ఒక పాము, ఒక ఏనుగు ఇక్కడ పరమశివుని పూజించి మోక్షం పొందాయి.",
      "సంప్రదాయం ప్రకారం, వేటగాడైన కన్నప్ప తన కళ్ళను పరమశివునికి సమర్పించాడు.",
      "స్వచ్ఛమైన, అమాయకమైన భక్తి వల్ల భక్త కన్నప్పను గొప్ప భక్తుడిగా స్మరిస్తారు.",
      "ఈ ఆలయం రాహు-కేతు పూజకు ప్రసిద్ధి.",
    ],
  },

  // ------------------------------------------------------------- Simhachalam
  {
    slug: "simhachalam",
    nameEn: "Varaha Lakshmi Narasimha Swamy Temple",
    nameTe: "వరాహ లక్ష్మీ నరసింహ స్వామి ఆలయం",
    videoId: "lxpI48tt5gU",
    linesEn: [
      "The temple stands on Simhachalam hill in Visakhapatnam.",
      "The name Simhachalam means 'hill of the lion'.",
      "The deity is Sri Varaha Lakshmi Narasimha Swamy.",
      "The Lord combines two forms of Vishnu: Varaha (the boar) and Narasimha (the man-lion).",
      "According to tradition, the Lord appeared here to protect his devotee Prahlada.",
      "According to tradition, Prahlada's father Hiranyakashipu opposed his devotion to Vishnu.",
      "The idol is covered with sandal paste (chandanam) for almost the whole year.",
      "According to tradition, the sandal paste keeps the Lord cool.",
      "Once a year, at Chandanotsavam, the paste is removed and devotees see the Lord's true form (nija roopa darshanam).",
      "Chandanotsavam is celebrated on Akshaya Tritiya.",
    ],
    linesTe: [
      "ఈ ఆలయం విశాఖపట్నంలోని సింహాచలం కొండపై ఉంది.",
      "సింహాచలం అంటే 'సింహపు కొండ' అని అర్థం.",
      "ఇక్కడి దైవం శ్రీ వరాహ లక్ష్మీ నరసింహ స్వామి.",
      "స్వామి శ్రీ మహావిష్ణువు యొక్క రెండు అవతారాలైన వరాహ, నరసింహ రూపాలను కలిపి దర్శనమిస్తారు.",
      "సంప్రదాయం ప్రకారం, తన భక్తుడైన ప్రహ్లాదుని రక్షించడానికి స్వామి ఇక్కడ వెలిశారు.",
      "సంప్రదాయం ప్రకారం, ప్రహ్లాదుని విష్ణు భక్తిని అతని తండ్రి హిరణ్యకశిపుడు వ్యతిరేకించాడు.",
      "స్వామి విగ్రహం దాదాపు ఏడాది పొడవునా చందనంతో కప్పబడి ఉంటుంది.",
      "సంప్రదాయం ప్రకారం, చందనం స్వామిని చల్లగా ఉంచుతుంది.",
      "ఏటా ఒక్కసారి, చందనోత్సవం నాడు చందనాన్ని తొలగిస్తారు; అప్పుడు భక్తులు స్వామి నిజరూప దర్శనం చేసుకుంటారు.",
      "చందనోత్సవం అక్షయ తృతీయ నాడు జరుగుతుంది.",
    ],
  },

  // --------------------------------------------------------------- Annavaram
  {
    slug: "annavaram",
    nameEn: "Veera Venkata Satyanarayana Swamy Temple",
    nameTe: "వీర వేంకట సత్యనారాయణ స్వామి ఆలయం",
    videoId: "DSwFI_XtslI",
    linesEn: [
      "The temple is at Annavaram, on Ratnagiri hill.",
      "The Pampa river flows at the foot of Ratnagiri hill.",
      "The name Ratnagiri means 'hill of jewels'.",
      "The deity is Sri Veera Venkata Satyanarayana Swamy, a form of Lord Vishnu.",
      "The Lord is worshipped together with Goddess Ananta Lakshmi and Lord Shiva.",
      "Devotees perform the Satyanarayana Vratam at this temple.",
      "Many families perform the Vratam after weddings and on special occasions.",
      "The main temple is built in the shape of a chariot.",
      "Devotees reach the temple by climbing steps or by the road up the hill.",
      "Annavaram is one of the best-known Satyanarayana temples in Andhra Pradesh.",
    ],
    linesTe: [
      "ఈ ఆలయం అన్నవరంలోని రత్నగిరి కొండపై ఉంది.",
      "రత్నగిరి కొండ పాదాల వద్ద పంపా నది ప్రవహిస్తుంది.",
      "రత్నగిరి అంటే 'రత్నాల కొండ' అని అర్థం.",
      "ఇక్కడి దైవం శ్రీ మహావిష్ణువు రూపమైన శ్రీ వీర వేంకట సత్యనారాయణ స్వామి.",
      "స్వామి శ్రీ అనంత లక్ష్మి అమ్మవారు, పరమశివునితో కలిసి పూజలందుకుంటున్నారు.",
      "భక్తులు ఈ ఆలయంలో శ్రీ సత్యనారాయణ స్వామి వ్రతం చేస్తారు.",
      "చాలా కుటుంబాలు వివాహాల తర్వాత, శుభ సందర్భాలలో ఈ వ్రతం చేస్తాయి.",
      "ప్రధాన ఆలయం రథం ఆకారంలో నిర్మించబడింది.",
      "భక్తులు మెట్లు ఎక్కి లేదా కొండపైకి వెళ్ళే రోడ్డు ద్వారా ఆలయానికి చేరుకుంటారు.",
      "ఆంధ్రప్రదేశ్‌లోని ప్రసిద్ధ సత్యనారాయణ స్వామి ఆలయాలలో అన్నవరం ఒకటి.",
    ],
  },

  // --------------------------------------------------------------- Kanipakam
  {
    slug: "kanipakam",
    nameEn: "Varasiddhi Vinayaka Swamy Temple",
    nameTe: "వరసిద్ధి వినాయక స్వామి ఆలయం",
    videoId: "3dkSqahPJQc",
    linesEn: [
      "The temple is at Kanipakam in Chittoor district.",
      "The deity is Sri Varasiddhi Vinayaka Swamy, a form of Lord Ganesha.",
      "The idol is self-manifested (swayambhu); it was not made by human hands.",
      "According to tradition, three brothers were digging a well here when their tool struck a stone.",
      "According to tradition, that stone was the idol of Lord Vinayaka, and the brothers were blessed and healed.",
      "The idol still stands in the well inside the sanctum.",
      "Water from the well is given to devotees as holy tirtham.",
      "According to tradition, the idol is slowly growing in size.",
      "The temple is known for its oath tradition: people take an oath before the Lord to tell the truth and settle disputes.",
      "The temple's annual Brahmotsavam begins on Vinayaka Chavithi.",
    ],
    linesTe: [
      "ఈ ఆలయం చిత్తూరు జిల్లాలోని కాణిపాకంలో ఉంది.",
      "ఇక్కడి దైవం శ్రీ గణపతి రూపమైన శ్రీ వరసిద్ధి వినాయక స్వామి.",
      "ఇక్కడి విగ్రహం స్వయంభూ; దీనిని మానవులు చెక్కలేదు.",
      "సంప్రదాయం ప్రకారం, ముగ్గురు సోదరులు ఇక్కడ బావి తవ్వుతుండగా వారి పనిముట్టు ఒక రాయికి తగిలింది.",
      "సంప్రదాయం ప్రకారం, ఆ రాయే శ్రీ వినాయకుని విగ్రహం; ఆ సోదరులు ఆశీర్వదించబడి స్వస్థత పొందారు.",
      "ఆ విగ్రహం ఇప్పటికీ గర్భాలయంలోని బావిలోనే ఉంది.",
      "బావిలోని నీటిని భక్తులకు తీర్థంగా ఇస్తారు.",
      "సంప్రదాయం ప్రకారం, విగ్రహం నెమ్మదిగా పెరుగుతోంది.",
      "ఈ ఆలయం ప్రమాణాల సంప్రదాయానికి ప్రసిద్ధి: సత్యం చెప్పడానికి, వివాదాలు పరిష్కరించుకోవడానికి ప్రజలు స్వామి ఎదుట ప్రమాణం చేస్తారు.",
      "ఆలయ వార్షిక బ్రహ్మోత్సవాలు వినాయక చవితి నాడు ప్రారంభమవుతాయి.",
    ],
  },

  // -------------------------------------------------------- Dwaraka Tirumala
  {
    slug: "dwaraka-tirumala",
    nameEn: "Venkateswara Swamy Temple, Dwaraka Tirumala",
    nameTe: "వేంకటేశ్వర స్వామి ఆలయం, ద్వారకా తిరుమల",
    videoId: "jVB84v4tJvY",
    linesEn: [
      "The temple is at Dwaraka Tirumala in Eluru district.",
      "The deity is Lord Venkateswara.",
      "Devotees lovingly call this place Chinna Tirupati, meaning 'little Tirupati'.",
      "According to tradition, the sage Dwaraka performed penance here.",
      "According to tradition, the sage found the Lord's self-manifested idol in an anthill.",
      "The place is named Dwaraka Tirumala after the sage.",
      "The temple has two main idols of the Lord.",
      "According to tradition, the feet of the self-manifested idol remain in the earth, so a second, full idol was installed for worship.",
      "Two Kalyanotsavams (divine weddings of the Lord) are celebrated here each year.",
      "According to devotees, worship here is as sacred as worship at Tirupati.",
    ],
    linesTe: [
      "ఈ ఆలయం ఏలూరు జిల్లాలోని ద్వారకా తిరుమలలో ఉంది.",
      "ఇక్కడి దైవం శ్రీ వేంకటేశ్వర స్వామి.",
      "భక్తులు ఈ క్షేత్రాన్ని ప్రేమగా చిన్న తిరుపతి అని పిలుస్తారు.",
      "సంప్రదాయం ప్రకారం, ద్వారక మహర్షి ఇక్కడ తపస్సు చేశారు.",
      "సంప్రదాయం ప్రకారం, మహర్షికి స్వామి వారి స్వయంభూ విగ్రహం ఒక పుట్టలో దొరికింది.",
      "ఆ మహర్షి పేరు మీదుగా ఈ క్షేత్రానికి ద్వారకా తిరుమల అని పేరు వచ్చింది.",
      "ఈ ఆలయంలో స్వామి వారి రెండు ప్రధాన విగ్రహాలు ఉన్నాయి.",
      "సంప్రదాయం ప్రకారం, స్వయంభూ విగ్రహం పాదాలు భూమిలోనే ఉన్నాయి; అందుకే పూజ కోసం రెండవ, పూర్తి విగ్రహాన్ని ప్రతిష్ఠించారు.",
      "ఇక్కడ ప్రతి సంవత్సరం స్వామి వారికి రెండు కల్యాణోత్సవాలు జరుగుతాయి.",
      "భక్తుల విశ్వాసం ప్రకారం, ఇక్కడి పూజ తిరుపతిలోని పూజంత పవిత్రమైనది.",
    ],
  },

  // ---------------------------------------------------------------- Vadapalli
  {
    slug: "vadapalli",
    nameEn: "Venkateswara Swamy Temple, Vadapalli",
    nameTe: "వేంకటేశ్వర స్వామి ఆలయం, వాడపల్లి",
    videoId: "X8MN4W96u_I",
    linesEn: [
      "The temple is at Vadapalli in Konaseema district.",
      "It stands on the banks of the Godavari river.",
      "Konaseema is the green delta region of the Godavari river.",
      "The deity is Lord Venkateswara.",
      "Devotees call this temple Konaseema Tirupati.",
      "Devotees lovingly call the Lord here Vadapalli Venkanna.",
      "According to tradition, the idol of the Lord came floating down the Godavari river.",
      "Many devotees visit the temple on seven Saturdays in a row as a vow.",
      "Saturday is considered a special day for Lord Venkateswara.",
      "The temple is surrounded by the coconut groves of Konaseema.",
    ],
    linesTe: [
      "ఈ ఆలయం కోనసీమ జిల్లాలోని వాడపల్లిలో ఉంది.",
      "ఇది గోదావరి నది ఒడ్డున ఉంది.",
      "కోనసీమ గోదావరి నది యొక్క పచ్చని డెల్టా ప్రాంతం.",
      "ఇక్కడి దైవం శ్రీ వేంకటేశ్వర స్వామి.",
      "భక్తులు ఈ ఆలయాన్ని కోనసీమ తిరుపతి అని పిలుస్తారు.",
      "భక్తులు ఇక్కడి స్వామిని ప్రేమగా వాడపల్లి వెంకన్న అని పిలుస్తారు.",
      "సంప్రదాయం ప్రకారం, స్వామి విగ్రహం గోదావరి నదిలో తేలుతూ వచ్చింది.",
      "చాలా మంది భక్తులు మొక్కుగా వరుసగా ఏడు శనివారాలు ఆలయాన్ని దర్శిస్తారు.",
      "శనివారాన్ని శ్రీ వేంకటేశ్వర స్వామికి ప్రత్యేకమైన రోజుగా భావిస్తారు.",
      "ఆలయం చుట్టూ కోనసీమ కొబ్బరి తోటలు ఉన్నాయి.",
    ],
  },

  // ---------------------------------------------------------------- Mahanandi
  {
    slug: "mahanandi",
    nameEn: "Mahanandiswara Swamy Temple",
    nameTe: "మహానందీశ్వర స్వామి ఆలయం",
    videoId: "OX9U4E-GDRA",
    linesEn: [
      "The temple is at Mahanandi, near Nandyal.",
      "It lies at the foot of the Nallamala hills.",
      "Lord Shiva is worshipped here as Sri Mahanandiswara Swamy.",
      "The temple has clear pools fed by natural springs.",
      "The water is so clear that coins at the bottom of the pools can be seen.",
      "According to devotees, the springs flow all through the year.",
      "Devotees bathe in the holy pools before worship.",
      "Mahanandi is part of the Nava Nandulu, the nine Nandi shrines of this region.",
      "Nandi, the sacred bull, is the vehicle of Lord Shiva.",
      "Maha Shivaratri is celebrated here with great devotion.",
    ],
    linesTe: [
      "ఈ ఆలయం నంద్యాల సమీపంలోని మహానందిలో ఉంది.",
      "ఇది నల్లమల కొండల పాదాల వద్ద ఉంది.",
      "ఇక్కడ పరమశివుడు శ్రీ మహానందీశ్వర స్వామిగా పూజలందుకుంటున్నారు.",
      "ఈ ఆలయంలో సహజమైన ఊటల నీటితో నిండిన స్వచ్ఛమైన కోనేరులు ఉన్నాయి.",
      "కోనేరు అడుగున ఉన్న నాణేలు కూడా కనిపించేంత స్వచ్ఛంగా నీరు ఉంటుంది.",
      "భక్తుల విశ్వాసం ప్రకారం, ఈ ఊటలు ఏడాది పొడవునా ప్రవహిస్తాయి.",
      "భక్తులు పూజకు ముందు ఈ పవిత్ర కోనేరులలో స్నానం చేస్తారు.",
      "మహానంది ఈ ప్రాంతంలోని తొమ్మిది నంది క్షేత్రాలైన నవ నందులలో ఒకటి.",
      "పవిత్రమైన వృషభం నంది, పరమశివుని వాహనం.",
      "ఇక్కడ మహా శివరాత్రిని ఎంతో భక్తితో జరుపుకుంటారు.",
    ],
  },
];
