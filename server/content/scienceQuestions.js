/**
 * Combined Science (Form 3 introductory cells) question pool.
 * All language versions present the same question and answer meaning.
 * Shona/Ndebele are draft translations requiring subject-teacher review.
 */
export const SCIENCE_QUESTIONS = [
  {
    id: 'sci_cell_unit',
    prompt: {
      en: 'What is the basic structural and functional unit of all living organisms?',
      sn: 'Ndechipi chikamu chikuru chemaumbirwo nebasa rezvipenyu zvose?',
      nd: 'Iyiphi iyunithi eyisisekelo yesakhiwo nomsebenzi yazo zonke izinto eziphilayo?',
    },
    options: {
      en: ['A cell', 'A tissue', 'An organ', 'A molecule'],
      sn: ['Sero (cell)', 'Tishu (tissue)', 'Nhengo (organ)', 'Molecule'],
      nd: ['Iseli (cell)', 'Ithishu (tissue)', 'Isitho (organ)', 'I-molecule'],
    },
    correctIndex: 0,
    explanation: {
      en: 'Cells are the smallest units that carry out all the basic processes of life. Tissues are groups of similar cells.',
      sn: 'Masero ndiwo zvikamu zvidiki zvinoponesa maitiro ose eupenyu. Matishu maboka emasero akafanana.',
      nd: 'Amaseli yizinto ezincane ezenza zonke izinqubo eziyisisekelo zempilo. Amathishu amaqembu amaseli afanayo.',
    },
  },
  {
    id: 'sci_nucleus',
    prompt: {
      en: 'Which part of a cell contains genetic material and controls the cell’s activities?',
      sn: 'Ndechipi chikamu chesero chine genetic material uye chinodzora mabasa esero?',
      nd: 'Iyiphi ingxenye yeseli equkethe i-genetic material futhi ilawula imisebenzi yeseli?',
    },
    options: {
      en: ['The nucleus', 'The cytoplasm', 'The cell membrane', 'The vacuole'],
      sn: ['Nucleus', 'Cytoplasm', 'Cell membrane', 'Vacuole'],
      nd: ['I-nucleus', 'I-cytoplasm', 'I-cell membrane', 'I-vacuole'],
    },
    correctIndex: 0,
    explanation: {
      en: 'The nucleus contains DNA and controls the cell’s activities.',
      sn: 'Nucleus ine DNA uye inodzora mabasa esero.',
      nd: 'I-nucleus iqukethe i-DNA futhi ilawula imisebenzi yeseli.',
    },
  },
  {
    id: 'sci_mitochondria',
    prompt: {
      en: 'In which organelle is energy released from food during respiration?',
      sn: 'Ndechipi chikamu chesero chinosunungura simba kubva muchikafu panguva yekufema?',
      nd: 'Iyiphi i-organelle ekhipha amandla ekudleni ngesikhathi sokuphefumula?',
    },
    options: {
      en: ['Mitochondria', 'Chloroplasts', 'The nucleus', 'The cell wall'],
      sn: ['Mitochondria', 'Chloroplasts', 'Nucleus', 'Cell wall'],
      nd: ['Ama-mitochondria', 'Ama-chloroplast', 'I-nucleus', 'I-cell wall'],
    },
    correctIndex: 0,
    explanation: {
      en: 'Mitochondria are the main site of aerobic respiration and release energy from food.',
      sn: 'Mitochondria ndiyo nzvimbo huru yekufema kunoshandisa okisijeni uye inoburitsa simba kubva muchikafu.',
      nd: 'Ama-mitochondria iyona ndawo enkulu yokuphefumula okusebenzisa umoya-mpilo futhi ikhipha amandla ekudleni.',
    },
  },
  {
    id: 'sci_chloroplast',
    prompt: {
      en: 'Which organelle contains chlorophyll and carries out photosynthesis?',
      sn: 'Ndechipi chikamu chine chlorophyll uye chinoita photosynthesis?',
      nd: 'Iyiphi i-organelle equkethe i-chlorophyll futhi eyenza i-photosynthesis?',
    },
    options: {
      en: ['A chloroplast', 'A mitochondrion', 'The nucleus', 'A vacuole'],
      sn: ['Chloroplast', 'Mitochondrion', 'Nucleus', 'Vacuole'],
      nd: ['I-chloroplast', 'I-mitochondrion', 'I-nucleus', 'I-vacuole'],
    },
    correctIndex: 0,
    explanation: {
      en: 'Chloroplasts contain chlorophyll, which absorbs light energy for photosynthesis.',
      sn: 'Chloroplasts dzine chlorophyll inotora simba rezuva repotosynthesis.',
      nd: 'Ama-chloroplast aqukethe i-chlorophyll ethatha amandla elanga e-photosynthesis.',
    },
  },
  {
    id: 'sci_cell_wall',
    prompt: {
      en: 'The cell wall of a plant cell is mainly made of which substance?',
      sn: 'Cell wall yesero rechinhu chinomera inonyanya kuumbwa nechinhu chipi?',
      nd: 'I-cell wall yeseli lesitshalo yakhiwe kakhulu ngayiphi into?',
    },
    options: {
      en: ['Cellulose', 'Protein', 'Starch', 'Fat'],
      sn: ['Cellulose', 'Protein', 'Starch', 'Mafuta (fat)'],
      nd: ['I-cellulose', 'I-protein', 'I-starch', 'Amafutha (fat)'],
    },
    correctIndex: 0,
    explanation: {
      en: 'Plant cell walls contain cellulose, a strong carbohydrate that gives support and shape.',
      sn: 'Cell wall yechirimwa ine cellulose, carbohydrate yakasimba inopa tsigiro nechimiro.',
      nd: 'I-cell wall yesitshalo iqukethe i-cellulose, i-carbohydrate eqinile enika ukusekelwa nokuma.',
    },
  },
  {
    id: 'sci_membrane',
    prompt: {
      en: 'Which structure controls what enters and leaves a cell?',
      sn: 'Ndechipi chikamu chinodzora zvinopinda nekubuda musero?',
      nd: 'Isiphi isakhiwo esilawula okungena nokuphuma eselini?',
    },
    options: {
      en: ['The cell membrane', 'The cell wall', 'The nucleus', 'The cytoplasm'],
      sn: ['Cell membrane', 'Cell wall', 'Nucleus', 'Cytoplasm'],
      nd: ['I-cell membrane', 'I-cell wall', 'I-nucleus', 'I-cytoplasm'],
    },
    correctIndex: 0,
    explanation: {
      en: 'The cell membrane is selectively permeable and controls the movement of substances.',
      sn: 'Cell membrane inobvumira zvinhu zvimwe chete uye inodzora kufamba kwezvinhu.',
      nd: 'I-cell membrane ivumela izinto ezithile kuphela futhi ilawula ukuhamba kwezinto.',
    },
  },
  {
    id: 'sci_plant_only',
    prompt: {
      en: 'Which structure is found in plant cells but not in animal cells?',
      sn: 'Ndechipi chikamu chinowanikwa musero rechinhu chinomera asi chisipo musero remhuka?',
      nd: 'Isiphi isakhiwo esitholakala emaselini ezitshalo kodwa hhayi emaselini ezilwane?',
    },
    options: {
      en: ['Chloroplast', 'Nucleus', 'Cell membrane', 'Cytoplasm'],
      sn: ['Chloroplast', 'Nucleus', 'Cell membrane', 'Cytoplasm'],
      nd: ['I-chloroplast', 'I-nucleus', 'I-cell membrane', 'I-cytoplasm'],
    },
    correctIndex: 0,
    explanation: {
      en: 'Chloroplasts are found in green plant cells. Both plant and animal cells have a nucleus, membrane and cytoplasm.',
      sn: 'Chloroplasts dzinowanikwa mumasero ezvirimwa zvakasvibira. Masero ezvirimwa nemhuka ose ane nucleus, membrane necytoplasm.',
      nd: 'Ama-chloroplast atholakala emaselini ezitshalo eziluhlaza. Amaseli ezitshalo nezilwane ane i-nucleus, i-membrane ne-cytoplasm.',
    },
  },
  {
    id: 'sci_microscope',
    prompt: {
      en: 'Which instrument is used to view most cells?',
      sn: 'Ndechipi chishandiso chinoshandiswa kuona masero mazhinji?',
      nd: 'Ithuluzi liphi elisetshenziselwa ukubuka amaseli amaningi?',
    },
    options: {
      en: ['A microscope', 'A telescope', 'A barometer', 'A thermometer'],
      sn: ['Maikorosikopu (microscope)', 'Telescope', 'Barometer', 'Thermometer'],
      nd: ['I-microscope', 'I-telescope', 'I-barometer', 'I-thermometer'],
    },
    correctIndex: 0,
    explanation: {
      en: 'A microscope magnifies small objects so that cells and their parts can be seen.',
      sn: 'Maikorosikopu inokudza zvinhu zvidiki kuti masero nemativi awo aonekwe.',
      nd: 'I-microscope ikhulisa izinto ezincane ukuze amaseli nezingxenye zawo zibonakale.',
    },
  },
  {
    id: 'sci_cytoplasm',
    prompt: {
      en: 'In which jelly-like substance do many chemical reactions take place?',
      sn: 'Ndechipi chinhu chakaita sejelly umo maitiro mazhinji emakemikari anoitika?',
      nd: 'Iyiphi into efana nejelly lapho izinto eziningi zamakhemikhali zenzeka khona?',
    },
    options: {
      en: ['Cytoplasm', 'Cell wall', 'Vacuole', 'Nucleus'],
      sn: ['Cytoplasm', 'Cell wall', 'Vacuole', 'Nucleus'],
      nd: ['I-cytoplasm', 'I-cell wall', 'I-vacuole', 'I-nucleus'],
    },
    correctIndex: 0,
    explanation: {
      en: 'The cytoplasm is the jelly-like material where many metabolic reactions occur.',
      sn: 'Cytoplasm ndiyo inoita sejelly umo maitiro mazhinji emetabolism anoitika.',
      nd: 'I-cytoplasm iyona into efana nejelly lapho izinqubo eziningi ze-metabolism zenzeka khona.',
    },
  },
  {
    id: 'sci_vacuole',
    prompt: {
      en: 'What is a main function of the large permanent vacuole in a plant cell?',
      sn: 'Ndechipi basa chikuru chevacuole hombe inogara iripo musero rechinhu chinomera?',
      nd: 'Yimuphi umsebenzi oyinhloko we-vacuole enkulu ehlala ikhona eselini lesitshalo?',
    },
    options: {
      en: ['Stores water and sap and helps support the cell', 'Releases energy from food', 'Contains genetic material', 'Carries out photosynthesis'],
      sn: ['Inochengeta mvura nesap uye inobatsira kutsigira sero', 'Inoburitsa simba kubva muchikafu', 'Ine genetic material', 'Inoita photosynthesis'],
      nd: ['Igcina amanzi ne-sap futhi isiza ukusekela iseli', 'Ikhipha amandla ekudleni', 'Iqukethe i-genetic material', 'Yenza i-photosynthesis'],
    },
    correctIndex: 0,
    explanation: {
      en: 'The vacuole stores water and dissolved substances and helps keep the plant cell firm.',
      sn: 'Vacuole inochengeta mvura nezvinhu zvakanyungudika uye inobatsira kuti sero rechinomera rirambe rakasimba.',
      nd: 'I-vacuole igcina amanzi nezinto ezincibilikile futhi isiza ukugcina iseli lesitshalo liqinile.',
    },
  },
  {
    id: 'sci_onion',
    prompt: {
      en: 'Onion epidermis viewed under a microscope is an example of which cell type?',
      sn: 'Epidermis yeonye inoonekwa nemicroscope imuenzaniso werudzi rwupi rwesero?',
      nd: 'I-epidermis kawanyewe ebukwa nge-microscope iyisibonelo saluphi uhlobo lweseli?',
    },
    options: {
      en: ['Plant cell', 'Animal cell', 'Fungal cell', 'Bacterial cell'],
      sn: ['Sero rechinhu chinomera (plant cell)', 'Sero remhuka', 'Sero refungus', 'Sero rebhakitiriya'],
      nd: ['Iseli lesitshalo', 'Iseli lesilwane', 'Iseli lesikhunta', 'Iseli lebhaktheriya'],
    },
    correctIndex: 0,
    explanation: {
      en: 'Onion epidermis is plant tissue. It has a cell wall, although it lacks chloroplasts because it is not green.',
      sn: 'Epidermis yeonye itishu yechirimwa. Ine cell wall, kunyange isina chloroplasts nokuti haisi yakasvibira.',
      nd: 'I-epidermis kawanyewe ithishu lesitshalo. Ine i-cell wall, nakuba ingenayo ama-chloroplast ngoba ayiluhlaza.',
    },
  },
  {
    id: 'sci_application',
    prompt: {
      en: 'Which is a practical application of cell biology?',
      sn: 'Ndechipi chishandiso chinoshanda cheruzivo rwemasero?',
      nd: 'Kuphi ukusetshenziswa okungokoqobo kwezebhayoloji yamaseli?',
    },
    options: {
      en: ['Tissue culture in agriculture', 'Predicting the stock market', 'Choosing a musical scale', 'Measuring wind direction'],
      sn: ['Tissue culture mukurima', 'Kufanotaura misika yemasheya', 'Kusarudza musical scale', 'Kuyera kwaunobva mhepo'],
      nd: ['I-tissue culture kwezolimo', 'Ukubikezela imakethe yamasheya', 'Ukukhetha isikelo somculo', 'Ukulinganisa indawo umoya ovela kuyo'],
    },
    correctIndex: 0,
    explanation: {
      en: 'Tissue culture uses cell division to grow new plants. Cell knowledge also supports medicine, food science and environmental monitoring.',
      sn: 'Tissue culture inoshandisa kupatsanuka kwemasero kukudza zvirimwa zvitsva. Ruzivo rwemasero runobatsirawo mushonga, sainzi yechikafu nekuongorora nharaunda.',
      nd: 'I-tissue culture isebenzisa ukuhlukana kwamaseli ukukhulisa izitshalo ezintsha. Ulwazi lwamaseli lusiza nezokwelapha, isayensi yokudla nokuqapha imvelo.',
    },
  },
  {
    id: 'sci_maize_chloroplast',
    prompt: {
      en: 'In a green maize leaf, which part of the cell captures sunlight to make food for the plant?',
      sn: 'Mushizha unotapwa (green leaf) wemhunga, ndeipi chikamu chesero chinobata kupenya kwezuva kugadzira chikafu chemuchirimwa?',
      nd: 'Eqabungeni lomumbila eluhlaza, yisiphi ingxenye yeseli ethatha ukukhanya kwelanga ukwenza ukudla kwesitshalo?',
    },
    options: {
      en: ['The chloroplast', 'The cell wall', 'The vacuole', 'The cell membrane'],
      sn: ['Chiloroplasti', 'Cell wall', 'Vakuoli', 'Cell membrane'],
      nd: ['I-chloroplast', 'I-cell wall', 'I-vacuole', 'I-cell membrane'],
    },
    correctIndex: 0,
    explanation: {
      en: 'Chloroplasts contain chlorophyll, which absorbs light energy for photosynthesis. That is why maize leaves are green, and the sugar they make is stored in the grain we eat.',
      sn: 'Chiloroplasti chine chlorophyll chinotora simba rezuva repotosynthesis. Ndizvo zvinoita kuti mashizha emhunga ave akasvibira, uye shuga inogadzirwa inochengetwa muzviyo zvatinochikohwa.',
      nd: 'Ama-chloroplast aqukethe i-chlorophyll ethatha amandla elanga e-photosynthesis. Yingakho amaqabunga omumbila eluhlaza, futhi ushukela okwenziwayo ugcinwa enhlamvini esiyivunayo.',
    },
  },
  {
    id: 'sci_bread_yeast',
    prompt: {
      en: 'Bakers mix yeast into bread dough to make it rise. Yeast is best described as a...',
      sn: 'Vabiki vechingwa vanosanganisa yeast mumhuva uchingwa ukave unakumuka. Yeast itsanangudzo yakanakisa ndeyekuti...',
      nd: 'Ababhaki bahlanganisa i-yeast enhlanyeni yesinkwa ukuze ikhule. I-yeast ichazwa kahle njenge...',
    },
    options: {
      en: ['Single-celled fungus', 'Multicellular plant', 'Type of bacterium', 'Kind of virus'],
      sn: ['Fungasi resero rimwe chete', 'Chirimwa chine masero mazhinji', 'Mhando yebacteria', 'Mhando ye virus'],
      nd: ['I-fungasi lenseli eyodwa', 'Isitshalo seseli eziningi', 'Uhlobo lwe-bacteria', 'Uhlobo lwe-virus'],
    },
    correctIndex: 0,
    explanation: {
      en: 'Yeast cells are microscopic fungi. They feed on sugars in the dough and release carbon dioxide gas, which bubbles make the bread rise.',
      sn: 'Masero eyeast ifungasi diki. Anodya shuga dziri mumhuva uye anoburitsa carbon dioxide gas, iyo inoita kuti chingwa chikure.',
      nd: 'Amaseli e-yeast ngama-fungasi amancane. Adla ushukela osenhlanyeni bese ekhipha i-carbon dioxide gas, eyenza isinkwa sikhule.',
    },
  },
  {
    id: 'sci_boiling_well_water',
    prompt: {
      en: 'Water from a well or borehole may contain harmful microscopic organisms. Why does boiling the water make it safer to drink?',
      sn: 'Mvura yetsime kana yeborehole inogona kuva nehutachiona hunokuvadza. Sei kuvhuta mvura kuchiita kuti ive yakachengeteka kunwa?',
      nd: 'Amanzi omthombo noma eborehole angaba nama-micro-organisms alimazayo. Kungani ukubilisa amanzi kuwenza aphephe ukunathelwa?',
    },
    options: {
      en: ['High temperature kills most harmful organisms', 'Boiling removes all mud and sand', 'Boiling adds oxygen to the water', 'Boiling makes the water taste better'],
      sn: ['Kupisa kwakanyanya kunouraya hutachiona hunokuvadza', 'Kuvhuta kunobvisa madhaka nejecha', 'Kuvhuta kunowedzera oxygen mumvura', 'Kuvhuta kunonakisa mvura'],
      nd: ['Ukushisa okukhulu kubulala ama-micro-organisms amaningi alimazayo', 'Ukubilisa kususa udaka nesihlabathi', 'Ukubilisa kungeza i-oxygen emanzini', 'Ukubilisa kwenza amanzi anambitheke kahle'],
    },
    correctIndex: 0,
    explanation: {
      en: 'Boiling raises the temperature enough to kill most harmful micro-organisms. It does not remove mud, so filter cloudy water first, then boil it.',
      sn: 'Kuvhuta kunosimudza tembiricha zvakakwana kuti huuraye hutachiona hunokuvadza. Hakubvise madhaka, saka sefa mvura ine madhaka kutanga, wobva wavhuta.',
      nd: 'Ukubilisa kukhulisa izinga lokushisa ngokwanele ukubulala ama-micro-organisms amaningi alimazayo. Akususi udaka, ngakho hlunguza amanzi anodaka kuqala, bese uwabilisa.',
    },
  },
  {
    id: 'sci_malaria_single_cell',
    prompt: {
      en: 'Malaria is caused by Plasmodium, an organism made of a single cell. How does Plasmodium pass from one person to another?',
      sn: 'Malaria inokonzerwa nePlasmodium, chikamu chesero chimwe chete. Plasmodium inofambiswa sei kubva kumunhu kuenda kumunhu?',
      nd: 'I-malaria idalwa yi-Plasmodium, iseli eyodwa. I-Plasmodium idluliselwa njani kumuntu omunye?',
    },
    options: {
      en: ['By the bite of female Anopheles mosquitoes', 'By shaking hands', 'By breathing the same air', 'By sharing clothes'],
      sn: ['Nekunywa kwetsuru dzechikoromuzi (female Anopheles)', 'Nekubatana maoko', 'Nekufema mhepo yamwe', 'Nekugovanisa mabhurashi'],
      nd: ['Ngokulunywa yizimpukutu zesigodi zesifazane (Anopheles)', 'Ngokubambana izandla', 'Ngokuphefumula umoya ofanayo', 'Ngokwabelana ngezambatho'],
    },
    correctIndex: 0,
    explanation: {
      en: 'Plasmodium is a single-celled parasite. Female Anopheles mosquitoes pick it up when they bite an infected person and pass it on in their saliva at the next bite — which is why nets and standing-water control protect people in the rainy season.',
      sn: 'Plasmodium iparasite yesero rimwe chete. Tsuru dzechikoromuzi dzinotora utachiona kubva munhu ane malaria uye dzinochipa kune mumwe munhu painoruma — ndizvo zvinoita kuti misi yekurara uye kubvisa mvura yakamira zvibatsire munguva yekunaya.',
      nd: 'I-Plasmodium yipharasithi yeseli eyodwa. Izimpukutu zithatha leli gciwane kumuntu onesifo bese zilidlulisela komunye lapho ziluma — yingakho imibhede yezinambuzane nokususa amanzi amile kusiza ngesikhathi semvula.',
    },
  },
  {
    id: 'sci_root_hair',
    prompt: {
      en: 'A maize plant’s root hair cells are long and thin. What does this shape help the plant to do?',
      sn: 'Masero emvere dzemudzi wemhunga akareba uye akatetepa. Chimiro ichi chinobatsira chirimwa kuita chii?',
      nd: 'Amaseli ezinwele zempande zomumbila made futhi mancane. Ukuma lokhu kusiza isitshalo ukwenzani?',
    },
    options: {
      en: ['Absorb more water and mineral salts from the soil', 'Trap more sunlight for photosynthesis', 'Store more starch in the grain', 'Release more oxygen at night'],
      sn: ['Kutora mvura nechemunyu (minerals) zvakawanda kubva muvhu', 'Kubata chiedza chezuva chakawanda chephotosynthesis', 'Kuchengeta starch yakawanda muzviyo', 'Kuburitsa oxygen yakawanda usiku'],
      nd: ['Ukumunca amanzi amaningi kanye namaminerali enhlabathini', 'Ukubamba ukukhanya kwelanga okuningi kwe-photosynthesis', 'Ukugcina isitashi esiningi enhlamvini', 'Ukukhipha i-oxygen eningi ebusuku'],
    },
    correctIndex: 0,
    explanation: {
      en: 'Root hair cells increase the surface area for absorbing water and dissolved minerals. They are not green and do not carry out photosynthesis.',
      sn: 'Masero emvere dzemudzi anowedzera nzvimbo yekutora mvura nemamineral akanyungudika. Haana kusvibira uye haaite photosynthesis.',
      nd: 'Amaseli ezinwele zempande andisa indawo yokumunca amanzi namaminerali ancibilikile. Awaluhlaza futhi awenzi i-photosynthesis.',
    },
  },
  {
    id: 'sci_solar_energy_conversion',
    prompt: {
      en: 'A solar panel on a homestead roof powers a light. Which energy conversion takes place in the panel?',
      sn: 'Solar panel iri padenga remusha inoisa chiedza chishande. Ndeupi shanduko yesimba inoitika mupanele?',
      nd: 'I-solar panel eluphahleni lomuzi yenza isibani sikhanye. Yiluphi uguqulo lwamandla olwenzeka kupanele?',
    },
    options: {
      en: ['Light energy to electrical energy', 'Electrical energy to light energy', 'Chemical energy to sound energy', 'Heat energy to chemical energy'],
      sn: ['Simba rechiedza kuenda kusimba remagetsi', 'Simba remagetsi kuenda kusimba rechiedza', 'Simba remakemikari kuenda kusimba rwekurira', 'Simba rekupisa kuenda kusimba remakemikari'],
      nd: ['Amandla okukhanya kuya kumandla kagesi', 'Amandla kagesi kuya emandleni okukhanya', 'Amandla amakhemikhali kuya emandleni omsindo', 'Amandla okushisa kuya emandleni amakhemikhali'],
    },
    correctIndex: 0,
    explanation: {
      en: 'A solar panel converts light energy into electrical energy. The bulb then converts electrical energy into light and heat; it does not act like a chloroplast, which makes food chemically.',
      sn: 'Solar panel inoshandura simba rechiedza kuita simba remagetsi. Girosi rinozoshandura simba remagetsi kuita chiedza nekupisa; harina kuita sechloroplast inogadzira chikafu nemakemikari.',
      nd: 'I-solar panel iguqula amandla okukhanya abe amandla kagesi. Isibani sibe sesiguqula amandla kagesi abe ukukhanya nokushisa; asisebenzi njenge-chloroplast eyenza ukudla ngamakhemikhali.',
    },
  },
];
