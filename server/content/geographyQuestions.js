/**
 * Geography (Form 3 introductory weather and climate) question pool.
 * Same question and answer meaning in all languages; draft translations
 * require geography-teacher review.
 */
export const GEOGRAPHY_QUESTIONS = [
  {
    id: 'geo_weather_climate',
    prompt: {
      en: 'Which statement correctly distinguishes weather from climate?',
      sn: 'Ndeupi mutsara unonyatsosiyanisa mamiriro ekunze neclimate?',
      nd: 'Isiphi isitatimende esihlukanisa kahle isimo sezulu nesimo sesikhathi eside?',
    },
    options: {
      en: ['Weather is short-term; climate is the long-term average pattern', 'Weather lasts for many years; climate lasts one day', 'Weather and climate mean exactly the same thing', 'Climate changes every hour; weather changes every century'],
      sn: ['Mamiriro ekunze ndenguva pfupi; climate imavhareji enguva refu', 'Mamiriro ekunze anogara makore mazhinji; climate inogara zuva rimwe', 'Mamiriro ekunze neclimate zvinoreva zvakafanana', 'Climate inoshanduka awa imwe neimwe; mamiriro ekunze anoshanda zana ramakore'],
      nd: ['Isimo sezulu sesikhathi esifushane; isimo sesikhathi eside siyisimo esivamile seminyaka eminingi', 'Isimo sezulu sihlala iminyaka eminingi; isimo sesikhathi eside sihlala usuku olulodwa', 'Isimo sezulu nesesikhathi eside kusho into efanayo', 'Isimo sesikhathi eside sishintsha ihora ngalinye; isimo sezulu sishintsha ikhulu leminyaka'],
    },
    correctIndex: 0,
    explanation: {
      en: 'Weather describes conditions over a short period. Climate is the average pattern over many years, commonly 30 years or more.',
      sn: 'Mamiriro ekunze anotsanangura mamiriro enguva pfupi. Climate imavhareji enguva refu, kazhinji makore makumi matatu kana kudarika.',
      nd: 'Isimo sezulu sichaza izimo zesikhathi esifushane. Isimo sesikhathi eside siyisimo esivamile seminyaka eminingi, ngokuvamile iminyaka engama-30 noma ngaphezulu.',
    },
  },
  {
    id: 'geo_temperature',
    prompt: {
      en: 'Which instrument measures air temperature?',
      sn: 'Ndechipi chishandiso chinoyera tembiricha yemhepo?',
      nd: 'Ithuluzi liphi elilinganisa izinga lokushisa lomoya?',
    },
    options: {
      en: ['Thermometer', 'Rain gauge', 'Barometer', 'Wind vane'],
      sn: ['Thermometer', 'Rain gauge', 'Barometer', 'Wind vane'],
      nd: ['I-thermometer', 'I-rain gauge', 'I-barometer', 'I-wind vane'],
    },
    correctIndex: 0,
    explanation: {
      en: 'A thermometer measures temperature, normally in degrees Celsius at a weather station.',
      sn: 'Thermometer inoyera tembiricha, kazhinji nemadhigirii Celsius pachiteshi chemamiriro ekunze.',
      nd: 'I-thermometer ilinganisa izinga lokushisa, ngokuvamile ngamadigri Celsius esiteshini sesimo sezulu.',
    },
  },
  {
    id: 'geo_rain_gauge',
    prompt: {
      en: 'Which instrument is used to measure rainfall?',
      sn: 'Ndechipi chishandiso chinoshandiswa kuyera kunaya kwemvura?',
      nd: 'Ithuluzi liphi elisetshenziselwa ukulinganisa imvula?',
    },
    options: {
      en: ['Rain gauge', 'Thermometer', 'Barometer', 'Anemometer'],
      sn: ['Rain gauge', 'Thermometer', 'Barometer', 'Anemometer'],
      nd: ['I-rain gauge', 'I-thermometer', 'I-barometer', 'I-anemometer'],
    },
    correctIndex: 0,
    explanation: {
      en: 'A rain gauge collects rainfall and the depth is recorded in millimetres.',
      sn: 'Rain gauge inounganidza mvura uye kudzika kwayo kunonyorwa mumamirimita.',
      nd: 'I-rain gauge iqoqa imvula futhi ukujula kwayo kubhalwa ngamamilimitha.',
    },
  },
  {
    id: 'geo_isobars',
    prompt: {
      en: 'What are lines joining places of equal air pressure called?',
      sn: 'Mitsetse inobatanidza nzvimbo dzine kudzvanya kwemhepo kwakaenzana inonzi chii?',
      nd: 'Imigqa ehlanganisa izindawo ezinengcindezi yomoya elinganayo ibizwa ngokuthini?',
    },
    options: {
      en: ['Isobars', 'Contours', 'Latitudes', 'Isotherms'],
      sn: ['Isobars', 'Contours', 'Latitudes', 'Isotherms'],
      nd: ['Ama-isobar', 'Ama-contour', 'Ama-latitude', 'Ama-isotherm'],
    },
    correctIndex: 0,
    explanation: {
      en: 'Isobars join places with the same air pressure. Isotherms join places with the same temperature.',
      sn: 'Isobars inobatanidza nzvimbo dzine kudzvanya kwemhepo kwakaenzana. Isotherms inobatanidza nzvimbo dzine tembiricha yakafanana.',
      nd: 'Ama-isobar ahlanganisa izindawo ezinengcindezi yomoya efanayo. Ama-isotherm ahlanganisa izindawo ezinamazinga okushisa afanayo.',
    },
  },
  {
    id: 'geo_altitude',
    prompt: {
      en: 'Why is Harare generally cooler than the Lowveld?',
      sn: 'Sei Harare inowanzotonhorera kupfuura Lowveld?',
      nd: 'Kungani iHarare ivamise ukuphola kuneLowveld?',
    },
    options: {
      en: ['Harare is at a higher altitude', 'Harare is closer to the equator', 'Harare has more factories', 'Harare is below sea level'],
      sn: ['Harare iri panzvimbo yakakwirira (higher altitude)', 'Harare iri pedyo neequator', 'Harare ine mafekitori mazhinji', 'Harare iri pasi pegungwa'],
      nd: ['I-Harare isendaweni ephakeme (higher altitude)', 'I-Harare iseduze ne-equator', 'I-Harare inamafekthri amaningi', 'I-Harare ingaphansi kolwandle'],
    },
    correctIndex: 0,
    explanation: {
      en: 'Temperature generally falls with increasing altitude. Harare is on the higher central plateau.',
      sn: 'Tembiricha inowanzoderera sezvo altitude inowedzera. Harare iri paplateau yepakati yakakwirira.',
      nd: 'Izinga lokushisa livamise ukwehla njengoba i-altitude ikhula. I-Harare isepulathani ephakeme emaphakathi.',
    },
  },
  {
    id: 'geo_rainy_season',
    prompt: {
      en: 'In Zimbabwe, the main rainy season is usually:',
      sn: 'MuZimbabwe, mwaka mukuru wekunaya unowanzoitika:',
      nd: 'E-Zimbabwe, isikhathi esikhulu semvula sivamise ukuba:',
    },
    options: {
      en: ['November to March', 'May to August', 'January to December only at night', 'September to October only'],
      sn: ['Mbudzi kusvika Kurume', 'Chivabvu kusvika Nyamavhuvhu', 'Ndira kusvika Zvita usiku chete', 'Gunyana kusvika Gumiguru chete'],
      nd: ['Novemba kuya kuMashi', 'Meyi kuya ku-Agasti', 'Januwari kuya kuDisemba ebusuku kuphela', 'Septemba kuya ku-Okthoba kuphela'],
    },
    correctIndex: 0,
    explanation: {
      en: 'Most of Zimbabwe receives its main rains between November and March, although local timing varies.',
      sn: 'Zimbabwe zhinji inowana mvura huru pakati paMbudzi naKurume, kunyange nguva dzinasiyana munzvimbo.',
      nd: 'Iningi leZimbabwe lithola imvula enkulu phakathi kukaNovemba noMashi, nakuba isikhathi siyahluka ngendawo.',
    },
  },
  {
    id: 'geo_latitude',
    prompt: {
      en: 'Which factor explains why places near the equator are usually hotter?',
      sn: 'Ndechipi chikonzero chinotsanangura kuti sei nzvimbo dziri pedyo neequator dzinowanzopisa?',
      nd: 'Yisiphi isizathu esichaza ukuthi kungani izindawo eziseduze ne-equator zivamise ukushisa?',
    },
    options: {
      en: ['Latitude affects the angle of incoming sunlight', 'The moon heats those places', 'Those places have no clouds ever', 'The soil is always black'],
      sn: ['Latitude inokanganisa kona yechiedza chezuva', 'Mwedzi unopisa nzvimbo idzodzo', 'Nzvimbo idzodzo hadzina makore', 'Ivhu racho rakasviba nguva dzose'],
      nd: ['I-latitude ithinta i-engeli yokukhanya kwelanga', 'Inyanga ishisa lezo zindawo', 'Lezo zindawo azinamafu', 'Umhlabathi wazo umnyama njalo'],
    },
    correctIndex: 0,
    explanation: {
      en: 'Near the equator the sun’s rays strike more directly, concentrating energy over a smaller area.',
      sn: 'Pedyo neequator mwaranzi yezuva inowira yakananga, ichiisa simba panzvimbo diki.',
      nd: 'Eduze ne-equator imisebe yelanga ihlangana ngqo, igxilisa amandla endaweni encane.',
    },
  },
  {
    id: 'geo_distance_sea',
    prompt: {
      en: 'Which factor helps explain why coastal places often have smaller temperature ranges than inland places?',
      sn: 'Ndechipi chikonzero chinobatsira kutsanangura kuti sei nzvimbo dzemumahombekombe dzine mutsauko mudiki wetembiricha kupfuura dzemukati menyika?',
      nd: 'Yisiphi isizathu esisiza ukuchaza ukuthi kungani izindawo ezisogwini zivamise ukuba nomehluko omncane wamazinga okushisa kunezindawo ezingaphakathi ezweni?',
    },
    options: {
      en: ['Distance from the sea', 'The number of schools', 'The colour of buildings', 'The length of rivers'],
      sn: ['Kure nekwe gungwa (distance from the sea)', 'Kuwanda kwezvikoro', 'Ruvara rwezvivakwa', 'Kureba kwenzizi'],
      nd: ['Ukuba kude nolwandle (distance from the sea)', 'Inani lezikole', 'Umbala wezakhiwo', 'Ubude bemifula'],
    },
    correctIndex: 0,
    explanation: {
      en: 'Water heats and cools more slowly than land, so coastal areas have a smaller temperature range.',
      sn: 'Mvura inopisa uye inotonhora zvishoma zvishoma kupfuura ivhu, saka nzvimbo dzemumahombekombe dzine mutsauko mudiki wetembiricha.',
      nd: 'Amanzi ashisa futhi aphole kancane kunomhlabathi, ngakho izindawo zasogwini zinomеhluko omncane wamazinga okushisa.',
    },
  },
  {
    id: 'geo_weather_use',
    prompt: {
      en: 'Why do farmers use weather forecasts?',
      sn: 'Sei varimi vanoshandisa fungidziro dzemamiriro ekunze?',
      nd: 'Kungani abalimi basebenzisa izibikezelo zesimo sezulu?',
    },
    options: {
      en: ['To plan planting, irrigation and harvesting', 'To change the direction of rivers', 'To stop all rainfall', 'To measure the age of rocks'],
      sn: ['Kuronga kudyara, kudiridza nekukohwa', 'Kushandura kwaunobva nzizi', 'Kumisa kunaya kwemvura', 'Kuyera makore ematombo'],
      nd: ['Ukuhlela ukutshala, ukunisela nokuvuna', 'Ukushintsha indawo imifula evela kuyo', 'Ukumisa imvula yonke', 'Ukulinganisa iminyaka yamatshe'],
    },
    correctIndex: 0,
    explanation: {
      en: 'Weather information helps farmers reduce risk and time agricultural activities.',
      sn: 'Ruzivo rwemamiriro ekunze runobatsira varimi kuderedza njodzi uye kuronga mabasa ekurima.',
      nd: 'Ulwazi lwesimo sezulu lusiza abalimi ukunciphisa ingozi nokuhlela imisebenzi yezolimo.',
    },
  },
  {
    id: 'geo_climate_records',
    prompt: {
      en: 'What is the best evidence for describing a place’s climate?',
      sn: 'Ndeupi uchapupu hwakanakisisa hwekuyera climate yenzvimbo?',
      nd: 'Yibuphi ubufakazi obungcono bokuchaza isimo sezulu sendawo?',
    },
    options: {
      en: ['Long-term records from a weather station', 'One photograph taken yesterday', 'A single hot afternoon', 'A rumour from a visitor'],
      sn: ['Marekodi enguva refu kubva kuchiteshi chemamiriro ekunze', 'Mufananidzo mumwe wanezuro', 'Masikati mamwe anopisa chete', 'Runyerekupe rwemuenzi'],
      nd: ['Amarekhodi esikhathi eside avela esiteshini sesimo sezulu', 'Isithombe esisodwa esathathwa izolo', 'Intambama eyodwa eshisayo', 'Amahemuhemu avela kumvakashi'],
    },
    correctIndex: 0,
    explanation: {
      en: 'Climate descriptions rely on many years of consistent observations, not a single day.',
      sn: 'Kutsanangura climate kunotsamira pamakore mazhinji ekucherechedza, kwete zuva rimwe.',
      nd: 'Ukuchaza isimo sesikhathi eside kuncike eminyakeni eminingi yokuqapha, hhayi usuku olulodwa.',
    },
  },
  {
    id: 'geo_altitude_effect',
    prompt: {
      en: 'As altitude increases, air temperature usually:',
      sn: 'Sezvo altitude inowedzera, tembiricha yemhepo inowanzo:',
      nd: 'Njengoba i-altitude ikhula, izinga lokushisa lomoya livamise:',
    },
    options: {
      en: ['Decrease', 'Increase sharply', 'Stay exactly the same', 'Become unrelated to weather'],
      sn: ['Dera', 'Kwira zvakanyanya', 'Ramba zvakafanana', 'Shaya hukama nemamiriro ekunze'],
      nd: ['Ehla', 'Khula kakhulu', 'Hlala lifanana', 'Hlukana nesimo sezulu'],
    },
    correctIndex: 0,
    explanation: {
      en: 'Air generally becomes cooler with height in the lower atmosphere.',
      sn: 'Mhepo inowanzotonhorera nekukwira mudenga repasi.',
      nd: 'Umoya uvamise ukuphola ngokuphakama emkhathini ophansi.',
    },
  },
  {
    id: 'geo_weather_hazard',
    prompt: {
      en: 'How can long-term climate records help a community?',
      sn: 'Marekodi enguva refu eclimate anogona kubatsira nharaunda sei?',
      nd: 'Amarekhodi esikhathi eside esimo sezulu angasiza umphakathi kanjani?',
    },
    options: {
      en: ['By supporting planning for water, crops and disaster preparedness', 'By guaranteeing that floods will never happen', 'By controlling the wind', 'By replacing all weather forecasts'],
      sn: ['Nekutsigira kuronga mvura, zvirimwa nekugadzirira njodzi', 'Nekuvimbisa kuti mafashamu haazomboitika', 'Nekudzora mhepo', 'Nekutsiva fungidziro dzose dzemamiriro ekunze'],
      nd: ['Ngokusekela ukuhlelwa kwamanzi, izitshalo nokulungiselela izinhlekelele', 'Ngokuqinisekisa ukuthi izikhukhula azisoze zenzeke', 'Ngokulawula umoya', 'Ngokuthatha indawo yazo zonke izibikezelo zesimo sezulu'],
    },
    correctIndex: 0,
    explanation: {
      en: 'Historical climate data supports risk planning; it cannot guarantee that a hazard will never occur.',
      sn: 'Marekodi ekare eclimate anotsigira kuronga njodzi; haagone kuvimbisa kuti njodzi haizomboitika.',
      nd: 'Idatha yakudala yesimo sezulu isekela ukuhlela ingozi; ayikwazi ukuqinisekisa ukuthi ingozi ayisoze yenzeka.',
    },
  },
  {
    id: 'geo_drought_response',
    prompt: {
      en: 'A farmer in Masvingo hears a forecast of below-normal rainfall for the coming season. Which is the most sensible response?',
      sn: 'Murimi weMasvingo anonzwa fungidziro yekunaya kushoma mwedzi unouya. Ndechipi chinobuda pachena chinonakidza?',
      nd: 'Umlimi waseMasvingo wezwa isibikezelo semvula engaphansi kwesivivinyo esizayo. Yiluphi uhlolojikelele olungile?',
    },
    options: {
      en: ['Plant short-season, drought-tolerant seed varieties', 'Plant the same long-season maize as always', 'Ignore the forecast completely', 'Delay all farming until next year'],
      sn: ['Kudyara nhondo dzechikamu chipfupi dzinotswuka kuoma', 'Kudyara chimbadzo chenguva refu sezvo zvaiitwa', 'Kusafungidzira fungidziro zvachose', 'Kumira kurima kusvika gore rinouya'],
      nd: ['Tshala umhlobo osukumisa isikhathi esifushane, ozimelela ukoma', 'Tshala umumbila wendlela ende njengesiqhelo', 'Casha isibikezelo ngokuphelele', 'Yeka ukulima kuze kwesyile unyaka'],
    },
    correctIndex: 0,
    explanation: {
      en: 'When a season is expected to be dry, farmers adapt: short-season or drought-tolerant varieties, planting with the first effective rains, and conserving soil moisture with mulch.',
      sn: 'Pazuva rinotarisirwa kuoma, varimi vanoshandura: nhondo dzechikamu chipfupi, kudyara nemvura yekutanga inobudira, uye kuchengetedza unyoro wevhu nemulch.',
      nd: 'Umhla isikhathi sebusika Sibonakalisa ukoma, abalimi bayazivumela: umhlobo omfushane, ukutshala ngemvula yokuqala, kanye lokugcina umhswenko womhlabathi.',
    },
  },
  {
    id: 'geo_southern_summer',
    prompt: {
      en: 'Zimbabwe lies in the southern hemisphere. Around December, days are long and warm mainly because...',
      sn: 'Zimbabwe iri kumaodzanyemba kweequator (southern hemisphere). Paredziyo waDecember, mazuva marefu uye anopisa nokuti...',
      nd: 'I-Zimbabwe isenzejelwe enhla ye-equator. Kusekhathini leDecember, izinsuku zimfutshane lokushisa ngenxa ye...',
    },
    options: {
      en: ['The southern hemisphere is tilted towards the sun at that time of year', 'The sun is closer to the Earth in December', 'Cloud cover traps heat all season', 'Rain makes the air warmer'],
      sn: ['Divi reruvhde rwezuva (southern hemisphere) rakanangana nezuva panguva iyoyo yegore', 'Zuva riri pedyo neEarth munaDecember', 'Gore re Hornu rinomhanya kudziya', 'Mvura inoisa madziya mumhepo'],
      nd: ['Ihhemisifera yasezansi ivaliwelelwa ilanga lesikhathi lesigaba sabunyaka', 'Ilanga liseduze lemhlabatho mkaDecember', 'Amafu abamba ukushisa yonke iminyaka', 'Imvula yandisa ukushisa komoya'],
    },
    correctIndex: 0,
    explanation: {
      en: "Earth's tilt, not its distance from the sun, gives Zimbabwe warm, wet Decembers and cool, dry Junes — the southern hemisphere's seasons are opposite to Europe's.",
      sn: "Kuchinjika kweEarth, kwete kureba kwayo nezuva, kunopa Zimbabwe December dzinopisa dzine mvura naJune dzinotonhora dzakaoma.",
      nd: "Ukwenyuka kwemhlaba, hhayi ukuseduze kwalo nelanga, kupa iZimbabwe i-December ezishisa lezimvula neJuni ezibanda ezomile.",
    },
  },
  {
    id: 'geo_zambezi_route',
    prompt: {
      en: "The Zambezi River, which feeds Victoria Falls on Zimbabwe's northern border, finally flows into...",
      sn: 'Rwizi rweZambezi, rwinoberekera Victoria Falls panharaunda yekumhosa kweZimbabwe, rinopedzisira racheka...',
      nd: 'Umhlosi uZambezi, okhipha iVictoria Falls emingcelo yaseNyakatho yeZimbabwe, uqeda ngokugeleza ku...',
    },
    options: {
      en: ['The Indian Ocean, through Mozambique', 'The Atlantic Ocean', 'The Limpopo River', 'Lake Kariba, where it ends'],
      sn: ['Gungwa reIndian Ocean, nepfumo reMozambique', 'Gungwa reAtlantic', 'Rwizi rweLimpopo', 'Chikomo cheKariba, kwainopera'],
      nd: ['I-Indian Ocean, ngembekelela yeMozambique', 'I-Atlantic Ocean', 'Umhlosi uLimpopo', 'Ichibi leKariba, lapho iphela khona'],
    },
    correctIndex: 0,
    explanation: {
      en: 'The Zambezi rises in Zambia, forms Victoria Falls on the Zimbabwe–Zambia border, is dammed at Kariba, and flows east through Mozambique to the Indian Ocean.',
      sn: 'Zambezi inotangira kuZambia, inoita Victoria Falls panharaunda yeZimbabwe neZambia, inoyambukira paKariba, inofambira kwakadzoka kuIndian Ocean.',
      nd: 'I-Zambezi iqala eZambia, yenza iVictoria Falls emingceleni leZimbabwe leZambia, ivalelwa eKariba, igeleza empumalanga kanyaka leMozambique kuze kufikelele eNshonalanga yeIndian.',
    },
  },
  {
    id: 'geo_rainfall_variability',
    prompt: {
      en: "Zimbabwe's rainfall changes a lot from one year to the next. Which statement is correct?",
      sn: 'Kunaya kwemvura muZimbabwe kunosiyana zvikuru gore negore. Ndeipi tembare yechokwadi?',
      nd: 'Imvula leZimbabwe iyatshintsha kakhulu unyaka lolunye lolunye. Yiluphi uxwayixo olulonaqo?',
    },
    options: {
      en: ['Some years are wetter and some drier than the long-term average', 'Every year receives exactly the average rainfall', 'The average tells you exactly what next year will do', 'Rainfall never changes in a lifetime'],
      sn: ['Magore mamwe ane mvura yakawanda mamwe mashoma kupfuura avhareji', 'Gore rega rega rinowana avharegi yemvura', 'Avharegi inokutaurira zvichazoitika gore rinouya', 'Kunaya hakuna kushandukira mupenyu wese'],
      nd: ['Iminyaka eminyaka inemvula engaphezulu, eminyaka engaphansi kwesivivinyo', 'Unyaka ngamunye uthola imvula yesivivinyo', 'Isivivinyo sitshela okuzakwenzeka unyaka ozayo', 'Imvula ayitshintshi impilo yonke'],
    },
    correctIndex: 0,
    explanation: {
      en: 'An average hides year-to-year variability: Zimbabwean seasons can be well above or well below the mean. This is why farmers watch seasonal forecasts instead of relying on the average alone.',
      sn: 'Avharegi inovanza kusiyana kwemakore: zvitsauko zveZimbabwe zvinogona kuve pamusoro kana pasi pezvinorehwa. Nokudaro varimi vanotevedzera fungidziro dzenguva, kwete avharegi yega.',
      nd: 'Isivivinyo sifihla ukuhluka konyaka lolunye lolunye: izikhathi zeZimbabwe zingaba phezulu noma phansi. Ngaloko abalimi balandela izibikezelo, hhayi isivivinyo sodwa.',
    },
  },
  {
    id: 'geo_relief_rain',
    prompt: {
      en: 'Moist air from the east rises over the Eastern Highlands. Why does the windward side receive more rain?',
      sn: 'Mhepo ine unyoro inobva kumabvazuva inokwira pamusoro peEastern Highlands. Sei divi rakanangana nemhepo richiwana mvura yakawanda?',
      nd: 'Umoya omanzi ovela empumalanga unyukela e-Eastern Highlands. Kungani uhlangothi olubhekene nomoya luthola imvula eningi?',
    },
    options: {
      en: ['The air cools as it rises, so water vapour condenses and falls as rain', 'The mountains pull rain down with gravity', 'The air becomes hotter as it rises', 'Trees on the mountains create all the rain'],
      sn: ['Mhepo inotonhora painokwira, saka mhute yemvura inoita mvura uye inonaya', 'Makomo anokweva mvura pasi nesimba regiravhiti', 'Mhepo inopisa painokwira', 'Miti iri pamakomo inogadzira mvura yose'],
      nd: ['Umoya uyaphola lapho unyuka, ngakho umhwamuko uyajiya bese una njengemvula', 'Izintaba zidonsela imvula phansi ngamandla adonsela phansi', 'Umoya uyashisa lapho unyuka', 'Izihlahla ezisezintabeni zenza yonke imvula'],
    },
    correctIndex: 0,
    explanation: {
      en: 'This is relief rainfall. Rising air expands and cools, so water vapour condenses into cloud and rain. The leeward side, in the rain shadow, is usually drier.',
      sn: 'Uku ndiko kunonzi mvura yemakomo (relief rainfall). Mhepo inokwira inowedzera uye inotonhora, saka mhute inoita makore nemvura. Divi riri seri kwemakomo rinowanzova rakaoma.',
      nd: 'Lokhu kubizwa ngemvula yezintaba (relief rainfall). Umoya onyukayo uyanda futhi uyaphola, ngakho umhwamuko uba amafu nemvula. Uhlangothi olungemva kwezintaba luvamise ukoma.',
    },
  },
  {
    id: 'geo_kariba_zambezi',
    prompt: {
      en: 'Lake Kariba, an important source of hydroelectric power, lies on which river?',
      sn: 'Lake Kariba, sosi inokosha yesimba remagetsi emvura, iri parwizi upi?',
      nd: 'ILake Kariba, umthombo obalulekile wamandla kagesi avela emanzini, isemfuleni muni?',
    },
    options: {
      en: ['The Zambezi River', 'The Limpopo River', 'The Save River', 'The Gwayi River'],
      sn: ['Rwizi Zambezi', 'Rwizi Limpopo', 'Rwizi Save', 'Rwizi Gwayi'],
      nd: ['Umfula iZambezi', 'Umfula iLimpopo', 'Umfula iSave', 'Umfula iGwayi'],
    },
    correctIndex: 0,
    explanation: {
      en: 'Kariba Dam was built on the Zambezi River and the lake stores water for hydroelectricity. The Zambezi also forms Zimbabwe’s northern border.',
      sn: 'Dhamu reKariba rakavakwa paRwizi Zambezi uye dziva rinochengeta mvura yesimba remagetsi. Zambezi inoumbawo muganhu wekuchamhembe kweZimbabwe.',
      nd: 'Idamu laseKariba lakhiwa emfuleni iZambezi futhi ichibi ligcina amanzi amandla kagesi. IZambezi yakha nomngcele wasenyakatho weZimbabwe.',
    },
  },
  {
    id: 'geo_lowveld_irrigation',
    prompt: {
      en: 'Why is irrigation important for crop production in parts of the Lowveld?',
      sn: 'Sei kudiridza kwakakosha pakurima munzvimbo dzeLowveld?',
      nd: 'Kungani ukunisela kubalulekile ekukhiqizeni izitshalo ezingxenyeni zeLowveld?',
    },
    options: {
      en: ['Rainfall is low and unreliable, so crops need extra water', 'The area receives too much rain all year', 'The soil cannot hold any water at all', 'There are no rivers or dams nearby'],
      sn: ['Mvura inonaya shoma uye haina kuvimbika, saka zvirimwa zvinoda mvura yekuwedzera', 'Nzvimbo inowana mvura yakawandisa gore rose', 'Ivhu harigoni kuchengeta mvura zvachose', 'Hapana nzizi kana madhamu pedyo'],
      nd: ['Imvula incane futhi ayithembekile, ngakho izitshalo zidinga amanzi engeziwe', 'Indawo ithola imvula eningi unyaka wonke', 'Umhlabathi awukwazi ukugcina amanzi nhlobo', 'Awekho imifula namadamu eduze'],
    },
    correctIndex: 0,
    explanation: {
      en: 'Low and variable rainfall means rain-fed crops alone are risky. Irrigation from rivers and dams supports crops such as sugar cane, but water must still be managed carefully.',
      sn: 'Mvura shoma uye inochinja-chinja zvinoreva kuti kurima nekumirira mvura chete kune njodzi. Kudiridza nemvura yenzizi nemadhamu kunobatsira zvirimwa zvakaita nziyo (sugar cane), asi mvura inofanira kuchengetedzwa nekungwarira.',
      nd: 'Imvula encane futhi eshintshayo isho ukuthi ukutshala ngokulindela imvula kuphela kuyingozi. Ukunisela ngamanzi emifula namadamu kusekela izitshalo ezinjengomoba, kodwa amanzi kufanele aphathwe ngokucophelela.',
    },
  },
];
