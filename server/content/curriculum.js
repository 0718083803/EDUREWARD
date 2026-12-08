/**
 * Shared curriculum definitions.
 *
 * English is the authoring language. Shona and Ndebele versions are structured
 * translations marked DRAFT_REQUIRES_HUMAN_REVIEW. Technical terms are kept in
 * English in brackets where the local term may vary by region or syllabus.
 * Curriculum alignment is described honestly: no invented syllabus codes.
 */

export const LANGUAGES = ['en', 'sn', 'nd'];
export const LANGUAGE_LABELS = {
  en: 'English',
  sn: 'Shona',
  nd: 'Ndebele',
};

export const REVIEW_STATUS = {
  en: 'ENGLISH_DRAFT_REVIEW_PENDING',
  sn: 'DRAFT_REQUIRES_HUMAN_REVIEW',
  nd: 'DRAFT_REQUIRES_HUMAN_REVIEW',
};

const mathContent = [
  { type: 'paragraph', text: 'A linear equation is an equation where the unknown (usually x) appears to the first power only. Solving it means finding the value of x that makes the equation true.' },
  { type: 'heading', text: 'The golden rule' },
  { type: 'paragraph', text: 'Whatever you do to one side of an equation, you must do to the other side. This keeps the two sides balanced, like a scale.' },
  { type: 'formula', text: 'If a = b, then a + c = b + c and a × c = b × c (c ≠ 0).' },
  {
    type: 'image',
    src: '/lesson-assets/linear-equations-balance.svg',
    alt: 'A balanced scale showing that 4x plus 7 equals 31, illustrating that both sides of an equation must stay equal.',
    caption: 'A balance model for 4x + 7 = 31. Whatever you do to one side, do to the other.',
  },
  { type: 'heading', text: 'Step-by-step method' },
  { type: 'list', items: [
    'Expand any brackets.',
    'Collect the x-terms on one side of the equation.',
    'Collect the ordinary numbers on the other side.',
    'Divide both sides by the coefficient of x.',
    'Check your answer by substituting it back into the original equation.',
  ] },
  { type: 'example', title: 'Example 1: two-step equation', steps: [
    'Solve 4x + 7 = 31.',
    'Subtract 7 from both sides: 4x = 24.',
    'Divide both sides by 4: x = 6.',
    'Check: 4(6) + 7 = 24 + 7 = 31 ✓',
  ], answer: 'x = 6' },
  { type: 'example', title: 'Example 2: brackets on both sides', steps: [
    'Solve 3(x + 2) = 2x + 11.',
    'Expand the bracket: 3x + 6 = 2x + 11.',
    'Subtract 2x from both sides: x + 6 = 11.',
    'Subtract 6: x = 5.',
    'Check: 3(5 + 2) = 21 and 2(5) + 11 = 21 ✓',
  ], answer: 'x = 5' },
  { type: 'example', title: 'Example 3: fractions', steps: [
    'Solve x/3 + 2 = 7.',
    'Subtract 2 from both sides: x/3 = 5.',
    'Multiply both sides by 3: x = 15.',
    'Check: 15/3 + 2 = 5 + 2 = 7 ✓',
  ], answer: 'x = 15' },
  { type: 'tip', text: 'Exam tip: when a term crosses the equals sign, its sign changes. Adding becomes subtracting, and multiplying becomes dividing.' },
  { type: 'paragraph', text: 'When a word problem is given, first define the unknown with a letter, then translate each sentence into an equation before solving.' },
  { type: 'example', title: 'Example 4: word problem', steps: [
    'Rudo buys x exercise books at $4 each and pays with $40. She gets $8 change.',
    'Equation: 4x + 8 = 40 (or 4x = 40 − 8).',
    'So 4x = 32 and x = 8.',
  ], answer: '8 exercise books' },
  { type: 'heading', text: 'Zimbabwe examples' },
  { type: 'example', title: 'Example 5: packing a maize harvest', steps: [
    'A smallholder farmer harvests 1 250 kg of maize and keeps 150 kg for household use.',
    'The rest is packed into 50 kg bags. Let b be the number of bags.',
    'Equation: 50b + 150 = 1 250.',
    'Subtract 150: 50b = 1 100. Divide by 50: b = 22.',
    'Check: 22 × 50 kg + 150 kg = 1 100 kg + 150 kg = 1 250 kg ✓',
  ], answer: '22 bags' },
  { type: 'example', title: 'Example 6: transport cost at a market', steps: [
    'Tendai takes x crates of tomatoes to a market. Each crate sells for $8 and transport costs $12.',
    'After paying transport he receives $92. Equation: 8x − 12 = 92.',
    'Add 12: 8x = 104. Divide by 8: x = 13.',
  ], answer: '13 crates' },
  { type: 'paragraph', text: 'The same method applies to prepaid electricity units, water-tank levels and commuter fares. The prices and amounts in these examples are illustrative: in an assessment, always use the values given in the question rather than remembered tariffs.' },
];

const mathContentSn = [
  { type: 'paragraph', text: 'Mufananidzo we-linear (linear equation) imufananidzo umo chisazivikanwa (kazhinji x) chinooneka nesimba rekutanga chete. Kuugadzirisa zvinoreva kuwana kukosha kwa x kunoita kuti mufananidzo uve wechokwadi.' },
  { type: 'heading', text: 'Mutemo mukuru' },
  { type: 'paragraph', text: 'Zvose zvaunoita kudivi rimwe remufananidzo, unofanira kuzviitawo kune rimwe divi. Izvi zvinochengeta mativi akaenzana, sechikero.' },
  { type: 'formula', text: 'Kana a = b, saka a + c = b + c uye a × c = b × c (c ≠ 0).' },
  {
    type: 'image',
    src: '/lesson-assets/linear-equations-balance.svg',
    alt: 'Chikero chakaenzana chinoratidza kuti 4x + 7 akaenzana na31, zvichiratidza kuti mativi ese emufananidzo anofanira kuramba akaenzana.',
    caption: 'Mufananidzo wechikero we 4x + 7 = 31. Zvaunoita kudivi rimwe, itawo kune rimwe.',
  },
  { type: 'heading', text: 'Nzira yekutevedzera' },
  { type: 'list', items: [
    'Vhura mabhureki (brackets).',
    'Unganidza mazwi a x kudivi rimwe.',
    'Unganidza nhamba kune rimwe divi.',
    'Gova mativi ese necoeficient ya x.',
    'Tarisa mhinduro nekuisa mumufananidzo wekutanga.',
  ] },
  { type: 'example', title: 'Muenzaniso 1: mufananidzo wematanho maviri', steps: [
    'Gadzirisa 4x + 7 = 31.',
    'Bvisa 7 kumativi ese: 4x = 24.',
    'Gova ne4: x = 6.',
    'Tarisa: 4(6) + 7 = 24 + 7 = 31 ✓',
  ], answer: 'x = 6' },
  { type: 'example', title: 'Muenzaniso 2: mabhureki kumativi ese', steps: [
    'Gadzirisa 3(x + 2) = 2x + 11.',
    'Vhura bhureki: 3x + 6 = 2x + 11.',
    'Bvisa 2x kumativi ese: x + 6 = 11.',
    'Bvisa 6: x = 5.',
    'Tarisa: 3(5 + 2) = 21 uye 2(5) + 11 = 21 ✓',
  ], answer: 'x = 5' },
  { type: 'example', title: 'Muenzaniso 3: zvikamu', steps: [
    'Gadzirisa x/3 + 2 = 7.',
    'Bvisa 2 kumativi ese: x/3 = 5.',
    'Wanza mativi ese ne3: x = 15.',
    'Tarisa: 15/3 + 2 = 5 + 2 = 7 ✓',
  ], answer: 'x = 15' },
  { type: 'tip', text: 'Zano rebvunzo: kana izwi richiyambuka chiratidzo chekuenzana, chiratidzo charo chinoshanduka. Kuwedzera kunova kubvisa, uye kuwanza kunova kugova.' },
  { type: 'paragraph', text: 'Kana dambudziko remashoko rakapihwa, tanga watsanangura chisazivikanwa nemavara, wobva washandura mutsara wega wega kuita mufananidzo usati wagadzirisa.' },
  { type: 'example', title: 'Muenzaniso 4: dambudziko remashoko', steps: [
    'Rudo anotenga x mabhuku emaexercise nemadhora 4 rimwe nerimwe uye anobhadhara nemadhora 40. Anodzoserwa madhora 8.',
    'Mufananidzo: 4x + 8 = 40 (kana 4x = 40 − 8).',
    'Saka 4x = 32 uye x = 8.',
  ], answer: 'mabhuku 8 emaexercise' },
  { type: 'heading', text: 'Mienzaniso yeZimbabwe' },
  { type: 'example', title: 'Muenzaniso 5: kuputira goho rechibage', steps: [
    'Murimi mudiki anokohwa 1 250 kg yechibage uye anochengeta 150 kg zvekushandisa mudzimba.',
    'Zvasara zvinoiswa mumasaga e50 kg. Rega b ive nhamba yemasaga.',
    'Mufananidzo: 50b + 150 = 1 250.',
    'Bvisa 150: 50b = 1 100. Gova ne50: b = 22.',
    'Tarisa: 22 × 50 kg + 150 kg = 1 100 kg + 150 kg = 1 250 kg ✓',
  ], answer: 'masaga 22' },
  { type: 'example', title: 'Muenzaniso 6: mutengo wekutakura pamusika', steps: [
    'Tendai anoendesa x makrete emadomasi kumusika. Krete rimwe rinotengeswa nemadhora 8 uye kutakura kunoda madhora 12.',
    'Mushure mekubhadhara kutakura anowana madhora 92. Mufananidzo: 8x − 12 = 92.',
    'Wedzera 12: 8x = 104. Gova ne8: x = 13.',
  ], answer: 'makrete 13' },
  { type: 'paragraph', text: 'Nzira imwe chete inoshandiswa kumayuniti emagetsi (prepaid electricity), huwandu hwemvura mutangi nemari yekufamba. Mari nenhamba dziri mumienzaniso iyi ndedzekufungidzira: mubvunzo unopa kukosha kwekushandisa, saka shandisa nhamba dziri mubvunzo, kwete mutengo waunorangarira.' },
];

const mathContentNd = [
  { type: 'paragraph', text: 'I-equation ye-linear i-equation lapho okungaziwa (ngokuvamile x) kubonakala ngamandla okuqala kuphela. Ukuyixazulula kusho ukuthola inani lika x elenza isitatimende sibe iqiniso.' },
  { type: 'heading', text: 'Umthetho omkhulu' },
  { type: 'paragraph', text: 'Konke okwenzayo ohlangothini olulodwa lwe-equation, kufanele ukwenze nakwelinye uhlangothi. Lokhu kugcina izinhlangothi zilingana, njengesikalo.' },
  { type: 'formula', text: 'Uma a = b, khona-ke a + c = b + c kanye no-a × c = b × c (c ≠ 0).' },
  {
    type: 'image',
    src: '/lesson-assets/linear-equations-balance.svg',
    alt: 'Isikelo esilinganayo esikhombisa ukuthi 4x + 7 ilingana no-31, okukhombisa ukuthi izinhlangothi zombili ze-equation kufanele zihlale zilingana.',
    caption: 'Imodeli yesikelo ye-4x + 7 = 31. Konke okwenzayo ohlangothini olulodwa, kwenze nakwelinye.',
  },
  { type: 'heading', text: 'Indlela yokulandelana' },
  { type: 'list', items: [
    'Vula ama-brackets.',
    'Qoqa amatemu ka-x ohlangothini olulodwa.',
    'Qoqa izinombolo kolunye uhlangothi.',
    'Hlukanisa izinhlangothi zombili nge-coefficient ka-x.',
    'Hlola impendulo ngokuyifaka ku-equation yokuqala.',
  ] },
  { type: 'example', title: 'Isibonelo 1: i-equation yezinyathelo ezimbili', steps: [
    'Xazulula 4x + 7 = 31.',
    'Susa 7 kuzinhlangothi zombili: 4x = 24.',
    'Hlukanisa ngo-4: x = 6.',
    'Hlola: 4(6) + 7 = 24 + 7 = 31 ✓',
  ], answer: 'x = 6' },
  { type: 'example', title: 'Isibonelo 2: ama-brackets kuzinhlangothi zombili', steps: [
    'Xazulula 3(x + 2) = 2x + 11.',
    'Vula i-bracket: 3x + 6 = 2x + 11.',
    'Susa 2x kuzinhlangothi zombili: x + 6 = 11.',
    'Susa 6: x = 5.',
    'Hlola: 3(5 + 2) = 21 kanye no-2(5) + 11 = 21 ✓',
  ], answer: 'x = 5' },
  { type: 'example', title: 'Isibonelo 3: amafraction', steps: [
    'Xazulula x/3 + 2 = 7.',
    'Susa 2 kuzinhlangothi zombili: x/3 = 5.',
    'Phindaphinda izinhlangothi zombili ngo-3: x = 15.',
    'Hlola: 15/3 + 2 = 5 + 2 = 7 ✓',
  ], answer: 'x = 15' },
  { type: 'tip', text: 'Icebiso lokuhlolwa: lapho ithemu iwela uphawu lokulingana, uphawu lwayo luyashintsha. Ukuhlanganisa kuba ukususa, futhi ukuphindaphinda kuba ukuhlukanisa.' },
  { type: 'paragraph', text: 'Uma kunikezwe inkinga yamagama, qala uchaze okungaziwa ngohlamvu, bese uhumusha umusho ngamunye ube yi-equation ngaphambi kokuxazulula.' },
  { type: 'example', title: 'Isibonelo 4: inkinga yamagama', steps: [
    'URudo uthenga ama-exercise book angu-x ngo-$4 lilinye futhi ukhokha ngo-$40. Uthola ushintsho luka-$8.',
    'I-equation: 4x + 8 = 40 (noma 4x = 40 − 8).',
    'Ngakho-ke 4x = 32 futhi x = 8.',
  ], answer: 'ama-exercise book angu-8' },
  { type: 'heading', text: 'Izibonelo zaseZimbabwe' },
  { type: 'example', title: 'Isibonelo 5: ukupakisha isivuno sombila', steps: [
    'Umlimi omncane uvuna u-1 250 kg wombila futhi ugcina u-150 kg wokusebenzisa ekhaya.',
    'Okusele kufakwa emasakeni angu-50 kg. Masibe ngu-b inani lamasaka.',
    'I-equation: 50b + 150 = 1 250.',
    'Susa u-150: 50b = 1 100. Hlukanisa ngo-50: b = 22.',
    'Hlola: 22 × 50 kg + 150 kg = 1 100 kg + 150 kg = 1 250 kg ✓',
  ], answer: 'amasaka angu-22' },
  { type: 'example', title: 'Isibonelo 6: izindleko zokuthutha emakethe', steps: [
    'UTendai uyisa amabhokisi angu-x wamatamatisi emakethe. Ibhokisi ngalinye lithengiswa ngo-$8 futhi ukuthutha kubiza u-$12.',
    'Ngemva kokukhokha ukuthutha uthola u-$92. I-equation: 8x − 12 = 92.',
    'Engeza u-12: 8x = 104. Hlukanisa ngo-8: x = 13.',
  ], answer: 'amabhokisi angu-13' },
  { type: 'paragraph', text: 'Indlela efanayo isetshenziswa kumayunithi kagesi (prepaid electricity), izinga lamanzi ethangini nemali yokugibela. Izilinganiso kulezi zibonelo ngezokufanekisa: kuhlolwa okunikezwe umbuzo, hhayi intengo oyikhumbulayo.' },
];

const scienceContentEn = [
  { type: 'paragraph', text: 'All living organisms are made of cells. A cell is the smallest structural and functional unit of life. Most cells are too small to see with the naked eye, so scientists use a microscope.' },
  {
    type: 'image',
    src: '/lesson-assets/plant-animal-cell.svg',
    alt: 'Labelled diagram comparing a rectangular plant cell with a rounded animal cell. The plant cell shows a cell wall, chloroplasts and a large vacuole.',
    caption: 'Plant and animal cells share a membrane, cytoplasm and nucleus. Only the plant cell has a cell wall, chloroplasts and a large permanent vacuole.',
  },
  { type: 'heading', text: 'Animal and plant cells' },
  { type: 'list', items: [
    'Cell membrane: a thin layer that controls what enters and leaves the cell.',
    'Cytoplasm: a jelly-like substance where many chemical reactions take place.',
    'Nucleus: contains genetic material and controls the activities of the cell.',
    'Mitochondria: release energy from food during respiration.',
    'Plant cells also have a cell wall made of cellulose, chloroplasts for photosynthesis, and a large permanent vacuole.',
  ] },
  { type: 'paragraph', text: 'Plant and animal cells share a membrane, cytoplasm and nucleus. Plant cells have additional structures that support the cell and allow photosynthesis. A cell wall is not the same as a cell membrane: the wall gives shape and support, while the membrane controls movement.' },
  { type: 'example', title: 'Practical example: looking at onion cells', steps: [
    'Peel a thin layer of onion epidermis and place it on a slide.',
    'Add a drop of water and a coverslip carefully.',
    'Observe under low power, then higher power.',
    'You can identify the cell wall and nucleus. Chloroplasts are not present in onion epidermis because it is not a green photosynthetic tissue.',
  ], answer: 'Onion epidermis is a plant tissue; it has a cell wall but no chloroplasts.' },
  { type: 'heading', text: 'Why cells matter outside the laboratory' },
  { type: 'paragraph', text: 'Cell knowledge is used in health care (diagnosing disease), agriculture (tissue culture and breeding), food science (fermentation and preservation), and environmental monitoring. Microscopy helps technicians check water quality and identify microorganisms.' },
  { type: 'heading', text: 'Zimbabwe connections: maize, water and energy' },
  { type: 'paragraph', text: 'In a maize field, leaf cells contain chloroplasts. Chlorophyll absorbs light so that photosynthesis can store energy in glucose. Root hair cells absorb water and mineral ions from the soil. Healthy leaf and root cells therefore matter for crop growth, not only for the microscope.' },
  { type: 'paragraph', text: 'Cell biology also matters for water safety. Untreated water can contain bacteria and other microorganisms. Boiling water or using an approved treatment kills many pathogens. Handwashing and safe sanitation reduce the spread of disease-causing cells.' },
  { type: 'paragraph', text: 'Solar panels used in Zimbabwe are not living cells. They convert sunlight directly into electricity using photovoltaic materials. Chloroplasts also capture light, but they use chlorophyll to drive photosynthesis and store energy in food. The two processes are different.' },
  { type: 'example', title: 'Example: from the field to the tap', steps: [
    'On a smallholder farm, maize leaves may grow poorly when plants lack light or nutrients.',
    'Root hair cells take up water and minerals; very dry or waterlogged soil limits this.',
    'At home, water from an unprotected source should be boiled or treated before drinking.',
  ], answer: 'Cell knowledge links crop growth, water safety and energy choices.' },
  { type: 'tip', text: 'When labelling a cell diagram, draw straight label lines. Do not label the cell wall as the cell membrane; they are separate structures in plant cells.' },
];

const scienceContentSn = [
  { type: 'paragraph', text: 'Zvinhu zvose zvipenyu zvinoumbwa nemasero (cells). Sero ndicho chikamu chidiki chemaumbirwo nebasa reupenyu. Masero mazhinji madiki zvokuti haaonekwe neziso, saka masayendisiti anoshandisa maikorosikopu (microscope).' },
  {
    type: 'image',
    src: '/lesson-assets/plant-animal-cell.svg',
    alt: 'Mufananidzo une mazita unofananidza sero rechinhu chinomera rakaiswa muchimiro chakaita rekitanguru nesero remhuka rakaiswa muchimiro chakaita denderedzwa. Sero rechinomera rinoratidza cell wall, chloroplasts uye vacuole hombe.',
    caption: 'Masero ezvirimwa nemhuka ane membrane, cytoplasm ne nucleus. Sero rechinomera chete rine cell wall, chloroplasts uye vacuole hombe inogara iripo.',
  },
  { type: 'heading', text: 'Masero emhuka nemasero ezvirimwa' },
  { type: 'list', items: [
    'Cell membrane: chikamu chakatetepa chinodzora zvinopinda nekubuda musero.',
    'Cytoplasm: chinhu chakaita sejelly umo maitiro mazhinji emakemikari anoitika.',
    'Nucleus: ine genetic material uye inodzora mabasa esero.',
    'Mitochondria: inoburitsa simba kubva muchikafu panguva yekufema (respiration).',
    'Masero ezvirimwa anewo cell wall yakaitwa necellulose, chloroplasts dzepotosynthesis, uye vacuole hombe inogara iripo.',
  ] },
  { type: 'paragraph', text: 'Masero emhuka nemasero ezvirimwa ane membrane, cytoplasm uye nucleus. Masero ezvirimwa anewo zvimwe zvinyorwa zvinotsigira sero uye zvinobvumira photosynthesis. Cell wall harisi rimwechete necell membrane: wall inopa chimiro netsigiro, membrane inodzora kufamba kwezvinhu.' },
  { type: 'example', title: 'Muenzaniso wepamusoro: kuona masero eonye', steps: [
    'Bvisa chikamu chakatetepa cheepidermis yeonye uchiisa pasiraidhi.',
    'Wedzera donhwe remvura uye coverslip zvakanaka.',
    'Tarisa nemagetsi akaderera, wobva washandisa magetsi akakwira.',
    'Unogona kuona cell wall uye nucleus. Chloroplasts haapo mu epidermis yeonye nokuti haisi tishu yakasvibira inoita photosynthesis.',
  ], answer: 'Epidermis yeonye itishu yechirimwa; ine cell wall asi haisina chloroplasts.' },
  { type: 'heading', text: 'Kukosha kwemasero kunze kwerabhoritari' },
  { type: 'paragraph', text: 'Ruzivo rwemasero runoshandiswa muhutano (kuongorora zvirwere), kurima (tissue culture nekubereka mbeu), sainzi yechikafu (fermentation nekuchengetedza), uye kuongorora nharaunda. Microscopy inobatsira vanoongorora kunaka kwemvura uye kuona tupenyu tudiki.' },
  { type: 'heading', text: 'Kubatanidza neZimbabwe: chibage, mvura nesimba' },
  { type: 'paragraph', text: 'Mumunda wechibage, masero emashizha ane chloroplasts. Chlorophyll inotora chiedza kuti photosynthesis ichengete simba muglucose. Masero emidzi (root hair cells) anotora mvura neminerals kubva muvhu. Masero akanaka emashizha nemidzi akakosha pakukura kwezvirimwa, kwete chete pamaikorosikopu.' },
  { type: 'paragraph', text: 'Ruzivo rwemasero runokoshawo pakuchengetedza mvura. Mvura isina kucheneswa inogona kuva nemabhakitiriya nezvinhu zvidiki zvipenyu. Kufashaidza mvura kana kushandisa nzira dzakabvumidzwa kunouraya utachiona hwakawanda. Kugeza maoko nechimbuzi chakachena kunoderedza kupararira kwezvirwere zvinokonzerwa nemasero.' },
  { type: 'paragraph', text: 'Solar panels anoshandiswa muZimbabwe haasi masero mhenyu. Anoshandura chiedza kuita magetsi nemidziyo yephotovoltaic. Chloroplasts dzinotorawo chiedza, asi dzinoshandisa chlorophyll kuita photosynthesis uye kuchengeta simba muchikafu. Maitiro aya akasiyana.' },
  { type: 'example', title: 'Muenzaniso: kubva kumunda kusvika pamvura', steps: [
    'Pamunda wemurimi mudiki, mashizha echibage anogona kukura zvakaipa kana chirimwa chisina chiedza kana zvikafu zvinokwana.',
    'Masero emidzi anotora mvura neminerals; ivhu rakaoma zvakanyanya kana rakazara mvura zvinodzivisa izvi.',
    'Kumba, mvura inobva kunzvimbo isina kuchengetedzwa inofanira kufashaidzwa kana kucheneswa usati wainwa.',
  ], answer: 'Ruzivo rwemasero runobatanidza kukura kwezvirimwa, kuchengetedza mvura nesimba.' },
  { type: 'tip', text: 'Paunopa mazita emufananidzo wesero, shandisa mitsetse yakatwasuka. Usadaidza cell wall kuti cell membrane; izvi zvinhu zvakasiyana musero rechinhu chinomera.' },
];

const scienceContentNd = [
  { type: 'paragraph', text: 'Zonke izinto eziphilayo zenziwe ngamaseli. Iseli iyona yunithi encane yesakhiwo nomsebenzi wokuphila. Amaseli amaningi mancane kakhulu ukuba angabonwa ngeso, ngakho ososayensi basebenzisa i-microscope.' },
  {
    type: 'image',
    src: '/lesson-assets/plant-animal-cell.svg',
    alt: 'Umdwebo onamalebula oqhathanisa iseli lesitshalo eliyi-rectangle neseli lesilwane eliyindilinga. Iseli lesitshalo likhombisa i-cell wall, ama-chloroplast ne-vacuole enkulu.',
    caption: 'Amaseli ezitshalo nezilwane ane-membrane, i-cytoplasm ne-nucleus. Iseli lesitshalo kuphela eline-cell wall, ama-chloroplast ne-vacuole enkulu ehlala ikhona.',
  },
  { type: 'heading', text: 'Amaseli ezilwane namaseli ezitshalo' },
  { type: 'list', items: [
    'Cell membrane: ungqimba oluncane olulawula okungena nokuphuma eselini.',
    'Cytoplasm: into efana nejelly lapho izinto eziningi zamakhemikhali zenzeka khona.',
    'Nucleus: iqukethe i-genetic material futhi ilawula imisebenzi yeseli.',
    'Mitochondria: ikhipha amandla ekudleni ngesikhathi sokuphefumula (respiration).',
    'Amaseli ezitshalo ane-cell wall eyenziwe nge-cellulose, ama-chloroplast e-photosynthesis, kanye ne-vacuole enkulu ehlala ikhona.',
  ] },
  { type: 'paragraph', text: 'Amaseli ezilwane nezitshalo ane-membrane, cytoplasm ne-nucleus. Amaseli ezitshalo anezinye izakhiwo ezisekela iseli futhi ezivumela i-photosynthesis. I-cell wall ayifani ne-cell membrane: i-wall inika ukuma nokusekelwa, kuyilapho i-membrane ilawula ukuhamba kwezinto.' },
  { type: 'example', title: 'Isibonelo sokwenza: ukubheka amaseli kawanye', steps: [
    'Khipha ungqimba oluncane lwe-epidermis kawanyewe bese ulubeka ku-slide.',
    'Faka ithonsi lamanzi ne-cover slip ngokucophelela.',
    'Bheka ngamandla aphansi, bese usebenzisa amandla aphezulu.',
    'Ungabona i-cell wall ne-nucleus. Ama-chloroplast awekho ku-epidermis kawanyewe ngoba akusona isihlahla esiluhlaza esenza i-photosynthesis.',
  ], answer: 'I-epidermis kawanyewe iyisihlahla sesitshalo; ine-cell wall kodwa ayinawo ama-chloroplast.' },
  { type: 'heading', text: 'Kubaluleka kwamaseli ngaphandle kwelabhorathri' },
  { type: 'paragraph', text: 'Ulwazi lwamaseli lusetshenziswa kwezempilo (ukuhlonza izifo), kwezolimo (tissue culture nokuzalanisa), isayensi yokudla (fermentation nokugcina), kanye nokuqapha imvelo. I-microscopy isiza ochwepheshe ukuhlola izinga lamanzi nokuhlonza izinto eziphilayo ezincane.' },
  { type: 'heading', text: 'Ukuxhumana neZimbabwe: umbila, amanzi namandla' },
  { type: 'paragraph', text: 'Emasimini ombila, amaseli amaqabunga anama-chloroplast. I-chlorophyll ithatha ukukhanya ukuze i-photosynthesis igcine amandla ku-glucose. Amaseli ezinwele zezimpande (root hair cells) athatha amanzi namaminerali emhlabathini. Amaseli anempilo amaqabunga nezimpande abalulekile ekukhuleni kwezitshalo, hhayi kuphela ku-microscope.' },
  { type: 'paragraph', text: 'Isayensi yamaseli ibalulekile nasekuphepheni amanzi. Amanzi angahlanjululwanga angaba namabhaktheriya nezinye izinto eziphilayo ezincane. Ukubilisa amanzi noma ukusebenzisa indlela evunyelwe kubulala amagciwane amaningi. Ukugeza izandla nokuthuthwa kwendle kahle kunciphisa ukusabalala kwezifo ezibangelwa amaseli.' },
  { type: 'paragraph', text: 'Ama-solar panel asetshenziswa eZimbabwe akusiwona amaseli aphilayo. Aguqula ukukhanya ngqo kube ugesi kusetshenziswa izinto ze-photovoltaic. Ama-chloroplast nawo athatha ukukhanya, kodwa asebenzisa i-chlorophyll ukwenza i-photosynthesis futhi agcine amandla ekudleni. Lezi zinqubo zihlukile.' },
  { type: 'example', title: 'Isibonelo: kusuka emasimini kuya emanzini', steps: [
    'Emasimini omlimi omncane, amaqabunga ombila angakhula kabi uma isitshalo singenakho ukukhanya noma izakhamzimba ezanele.',
    'Amaseli ezinwele zezimpande athatha amanzi namaminerali; umhlabathi oqinile noma ogcwele amanzi uvimbela lokhu.',
    'Ekhaya, amanzi avela emthonjeni ongavikelwe kufanele abiliswe noma ahlanjululwe ngaphambi kokuphuzwa.',
  ], answer: 'Ulwazi lwamaseli luxhumanisa ukukhula kwezitshalo, ukuphepha kwamanzi nokukhetha amandla.' },
  { type: 'tip', text: 'Lapho ubhala amalebula omdwebo weseli, sebenzisa imigqa eqondile. Ungabizi i-cell wall ngokuthi i-cell membrane; lezi izakhiwo ezihlukene eselini lesitshalo.' },
];

const geographyContentEn = [
  { type: 'paragraph', text: 'Weather is the condition of the atmosphere at a particular place over a short period, such as a day. Climate is the average pattern of weather in a place over many years, usually 30 years or more.' },
  {
    type: 'image',
    src: '/lesson-assets/zimbabwe-rainfall-altitude.svg',
    alt: 'A schematic cross-section from the Lowveld through the Central Highveld to the Eastern Highlands, showing moist air rising and producing relief rainfall over higher ground.',
    caption: 'Altitude and relief influence temperature and rainfall across Zimbabwe. This is a schematic, not a scale map.',
  },
  { type: 'heading', text: 'Elements of weather and climate' },
  { type: 'list', items: [
    'Temperature: measured with a thermometer, usually in degrees Celsius.',
    'Rainfall: measured with a rain gauge in millimetres.',
    'Air pressure: measured with a barometer; lines joining places of equal pressure are isobars.',
    'Wind: described by direction and speed; a wind vane shows direction.',
    'Humidity, cloud cover and sunshine are also important elements.',
  ] },
  { type: 'heading', text: 'Factors that affect climate' },
  { type: 'paragraph', text: 'Latitude affects the angle of the sun. Altitude makes temperatures lower at higher ground. Distance from the sea affects temperature range and moisture. Ocean currents, relief (mountains and valleys), and prevailing winds also matter.' },
  { type: 'example', title: 'Zimbabwe example: Harare and the Lowveld', steps: [
    'Harare is on the central plateau at a relatively high altitude.',
    'The Lowveld, such as the area near Chiredzi, is much lower.',
    'For this reason Harare is generally cooler than the Lowveld, even at a similar latitude.',
    'Rainfall and temperature records from weather stations help farmers choose crops and planting dates.',
  ], answer: 'Altitude is an important reason for temperature differences within Zimbabwe.' },
  { type: 'heading', text: 'Why weather and climate knowledge matters' },
  { type: 'paragraph', text: 'Farmers use rainfall forecasts to plan planting. Aviation and tourism depend on weather conditions. Communities use early warnings to prepare for floods or droughts. Long-term climate records support planning for water, energy and food security.' },
  { type: 'heading', text: 'Zimbabwe: rainfall, rivers and farming' },
  { type: 'paragraph', text: 'Zimbabwe’s main rainy season is usually between November and March. Rainfall is not evenly distributed: the Eastern Highlands and parts of the central Highveld generally receive more rain than the Lowveld. Relief rainfall occurs when moist air from the east is forced to rise over high ground, cools and condenses.' },
  { type: 'paragraph', text: 'The Zambezi forms part of the northern border and flows into Lake Kariba; the Limpopo forms part of the southern border; the Save drains the southeast. Lake Kariba stores water and supports hydroelectricity, while irrigation schemes help farmers grow crops in drier areas.' },
  { type: 'paragraph', text: 'Drought and variable rainfall affect harvests, water supplies and livestock. Long-term records help communities and farmers choose crops, plan irrigation and prepare for hazards; they cannot guarantee that a season will be wet or dry.' },
  { type: 'example', title: 'Example: choosing crops with rainfall in mind', steps: [
    'Maize is widely grown on the wetter Highveld, but it needs reliable moisture.',
    'Sorghum, millet and drought-tolerant varieties are important in drier Lowveld areas.',
    'Weather forecasts and long-term records support planting decisions, but they do not remove risk.',
  ], answer: 'Crop choice should match local rainfall and risk.' },
  { type: 'tip', text: 'Do not describe one rainy day as “the climate”. A single day is weather. Climate is a long-term pattern supported by many years of records.' },
];

const geographyContentSn = [
  { type: 'paragraph', text: 'Mamiriro ekunze (weather) ndiwo mamiriro emuchadenga panzvimbo yakati kwenguva pfupi, semusi rimwe. Mamiriro ekunze enguva refu (climate) ndiwo mavhareji emamiriro ekunze panzvimbo kwemakore mazhinji, kazhinji makore makumi matatu kana kudarika.' },
  {
    type: 'image',
    src: '/lesson-assets/zimbabwe-rainfall-altitude.svg',
    alt: 'Mufananidzo wechikamu chemhiri kubva kuLowveld uchipfuura neCentral Highveld kusvika kuEastern Highlands, uchiratidza mhepo ine hunyoro ichikwira ichikonzera kunaya kwemvura panzvimbo dzakakwirira.',
    caption: 'Altitude ne relief zvinokanganisa tembiricha nekunaya kwemvura muZimbabwe. Uyu mufananidzo, kwete mepu yekuyera.',
  },
  { type: 'heading', text: 'Zvinhu zvemamiriro ekunze' },
  { type: 'list', items: [
    'Kupisa (temperature): kunoyerwa nethermometer, kazhinji nemadhigirii Celsius.',
    'Kunaya kwemvura (rainfall): kunoyerwa nerain gauge mumamirimita.',
    'Kudzvanya kwemhepo (air pressure): kunoyerwa nebarometer; mitsetse inobatanidza nzvimbo dzine kudzvanya kwakaenzana inonzi isobars.',
    'Mhepo (wind): inotsanangurwa nekwaunobva uye nekumhanya; wind vane inoratidza kwaunobva.',
    'Humidity, kuvharika kwedenga uye kupenya kwezuva zvakare zvakakosha.',
  ] },
  { type: 'heading', text: 'Zvinhu zvinokanganisa mamiriro ekunze enguva refu' },
  { type: 'paragraph', text: 'Latitude inokanganisa kona yezuva. Altitude inoita kuti tembiricha iderere pakakwirira. Kure nekwe gungwa kunokanganisa mutsauko wetembiricha nehunyoro. Mafambiro egungwa, relief (makomo nemapani), uye mhepo dzinowanzoitawo basa.' },
  { type: 'example', title: 'Muenzaniso weZimbabwe: Harare neLowveld', steps: [
    'Harare iri paplateau yepakati pakakwirira.',
    'Lowveld, senzvimbo iri pedyo neChiredzi, yakadzikira zvikuru.',
    'Nokuda kweizvi Harare inowanzotonhorera kupfuura Lowveld, kunyange iri palatitude yakada kufanana.',
    'Marekodi etembiricha nekunaya kubva kuzviteshi zvemamiriro ekunze anobatsira varimi kusarudza zvirimwa nenguva dzekudyara.',
  ], answer: 'Altitude ndicho chikonzero chikuru chemisiyano yetembiricha muZimbabwe.' },
  { type: 'heading', text: 'Kukosha kweruzivo rwemamiriro ekunze' },
  { type: 'paragraph', text: 'Varimi vanoshandisa fungidziro dzekunaya kuronga kudyara. Aviation nekushanya zvinoenderana nemamiriro ekunze. Nharaunda dzinoshandisa yambiro yekutanga kugadzirira mafashamu kana kusanaya. Marekodi enguva refu anobatsira kuronga mvura, simba nechikafu.' },
  { type: 'heading', text: 'Kunaya kwemvura, nzizi nekurima muZimbabwe' },
  { type: 'paragraph', text: 'Mwaka mukuru wekunaya muZimbabwe unowanzoitika pakati paMbudzi naKurume. Mvura haina kuenzana kwese: Eastern Highlands nezvimwe zvikamu zveCentral Highveld zvinowanza kunaya zvakawanda kupfuura Lowveld. Relief rainfall inoitika kana mhepo ine hunyoro inobva kumabvazuva inomanikidzwa kukwira pamusoro penzvimbo dzakakwirira, ichitonhorera uye kubva mumatambo emvura.' },
  { type: 'paragraph', text: 'Rwizi Zambezi runoumba chikamu chemuganhu wekuchamhembe uye runopinda muLake Kariba; Limpopo inoumba chikamu chemuganhu wekumaodzanyemba; Save inodiridza kumaodzanyemba kwakadziva kumabvazuva. Lake Kariba inochengeta mvura uye inotsigira magetsi emvura (hydroelectricity), uye mapurani ekudiridza anobatsira varimi kurima munzvimbo dzakaoma.' },
  { type: 'paragraph', text: 'Kusanaya kwemvura uye kusiyana kwekunaya kunokanganisa goho, kuwana mvura nezvinhu zvipfuyo. Marekodi enguva refu anobatsira nharaunda nevarimi kusarudza zvirimwa, kuronga kudiridza uye kugadzirira njodzi; haagone kuvimbisa kuti mwaka uchave wemvura kana wakaoma.' },
  { type: 'example', title: 'Muenzaniso: kusarudza zvirimwa tichifunga nekunaya kwemvura', steps: [
    'Chibage chinorimwa zvakanyanya kuHighveld ine mvura yakawanda, asi chinoda hunyoro hunovimbika.',
    'Mapfunde, rukweza nemhando dzinotsungirira kusanaya zvakakosha munzvimbo dzakaoma dzeLowveld.',
    'Fungidziro dzemamiriro ekunze nemarekodi enguva refu zvinotsigira sarudzo dzekudyara, asi hazvibvisi njodzi.',
  ], answer: 'Sarudzo yezvirimwa inofanira kuenderana nekunaya kwemvura uye njodzi yenzvimbo.' },
  { type: 'tip', text: 'Usataura zuva rimwe rekunaya kunzi “climate”. Zuva rimwe iweather. Climate imhando yenguva refu inotsigirwa nemarekodi emakore mazhinji.' },
];

const geographyContentNd = [
  { type: 'paragraph', text: 'Isimo sezulu (weather) yisimo somkhathi endaweni ethile ngesikhathi esifushane, njengosuku olulodwa. Isimo sezulu sesikhathi eside (climate) yisimo esivamile sempilo yezulu endaweni iminyaka eminingi, ngokuvamile iminyaka engama-30 noma ngaphezulu.' },
  {
    type: 'image',
    src: '/lesson-assets/zimbabwe-rainfall-altitude.svg',
    alt: 'Umdwebo wesigaba esisuka eLowveld udlule eCentral Highveld uye uye eEastern Highlands, ukhombisa umoya onomswakama ukhuphuka futhi udale imvula yezindawo eziphakeme.',
    caption: 'I-altitude ne-relief kuthinta izinga lokushisa nemvula eZimbabwe. Lona umdwebo wokufanekisa, hhayi imephu yokulinganisa.',
  },
  { type: 'heading', text: 'Izinto zesimo sezulu' },
  { type: 'list', items: [
    'Izinga lokushisa (temperature): lilinganiswa nge-thermometer, ngokuvamile ngamadigri Celsius.',
    'Imvula (rainfall): ilinganiswa nge-rain gauge ngamamilimitha.',
    'Ingcindezi yomoya (air pressure): ilinganiswa nge-barometer; imigqa ehlanganisa izindawo ezinengcindezi elinganayo ibizwa ngama-isobar.',
    'Umoya (wind): uchazwa ngendawo ovela kuyo nesivinini; i-wind vane ibonisa indawo ovela kuyo.',
    'I-humidity, ukugcwala kwamafu nokukhanya kwelanga nazo zibalulekile.',
  ] },
  { type: 'heading', text: 'Izinto ezithinta isimo sezulu sesikhathi eside' },
  { type: 'paragraph', text: 'I-latitude ithinta i-engeli yelanga. I-altitude yenza amazinga okushisa ehle ezindaweni eziphakeme. Ukuba kude nolwandle kuthinta umehluko wamazinga okushisa nomswakama. Imisinga yolwandle, i-relief (izintaba nezigodi), kanye nemimoya evamile nakho kubalulekile.' },
  { type: 'example', title: 'Isibonelo saseZimbabwe: iHarare neLowveld', steps: [
    'I-Harare isepulathani emaphakathi endaweni ephakeme.',
    'I-Lowveld, njengendawo eseduze neChiredzi, iphansi kakhulu.',
    'Ngenxa yalokhu i-Harare ivamise ukuphola kuneLowveld, ngisho noma ise-latitude efanayo.',
    'Amarekhodi okushisa nemvula avela eziteshini zesimo sezulu asiza abalimi ukukhetha izilimo nezinsuku zokutshala.',
  ], answer: 'I-altitude iyisizathu esibalulekile somehluko wamazinga okushisa eZimbabwe.' },
  { type: 'heading', text: 'Kubaluleka kolwazi lwesimo sezulu' },
  { type: 'paragraph', text: 'Abalimi basebenzisa izibikezelo zemvula ukuhlela ukutshala. Ezokundiza nezokuvakasha kuncike esimweni sezulu. Imiphakathi isebenzisa izixwayiso zokuqala ukulungiselela izikhukhula noma isomiso. Amarekhodi esikhathi eside asiza ukuhlela amanzi, amandla nokudla.' },
  { type: 'heading', text: 'Imvula, imifula nokulima eZimbabwe' },
  { type: 'paragraph', text: 'Isikhathi esikhulu semvula eZimbabwe sivamise ukuba phakathi kukaNovemba noMashi. Imvula ayisatshalaliswa ngokulinganayo: i-Eastern Highlands nezingxenye ze-Central Highveld zivamise ukuthola imvula eningi kuneLowveld. I-relief rainfall yenzeka lapho umoya onomswakama ovela empumalanga uphoqeleka ukukhuphuka phezu kwezindawo eziphakeme, uphole futhi ugcwale amafu.' },
  { type: 'paragraph', text: 'Umfula iZambezi wenza ingxenye yomngcele wasenyakatho futhi ungena eLake Kariba; iLimpopo yenza ingxenye yomngcele waseningizimu; iSave unisela iningizimu-mpumalanga. ILake Kariba igcina amanzi futhi isekela ugesi wamanzi (hydroelectricity), kanti izinhlelo zokunisela zisiza abalimi ukutshala ezindaweni ezomile.' },
  { type: 'paragraph', text: 'Isomiso nokushintshashintsha kwemvula kuthinta isivuno, ukutholakala kwamanzi nemfuyo. Amarekhodi esikhathi eside asiza imiphakathi nabalimi ukukhetha izitshalo, ukuhlela ukunisela nokulungiselela izingozi; awakwazi ukuqinisekisa ukuthi isizini izoba yemanzi noma yomile.' },
  { type: 'example', title: 'Isibonelo: ukukhetha izitshalo ngokucabangela imvula', steps: [
    'Umbila utshalwa kakhulu eHighveld enemvula eningi, kodwa udinga umswakama othembekile.',
    'Amabele, uphalazi nezinhlobo ezimelana nesomiso zibalulekile ezindaweni ezomile zeLowveld.',
    'Izibikezelo zesimo sezulu namarekhodi esikhathi eside asekela izinqumo zokutshala, kodwa awasusi ingozi.',
  ], answer: 'Ukukhetha izitshalo kufanele kuhambisane nemvula yendawo nengozi.' },
  { type: 'tip', text: 'Ungathi usuku olulodwa lwemvula “isimo sezulu sesikhathi eside”. Usuku olulodwa yisimo sezulu. Isimo sesikhathi eside yiphethini yeminyaka eminingi esekelwa amarekhodi amaningi.' },
];

export const CAMPAIGN_DEFINITIONS = {
  MATHEMATICS: {
    subjectKey: 'MATHEMATICS',
    campaignId: 'cmp_form3_maths_demo',
    lessonId: 'lsn_linear_equations',
    sponsorId: 'spn_zimconnect_demo',
    subject: 'Mathematics',
    level: 'Form 3',
    curriculum: 'ZIMSEC',
    curriculumReference: 'Form 3 Mathematics — linear equations, with Zimbabwean farming, market and household contexts. Topic-level mapping only; no specific syllabus code is claimed.',
    curriculumReviewStatus: 'PENDING_HUMAN_REVIEW',
    curriculumNote: 'Proposed supplementary learning activity. Topic coverage is consistent with introductory Form 3 linear equations; a Zimbabwean subject teacher should verify syllabus wording, local prices and worked examples before production use.',
    rewardMb: 50,
    capacity: 200,
    budgetMb: 10000,
    passThreshold: 60,
    preQuestionCount: 6,
    postQuestionCount: 10,
    assessmentCooldownSeconds: 20,
    fundingSource: 'CORPORATE',
    isDemo: 1,
    languages: LANGUAGES,
    estimatedMinutes: 12,
    localizations: {
      en: {
        title: 'Form 3 Mathematics Learning Programme',
        description: 'Earn 50 MB of sponsored data by completing a linear equations lesson that uses Zimbabwean maize, market and transport examples, then passing the post-assessment at 60% or higher. Proposed supplementary activity; teacher review pending. Sponsored by the Zimbabwe Connectivity Foundation.',
        topic: 'Linear Equations',
        rewardLabel: '50 MB data',
      },
      sn: {
        title: 'Chirongwa cheKudzidza Masvomhu cheFomu 3',
        description: 'Wana 50 MB yedata inotsigirwa nekupedza chidzidzo chemufananidzo we-linear chinoshandisa mienzaniso yeZimbabwe yechibage, misika nekufamba, uye kupasa bvunzo yekupedzisira ne60% kana kudarika. Chidzidzo chekubatsira; kunyorwa kwechidzidzo kuchiri kuongororwa nemudzidzisi. Inotsigirwa neZimbabwe Connectivity Foundation.',
        topic: 'Mufananidzo weLinear (Linear Equations)',
        rewardLabel: 'Data ye50 MB',
      },
      nd: {
        title: 'Uhlelo Lokufunda Izibalo lweFomu 3',
        description: 'Thola u-50 MB wedatha exhaswe ngokuqeda isifundo sama-equation e-linear esisebenzisa izibonelo zaseZimbabwe zombila, izimakethe nezokuthutha, futhi uphumelele ukuhlolwa kokugcina ngo-60% noma ngaphezulu. Umsebenzi wokweseka; ukubuyekezwa kothisha kusaqhubeka. Kuxhaswe yi-Zimbabwe Connectivity Foundation.',
        topic: 'Ama-equation e-Linear',
        rewardLabel: 'Idatha engu-50 MB',
      },
    },
    lessons: {
      en: {
        title: 'Solving Linear Equations',
        objectives: [
          'Solve one-variable linear equations using inverse operations.',
          'Expand and solve equations with brackets on one or both sides.',
          'Translate a short word problem into a linear equation.',
          'Check a solution by substitution.',
        ],
        content: mathContent,
      },
      sn: {
        title: 'Kugadzirisa Mufananidzo weLinear',
        objectives: [
          'Gadzirisa mufananidzo we-linear nechinhu chimwe uchishandisa mabasa ekupesana.',
          'Vhura uye gadzirisa mufananidzo une mabhureki kudivi rimwe kana maviri.',
          'Shandura dambudziko remashoko kuita mufananidzo we-linear.',
          'Tarisa mhinduro nekuisa mumufananidzo.',
        ],
        content: mathContentSn,
      },
      nd: {
        title: 'Ukuxazulula Ama-equation e-Linear',
        objectives: [
          'Xazulula ama-equation e-linear anento eyodwa usebenzisa imisebenzi ephambene.',
          'Vula futhi uxazulule ama-equation anama-brackets ohlangothini olulodwa noma zombili.',
          'Humusha inkinga yamagama ibe yi-equation ye-linear.',
          'Hlola impendulo ngokuyifaka ku-equation.',
        ],
        content: mathContentNd,
      },
    },
  },

  COMBINED_SCIENCE: {
    subjectKey: 'COMBINED_SCIENCE',
    campaignId: 'cmp_form3_science_demo',
    lessonId: 'lsn_cells_intro',
    sponsorId: 'spn_zimconnect_demo',
    subject: 'Combined Science',
    level: 'Form 3',
    curriculum: 'ZIMSEC',
    curriculumReference: 'Form 3 Combined Science — cells as the basic unit of life, linked to maize growth, water safety and solar energy in Zimbabwe. Topic-level mapping only; no specific syllabus code is claimed.',
    curriculumReviewStatus: 'PENDING_HUMAN_REVIEW',
    curriculumNote: 'Proposed supplementary learning activity. A science teacher should verify syllabus depth, practical requirements and the solar/chloroplast comparison before production use.',
    rewardMb: 50,
    capacity: 200,
    budgetMb: 10000,
    passThreshold: 60,
    preQuestionCount: 6,
    postQuestionCount: 10,
    assessmentCooldownSeconds: 20,
    fundingSource: 'MIXED',
    isDemo: 1,
    languages: LANGUAGES,
    estimatedMinutes: 12,
    localizations: {
      en: {
        title: 'Form 3 Combined Science Learning Programme',
        description: 'Study the basic unit of life through maize leaves, water safety and solar energy, compare plant and animal cells, and pass a short assessment to unlock 50 MB of sponsored data. Proposed supplementary activity; teacher review pending. Sponsored by the Zimbabwe Connectivity Foundation with community support.',
        topic: 'Cells: Structure and Function',
        rewardLabel: '50 MB data',
      },
      sn: {
        title: 'Chirongwa cheKudzidza Sainzi Yakasanganiswa cheFomu 3',
        description: 'Dzidza chikamu chikuru cheupenyu uchishandisa mashizha echibage, kuchengetedza mvura nesimba rezuva, enzanisa masero ezvirimwa nemhuka, uye pasa bvunzo pfupi kuti uwane 50 MB yedata inotsigirwa. Chidzidzo chekubatsira; kunyorwa kwechidzidzo kuchiri kuongororwa nemudzidzisi. Inotsigirwa neZimbabwe Connectivity Foundation pamwe nerubatsiro rwenharaunda.',
        topic: 'Masero (Cells): Maumbirwo neBasa',
        rewardLabel: 'Data ye50 MB',
      },
      nd: {
        title: 'Uhlelo Lokufunda Isayensi Ehlanganisiwe yeFomu 3',
        description: 'Funda ngeyunithi eyisisekelo yempilo usebenzisa amaqabunga ombila, ukuphepha kwamanzi namandla elanga, qhathanisa amaseli ezitshalo nezilwane, futhi uphumelele ukuhlolwa okufushane ukuze uthole u-50 MB wedatha exhaswe. Umsebenzi wokweseka; ukubuyekezwa kothisha kusaqhubeka. Kuxhaswe yi-Zimbabwe Connectivity Foundation ngosizo lomphakathi.',
        topic: 'Amaseli (Cells): Isakhiwo nomsebenzi',
        rewardLabel: 'Idatha engu-50 MB',
      },
    },
    lessons: {
      en: {
        title: 'Cells: The Basic Unit of Life',
        objectives: [
          'State that cells are the basic structural and functional units of living organisms.',
          'Identify the main parts of plant and animal cells and their functions.',
          'Compare plant and animal cells.',
          'Describe one practical application of cell knowledge.',
        ],
        content: scienceContentEn,
      },
      sn: {
        title: 'Masero: Chikamu Chikuru cheUpenyu',
        objectives: [
          'Taura kuti masero ndiwo chikamu chikuru chemaumbirwo nebasa rezvipenyu.',
          'Ziva zvikamu zvikuru zvemasero ezvirimwa nemhuka nemabasa azvo.',
          'Enzanisa masero ezvirimwa nemasero emhuka.',
          'Tsanangura kushandiswa kumwe kweruzivo rwemasero.',
        ],
        content: scienceContentSn,
      },
      nd: {
        title: 'Amaseli: Iyunithi Eyisisekelo Yempilo',
        objectives: [
          'Tshela ukuthi amaseli ayizinto eziyisisekelo zesakhiwo nomsebenzi wezinto eziphilayo.',
          'Hlonza izingxenye eziyinhloko zamaseli ezitshalo nezilwane nemisebenzi yazo.',
          'Qhathanisa amaseli ezitshalo namaseli ezilwane.',
          'Chaza ukusetshenziswa okukodwa kolwazi lwamaseli.',
        ],
        content: scienceContentNd,
      },
    },
  },

  GEOGRAPHY: {
    subjectKey: 'GEOGRAPHY',
    campaignId: 'cmp_form3_geography_demo',
    lessonId: 'lsn_weather_climate',
    sponsorId: 'spn_community_fund_demo',
    subject: 'Geography',
    level: 'Form 3',
    curriculum: 'ZIMSEC',
    curriculumReference: 'Form 3 Geography — weather and climate concepts, linked to Zimbabwe rainfall, relief rainfall, rivers and drought. Topic-level mapping only; no specific syllabus code is claimed.',
    curriculumReviewStatus: 'PENDING_HUMAN_REVIEW',
    curriculumNote: 'Proposed supplementary learning activity. A geography teacher should verify local terminology, map detail and syllabus requirements before production use.',
    rewardMb: 50,
    capacity: 150,
    budgetMb: 7500,
    passThreshold: 60,
    preQuestionCount: 6,
    postQuestionCount: 10,
    assessmentCooldownSeconds: 20,
    fundingSource: 'COMMUNITY',
    isDemo: 1,
    languages: LANGUAGES,
    estimatedMinutes: 12,
    localizations: {
      en: {
        title: 'Form 3 Geography Learning Programme',
        description: 'Learn to distinguish weather from climate, read rainfall patterns, explain relief rainfall in the Eastern Highlands and drought risk in the Lowveld, then pass the assessment to unlock 50 MB of community-funded data. Proposed supplementary activity; teacher review pending.',
        topic: 'Weather and Climate',
        rewardLabel: '50 MB data',
      },
      sn: {
        title: 'Chirongwa cheKudzidza Jeografi cheFomu 3',
        description: 'Dzidza kusiyanisa mamiriro ekunze nemamiriro ekunze enguva refu, verenga mafambiro emvura, tsanangura mvura inonaya nekuda kwemakomo eEastern Highlands uye njodzi yekusanaya muLowveld, wobva wapasa bvunzo kuti uwane 50 MB yedata inotsigirwa nenharaunda. Chidzidzo chekubatsira; kunyorwa kwechidzidzo kuchiri kuongororwa nemudzidzisi.',
        topic: 'Mamiriro ekunze neClimate',
        rewardLabel: 'Data ye50 MB',
      },
      nd: {
        title: 'Uhlelo Lokufunda IGeography yeFomu 3',
        description: 'Funda ukuhlukanisa isimo sezulu nesimo sezulu sesikhathi eside, hlola amaphethini emvula, chaza imvula yamathafa ase-Eastern Highlands kanye nengozi yokoma eLowveld, bese uphumelela ukuhlolwa ukuze uthole u-50 MB wedatha exhaswe umphakathi. Umsebenzi wokweseka; ukubuyekezwa kothisha kusaqhubeka.',
        topic: 'Isimo sezulu nesimo sesikhathi eside',
        rewardLabel: 'Idatha engu-50 MB',
      },
    },
    lessons: {
      en: {
        title: 'Weather and Climate',
        objectives: [
          'Distinguish weather from climate.',
          'Name the main elements of weather and the instruments used to measure them.',
          'Explain factors that affect climate, including latitude and altitude.',
          'Apply weather and climate knowledge to farming and community planning.',
        ],
        content: geographyContentEn,
      },
      sn: {
        title: 'Mamiriro ekunze neClimate',
        objectives: [
          'Siyanisa mamiriro ekunze neclimate.',
          'Dudza zvinhu zvikuru zvemamiriro ekunze nemidziyo inoshandiswa kuzviyera.',
          'Tsanangura zvinhu zvinokanganisa climate, kusanganisira latitude nealtitude.',
          'Shandisa ruzivo rwemamiriro ekunze mukurima nekuronga nharaunda.',
        ],
        content: geographyContentSn,
      },
      nd: {
        title: 'Isimo sezulu nesimo sesikhathi eside',
        objectives: [
          'Hlukanisa isimo sezulu nesimo sezulu sesikhathi eside.',
          'Bhala izinto eziyinhloko zesimo sezulu namathuluzi okuzilinganisa.',
          'Chaza izinto ezithinta isimo sezulu sesikhathi eside, kufaka phakathi i-latitude ne-altitude.',
          'Sebenzisa ulwazi lwesimo sezulu kwezolimo nokuhlela umphakathi.',
        ],
        content: geographyContentNd,
      },
    },
  },
};

export const CAMPAIGN_LIST = Object.values(CAMPAIGN_DEFINITIONS);

export function getDefinition(subjectKey) {
  return CAMPAIGN_DEFINITIONS[String(subjectKey || '').toUpperCase()] || null;
}

export function localizeCampaign(definition, language = 'en') {
  const lang = LANGUAGES.includes(language) ? language : 'en';
  return definition.localizations[lang] || definition.localizations.en;
}

export function localizeLesson(definition, language = 'en') {
  const lang = LANGUAGES.includes(language) ? language : 'en';
  return definition.lessons[lang] || definition.lessons.en;
}

export function resolveLanguage(language) {
  return LANGUAGES.includes(language) ? language : 'en';
}
