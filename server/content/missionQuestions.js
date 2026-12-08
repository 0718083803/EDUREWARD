/**
 * Server-side question banks for the Community Learning Missions.
 * Correct answers and explanations are stored only on the server and are
 * returned after submission, never with the question paper.
 */

export const MISSION_QUESTIONS = {
  COMMUNITY_WATER: [
    {
      prompt: {
        en: 'Which source is most likely to be safe to drink without extra treatment?',
        sn: 'Ndeipi sosi ingangove yakachengeteka kunwa pasina kurapwa kwakawedzerwa?',
        nd: 'Umuphi umthombo ongase uphephile ukuphuzwa ngaphandle kokuhlanza okwengeziwe?',
      },
      options: {
        en: ['Water supplied through a treated town tap', 'An open river used by livestock', 'A shallow unprotected well', 'Rainwater collected from a dusty roof'],
        sn: ['Mvura inouya nepombi yedhorobha yakanatswa', 'Rwizi rwakavhurika runoshandiswa nezvipfuyo', 'Tsime risina kudzivirirwa', 'Mvura yemvura inounganidzwa padenga rine guruva'],
        nd: ['Amanzi avela epompo yedolobha ahlanziwe', 'Umfula ovulekile osetshenziswa imfuyo', 'Umthombo ongajulile ongavikelwe', 'Amanzi emvula aqoqwe ophahleni olunothuli'],
      },
      correctIndex: 0,
      explanation: {
        en: 'Treated town supplies are monitored and disinfected. Open or unprotected sources can carry germs and need treatment.',
        sn: 'Mvura yedhorobha inonatswa uye inochengetedzwa. Sosi dzakavhurika kana dzisina kudzivirirwa dzinogona kuva netsvina uye dzinoda kurapwa.',
        nd: 'Amanzi edolobha ahlanziwe futhi aqashwe. Imithombo evulekile noma engavikelwe ingaba namagciwane futhi idinga ukuhlanza.',
      },
    },
    {
      prompt: {
        en: 'What best protects a borehole from contamination?',
        sn: 'Chii chinonyanya kudzivirira bhorhole kubva mutsvina?',
        nd: 'Yini evikela umthombo kahle ekungcoleni?',
      },
      options: {
        en: ['A concrete apron and keeping animals away', 'Leaving the top open so water can flow in', 'Washing clothes beside the borehole', 'Pouring waste water back into the hole'],
        sn: ['Kongiri yakaoma uye kurambidza zvipfuyo', 'Kusiya musoro wakavhurika kuti mvura ipinde', 'Kuwacha mbatya padivi pebhorhole', 'Kudurura mvura yetsvina mubhorhole'],
        nd: ['Ikhonkrithi evikelekile nokugcina imfuyo kude', 'Ukushiya umlomo uvulekile ukuze amanzi angene', 'Ukuwasha izingubo eceleni komthombo', 'Ukuthela amanzi angcolile emthonjeni'],
      },
      correctIndex: 0,
      explanation: {
        en: 'A sealed apron keeps runoff and animals away from the wellhead. Washing or dumping waste nearby contaminates the water.',
        sn: 'Kongiri yakavharwa inochengetedza mvura inoyerera nezvipfuyo kure nemusoro wetsime. Kuwacha kana kurasa tsvina pedyo kunosvibisa mvura.',
        nd: 'Ikhonkrithi evaliwe igcina amanzi agelezayo nemfuyo kude nomlomo womthombo. Ukuwasha noma ukulahla imfucuza eduze kungcolisa amanzi.',
      },
    },
    {
      prompt: {
        en: 'What is the safest reuse for water used to wash dishes?',
        sn: 'Kushandisa zvakare mvura yekuwacha ndiro zvakachengeteka ndekupi?',
        nd: 'Ukusetshenziswa kabusha okuphephile kwamanzi okuwasha izitsha kuyini?',
      },
      options: {
        en: ['Watering a garden, not drinking it', 'Drinking it after it looks clear', 'Washing cooking pots used for drinking water', 'Storing it for the clinic’s vaccine fridge'],
        sn: ['Kudiridza gadheni, kwete kuinwa', 'Kuinwa mushure mekunge yaita seyakachena', 'Kuwacha hari dzekubikisa dzinoshanda mvura yekunwa', 'Kuichengetera firiji yemishonga yekiriniki'],
        nd: ['Ukunisela insimu, hhayi ukuyiphuza', 'Ukuyiphuza ngemva kokuba ibonakala ihlanzekile', 'Ukuwasha izitsha zokupheka ezisetshenziselwa amanzi okuphuza', 'Ukuyigcinela ifriji yemithi yomtholampilo'],
      },
      correctIndex: 0,
      explanation: {
        en: 'Washing water may contain soap and food waste. It is fine for plants but not safe for drinking or clinical use.',
        sn: 'Mvura yekuwacha inogona kuva nesipo nemarara echikafu. Yakanakira zvirimwa asi haina kuchengeteka yekunwa kana kushandiswa mukiriniki.',
        nd: 'Amanzi okuwasha angaba nensipho nemfucuza yokudla. Alungele izitshalo kodwa awaphephile ekuphuzweni noma ekusetshenzisweni emtholampilo.',
      },
    },
    {
      prompt: {
        en: 'Water looks clear but comes from an unprotected source. What should you do?',
        sn: 'Mvura inooneka yakachena asi inobva kusosi isina kudzivirirwa. Unofanira kuita chii?',
        nd: 'Amanzi abonakala ehlanzekile kodwa avela emthonjeni ongavikelwe. Kufanele wenze ini?',
      },
      options: {
        en: ['Treat it using a recommended method such as boiling', 'Drink it because clear water is always safe', 'Add soil to settle the water', 'Store it in an open bucket in the sun'],
        sn: ['Irape nenzira inokurudzirwa sekuvirisa', 'Inwe nokuti mvura yakachena inogara yakachengeteka', 'Wedzera ivhu kuti tsvina igare', 'Ichengete mubhaketi rakavhurika muzuva'],
        nd: ['Yihlanze ngendlela enconywayo njengokubilisa', 'Yiphuze ngoba amanzi ahlanzekile ahlala ephephile', 'Faka umhlabathi ukuze ukungcola kuhleleke', 'Yigcine ebhavini elivulekile elangeni'],
      },
      correctIndex: 0,
      explanation: {
        en: 'Germs are invisible. Clear water can still be unsafe, so treat it by boiling or another recommended method.',
        sn: 'Utachiona hahuoneki. Mvura yakachena inogona kunge isina kuchengeteka, saka irape nekuvirisa kana imwe nzira inokurudzirwa.',
        nd: 'Amagciwane awabonakali. Amanzi ahlanzekile angaba engaphephile, ngakho wahlanze ngokubilisa noma enye indlela enconywayo.',
      },
    },
    {
      prompt: {
        en: 'Which everyday habit wastes the most water?',
        sn: 'Ndeipi tsika yezuva nezuva inoparadza mvura zvakanyanya?',
        nd: 'Umuphi umkhuba wansuku zonke omosha amanzi kakhulu?',
      },
      options: {
        en: ['Leaving a tap running while brushing teeth', 'Covering a water container', 'Fixing a leaking pipe', 'Using a ladle to take drinking water'],
        sn: ['Kusiya pombi yakavhurika paunogeza mazino', 'Kuvhara mudziyo wemvura', 'Kugadzira pombi inodonha', 'Kushandisa kapu kutora mvura yekunwa'],
        nd: ['Ukushiya upompo uvulekile ngesikhathi uhlanza amazinyo', 'Ukuvala isitsha samanzi', 'Ukulungisa ipayipi elivuzayo', 'Ukusebenzisa isipuni ukuthatha amanzi okuphuza'],
      },
      correctIndex: 0,
      explanation: {
        en: 'A running tap can send many litres down the drain every minute. The other actions all conserve or protect water.',
        sn: 'Pombi yakavhurika inogona kurasisa marita mazhinji paminiti imwe neimwe. Mamwe maitiro ose anochengetedza kana kudzivirira mvura.',
        nd: 'Upompo oluvulekile lungachitha amalitha amaningi ngomzuzu ngamunye. Ezinye izenzo zilondoloza noma zivikela amanzi.',
      },
    },
    {
      prompt: {
        en: 'What is the fairest way to manage a shared water point during a shortage?',
        sn: 'Ndeipi nzira yakanaka yekugadzirisa pombi inogovanwa panguva yeshoma?',
        nd: 'Iyiphi indlela efanelekile yokuphatha indawo yamanzi eyabelwanayo ngesikhathi sokushoda?',
      },
      options: {
        en: ['Agree a household rota and report leaks promptly', 'Let the richest households collect first', 'Close the water point for everyone', 'Ignore the queue and let people fight for turns'],
        sn: ['Bvumiranai nezvirongwa zvemhuri uye taurai nezvokudonha nekukasira', 'Regai mhuri dzakapfuma dzinotanga', 'Vharai pombi kune wese munhu', 'Regai mutsetse uite zvakaita kuti vanhu varwisane'],
        nd: ['Vumelana ngohlelo lwemizi futhi ubike ukuvuza ngokushesha', 'Vumela imizi ecebileyo iqale', 'Vala indawo yamanzi kuwo wonke umuntu', 'Shaya indiva umugqa uvumele abantu balwele ithuba'],
      },
      correctIndex: 0,
      explanation: {
        en: 'A community-agreed rota shares a scarce supply fairly and reduces conflict. Leaks must be reported quickly.',
        sn: 'Chirongwa chakabvumiranwa nenharaunda chinogovana mvura ishoma zvakaenzana uye chinoderedza kusawirirana. Kudonha kunofanira kutaurwa nekukasira.',
        nd: 'Uhlelo oluvunyelwene ngumphakathi lwabelana ngamanzi amancane ngokulinganayo futhi lunciphisa ukuxabana. Ukuvuza kufanele kubikwe ngokushesha.',
      },
    },
    {
      prompt: {
        en: 'Which plan is most sustainable during a long dry season?',
        sn: 'Ndeipi chirongwa chakasimba panguva yemwaka wakaoma wakareba?',
        nd: 'Uluphi uhlelo olusimeme ngesikhathi sokoma isikhathi eside?',
      },
      options: {
        en: ['Mulch gardens, harvest rain and repair leaks', 'Water the whole garden at midday', 'Leave taps open to keep pipes cool', 'Wash cars every morning'],
        sn: ['Isa mulch muminda, unganidza mvura inonaya uye gadzira pombi dzinodonha', 'Diridza munda wese masikati', 'Siya pombi dzakavhurika kuti mapaipi atonhorere', 'Wacha mota munguva yega yega yemangwanani'],
        nd: ['Faka i-mulch ensimini, qoqa imvula futhi ulungise ukuvuza', 'Nisela yonke insimu emini', 'Shiya amapompo evulekile ukuze amapayipi aphole', 'Geza izimoto njalo ekuseni'],
      },
      correctIndex: 0,
      explanation: {
        en: 'Mulch reduces evaporation, rain harvesting adds storage and leak repairs stop losses. Midday watering and open taps waste water.',
        sn: 'Mulch inoderedza kubuda kwemvura, kuunganidza mvura kunowedzera kuchengeta uye kugadzira pombi kunodzivisa kurasikirwa. Kudiridza masikati nepombi dzakavhurika zvinoparadza mvura.',
        nd: 'I-mulch inciphisa ukuhwamuka, ukuqoqa imvula kwengeza isitoreji futhi ukulungisa ukuvuza kuvimbela ukulahlekelwa. Ukunisela emini namapompo avulekile kuchitha amanzi.',
      },
    },
    {
      prompt: {
        en: 'Why are wetlands important for water supply?',
        sn: 'Nei matove akakosha pakuwanikwa kwemvura?',
        nd: 'Kungani amaxhaphozi ebalulekile ekutholakaleni kwamanzi?',
      },
      options: {
        en: ['They store and release water and filter pollutants', 'They make rivers dry up faster', 'They are only useful for building houses', 'They increase salt in drinking water'],
        sn: ['Anochengeta nekusunungura mvura uye anosefa tsvina', 'Anoita kuti nzizi dziome nekukasira', 'Anobatsira chete pakuvaka dzimba', 'Anowedzera munyu mumvura yekunwa'],
        nd: ['Agcina futhi akhulule amanzi futhi ahlanza ukungcola', 'Enza imifula yome ngokushesha', 'Alusizo kuphela ekwakheni izindlu', 'Andisa usawoti emanzini okuphuza'],
      },
      correctIndex: 0,
      explanation: {
        en: 'Wetlands act like natural sponges: they hold water and slowly release it, while filtering some pollutants.',
        sn: 'Matove anoita sesiponji chechisikigo: anochengeta mvura uye anoisunungura zvishoma nezvishoma, achisefa tsvina.',
        nd: 'Amaxhaphozi asebenza njengezipontji zemvelo: agcina amanzi futhi awakhulule kancane, ahlanze ukungcola.',
      },
    },
  ],

  COMMUNITY_ENERGY: [
    {
      prompt: {
        en: 'Which of these is a renewable energy source?',
        sn: 'Ndeipi pakati peizvi isimba rinowanikwazve?',
        nd: 'Umuphi kulezi umthombo wamandla ovuselelwayo?',
      },
      options: {
        en: ['Solar energy', 'Coal', 'Diesel', 'Paraffin'],
        sn: ['Simba rezuva', 'Marasha', 'Dhiziri', 'Parafini'],
        nd: ['Amandla elanga', 'Amalahle', 'Idizili', 'Upharafini'],
      },
      correctIndex: 0,
      explanation: {
        en: 'Sunlight is replenished naturally. Coal, diesel and paraffin are finite fossil fuels.',
        sn: 'Chiedza chezuva chinouya nguva dzose. Marasha, dhiziri neparafini mafuta anopera.',
        nd: 'Ukukhanya kwelanga kuvuselelwa ngokwemvelo. Amalahle, idizili nopharafini kungamafutha aphelayo.',
      },
    },
    {
      prompt: {
        en: 'Electricity generated at Kariba mainly uses which source?',
        sn: 'Magetsi anogadzirwa kuKariba anoshandisa sosi ipi?',
        nd: 'Ugesi okhiqizwa eKariba usebenzisa umuphi umthombo?',
      },
      options: {
        en: ['Flowing water', 'Coal', 'Wind', 'Diesel'],
        sn: ['Mvura inoyerera', 'Marasha', 'Mhepo', 'Dhiziri'],
        nd: ['Amanzi agelezayo', 'Amalahle', 'Umoya', 'Idizili'],
      },
      correctIndex: 0,
      explanation: {
        en: 'Kariba is a hydroelectric station: flowing water turns turbines to generate electricity.',
        sn: 'Kariba chiteshi chesimba remvura: mvura inoyerera inotenderedza maturbine kugadzira magetsi.',
        nd: 'IKariba isiteshi sikagesi wamanzi: amanzi agelezayo ajikijela ama-turbine ukukhiqiza ugesi.',
      },
    },
    {
      prompt: {
        en: 'A solar panel produces no electricity at night. What is needed to use solar power at night?',
        sn: 'Panera rezuva haribudisi magetsi usiku. Chii chinodiwa kushandisa simba rezuva usiku?',
        nd: 'Iphaneli yelanga ayikhiqizi ugesi ebusuku. Kudingeka ini ukuze usebenzise amandla elanga ebusuku?',
      },
      options: {
        en: ['Battery storage', 'A larger water tank', 'More grid poles', 'A diesel generator only'],
        sn: ['Bhatiri rekuchengeta', 'Tangi remvura rakakura', 'Mapango akawanda egridi', 'Jenareta redhiziri chete'],
        nd: ['Isitoreji sebhethri', 'Ithangi lamanzi elikhulu', 'Izigxobo eziningi zogridi', 'I-generator yedizili kuphela'],
      },
      correctIndex: 0,
      explanation: {
        en: 'Solar panels generate during daylight. Batteries store that energy so it can be used after sunset.',
        sn: 'Mapanera ezuva anogadzira masikati. Mabhatiri anochengeta simba iri kuti ishandiswe mushure mekuvira kwezuva.',
        nd: 'Amapaneli elanga akhiqiza emini. Amabhethri agcina lawo mandla ukuze asetshenziswe ngemva kokushona kwelanga.',
      },
    },
    {
      prompt: {
        en: 'Which lighting choice uses the least electricity for the same brightness?',
        sn: 'Ndeupi mwenje unoshandisa magetsi mashoma pachiedza chimwechete?',
        nd: 'Ukuphi ukukhanya okusebenzisa ugesi omncane ekukhanyeni okulinganayo?',
      },
      options: {
        en: ['LED bulb', 'Old filament bulb', 'A candle', 'An open fire'],
        sn: ['Mwenje weLED', 'Mwenje wekare wefilament', 'Kenduru', 'Moto wakavhurika'],
        nd: ['Isibani se-LED', 'Isibani sakudala se-filament', 'Ikhandlela', 'Umlilo ovulekile'],
      },
      correctIndex: 0,
      explanation: {
        en: 'LED bulbs turn most of the electricity into light rather than heat, so they use much less power.',
        sn: 'Mwenje weLED inoshandura magetsi mazhinji kuita chiedza pane kupisa, saka inoshandisa simba shoma.',
        nd: 'Izibani ze-LED ziguqula ugesi omningi kube ukukhanya hhayi ukushisa, ngakho zisebenzisa amandla amancane.',
      },
    },
    {
      prompt: {
        en: 'Why are illegal electricity connections dangerous?',
        sn: 'Nei tambo dzemagetsi dzisiri pamutemo dzine njodzi?',
        nd: 'Kungani ukuxhumeka kukagesi okungekho emthethweni kuyingozi?',
      },
      options: {
        en: ['They can cause fires, shocks and deaths', 'They make electricity cheaper for everyone', 'They improve the grid', 'They are safe if hidden under grass'],
        sn: ['Zvinogona kukonzera moto, kuvhundutswa nerufu', 'Zvinoita kuti magetsi ave akachipa kune wese', 'Zvinovandudza gridi', 'Zvakachengeteka kana zvakavigwa muhuswa'],
        nd: ['Kungabangela imililo, ukuthintwa nokufa', 'Kwenza ugesi ushibhe kuwo wonke umuntu', 'Kuthuthukisa ugridi', 'Kuphephile uma kufihliwe ngaphansi kotshani'],
      },
      correctIndex: 0,
      explanation: {
        en: 'Unsafe connections bypass protection and overload cables. They cause electrocution and fires and are illegal.',
        sn: 'Tambo dzisina kuchengeteka dzinopfuura dziviriro uye dzinoremedza tambo. Dzinoita kuti vanhu vabatwe nemagetsi uye dzinokonzera moto, uye hadzisi pamutemo.',
        nd: 'Ukuxhumeka okungaphephile kudlula isivikelo futhi kulayisha izintambo. Kubangela ukuthintwa kukagesi nemililo futhi akukho emthethweni.',
      },
    },
    {
      prompt: {
        en: 'A clinic needs reliable power for a vaccine fridge. Which option is best?',
        sn: 'Kiriniki inoda magetsi akavimbika efiriji yemishonga. Ndeipi sarudzo yakanakisa?',
        nd: 'Umtholampilo udinga ugesi othemekile wefriji yemithi. Yikuphi ukukhetha okungcono?',
      },
      options: {
        en: ['Solar panels with battery storage and maintenance', 'A generator that is only used when remembered', 'An open window and a fan', 'A single phone torch'],
        sn: ['Mapanera ezuva nebhatiri nekugadzira', 'Jenareta rinoshandiswa chete kana zarangarirwa', 'Hwindo rakavhurika nefani', 'Tochi imwe yefoni'],
        nd: ['Amapaneli elanga anebhethri nokulungiswa', 'I-generator esetshenziswa kuphela uma ikhunjulwa', 'Iwindi elivulekile nefeni', 'Ithoshi elilodwa lefoni'],
      },
      correctIndex: 0,
      explanation: {
        en: 'Solar with batteries provides steady power through outages when maintained. A fridge needs continuous supply.',
        sn: 'Zuva nemabhatiri zvinopa simba rakagadzikana panguva yekudzimwa kana zvakagadzirwa. Firiji inoda magetsi anogara aripo.',
        nd: 'Ilanga namabhethri kunika amandla azinzile ngesikhathi sokucishwa uma kulungiswa. Ifriji idinga ugesi oqhubekayo.',
      },
    },
    {
      prompt: {
        en: 'Which action reduces household electricity use without reducing comfort much?',
        sn: 'Ndeipi chiito chinoderedza kushandiswa kwemagetsi pamba pasina kuderedza ugarikani?',
        nd: 'Yisiphi isenzo esinciphisa ukusetshenziswa kukagesi ekhaya ngaphandle kokunciphisa kakhulu ukunethezeka?',
      },
      options: {
        en: ['Switch off lights and appliances not in use', 'Keep the fridge door open', 'Use more extension cables', 'Leave the TV on all night'],
        sn: ['Dzima mwenje nemidziyo isiri kushandiswa', 'Siya musuwo wefiriji wakavhurika', 'Shandisa tambo dzakawanda dzekuwedzera', 'Siya TV yakavhurika usiku hwese'],
        nd: ['Cisha izibani nemishini engasetshenziswa', 'Shiya umnyango wefriji uvulekile', 'Sebenzisa izintambo eziningi zokwelula', 'Shiya i-TV ivulekile ubusuku bonke'],
      },
      correctIndex: 0,
      explanation: {
        en: 'Switching off unused appliances saves energy immediately. The other habits waste power or create safety risks.',
        sn: 'Kudzima midziyo isiri kushandiswa kunochengetedza simba nekukasira. Mamwe maitiro anoparadza simba kana kuunza njodzi.',
        nd: 'Ukucisha imishini engasetshenziswa konga amandla ngokushesha. Eminye imikhuba imosha ugesi noma yenza ingozi.',
      },
    },
    {
      prompt: {
        en: 'What happens to hydropower output during a severe drought?',
        sn: 'Chii chinoitika kusimba remvura panguva yekusanaya kwakanyanya?',
        nd: 'Kwenzekani kumandla amanzi ngesikhathi sesomiso esibi?',
      },
      options: {
        en: ['It can fall because water levels are lower', 'It increases because the sun is hotter', 'It stays the same in every season', 'It turns into solar power'],
        sn: ['Zvinogona kuderedza nokuti mwero wemvura wakaderera', 'Zvinowedzera nokuti zuva rinopisa', 'Zvinoramba zvakafanana mwaka wese', 'Zvinoshanduka kuita simba rezuva'],
        nd: ['Kungancipha ngoba amazinga amanzi aphansi', 'Kuyanda ngoba ilanga elishisayo', 'Kuhlala kufana isizini ngayinye', 'Kuphenduka amandla elanga'],
      },
      correctIndex: 0,
      explanation: {
        en: 'Hydropower depends on water flow. Low dam levels during drought reduce the electricity that can be generated.',
        sn: 'Simba remvura rinotsamira pamvura inoyerera. Mwero wakaderera wemadhamu panguva yekusanaya kunoderedza magetsi anogadzirwa.',
        nd: 'Amandla amanzi ancike ekugelezeni kwamanzi. Amazinga aphansi emadanyini ngesikhathi sesomiso ehlisa ugesi okhiqizwayo.',
      },
    },
  ],

  COMMUNITY_FOOD: [
    {
      prompt: {
        en: 'Which practice best reduces soil erosion on a sloping field?',
        sn: 'Ndeipi tsika inoderedza kukukurwa kweivhu zvakanyanya pamunda unodzika?',
        nd: 'Umuphi umkhuba onciphisa ukuguguleka komhlabathi kakhulu ensimini ethe ngeke?',
      },
      options: {
        en: ['Contour ridges and mulch across the slope', 'Ploughing straight down the slope', 'Removing all crop cover', 'Digging a single deep trench at the bottom'],
        sn: ['Mibururu yemakomo nemulch yakayambuka mukwidza', 'Kurima mitsetse yakatwasuka ichidzika nemukwidza', 'Kubvisa zvirimwa zvese zvinovhara ivhu', 'Kuchera goronga rimwe chete rakadzika pazasi'],
        nd: ['Imigqa yamagquma ne-mulch ewela emthambekeni', 'Ukulima imigqa eqondile yehla emthambekeni', 'Ukususa konke ukumboza kwezitshalo', 'Ukumba umsele owodwa ojulile phansi'],
      },
      correctIndex: 0,
      explanation: {
        en: 'Contour ridges slow runoff and mulch protects the surface. Ploughing downhill speeds up erosion.',
        sn: 'Mibururu yemakomo inoderedza kuyerera uye mulch inodzivirira pamusoro pevhu. Kurima uchidzika kunokurumidzisa kukukurwa.',
        nd: 'Imigqa yamagquma yehlisa ukugeleza futhi i-mulch ivikela umhlabathi. Ukulima wehla kusheshisa ukuguguleka.',
      },
    },
    {
      prompt: {
        en: 'Why do farmers rotate crops such as maize and legumes?',
        sn: 'Nei varimi vanoshandura zvirimwa zvakaita sechibage nenyemba?',
        nd: 'Kungani abalimi bashintshanisa izitshalo ezifana nommbila nemifino?',
      },
      options: {
        en: ['To reduce pests and restore soil nutrients', 'To make every crop ripen on the same day', 'To use more fertiliser', 'To stop rainwater soaking into the soil'],
        sn: ['Kuderedza zvipembenene nekudzorera chikafu cheivhu', 'Kuita kuti zvirimwa zese zibve zuva rimwe', 'Kushandisa fetereza yakawanda', 'Kudzivisa mvura kupinda muvhu'],
        nd: ['Ukunciphisa izinambuzane nokubuyisela imisoco yomhlabathi', 'Ukwenza zonke izitshalo zivuthwe ngosuku olulodwa', 'Ukusebenzisa umanyolo omningi', 'Ukuvimbela imvula ukungena emhlabathini'],
      },
      correctIndex: 0,
      explanation: {
        en: 'Different crops use different nutrients and disrupt pest cycles. Legumes also add nitrogen to the soil.',
        sn: 'Zvirimwa zvakasiyana zvinoshandisa chikafu chakasiyana uye zvinokanganisa maitiro ezvipembenene. Nyemba dzinowedzera nitrogen muvhu.',
        nd: 'Izitshalo ezahlukene zisebenzisa imisoco ehlukene futhi ziphazamisa imijikelezo yezinambuzane. Imifino yengeza i-nitrogen emhlabathini.',
      },
    },
    {
      prompt: {
        en: 'Which crop is most tolerant of a dry season?',
        sn: 'Ndechipi chirimwa chinotsungirira kusanaya zvakanyanya?',
        nd: 'Siphi isitshalo esimelana kakhulu nesomiso?',
      },
      options: {
        en: ['Sorghum', 'Rice', 'Lettuce', 'Sugarcane'],
        sn: ['Mhunga', 'Mupunga', 'Lettuce', 'Nzimbe'],
        nd: ['Amabele', 'Irayisi', 'Iletisi', 'Umoba'],
      },
      correctIndex: 0,
      explanation: {
        en: 'Sorghum is well adapted to low rainfall and can produce where maize may fail. Rice and sugarcane need much more water.',
        sn: 'Mhunga yakajairira mvura shoma uye inogona kubereka uko chibage chingatadza. Mupunga nenzi zimwe zvinoda mvura yakawanda.',
        nd: 'Amabele ajwayele imvula encane futhi angakhiqiza lapho ummbila ungase wehluleke. Irayisi nomoba kudinga amanzi amaningi.',
      },
    },
    {
      prompt: {
        en: 'What is the main benefit of adding compost to a garden?',
        sn: 'Ndebatsiro huru yekuwedzera compost mugadheni?',
        nd: 'Iyiphi inzuzo enkulu yokwengeza i-compost ensimini?',
      },
      options: {
        en: ['It improves soil fertility and water retention', 'It kills all insects immediately', 'It replaces the need for rain', 'It makes the soil salty'],
        sn: ['Inovandudza kuorera kweivhu nekuchengeta mvura', 'Inouraya zvipembenene zese nekukasira', 'Inotsiva kudiwa kwemvura', 'Inoita kuti ivhu rikwate munyu'],
        nd: ['Ithuthukisa ukuvunda komhlabathi nokugcina amanzi', 'Ibulala zonke izinambuzane ngokushesha', 'Isusa isidingo semvula', 'Yenza umhlabathi ube nosawoti'],
      },
      correctIndex: 0,
      explanation: {
        en: 'Compost adds nutrients and organic matter, helping soil hold water and support healthy roots.',
        sn: 'Compost inowedzera chikafu cheivhu nezvinhu zvipenyu, zvichibatsira ivhu kuchengeta mvura uye kutsigira midzi ine hutano.',
        nd: 'I-compost yengeza imisoco nezinto eziphilayo, isiza umhlabathi ukugcina amanzi nokusekela izimpande ezinempilo.',
      },
    },
    {
      prompt: {
        en: 'How should harvested grain be stored for the dry season?',
        sn: 'Zviyo zvakohwewa zvinofanira kuchengetwa sei zvemwaka wakaoma?',
        nd: 'Okusanhlamvu okuvuniwe kufanele kugcinwe kanjani isikhathi esomile?',
      },
      options: {
        en: ['Dried, sealed and kept off the ground', 'Damp in an open sack on the floor', 'Mixed with fresh leaves', 'Left in the field until needed'],
        sn: ['Zvakaomeswa, zvakavharwa uye zviri pamusoro pevhu', 'Zvinyorova musaga rakavhurika pasi', 'Zvakasanganiswa nemashizha matsva', 'Zvakasiiwa mumunda kusvika zvinodiwa'],
        nd: ['Kome, kuvaliwe futhi kugcinwe phezulu komhlabathi', 'Kumanzi esakeni elivulekile phansi', 'Kuhlanganiswe namaqabunga amasha', 'Kushiye ensimini kuze kudingeke'],
      },
      correctIndex: 0,
      explanation: {
        en: 'Dry, sealed storage off the ground reduces mould, insects and rodents. Damp grain spoils quickly.',
        sn: 'Kuchengeta kwakaoma, kwakavharwa uye pamusoro pevhu kunoderedza chakuvhe, zvipembenene nemakonzo. Zviyo zvinyorova zvinoparara nekukasira.',
        nd: 'Ukugcina okomile, okuvaliwe nokuphakeme emhlabathini kunciphisa isikhunta, izinambuzane namagundane. Okusanhlamvu okumanzi konakala ngokushesha.',
      },
    },
    {
      prompt: {
        en: 'What does food security mean?',
        sn: 'Kuchengetedza chikafu zvinorevei?',
        nd: 'Ukuphepha kokudla kusho ukuthini?',
      },
      options: {
        en: ['Reliable access to enough safe, nutritious food', 'Growing only maize every year', 'Having one large harvest and then buying food', 'Storing food only for selling'],
        sn: ['Kuwana nguva dzose chikafu chakachengeteka chakawanda chine muviri', 'Kurima chibage chete gore rega rega', 'Kuva negoho guru rimwe chete wozotenga chikafu', 'Kuchengeta chikafu chekutengesa chete'],
        nd: ['Ukuthola njalo ukudla okwanele, okuphephile nokunomsoco', 'Ukulima ummbila kuphela unyaka ngamunye', 'Ukuba nesivuno esikhulu esisodwa bese uthenga ukudla', 'Ukugcina ukudla kokuthengisa kuphela'],
      },
      correctIndex: 0,
      explanation: {
        en: 'Food security is reliable access to enough safe, nutritious food for an active, healthy life — not just one good harvest.',
        sn: 'Kuchengetedza chikafu ndiko kuwana nguva dzose chikafu chakachengeteka chakawanda chine muviri kuhupenyu hunoshanda — kwete goho rimwe rakanaka chete.',
        nd: 'Ukuphepha kokudla ukuthola njalo ukudla okwanele, okuphephile nokunomsoco empilweni ekhutheleyo — hhayi isivuno esisodwa esihle kuphela.',
      },
    },
    {
      prompt: {
        en: 'How do legumes such as cowpeas and groundnuts help the soil?',
        sn: 'Nyemba nenungu zvinobatsira sei ivhu?',
        nd: 'Imifino efana nophizi namakinati isiza kanjani umhlabathi?',
      },
      options: {
        en: ['They add nitrogen and improve fertility', 'They remove all water from the soil', 'They make the soil harder', 'They stop other crops from growing'],
        sn: ['Zvinowedzera nitrogen uye zvinovandudza kuorera', 'Zvinobvisa mvura yese muvhu', 'Zvinoita kuti ivhu riome', 'Zvinodzivisa mimwe zvirimwa kukura'],
        nd: ['Zengeza i-nitrogen futhi zithuthukisa ukuvunda', 'Zisusa wonke amanzi emhlabathini', 'Zenza umhlabathi uqine', 'Zivimbela ezinye izitshalo ukukhula'],
      },
      correctIndex: 0,
      explanation: {
        en: 'Legumes work with soil bacteria to fix nitrogen, improving fertility for the next crop.',
        sn: 'Nyemba dzinoshandisana nehutachiona hweivhu kusunga nitrogen, zvichivandudza kuorera kwechirimwa chinotevera.',
        nd: 'Imifino isebenza namabhaktiriya omhlabathi ukubopha i-nitrogen, ithuthukisa ukuvunda kwesitshalo esilandelayo.',
      },
    },
    {
      prompt: {
        en: 'Which technique helps a dry plot capture more rainwater?',
        sn: 'Ndeipi nzira inobatsira munda wakaoma kuchengeta mvura yakawanda?',
        nd: 'Iphi indlela esiza insimu eyomile ukubamba amanzi amaningi emvula?',
      },
      options: {
        en: ['Tied ridges and infiltration pits', 'Smooth bare soil with no cover', 'A steep channel down the slope', 'Removing all vegetation'],
        sn: ['Mibururu yakasungwa nemakomba ekupinza mvura', 'Ivhu rakapfava risina chivharo', 'Goronga rinodzika nemukwidza', 'Kubvisa zvirimwa zese'],
        nd: ['Imigqa eboshiwe nemigodi yokungena kwamanzi', 'Umhlabathi obushelelezi ongamboziwe', 'Umsele othe ngeke wehla', 'Ukususa konke ukukhula kwezitshalo'],
      },
      correctIndex: 0,
      explanation: {
        en: 'Tied ridges and small pits slow runoff and let water soak in where crops can use it.',
        sn: 'Mibururu yakasungwa nemakomba madiki zvinoderedza kuyerera uye zvinorega mvura ichipinda uko zvirimwa zvinogona kuishandisa.',
        nd: 'Imigqa eboshiwe nemigodi emincane yehlisa ukugeleza futhi ivumela amanzi ukungena lapho izitshalo zingawasebenzisa khona.',
      },
    },
  ],
};
