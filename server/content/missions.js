/**
 * Community Learning Missions.
 *
 * Each mission is seeded as a normal EduReward campaign so it reuses the
 * existing lesson, assessment, reward-eligibility and ledger systems. The
 * content below adds a guided journey (why it matters, community scenario and
 * a short server-scored activity) on top of the campaign.
 *
 * Shona and Ndebele copy is a structured draft and is labelled for human
 * review in the UI and in the database. English is the authoring language.
 */

export const MISSION_LANGUAGES = ['en', 'sn', 'nd'];

export const MISSION_ENTRIES = [
  {
    key: 'WATER',
    subjectKey: 'COMMUNITY_WATER',
    campaignId: 'cmp_mission_water',
    lessonId: 'lsn_mission_water',
    sponsorId: 'spn_zimconnect_demo',
    icon: 'water',
    accent: 'sky',
    estimatedMinutes: 15,
    rewardMb: 50,
    capacity: 300,
    budgetMb: 15000,
    passThreshold: 60,
    preQuestionCount: 6,
    postQuestionCount: 6,
    assessmentCooldownSeconds: 15,
    languages: MISSION_LANGUAGES,
    localizations: {
      en: {
        title: 'Every Drop Counts',
        theme: 'Water conservation and access',
        description:
          'Follow water from a borehole to a household, learn how a community shares a scarce resource, and make choices that protect clean water for everyone.',
        whyTitle: 'Why water matters in Zimbabwe',
        why: [
          'Zimbabwe’s rain is concentrated in a short wet season, and many communities depend on boreholes, springs, rivers and small dams for the rest of the year. When the rains are late or uneven, water points are shared by more households and livestock at the same time.',
          'Water is also a health issue. Safe storage, handwashing and treating water before drinking reduce illness. Conservation at home — fixing leaks, covering containers and reusing water carefully — stretches every source further.',
        ],
        scenarioTitle: 'Community scenario: the borehole queue in Ward 12',
        scenario:
          'It is late October and the nearest borehole is the only reliable source for 60 households. The queue starts before sunrise. A leaking pipe beside the tap wastes water all day, and children are sent to fetch water in open buckets. The water committee meets after school. What should the community do first?',
        objectives: [
          'Identify the main water sources used by Zimbabwean communities.',
          'Explain why water conservation and safe storage protect health.',
          'Choose fair, practical actions at a shared water point.',
        ],
        activity: {
          title: 'Activity: decide what happens at the water point',
          intro: 'Choose the best action in each part of the scenario. Your answers are checked on the server.',
          questions: [
            {
              id: 'a1',
              prompt: 'The tap’s pipe is leaking and water is running onto the ground. What is the most urgent action?',
              options: [
                'Report the leak and repair it with the water committee',
                'Wait until the dry season ends',
                'Ignore it because the borehole is deep',
                'Use the leaking water to wash a car',
              ],
              correctIndex: 0,
              feedback: 'A leak wastes water every hour. Reporting and repairing it protects the shared supply for everyone.',
            },
            {
              id: 'a2',
              prompt: 'How should households store drinking water after collecting it?',
              options: [
                'In a clean, covered container with a tap or ladle',
                'In an open bucket near the livestock pen',
                'In any container, as long as it looks clear',
                'In a bucket shared with soap and cleaning chemicals',
              ],
              correctIndex: 0,
              feedback: 'Covered containers with a tap or ladle reduce contamination. Clear-looking water can still carry germs.',
            },
            {
              id: 'a3',
              prompt: 'What is the fairest way to manage a long queue at the shared borehole?',
              options: [
                'Agree a household rota and share the water fairly',
                'Let the strongest people collect first',
                'Charge families who arrive late extra money',
                'Close the borehole for the whole day',
              ],
              correctIndex: 0,
              feedback: 'A clear rota agreed by the community shares a scarce resource fairly and reduces conflict.',
            },
          ],
        },
      },
      sn: {
        title: 'Mvura Yose Inokosha',
        theme: 'Kuchengetedza mvura nekuwana mvura yakachena',
        description:
          'Tevedzera mvura kubva kubhorhole kusvika kumba, dzidza maitiro ekugovana mvura ishoma munharaunda, uye sarudza maitiro anochengetedza mvura yakachena kune wese munhu.',
        whyTitle: 'Nei mvura ichikosha muZimbabwe',
        why: [
          'Mvura yekunaya muZimbabwe inouya panguva pfupi yegore, uye nharaunda zhinji dzinotsamira pamabhorhole, matsime, nzizi nemadhamu madiki kwegore rose. Kana mvura yakanonoka kana kusanaya zvakaenzana, pombi dzemvura dzinoshumirwa nedzimba dzakawanda pamwe chete nezvipfuyo.',
          'Mvura inyaya yehutanowo. Kuchengeta mvura yakachena, kugeza maoko nekuchenesa mvura usati wainwa zvinoderedza chirwere. Kuchengetedza mvura pamba — kugadzira pombi dzinodonha, kuvhara midziyo uye kushandisa mvura zvakachenjera — kunowedzera mvura inowanikwa.',
        ],
        scenarioTitle: 'Chiitiko chenharaunda: mutsetse webhorhole muWadi 12',
        scenario:
          'Inoita Gumiguru, uye bhorhole riri pedyo ndiro chete rine mvura yakavimbika kudzimba makumi matanhatu. Mutsetse unotanga kusati kwaedza. Pombi inodonha padivi pechimbuzi inoparadza mvura muswere wese, uye vana vanotumwa kunotora mvura mumabhaketi asina kuvharwa. Komiti yemvura inosangana mushure mechikoro. Nharaunda inofanira kutanga kuita chii?',
        objectives: [
          'Ziva kwakabva mvura inoshandiswa munharaunda dzeZimbabwe.',
          'Tsanangura kukosha kwekuchengetedza mvura nekuichengeta zvakachena kuhutano.',
          'Sarudza maitiro akanaka uye akarurama pamusika wemvura unogovanwa.',
        ],
        activity: {
          title: 'Chiitiko: sarudza zvinoitika papombi yemvura',
          intro: 'Sarudza maitiro akanakisa muchikamu chega chega. Mhinduro dzinoongororwa pa server.',
          questions: [
            {
              id: 'a1',
              prompt: 'Pombi yemvura inodonha uye mvura iri kuyerera pasi. Ndechipi chiito chakakosha?',
              options: [
                'Taura nekomiti yemvura uye gadzira pombi',
                'Mira kusvika mwaka wemvura wapera',
                'Rega nokuti bhorhole rakadzika',
                'Shandisa mvura inodonha kugeza mota',
              ],
              correctIndex: 0,
              feedback: 'Pombi inodonha inoparadza mvura awa rega rega. Kuigadzira kunochengetedza mvura yeruzhinji.',
            },
            {
              id: 'a2',
              prompt: 'Mhuri dzinofanira kuchengeta sei mvura yekunwa yavanotora?',
              options: [
                'Mudziyo wakachena wakavharwa une pombi kana kapu',
                'Mubhaketi rakavhurika pedyo nedanga rezvipfuyo',
                'Mumudziyo upi zvake kana mvura ichioneka yakachena',
                'Mubhaketi rinoshandiswa nesipo nemishonga yekuchenesa',
              ],
              correctIndex: 0,
              feedback: 'Midziyo yakavharwa ine pombi kana kapu inoderedza tsvina. Mvura inooneka yakachena inogona kuva netsvina.',
            },
            {
              id: 'a3',
              prompt: 'Ndeipi nzira yakanaka yekugadzirisa mutsetse wakareba pabhorhole rinoshandiswa nevose?',
              options: [
                'Bvumiranai nezvirongwa zvemhuri uye govanai mvura zvakaenzana',
                'Regai vane simba vatange',
                'Bhadharisai mhuri dzinonoka mari yakawedzerwa',
                'Vharai bhorhole zuva rose',
              ],
              correctIndex: 0,
              feedback: 'Chirongwa chakabvumiranwa nenharaunda chinogovana mvura zvakaenzana uye chinoderedza kusawirirana.',
            },
          ],
        },
      },
      nd: {
        title: 'Ithonsi Ngalinye Libalulekile',
        theme: 'Ukulondolozwa kwamanzi nokutholakala kwamanzi ahlanzekileyo',
        description:
          'Landela amanzi kusuka emthonjeni kuya emzini, funda indlela umphakathi owabelana ngayo isiphala esincane, futhi ukhethe izenzo ezivikela amanzi ahlanzekileyo kuwo wonke umuntu.',
        whyTitle: 'Kungani amanzi ebalulekile eZimbabwe',
        why: [
          'Imvula yaseZimbabwe ifika ngesikhathi esifushane sonyaka, futhi imiphakathi eminingi incike emithonjeni, emifuleni, emadanyini amancane kanye nemigodi yamanzi unyaka wonke. Uma imvula ifika isephuzile noma ingalingani, amanzi asetshenziswa yimizi eminingi kanye nemfuyo ndawonye.',
          'Amanzi abuye abe yindaba yezempilo. Ukugcina amanzi ehlanzekile, ukugeza izandla kanye nokuhlanza amanzi ngaphambi kokuphuza kunciphisa ukugula. Ukulondoloza amanzi ekhaya — ukulungisa amapayipi avuzayo, ukuvala izitsha nokusebenzisa amanzi ngokucophelela — kwandisa umthombo wonke.',
        ],
        scenarioTitle: 'Isimo somphakathi: umugqa emthonjeni eWadi 12',
        scenario:
          'KunguMfumfu, futhi umthombo oseduze uwukuphela komthombo othemekile wemizi engu-60. Umugqa uqala ngaphambi kokuntwela kwelanga. Ipayipi elivuzayo eceleni kwepompo limosha amanzi usuku lonke, futhi izingane zithunyelwa ukulanda amanzi ngamabhakede avulekile. Ikomidi lamanzi lihlangana ngemva kwesikole. Umphakathi kufanele wenze ini kuqala?',
        objectives: [
          'Hlonza imithombo emikhulu yamanzi esetshenziswa imiphakathi yaseZimbabwe.',
          'Chaza ukuthi ukulondoloza amanzi nokuwagcina ehlanzekile kuvikela kanjani impilo.',
          'Khetha izenzo ezilungile nezisebenzayo endaweni yamanzi eyabelwana.',
        ],
        activity: {
          title: 'Umsebenzi: thatha isinqumo endaweni yamanzi',
          intro: 'Khetha isenzo esingcono kakhulu engxenyeni ngayinye. Izimpendulo zihlolwa kuseva.',
          questions: [
            {
              id: 'a1',
              prompt: 'Ipayipi yepompo ivuza futhi amanzi ayachitheka phansi. Yisiphi isenzo esiphuthumayo?',
              options: [
                'Bika ngokuvuza bese uyalungisa nekomidi lamanzi',
                'Linde kuze kuphele isikhathi sezomile',
                'Kushaye indiva ngoba umthombo ujulile',
                'Sebenzisa amanzi avuzayo ukugeza imoto',
              ],
              correctIndex: 0,
              feedback: 'Ukuvuza kumosha amanzi ihora ngalinye. Ukubika nokulungisa kuvikela umthombo wabo bonke.',
            },
            {
              id: 'a2',
              prompt: 'Imizi kufanele igcine kanjani amanzi okuphuza ngemva kokuwalanda?',
              options: [
                'Esitsheni esihlanzekile nesivaliwe esinepompo noma isipuni',
                'Ebhavini elivulekile eduze kwesibaya semfuyo',
                'Esitsheni noma yisiphi, uma nje sibonakala sihlanzekile',
                'Ebhavini elisetshenziswa nensipho nemikhiqizo yokuhlanza',
              ],
              correctIndex: 0,
              feedback: 'Izitsha ezivaliwe ezinomthamo wokuthatha amanzi zinciphisa ukungcola. Amanzi abonakala ehlanzekile angaba namagciwane.',
            },
            {
              id: 'a3',
              prompt: 'Iyiphi indlela efanelekile yokuphatha umugqa omude emthonjeni owabelwanayo?',
              options: [
                'Vumelana ngohlelo lwemizi futhi wabelane ngamanzi ngokulinganayo',
                'Vumela abanamandla baqale',
                'Khokhisa imizi efika sekwephuzile imali eyengeziwe',
                'Vala umthombo usuku lonke',
              ],
              correctIndex: 0,
              feedback: 'Uhlelo oluvunyelwene ngumphakathi lwabelana ngamanzi ngokulinganayo futhi lunciphisa ukuxabana.',
            },
          ],
        },
      },
    },
    lessons: {
      en: {
        title: 'Water in Zimbabwe: share, store and protect',
        objectives: [
          'Describe where Zimbabwean communities get their water.',
          'Explain why safe storage and treatment protect health.',
          'Suggest practical ways to conserve water at home and at a shared water point.',
        ],
        content: [
          {
            type: 'paragraph',
            text: 'Water is a shared resource. The water in a borehole, river or dam is used by many households, schools, clinics and farms. When it is scarce, every choice about how we use it affects someone else.',
          },
          { type: 'heading', text: 'Where our water comes from' },
          {
            type: 'paragraph',
            text: 'Zimbabwe’s water comes from seasonal rain, rivers such as the Save, Zambezi and Limpopo, wetlands, springs and underground water reached through boreholes and wells. Towns also treat water and supply it through taps. In the dry season, boreholes and small dams often carry the biggest share of the burden.',
          },
          {
            type: 'image',
            src: '/lesson-assets/zimbabwe-rainfall-altitude.svg',
            alt: 'A cross-section of Zimbabwe showing moist air rising over the Eastern Highlands, rainfall zones and the drier Lowveld.',
            caption: 'Rainfall is uneven across Zimbabwe. Relief rainfall is heavier on high ground, while the Lowveld is drier.',
          },
          { type: 'heading', text: 'Using water wisely' },
          {
            type: 'list',
            items: [
              'Fix leaking taps, pipes and tanks quickly — a small leak wastes water all day.',
              'Cover stored water and use a tap or clean ladle instead of dipping cups.',
              'Reuse washing water for a garden or flushing, but never for drinking.',
              'Keep livestock away from the drinking-water point and build a concrete apron around a borehole.',
              'Follow the water committee’s rota so every household gets a fair share.',
            ],
          },
          { type: 'heading', text: 'Clean water and health' },
          {
            type: 'paragraph',
            text: 'Clear water is not always safe water. Germs that cause diarrhoea cannot be seen. Boil water or use a recommended treatment method when the source is not guaranteed safe, wash hands with soap after using the toilet and before eating, and keep drinking water away from soap, fuel and animal waste.',
          },
          {
            type: 'example',
            title: 'Example: planning a household’s water',
            steps: [
              'A household collects 40 litres for the day: drinking, cooking, washing and cleaning.',
              'Drinking and cooking are protected first, using covered containers.',
              'Washing water is reused on the vegetable bed instead of being thrown away.',
              'A leaking tap is reported the same day, saving water for the whole queue.',
            ],
            answer: 'Protect drinking water first, then reuse what you can.',
          },
          {
            type: 'tip',
            text: 'Conservation is not only about using less. It also means keeping the water you have clean and sharing it fairly.',
          },
        ],
      },
      sn: {
        title: 'Mvura muZimbabwe: govanai, chengetai uye dzivirirai',
        objectives: [
          'Tsanangura kwaunowana mvura kunharaunda dzeZimbabwe.',
          'Tsanangura kukosha kwekuchengeta nekurapa mvura kuhutano.',
          'Kurudzira nzira dzinoshanda dzekuchengetedza mvura pamba nepapombi inogovanwa.',
        ],
        content: [
          {
            type: 'paragraph',
            text: 'Mvura chinhu chinogovanwa. Mvura iri mubhorhole, murwizi kana mudhamu inoshandiswa nedzimba zhinji, zvikoro, makiriniki nemapurazi. Kana iri shoma, sarudzo yega yega yekushandisa kwedu inokanganisa mumwe munhu.',
          },
          { type: 'heading', text: 'Kwakabva mvura yedu' },
          {
            type: 'paragraph',
            text: 'Mvura yeZimbabwe inouya nekunaya kwemwaka, nzizi dzakaita seSave, Zambezi neLimpopo, matove, matsime uye mvura iri pasi inowanikwa nemabhorhole nematsime. Maguta anochenesa mvura uye anoendesa kuburikidza nepombi. Mumwaka wekunaya wakaoma, mabhorhole nemadhamu madiki zvinotakura basa rakakura.',
          },
          {
            type: 'image',
            src: '/lesson-assets/zimbabwe-rainfall-altitude.svg',
            alt: 'Mufananidzo weZimbabwe unoratidza mhepo inonyorova ichikwira pamusoro peEastern Highlands, nzvimbo dzekunaya uye Lowveld rakaoma.',
            caption: 'Kunaya kwemvura hakuna kuenzana muZimbabwe. Mvura inonaya zvakanyanya munzvimbo dzakakwirira, asi Lowveld rakaoma.',
          },
          { type: 'heading', text: 'Kushandisa mvura zvine hungwaru' },
          {
            type: 'list',
            items: [
              'Gadzirai pombi dzinodonha, mapaipi nemataniki nekukasira — kudonha kudiki kunoparadza mvura zuva rose.',
              'Vharai mvura yakachengetwa uye shandisai pombi kana kapu yakachena pachinzvimbo chekunyika mukombe.',
              'Shandisai zvakare mvura yekugeza yekudiridza gadheni kana kusuka, asi kwete yekunwa.',
              'Chengetedzai zvipfuyo kure nepombi yekunwa uye vakai kongiri yakaoma yakatenderedza bhorhole.',
              'Tevedzerai chirongwa chekomiti yemvura kuti mhuri yega yega iwane chikamu chakaenzana.',
            ],
          },
          { type: 'heading', text: 'Mvura yakachena nehutano' },
          {
            type: 'paragraph',
            text: 'Mvura inooneka yakachena haisi nguva dzose mvura yakachena. Utachiona hunokonzera manyoka hahuoneki. Vijayai mvura kana kushandisa nzira inokurudzirwa kana kwausingavimbike kuchengetedzeka, geza maoko nesipo mushure mekushandisa chimbuzi uye usati wadya, uye chengetedzai mvura yekunwa kure nesipo, mafuta nemarara ezvipfuyo.',
          },
          {
            type: 'example',
            title: 'Muenzaniso: kuronga mvura yemhuri',
            steps: [
              'Mhuri inounganidza marita makumi mana ezuva: kunwa, kubika, kugeza nekuchenesa.',
              'Mvura yekunwa nekubika inodzivirirwa kutanga, ichishandisa midziyo yakavharwa.',
              'Mvura yekugeza inoshandiswa zvakare paminda yemuriwo pachinzvimbo chekuirasa.',
              'Pombi inodonha inotaurwa zuva rimwe chete, ichichengetedza mvura yemutsetse wese.',
            ],
            answer: 'Dzivirirai mvura yekunwa kutanga, pedzezvo shandisai zvakare inowanikwa.',
          },
          {
            type: 'tip',
            text: 'Kuchengetedza mvura hakusi kungoshandisa shoma chete. Zvinorevawo kuchengeta mvura yauri kuichengeta yakachena uye kuigovana zvakaenzana.',
          },
        ],
      },
      nd: {
        title: 'Amanzi eZimbabwe: yabelana, gcina futhi uvikela',
        objectives: [
          'Chaza lapho imiphakathi yaseZimbabwe ithola khona amanzi.',
          'Chaza ukuthi ukugcina nokuhlanza amanzi kuvikela kanjani impilo.',
          'Phakamisa izindlela ezingokoqobo zokulondoloza amanzi ekhaya nasemthonjeni owabelwanayo.',
        ],
        content: [
          {
            type: 'paragraph',
            text: 'Amanzi ayisiphala esabelwanayo. Amanzi asemthonjeni, emfuleni noma edanyini asetshenziswa imizi eminingi, izikole, imitholampilo namapulazi. Uma encane, isinqumo ngasinye sokuwasebenzisa sithinta omunye umuntu.',
          },
          { type: 'heading', text: 'Amanzi ethu avelaphi' },
          {
            type: 'paragraph',
            text: 'Amanzi eZimbabwe avela emvuleni yesizini, emifuleni efana neSave, Zambezi neLimpopo, emaxhaphozini, emithonjeni nasemanzini angaphansi komhlaba atholakala ngemigodi nemithombo. Amadolobha futhi ahlanza amanzi futhi awahambisa ngamapompo. Ngesikhathi sokoma, imigodi nemadanyini amancane kuvame ukuthwala umthwalo omkhulu.',
          },
          {
            type: 'image',
            src: '/lesson-assets/zimbabwe-rainfall-altitude.svg',
            alt: 'Isithombe esisika iZimbabwe sibonisa umoya omanzi unyukela ema-Eastern Highlands, izigaba zemvula kanye ne-Lowveld eyomile.',
            caption: 'Imvula ayilingani eZimbabwe. Imvula yemithambeka miningi ezindaweni eziphakeme, kanti i-Lowveld yomile.',
          },
          { type: 'heading', text: 'Ukusebenzisa amanzi ngobuhlakani' },
          {
            type: 'list',
            items: [
              'Lungisa amapompo avuzayo, amapayipi namathangi ngokushesha — ukuvuza okuncane kumosha amanzi usuku lonke.',
              'Vala amanzi agciniwe futhi usebenzise upompo noma isipuni esihlanzekile esikhundleni sokucwilisa inkomishi.',
              'Sebenzisa amanzi okugeza kabusha ensimini noma ekususeni, kodwa hhayi okuphuza.',
              'Gcina imfuyo kude nomthombo wokuphuza futhi wakhe ingqamuzana yokhonkolo ezungeze umthombo.',
              'Landela uhlelo lwekomidi lamanzi ukuze umzi ngamunye uthole isabelo esilinganayo.',
            ],
          },
          { type: 'heading', text: 'Amanzi ahlanzekile nempilo' },
          {
            type: 'paragraph',
            text: 'Amanzi abonakala ehlanzekile awahlanzekile ngaso sonke isikhathi. Amagciwane abangela isihudo awabonakali. Bilisa amanzi noma usebenzise indlela enconywayo uma umthombo ungaqinisekisiwe, geza izandla ngensipho ngemva kokusebenzisa indlu yangasese nangaphambi kokudla, futhi gcina amanzi okuphuza kude nensipho, uphethiloli nemfucuza yemfuyo.',
          },
          {
            type: 'example',
            title: 'Isibonelo: ukuhlela amanzi omzi',
            steps: [
              'Umzi uqoqa amalitha angu-40 osuku: ukuphuza, ukupheka, ukugeza nokuhlanza.',
              'Amanzi okuphuza nokupheka avikelwa kuqala, kusetshenziswa izitsha ezivaliwe.',
              'Amanzi okugeza asetshenziswa kabusha ensimini yemifino esikhundleni sokuwachitha.',
              'Ipayipi elivuzayo libikwa ngalo lolosuku, kugcinwa amanzi omugqa wonke.',
            ],
            answer: 'Vikela amanzi okuphuza kuqala, bese usebenzisa kabusha akhona.',
          },
          {
            type: 'tip',
            text: 'Ukulondoloza akusikho nje ukusebenzisa amanzi amancane. Kusuke futhi ukugcina amanzi onawo ehlanzekile nokuwabelana ngokulinganayo.',
          },
        ],
      },
    },
  },

  {
    key: 'ENERGY',
    subjectKey: 'COMMUNITY_ENERGY',
    campaignId: 'cmp_mission_energy',
    lessonId: 'lsn_mission_energy',
    sponsorId: 'spn_zimconnect_demo',
    icon: 'energy',
    accent: 'amber',
    estimatedMinutes: 15,
    rewardMb: 50,
    capacity: 300,
    budgetMb: 15000,
    passThreshold: 60,
    preQuestionCount: 6,
    postQuestionCount: 6,
    assessmentCooldownSeconds: 15,
    languages: MISSION_LANGUAGES,
    localizations: {
      en: {
        title: 'Powering Our Communities',
        theme: 'Renewable energy and electricity access',
        description:
          'Explore how Zimbabwe generates and uses energy, compare renewable and non-renewable sources, and plan a safe, affordable energy choice for a rural clinic.',
        whyTitle: 'Why energy matters in Zimbabwe',
        why: [
          'Electricity powers clinics, schools, water pumps and small businesses. When the grid is unavailable or expensive, households and clinics rely on solar panels, batteries, generators, firewood and paraffin. Each choice has a different cost, safety risk and impact on the environment.',
          'Zimbabwe has strong sunshine and river systems that support solar and hydro power, alongside coal and imported fuel. Using energy efficiently — LED lights, switching off unused appliances and maintaining equipment — stretches every source and lowers bills.',
        ],
        scenarioTitle: 'Community scenario: the clinic with no power at night',
        scenario:
          'A rural clinic has grid electricity, but outages are frequent. Nurses use a phone torch during night deliveries, and vaccines must stay cold. The clinic committee has a small budget and is offered three options: a diesel generator, a solar panel with battery storage, or more grid connections. They must also keep staff and patients safe.',
        objectives: [
          'Distinguish renewable from non-renewable energy sources.',
          'Explain how solar, hydro and grid electricity reach Zimbabwean communities.',
          'Recommend a safe and efficient energy choice for a community service.',
        ],
        activity: {
          title: 'Activity: choose the clinic’s energy plan',
          intro: 'Decide what the committee should do. Answers are scored on the server.',
          questions: [
            {
              id: 'a1',
              prompt: 'Which option best keeps vaccines cold during frequent grid outages?',
              options: [
                'Solar panels with battery storage and a backup plan',
                'A diesel generator that is only switched on when someone remembers',
                'An open window and a fan',
                'Phone torches held by the nurses',
              ],
              correctIndex: 0,
              feedback: 'Solar with battery storage can keep a vaccine fridge running through outages, with lower fuel costs and no exhaust fumes.',
            },
            {
              id: 'a2',
              prompt: 'Which energy source is renewable?',
              options: ['Solar', 'Coal', 'Diesel', 'Paraffin'],
              correctIndex: 0,
              feedback: 'Sunlight is replenished naturally. Coal, diesel and paraffin are finite fossil fuels.',
            },
            {
              id: 'a3',
              prompt: 'What is the safest way to reduce the clinic’s electricity use?',
              options: [
                'Replace bulbs with LEDs and switch off unused equipment',
                'Connect appliances with bare wires to save money',
                'Run the generator all day with doors open',
                'Use more extension cables across walkways',
              ],
              correctIndex: 0,
              feedback: 'Efficiency and safe wiring reduce cost and fire risk. Illegal or makeshift connections are dangerous.',
            },
          ],
        },
      },
      sn: {
        title: 'Kupa Simba Kunharaunda Dzedu',
        theme: 'Simba rinowanikwazve uye kuwanikwa kwemagetsi',
        description:
          'Ongorora kuti Zimbabwe inogadzira nekushandisa sei simba, enzanisa masimba anowanikwazve neasingawanikwazve, uye ronga sarudzo yakachengeteka uye inokwanisika yekiriniki yekumaruwa.',
        whyTitle: 'Nei simba rakakosha muZimbabwe',
        why: [
          'Magetsi anoshandisa makiriniki, zvikoro, pombi dzemvura nemabhizimisi madiki. Kana magetsi asipo kana achidhura, dzimba nemakiriniki zvinotsamira pamapanera ezuva, mabhatiri, majenareta, huni neparafini. Sarudzo yega yega ine mutengo wakasiyana, njodzi yekuchengeteka uye kukanganisa kwezvakatipoteredza.',
          'Zimbabwe ine zuva rakasimba uye nzizi dzinotsigira simba rezuva nemvura, pamwe nemarasha nemafuta anounzwa kunze. Kushandisa simba zvine hungwaru — mwenje weLED, kudzima midziyo isiri kushandiswa uye kugadzira midziyo — kunowedzera simba rose uye kunoderedza mari.',
        ],
        scenarioTitle: 'Chiitiko chenharaunda: kiriniki isina magetsi usiku',
        scenario:
          'Kiriniki yekumaruwa ine magetsi egridi, asi kudzimwa kunowanzoitika. Vanamukoti vanoshandisa tochi yefoni panguva yekubereka usiku, uye mishonga inofanira kugara ichitonhorera. Komiti yekiriniki ine bhajeti diki uye yapiwa sarudzo nhatu: jenareta redhiziri, panera rezuva nebhatiri, kana kuwedzera magetsi egridi. Vanofanirawo kuchengetedza vashandi nevarwere.',
        objectives: [
          'Siyanisa simba rinowanikwazve kubva kusingawanikwazve.',
          'Tsanangura kuti simba rezuva, remvura nemagetsi egridi rinosvika sei kunharaunda dzeZimbabwe.',
          'Kurudzira sarudzo yesimba yakachengeteka uye inoshanda kubasa renharaunda.',
        ],
        activity: {
          title: 'Chiitiko: sarudza chirongwa chesimba chekiriniki',
          intro: 'Sarudza zvinoitwa nekomiti. Mhinduro dzinoongororwa pa server.',
          questions: [
            {
              id: 'a1',
              prompt: 'Ndeipi sarudzo inochengetedza mishonga zvakanaka panguva yekudzimwa kwemagetsi?',
              options: [
                'Mapanera ezuva nebhatiri uye chirongwa chekubatsira',
                'Jenareta redhiziri rinongobatidzwa kana munhu arangarira',
                'Hwindo rakavhurika nefani',
                'Tochi dzefoni dzinobatwa nevanamukoti',
              ],
              correctIndex: 0,
              feedback: 'Zuva nebhatiri zvinogona kuchengetedza firiji yemishonga panguva yekudzimwa, nemutengo wakaderera wemafuta uye usina utsi.',
            },
            {
              id: 'a2',
              prompt: 'Ndeipi sosi yesimba inowanikwazve?',
              options: ['Zuva', 'Marasha', 'Dhiziri', 'Parafini'],
              correctIndex: 0,
              feedback: 'Chiedza chezuva chinouya nguva dzose. Marasha, dhiziri neparafini mafuta anopera.',
            },
            {
              id: 'a3',
              prompt: 'Ndeipi nzira yakachengeteka yekuderedza kushandiswa kwemagetsi mukiriniki?',
              options: [
                'Shandura mwenje kuita LED uye dzima midziyo isiri kushandiswa',
                'Batanidza midziyo netambo dzisina kuvharwa kuti uchengetedze mari',
                'Shandisa jenareta zuva rose nemikova yakavhurika',
                'Shandisa tambo dzakawanda dzakayambuka munzira',
              ],
              correctIndex: 0,
              feedback: 'Kushandisa zvakanaka netambo dzakachengeteka zvinoderedza mutengo nenjodzi yemoto. Tambo dzekunyengera dzine njodzi.',
            },
          ],
        },
      },
      nd: {
        title: 'Ukunika Amandla Imiphakathi Yethu',
        theme: 'Amandla avuselelwayo nokutholakala kukagesi',
        description:
          'Hlola ukuthi iZimbabwe ikhiqiza futhi isebenzisa kanjani amandla, qhathanisa imithombo evuselelwayo nengavuselelwanga, futhi uhlele isinqumo samandla esiphephile nesikhokhelekayo emtholampilo wasemakhaya.',
        whyTitle: 'Kungani amandla ebalulekile eZimbabwe',
        why: [
          'Ugesi unika amandla emitholampilo, izikole, amapompo amanzi namabhizinisi amancane. Uma ugesi ungekho noma ubiza kakhulu, imizi nemitholampilo incike kumapaneli elanga, amabhethri, ama-generator, izinkuni nopharafini. Isinqumo ngasinye sinezindleko ezahlukene, ingozi yokuphepha nomthelela emvelweni.',
          'IZimbabwe inelanga elinamandla nezinhlelo zemifula ezisekela amandla elanga nawamanzi, kanye namalahle nophethiloli ovela ngaphandle. Ukusebenzisa amandla ngobuhlakani — izibani ze-LED, ukucisha imishini engasetshenziswa nokulungisa imishini — kwandisa umthombo wonke futhi kwehlisa izindleko.',
        ],
        scenarioTitle: 'Isimo somphakathi: umtholampilo ongenawo ugesi ebusuku',
        scenario:
          'Umtholampilo wasemakhaya unogesi wogridi, kodwa ukucishwa kukagesi kuvamile. Abahlengikazi basebenzisa ithoshi lefoni ngesikhathi sokubeletha ebusuku, futhi imithi yokugoma kufanele ihlale ibandayo. Ikomidi lomtholampilo linesabelomali esincane futhi linikezwa izinketho ezintathu: i-generator yedizili, iphaneli yelanga nebhethri, noma ukwengeza ugesi wogridi. Kufanele futhi kugcine abasebenzi neziguli bephephile.',
        objectives: [
          'Hlukanisa amandla avuselelwayo kusuka kwangavuselelwanga.',
          'Chaza ukuthi amandla elanga, amanzi kanye nogesi wogridi afika kanjani emiphakathini yaseZimbabwe.',
          'Phakamisa isinqumo samandla esiphephile nesisebenzayo emsebenzini womphakathi.',
        ],
        activity: {
          title: 'Umsebenzi: khetha uhlelo lwamandla lomtholampilo',
          intro: 'Thatha isinqumo ngekomidi. Izimpendulo zihlolwa kuseva.',
          questions: [
            {
              id: 'a1',
              prompt: 'Yikuphi ukukhetha okugcina imithi yokugoma ibandayo ngesikhathi sokucishwa kukagesi?',
              options: [
                'Amapaneli elanga anebhethri kanye nohlelo lokusiza',
                'I-generator yedizili evulwa kuphela uma umuntu ekhumbula',
                'Iwindi elivulekile nefeni',
                'Amathoshi efoni aphethwe abahlengikazi',
              ],
              correctIndex: 0,
              feedback: 'Ilanga nebhethri kungagcina ifriji yemithi isebenza ngesikhathi sokucishwa, ngezindleko eziphansi zikaphethiloli ngaphandle kwentuthu.',
            },
            {
              id: 'a2',
              prompt: 'Umuphi umthombo wamandla ovuselelwayo?',
              options: ['Ilanga', 'Amalahle', 'Idizili', 'Upharafini'],
              correctIndex: 0,
              feedback: 'Ukukhanya kwelanga kuvuselelwa ngokwemvelo. Amalahle, idizili nopharafini kungamafutha aphelayo.',
            },
            {
              id: 'a3',
              prompt: 'Iyiphi indlela ephephile yokunciphisa ukusetshenziswa kukagesi emtholampilo?',
              options: [
                'Shintsha izibani zibe ama-LED bese ucisha imishini engasetshenziswa',
                'Xhuma imishini ngezintambo ezingamboziwe ukuze onge imali',
                'Sebenzisa i-generator usuku lonke neminyango ivulekile',
                'Sebenzisa izintambo eziningi eziwela izindlela',
              ],
              correctIndex: 0,
              feedback: 'Ukusebenza kahle nokuxhumeka okuphephile kunciphisa izindleko nengozi yomlilo. Izintambo ezingekho emthethweni ziyingozi.',
            },
          ],
        },
      },
    },
    lessons: {
      en: {
        title: 'Energy choices for Zimbabwean communities',
        objectives: [
          'Name renewable and non-renewable energy sources used in Zimbabwe.',
          'Describe how solar, hydro and grid electricity work.',
          'Apply energy efficiency and safety to a community service.',
        ],
        content: [
          {
            type: 'paragraph',
            text: 'Energy is needed for lighting, cooking, health care, water pumping and communication. Zimbabwe uses a mix of sources: hydropower from the Zambezi, coal-fired electricity, imported power, solar panels, biomass and liquid fuels.',
          },
          { type: 'heading', text: 'Renewable and non-renewable' },
          {
            type: 'paragraph',
            text: 'Renewable sources are replenished naturally: sunlight, wind, flowing water and sustainably managed biomass. Non-renewable sources such as coal, diesel and paraffin are finite and produce pollution when burned. Solar panels turn sunlight into electricity, while hydropower uses flowing water to spin turbines.',
          },
          { type: 'heading', text: 'Reaching homes and clinics' },
          {
            type: 'list',
            items: [
              'The national grid carries electricity from power stations to towns and some rural centres.',
              'Solar home systems and mini-grids power places far from the grid.',
              'Batteries store solar energy for night-time use.',
              'Hydropower depends on water levels, so drought can reduce output.',
            ],
          },
          { type: 'heading', text: 'Using energy safely and efficiently' },
          {
            type: 'paragraph',
            text: 'LED bulbs use much less power than old filament bulbs. Switching off unused lights, fridges and chargers reduces demand. Illegal connections, bare wires and overloaded sockets cause fires and injuries. Certified installations and proper maintenance keep people safe.',
          },
          {
            type: 'example',
            title: 'Example: sizing a clinic’s backup',
            steps: [
              'List the essential loads: vaccine fridge, delivery-room light and phone charging.',
              'Estimate the energy needed each night, then choose a panel and battery that cover it.',
              'Keep a maintenance plan and a contact for repairs.',
              'Use LEDs and switch off non-essential equipment to extend backup time.',
            ],
            answer: 'Match the system to essential needs, then use it efficiently.',
          },
          {
            type: 'tip',
            text: 'A generator can help during an outage, but fuel, noise and fumes make it a backup rather than a first choice where solar is practical.',
          },
        ],
      },
      sn: {
        title: 'Sarudzo dzesimba kunharaunda dzeZimbabwe',
        objectives: [
          'Dudza masimba anowanikwazve neasingawanikwazve anoshandiswa muZimbabwe.',
          'Tsanangura kuti simba rezuva, remvura nemagetsi egridi zvinoshanda sei.',
          'Shandisa kuchengetedza simba nekushandisa zvakanaka kubasa renharaunda.',
        ],
        content: [
          {
            type: 'paragraph',
            text: 'Simba rinodiwa pakuvheneka, kubika, hutano, kupomba mvura nekutaurirana. Zimbabwe inoshandisa musanganiswa wemasimba: simba remvura kubva kuZambezi, magetsi emarasha, magetsi anounzwa kunze, mapanera ezuva, biomass nemafuta.',
          },
          { type: 'heading', text: 'Anowanikwazve neasingawanikwazve' },
          {
            type: 'paragraph',
            text: 'Masimba anowanikwazve anowanikwazve nguva dzose: chiedza chezuva, mhepo, mvura inoyerera uye biomass inochengetedzwa. Masimba asingawanikwazve akaita semarasha, dhiziri neparafini anopera uye anoburitsa utsi kana apiswa. Mapanera ezuva anoshandura chiedza chezuva kuita magetsi, uye simba remvura rinoshandisa mvura inoyerera kutenderedza maturbine.',
          },
          { type: 'heading', text: 'Kusvika kudzimba nemakiriniki' },
          {
            type: 'list',
            items: [
              'Gridi yenyika inotakura magetsi kubva kuzvigayo kuenda kumaguta nemimwe misika yekumaruwa.',
              'Mapanera ezuva emisha nemagridi madiki anoshandisa nzvimbo dziri kure negridi.',
              'Mabhatiri anochengeta simba rezuva kushandiswa usiku.',
              'Simba remvura rinotsamira pamwero wemvura, saka kusanaya kunogona kuderedza simba.',
            ],
          },
          { type: 'heading', text: 'Kushandisa simba zvakachengeteka uye zvakanaka' },
          {
            type: 'paragraph',
            text: 'Mwenje weLED inoshandisa magetsi mashoma pane mwenje wekare. Kudzima mwenje usiri kushandiswa, mafiriji nemachaja kunoderedza kudiwa. Tambo dzisiri pamutemo, tambo dzisina kuvharwa nemasoketi akazara zvinokonzera moto nekukuvara. Kuiswa kwakachengetedzwa nekugadzirwa kwakanaka kunochengetedza vanhu.',
          },
          {
            type: 'example',
            title: 'Muenzaniso: kuyera backup yekiriniki',
            steps: [
              'Nyora zvinodiwa zvinokosha: firiji yemishonga, mwenje wemba yekuberekera nekuchaja foni.',
              'Fungidzira simba rinodiwa usiku hwega hwega, wosarudza panera nebhatiri zvinokwana.',
              'Chengeta chirongwa chekugadzira uye nhamba yekufona yekugadzirisa.',
              'Shandisa LED uye dzima midziyo isiri yekukosha kuti backup irambe refu.',
            ],
            answer: 'Enzanisa system nezvido zvinokosha, wozvishandisa zvakanaka.',
          },
          {
            type: 'tip',
            text: 'Jenareta rinogona kubatsira pakudzimwa, asi mafuta, ruzha neutsi zvinoita kuti rive backup kwete sarudzo yekutanga uko zuva rinoshanda.',
          },
        ],
      },
      nd: {
        title: 'Izinqumo zamandla emiphakathini yaseZimbabwe',
        objectives: [
          'Bhala imithombo yamandla evuselelwayo nengavuselelwanga esetshenziswa eZimbabwe.',
          'Chaza ukuthi amandla elanga, amanzi nogesi wogridi asebenza kanjani.',
          'Sebenzisa ukusebenza kahle nokuphepha kwamandla emsebenzini womphakathi.',
        ],
        content: [
          {
            type: 'paragraph',
            text: 'Amandla adingeka ekukhanyiseni, ekuphekeni, kwezempilo, ekupompeni amanzi nasekuxhumaneni. IZimbabwe isebenzisa ingxube yemithombo: amandla amanzi avela eZambezi, ugesi wamalahle, ugesi ovela ngaphandle, amapaneli elanga, i-biomass namafutha.',
          },
          { type: 'heading', text: 'Avuselelwayo nangavuselelwanga' },
          {
            type: 'paragraph',
            text: 'Imithombo evuselelwayo ivuselelwa ngokwemvelo: ukukhanya kwelanga, umoya, amanzi agelezayo kanye ne-biomass egcinwe kahle. Imithombo engavuselelwanga efana namalahle, idizili nopharafini iyaphela futhi ikhiqiza ukungcola uma ishile. Amapaneli elanga aguqula ukukhanya kwelanga kube ugesi, kanti amandla amanzi asebenzisa amanzi agelezayo ukujikijela ama-turbine.',
          },
          { type: 'heading', text: 'Ukufika ezindlini nasemitholampilo' },
          {
            type: 'list',
            items: [
              'Ugesi kazwelonke uthwala ugesi usuka eziteshini uya emadolobheni nakwezinye izikhungo zasemakhaya.',
              'Amasistimu elanga asekhaya namagridi amancane anika amandla ezindaweni ezikude nogridi.',
              'Amabhethri agcina amandla elanga ukuze asetshenziswe ebusuku.',
              'Amandla amanzi ancike ezingeni lamanzi, ngakho isomiso singehlisa umkhiqizo.',
            ],
          },
          { type: 'heading', text: 'Ukusebenzisa amandla ngokuphepha nangempumelelo' },
          {
            type: 'paragraph',
            text: 'Izibani ze-LED zisebenzisa ugesi omncane kunezibani zakudala. Ukucisha izibani, amafriji namachaja angasetshenziswa kunciphisa isidingo. Ukuxhumeka okungekho emthethweni, izintambo ezingamboziwe namasokhethi agcwele kubangela umlilo nokulimala. Ukufakwa okuqinisekisiwe nokulungiswa kahle kugcina abantu bephephile.',
          },
          {
            type: 'example',
            title: 'Isibonelo: ukulinganisa i-backup yomtholampilo',
            steps: [
              'Bhala izinto ezibalulekile: ifriji yemithi yokugoma, isibani segumbi lokubeletha nokuchaja ifoni.',
              'Linganisa amandla adingekayo ebusuku, bese ukhetha iphaneli nebhethri ezikuhlinzekayo.',
              'Gcina uhlelo lokulungisa kanye nenombolo yocingo yokulungisa.',
              'Sebenzisa ama-LED futhi ucisha imishini engabalulekile ukuze wandise isikhathi se-backup.',
            ],
            answer: 'Linganisa isistimu nezidingo ezibalulekile, bese uyisebenzisa kahle.',
          },
          {
            type: 'tip',
            text: 'I-generator ingasiza ngesikhathi sokucishwa, kodwa uphethiloli, umsindo nentuthu kuyenza ibe yi-backup hhayi ukukhetha kokuqala lapho ilanga lisebenza khona.',
          },
        ],
      },
    },
  },

  {
    key: 'FOOD',
    subjectKey: 'COMMUNITY_FOOD',
    campaignId: 'cmp_mission_food',
    lessonId: 'lsn_mission_food',
    sponsorId: 'spn_zimconnect_demo',
    icon: 'food',
    accent: 'emerald',
    estimatedMinutes: 15,
    rewardMb: 50,
    capacity: 300,
    budgetMb: 15000,
    passThreshold: 60,
    preQuestionCount: 6,
    postQuestionCount: 6,
    assessmentCooldownSeconds: 15,
    languages: MISSION_LANGUAGES,
    localizations: {
      en: {
        title: 'Food Security and Sustainable Agriculture',
        theme: 'Soil, crops and food security',
        description:
          'Learn how soil, water and crop choices shape food security in Zimbabwe, then help a young farmer plan a plot that can feed a household through a difficult season.',
        whyTitle: 'Why food security matters in Zimbabwe',
        why: [
          'Food security means that people can reliably grow or buy enough safe, nutritious food. In Zimbabwe, harvests depend on rainfall, soil health, seed choices and storage. A dry season or poor storage can turn a good harvest into a hungry year.',
          'Sustainable farming protects the soil that produces food. Contour ridges, mulching, compost and crop rotation reduce erosion and improve fertility. Growing a mix of crops — including drought-tolerant sorghum and legumes — spreads risk and improves nutrition.',
        ],
        scenarioTitle: 'Community scenario: planning a family plot',
        scenario:
          'Tariro is 17 and helps her family farm a sloping plot near Chiredzi. Last season, heavy rain washed soil downhill after the maize was planted in straight rows. This year the family has little money for fertiliser, and the rains may start late. They want maize for sadza, some vegetables, and food that keeps through the dry season. What should they plan?',
        objectives: [
          'Explain how soil conservation protects food production.',
          'Compare sustainable farming practices and their benefits.',
          'Recommend crops and storage that strengthen household food security.',
        ],
        activity: {
          title: 'Activity: plan Tariro’s plot',
          intro: 'Choose the best plan for the family. Answers are scored on the server.',
          questions: [
            {
              id: 'a1',
              prompt: 'The plot slopes and heavy rain washes soil away. What should be built first?',
              options: [
                'Contour ridges and mulch to slow water and hold soil',
                'Straight rows down the slope',
                'A deeper trench at the bottom of the plot',
                'A fence around the plot only',
              ],
              correctIndex: 0,
              feedback: 'Contour ridges across the slope and mulch reduce runoff and erosion, protecting soil and moisture.',
            },
            {
              id: 'a2',
              prompt: 'Which crop mix best spreads risk in a season that may be dry?',
              options: [
                'Maize plus drought-tolerant sorghum and legumes',
                'Only one hybrid maize variety',
                'Only vegetables that need daily watering',
                'Only crops imported from another region',
              ],
              correctIndex: 0,
              feedback: 'Diversifying with sorghum and legumes reduces the risk of total crop failure and improves nutrition and soil fertility.',
            },
            {
              id: 'a3',
              prompt: 'How should the family store grain for the dry season?',
              options: [
                'Dry it well and store it in a clean, sealed container off the ground',
                'Store it damp in an open sack on the floor',
                'Mix it with fresh leaves to keep it cool',
                'Leave it in the field until needed',
              ],
              correctIndex: 0,
              feedback: 'Dry, sealed storage off the ground reduces mould, insects and rodent damage.',
            },
          ],
        },
      },
      sn: {
        title: 'Kuchengetedza Chikafu neKurima Kunogara',
        theme: 'Ivhu, zvirimwa nekuchengetedza chikafu',
        description:
          'Dzidza kuti ivhu, mvura nekusarudza zvirimwa zvinokanganisa sei kuchengetedza chikafu muZimbabwe, wobva wabatsira murimi wechidiki kuronga munda unogona kupa mhuri chikafu mumwaka wakaoma.',
        whyTitle: 'Nei kuchengetedza chikafu kuchikosha muZimbabwe',
        why: [
          'Kuchengetedza chikafu kunoreva kuti vanhu vanogona kurima kana kutenga chikafu chakachengeteka chakawanda nechakavaka muviri nguva dzose. MuZimbabwe, goho rinosanganisira kunaya kwemvura, hutano hweivhu, mbeu uye kuchengeta. Mwaka wakaoma kana kuchengeta zvisina kunaka zvinogona kushandura goho rakanaka kuita gore renzara.',
          'Kurima kunogara kunochengetedza ivhu rinogadzira chikafu. Mibururu yemakomo, mulch, compost nekuenzanisa zvirimwa zvinoderedza kukukurwa kweivhu uye zvinowedzera kuorera. Kurima mhando dzakasiyana — kusanganisira mhunga inotsungirira kusanaya nembeu dzinopinza nitrogen — kunoparadzira njodzi uye kunovandudza muviri.',
        ],
        scenarioTitle: 'Chiitiko chenharaunda: kuronga munda wemhuri',
        scenario:
          'Tariro ane makore 17 uye anobatsira mhuri yake kurima munda unodzika pedyo neChiredzi. Mwaka wapfuura, mvura zhinji yakakukura ivhu richidzika mushure mekudyara chibage mumitsetse yakatwasuka. Gore rino mhuri ine mari shoma yefetereza, uye mvura inogona kunonoka kutanga. Vanoda chibage chesadza, muriwo, uye chikafu chinogara mumwaka wakaoma. Vanofanira kuronga chii?',
        objectives: [
          'Tsanangura kuti kuchengetedza ivhu kunodzivirira sei kugadzirwa kwechikafu.',
          'Enzanisa maitiro ekurima anogara nemabatsiro awo.',
          'Kurudzira zvirimwa nekuchengeta zvinosimbisa kuchengetedza chikafu chemhuri.',
        ],
        activity: {
          title: 'Chiitiko: ronga munda waTariro',
          intro: 'Sarudza chirongwa chakanakisa chemhuri. Mhinduro dzinoongororwa pa server.',
          questions: [
            {
              id: 'a1',
              prompt: 'Munda unodzika uye mvura zhinji inokukura ivhu. Chii chinofanira kuvakwa kutanga?',
              options: [
                'Mibururu yemakomo nemulch kunoderedza mvura nekuchengetedza ivhu',
                'Mitsetse yakatwasuka ichidzika nemukwidza',
                'Goronga rakadzika pazasi pemunda',
                'Fence yakatenderedza munda chete',
              ],
              correctIndex: 0,
              feedback: 'Mibururu yakayambuka mukwidza nemulch zvinoderedza kuyerera kwevhu nemvura, zvichichengetedza ivhu neunyoro.',
            },
            {
              id: 'a2',
              prompt: 'Ndeupi musanganiswa wezvirimwa unoparadzira njodzi mumwaka unogona kuoma?',
              options: [
                'Chibage pamwe nemhunga inotsungirira kusanaya nembeu dzinopinza nitrogen',
                'Mhando imwe chete yechibage chehybrid',
                'Muriwo chete unoda kudiridzwa zuva rega rega',
                'Zvirimwa chete zvinounzwa kubva kune imwe nzvimbo',
              ],
              correctIndex: 0,
              feedback: 'Kusanganisa mhunga nembeu dzinopinza nitrogen kunoderedza njodzi yekurasikirwa negoho rose uye kunovandudza muviri neivhu.',
            },
            {
              id: 'a3',
              prompt: 'Mhuri inofanira kuchengeta sei zviyo zvemwaka wakaoma?',
              options: [
                'Kuomesa zvakanaka uye kuzvichengeta mumudziyo wakachena wakavharwa uri pamusoro pevhu',
                'Kuzvichengeta zvinyorova musaga rakavhurika pasi',
                'Kuzvisanganisa nemashizha matsva kuti zvitonhorere',
                'Kuzvisiya mumunda kusvika zvinodiwa',
              ],
              correctIndex: 0,
              feedback: 'Kuchengeta kwakaoma, kwakavharwa uye pamusoro pevhu kunoderedza chakuvhe, zvipembenene nemakonzo.',
            },
          ],
        },
      },
      nd: {
        title: 'Ukuphepha Kokudla Nezolimo Olusimeme',
        theme: 'Umhlabathi, izitshalo nokuphepha kokudla',
        description:
          'Funda ukuthi umhlabathi, amanzi nokukhetha izitshalo kuthinta kanjani ukuphepha kokudla eZimbabwe, bese usiza umlimi osemusha ukuhlela isimu esingondla umuzi ngesikhathi esinzima.',
        whyTitle: 'Kungani ukuphepha kokudla kubalulekile eZimbabwe',
        why: [
          'Ukuphepha kokudla kusho ukuthi abantu bangakwazi ukulima noma ukuthenga ukudla okwanele, okuphephile nokunomsoco njalo. EZimbabwe, isivuno sincike emvuleni, impilo yomhlabathi, ukukhetha imbewu nokugcina. Isikhathi sokoma noma ukugcina okungalungile kungaguqula isivuno esihle sibe unyaka wendlala.',
          'Ukulima okusimeme kuvikela umhlabathi okhiqiza ukudla. Imigqa yamagquma, i-mulch, i-compost nokushintshanisa izitshalo kunciphisa ukuguguleka komhlabathi futhi kwandisa ukuvunda. Ukutshala izinhlobo ezahlukene — kufaka phakathi amabele amelana nesomiso nemifino elungisa i-nitrogen — kusabalalisa ingozi futhi kuthuthukisa umsoco.',
        ],
        scenarioTitle: 'Isimo somphakathi: ukuhlela isimu somkhaya',
        scenario:
          'UTariro uneminyaka engu-17 futhi usiza umkhaya wakhe ukulima isimu ethe ngeke eduze kwaseChiredzi. Ngesizini edlule, imvula enkulu yakhukhula umhlabathi wehla ngemva kokutshala ummbila emigqeni eqondile. Kulo nyaka umkhaya unemali encane yomanyolo, futhi imvula ingase iqale sekwephuzile. Bafuna ummbila wesadza, imifino nokudla okuhlala isikhathi eside. Kufanele bahlele ini?',
        objectives: [
          'Chaza ukuthi ukulondoloza umhlabathi kuvikela kanjani ukukhiqizwa kokudla.',
          'Qhathanisa izindlela zokulima ezisimeme nezinzuzo zazo.',
          'Phakamisa izitshalo nokugcina okuqinisa ukuphepha kokudla komkhaya.',
        ],
        activity: {
          title: 'Umsebenzi: hlela isimu sikaTariro',
          intro: 'Khetha uhlelo olungcono lomkhaya. Izimpendulo zihlolwa kuseva.',
          questions: [
            {
              id: 'a1',
              prompt: 'Isimu iyehla futhi imvula enkulu ikhukhula umhlabathi. Yini okufanele yakhiwe kuqala?',
              options: [
                'Imigqa yamagquma ne-mulch ukwehlisa amanzi nokubamba umhlabathi',
                'Imigqa eqondile iyehla emthambekeni',
                'Umsele ojulile phansi kwesimu',
                'Ucingo oluzungeze isimu kuphela',
              ],
              correctIndex: 0,
              feedback: 'Imigqa yamagquma enamacala ne-mulch kunciphisa ukugeleza nokuguguleka, kuvikela umhlabathi nomswakama.',
            },
            {
              id: 'a2',
              prompt: 'Yikuphi ukuhlanganisa izitshalo okusabalalisa ingozi kangcono ngesikhathi esingaba somile?',
              options: [
                'Ummbila kanye namabele amela isomiso nemifino elungisa i-nitrogen',
                'Uhlobo olulodwa lommbila we-hybrid kuphela',
                'Imifino edinga ukuniselwa nsuku zonke kuphela',
                'Izitshalo ezivela kwesinye isifunda kuphela',
              ],
              correctIndex: 0,
              feedback: 'Ukuhlanganisa amabele nemifino kunciphisa ingozi yokulahlekelwa yisivuno sonke futhi kuthuthukisa umsoco nomhlabathi.',
            },
            {
              id: 'a3',
              prompt: 'Umkhaya kufanele ugcine kanjani okusanhlamvu kwesikhathi esomile?',
              options: [
                'Kome kahle bese ugcina esitsheni esihlanzekile nesivaliwe phezulu komhlabathi',
                'Gcina kumanzi esakeni elivulekile phansi',
                'Hlanganisa namaqabunga amasha ukuze kuphole',
                'Kushiye ensimini kuze kudingeke',
              ],
              correctIndex: 0,
              feedback: 'Ukugcina okomile, okuvaliwe nokuphakeme emhlabathini kunciphisa isikhunta, izinambuzane namagundane.',
            },
          ],
        },
      },
    },
    lessons: {
      en: {
        title: 'Soil, crops and food security',
        objectives: [
          'Explain why healthy soil is the foundation of food production.',
          'Describe soil conservation and sustainable farming practices.',
          'Plan a diverse, storable crop mix for a Zimbabwean household.',
        ],
        content: [
          {
            type: 'paragraph',
            text: 'Food security is not only about growing a lot in one good year. It means having enough safe, nutritious food every season, even when rain is late or prices rise. Healthy soil, careful water use, diverse crops and good storage all contribute.',
          },
          { type: 'heading', text: 'Protecting the soil' },
          {
            type: 'paragraph',
            text: 'Topsoil holds nutrients and water, but rain and wind can carry it away. Sloping fields lose soil fastest. Contour ridges across the slope, mulching, cover crops and planting across the slope slow water down and keep soil in place.',
          },
          {
            type: 'list',
            items: [
              'Contour ridges and tied ridges slow runoff and hold moisture.',
              'Mulch protects the surface from rain impact and reduces evaporation.',
              'Compost and manure add nutrients and improve soil structure.',
              'Crop rotation and legumes help break pest cycles and restore nitrogen.',
            ],
          },
          { type: 'heading', text: 'Growing a balanced mix' },
          {
            type: 'paragraph',
            text: 'Maize is a staple, but relying on one crop is risky. Sorghum, millet, groundnuts, cowpeas and vegetables spread risk and improve nutrition. Drought-tolerant crops can still produce when rain is poor, and legumes add protein and improve soil.',
          },
          { type: 'heading', text: 'Storing the harvest' },
          {
            type: 'paragraph',
            text: 'Grain must be dried properly and stored in clean, sealed containers off the ground. Good storage reduces mould, insects and rodents. A household that stores food safely can eat through the dry season and sell surplus rather than losing it.',
          },
          {
            type: 'tip',
            text: 'Food security is built season by season: protect the soil, use water carefully, grow a mix of crops and store what you harvest.',
          },
        ],
      },
      sn: {
        title: 'Ivhu, zvirimwa nekuchengetedza chikafu',
        objectives: [
          'Tsanangura kuti nei ivhu rakanaka riri hwaro hwekugadzirwa kwechikafu.',
          'Tsanangura kuchengetedza ivhu nemaitiro ekurima anogara.',
          'Ronga musanganiswa wezvirimwa wakasiyana unogona kuchengetwa wemhuri yeZimbabwe.',
        ],
        content: [
          {
            type: 'paragraph',
            text: 'Kuchengetedza chikafu hakusi kungorima zvakawanda mugore rimwe rakanaka chete. Zvinoreva kuva nechikafu chakachengeteka, chakawanda uye chine muviri mwaka wese, kunyange mvura yakanonoka kana mitengo yakwira. Ivhu rakanaka, kushandisa mvura zvakanaka, zvirimwa zvakasiyana nekuchengeta zvakanaka zvinobatsira.',
          },
          { type: 'heading', text: 'Kuchengetedza ivhu' },
          {
            type: 'paragraph',
            text: 'Ivhu repamusoro rine chikafu cheivhu nemvura, asi mvura nemhepo zvinogona kuzvitakura. Minda inodzika inorasikirwa neivhu nekukasira. Mibururu yemakomo, mulch, zvirimwa zvinovhara ivhu uye kudyara mukwidza zvinoderedza kuyerera kwemvura uye zvinochengetedza ivhu.',
          },
          {
            type: 'list',
            items: [
              'Mibururu yemakomo nemibururu yakasungwa zvinoderedza kuyerera uye zvinochengeta unyoro.',
              'Mulch inodzivirira pamusoro pevhu kubva kumvura uye inoderedza kubuda kwemvura.',
              'Compost nepuruji zvinowedzera chikafu cheivhu uye zvinovandudza maumbirwo evhu.',
              'Kushandura zvirimwa nembeu dzinopinza nitrogen kunoderedza zvipembenene uye kunodzorera nitrogen.',
            ],
          },
          { type: 'heading', text: 'Kurima musanganiswa wakaenzana' },
          {
            type: 'paragraph',
            text: 'Chibage ndicho chikafu chikuru, asi kuvimba nechirimwa chimwe chete kune njodzi. Mhunga, rukweza, nzungu, nyemba nemuriwo zvinoparadzira njodzi uye zvinovandudza muviri. Zvirimwa zvinotsungirira kusanaya zvinogona kubereka kana mvura ishoma, uye nyemba dzinowedzera protein uye dzinovandudza ivhu.',
          },
          { type: 'heading', text: 'Kuchengeta goho' },
          {
            type: 'paragraph',
            text: 'Zviyo zvinofanira kuomeswa zvakanaka uye kuchengetwa mumidziyo yakachena yakavharwa iri pamusoro pevhu. Kuchengeta zvakanaka kunoderedza chakuvhe, zvipembenene nemakonzo. Mhuri inochengeta chikafu zvakachengeteka inogona kudya mumwaka wakaoma uye kutengesa zvakasara pane kurasikirwa nazvo.',
          },
          {
            type: 'tip',
            text: 'Kuchengetedza chikafu kunovakwa mwaka nemwaka: chengetedza ivhu, shandisa mvura zvakanaka, rima zvirimwa zvakasiyana uye chengeta zvaunokohwa.',
          },
        ],
      },
      nd: {
        title: 'Umhlabathi, izitshalo nokuphepha kokudla',
        objectives: [
          'Chaza ukuthi kungani umhlabathi onempilo uyisisekelo sokukhiqizwa kokudla.',
          'Chaza ukulondolozwa komhlabathi nezindlela zokulima ezisimeme.',
          'Hlela ingxube yezitshalo ehlukene negcinakalayo yomkhaya waseZimbabwe.',
        ],
        content: [
          {
            type: 'paragraph',
            text: 'Ukuphepha kokudla akusikho nje ukulima okuningi ngonyaka omuhle owodwa. Kusho ukuba nokudla okwanele, okuphephile nokunomsoco isizini ngayinye, ngisho noma imvula ifika isephuzile noma izintengo zinyuka. Umhlabathi onempilo, ukusebenzisa amanzi ngokucophelela, izitshalo ezahlukene nokugcina kahle konke kuyasiza.',
          },
          { type: 'heading', text: 'Ukuvikela umhlabathi' },
          {
            type: 'paragraph',
            text: 'Umhlabathi ongaphezulu ugcina imisoco namanzi, kodwa imvula nomoya kungawuthwala. Amasimu athe ngeke alahlekelwa umhlabathi ngokushesha. Imigqa yamagquma, i-mulch, izitshalo ezimboza umhlabathi nokutshala ngokuwela emthambekeni kwehlisa ukugeleza kwamanzi futhi kugcina umhlabathi.',
          },
          {
            type: 'list',
            items: [
              'Imigqa yamagquma nemigqa eboshiwe kwehlisa ukugeleza futhi kugcina umswakama.',
              'I-mulch ivikela umhlabathi emvuleni futhi inciphisa ukuhwamuka kwamanzi.',
              'I-compost nomanyolo kongeza imisoco futhi kuthuthukisa isakhiwo somhlabathi.',
              'Ukushintshanisa izitshalo nemifino kwehlisa izinambuzane futhi kubuyisela i-nitrogen.',
            ],
          },
          { type: 'heading', text: 'Ukulima ingxube elinganiselayo' },
          {
            type: 'paragraph',
            text: 'Ummbila uwukudla okuyisisekelo, kodwa ukuncika esitshalweni esisodwa kuyingozi. Amabele, uphalazi, amakinati, uphizi nemifino kusabalalisa ingozi futhi kuthuthukisa umsoco. Izitshalo ezimelana nesomiso zingakhiqiza noma imvula incane, futhi imifino yengeza i-protein futhi ithuthukisa umhlabathi.',
          },
          { type: 'heading', text: 'Ukugcina isivuno' },
          {
            type: 'paragraph',
            text: 'Okusanhlamvu kufanele kome kahle futhi kugcinwe ezitsheni ezihlanzekile nezivaliwe phezulu komhlabathi. Ukugcina kahle kunciphisa isikhunta, izinambuzane namagundane. Umkhaya ogcina ukudla ngokuphephile ungadla isikhathi esomile futhi uthengise okusalayo esikhundleni sokukulahlekelwa.',
          },
          {
            type: 'tip',
            text: 'Ukuphepha kokudla kwakhiwa isizini ngesizini: vikela umhlabathi, sebenzisa amanzi ngokucophelela, tshala izitshalo ezahlukene futhi gcina okukuvunayo.',
          },
        ],
      },
    },
  },
];

export function findMission(key) {
  const normalized = String(key || '').toUpperCase();
  return MISSION_ENTRIES.find((mission) => mission.key === normalized) || null;
}

export function localizedMission(mission, language = 'en') {
  const lang = MISSION_LANGUAGES.includes(language) ? language : 'en';
  return {
    ...mission.localizations[lang === 'en' ? 'en' : lang],
    language: lang,
    draftTranslation: lang !== 'en',
  };
}

export function localizedMissionLesson(mission, language = 'en') {
  const lang = MISSION_LANGUAGES.includes(language) ? language : 'en';
  return mission.lessons[lang] || mission.lessons.en;
}
