import { SCIENCE_QUESTIONS } from './scienceQuestions.js';
import { GEOGRAPHY_QUESTIONS } from './geographyQuestions.js';
import { MISSION_QUESTIONS } from './missionQuestions.js';
import { resolveLanguage } from './curriculum.js';

const shuffle = (items, rng = Math.random) => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const rand = (min, max, rng = Math.random) => min + Math.floor(rng() * (max - min + 1));

const phrase = (language, en, sn, nd) => {
  if (language === 'sn') return sn;
  if (language === 'nd') return nd;
  return en;
};

function numericQuestion({ prompt, correct, distractors, explanation }, language, rng) {
  const values = [correct];
  for (const candidate of distractors) {
    if (Number.isFinite(candidate) && !values.includes(candidate)) values.push(candidate);
  }
  let offset = 1;
  while (values.length < 4) {
    const candidate = correct + offset;
    if (!values.includes(candidate)) values.push(candidate);
    offset = offset > 0 ? -offset : -offset + 1;
  }
  const chosen = shuffle(values.slice(0, 4), rng);
  return {
    prompt: prompt[language] || prompt.en,
    options: chosen.map((value) => String(value)),
    correctIndex: chosen.indexOf(correct),
    explanation: explanation[language] || explanation.en,
  };
}

const mathTemplates = [
  // ax + b = c
  (rng) => {
    const a = rand(2, 7, rng);
    const x = rand(2, 9, rng);
    const b = rand(1, 12, rng);
    const c = a * x + b;
    return {
      prompt: {
        en: `Solve for x: ${a}x + ${b} = ${c}`,
        sn: `Gadzirisa x: ${a}x + ${b} = ${c}`,
        nd: `Sombulula u-x: ${a}x + ${b} = ${c}`,
      },
      correct: x,
      distractors: [c - b, Math.round((c + b) / a), x + 1],
      explanation: {
        en: `Subtract ${b} from both sides: ${a}x = ${c - b}. Divide by ${a}: x = ${x}.`,
        sn: `Bvisa ${b} kumativi ese: ${a}x = ${c - b}. Gova ne ${a}: x = ${x}.`,
        nd: `Susa ${b} kuzinhlangothi zombili: ${a}x = ${c - b}. Hlukanisa ngo-${a}: x = ${x}.`,
      },
    };
  },
  // x/a + b = c
  (rng) => {
    const a = rand(2, 6, rng);
    const k = rand(2, 8, rng);
    const x = a * k;
    const b = rand(1, 9, rng);
    const c = k + b;
    return {
      prompt: {
        en: `Solve for x: x/${a} + ${b} = ${c}`,
        sn: `Gadzirisa x: x/${a} + ${b} = ${c}`,
        nd: `Sombulula u-x: x/${a} + ${b} = ${c}`,
      },
      correct: x,
      distractors: [c - b, a * (c + b), a * c - b],
      explanation: {
        en: `Subtract ${b}: x/${a} = ${k}. Multiply by ${a}: x = ${x}.`,
        sn: `Bvisa ${b}: x/${a} = ${k}. Wanza ne ${a}: x = ${x}.`,
        nd: `Susa ${b}: x/${a} = ${k}. Phindaphinda ngo-${a}: x = ${x}.`,
      },
    };
  },
  // a(x + b) = c
  (rng) => {
    const a = rand(2, 5, rng);
    const x = rand(2, 9, rng);
    const b = rand(1, 7, rng);
    const c = a * (x + b);
    return {
      prompt: {
        en: `Solve for x: ${a}(x + ${b}) = ${c}`,
        sn: `Gadzirisa x: ${a}(x + ${b}) = ${c}`,
        nd: `Sombulula u-x: ${a}(x + ${b}) = ${c}`,
      },
      correct: x,
      distractors: [Math.round(c / a) + b, c - b, x - 1],
      explanation: {
        en: `Divide by ${a}: x + ${b} = ${c / a}. Subtract ${b}: x = ${x}.`,
        sn: `Gova ne ${a}: x + ${b} = ${c / a}. Bvisa ${b}: x = ${x}.`,
        nd: `Hlukanisa ngo-${a}: x + ${b} = ${c / a}. Susa ${b}: x = ${x}.`,
      },
    };
  },
  // ax + b = cx + d
  (rng) => {
    const gap = rand(2, 4, rng);
    const c = rand(2, 5, rng);
    const a = c + gap;
    const x = rand(2, 9, rng);
    const b = rand(1, 9, rng);
    const d = b + gap * x;
    return {
      prompt: {
        en: `Solve for x: ${a}x + ${b} = ${c}x + ${d}`,
        sn: `Gadzirisa x: ${a}x + ${b} = ${c}x + ${d}`,
        nd: `Sombulula u-x: ${a}x + ${b} = ${c}x + ${d}`,
      },
      correct: x,
      distractors: [Math.round((d + b) / gap), Math.round((d - b) / (a + c)), d - b],
      explanation: {
        en: `Subtract ${c}x: ${a - c}x = ${d - b}. Divide by ${gap}: x = ${x}.`,
        sn: `Bvisa ${c}x: ${a - c}x = ${d - b}. Gova ne ${gap}: x = ${x}.`,
        nd: `Susa ${c}x: ${a - c}x = ${d - b}. Hlukanisa ngo-${gap}: x = ${x}.`,
      },
    };
  },
  // (x + a)/b = c
  (rng) => {
    const b = rand(2, 5, rng);
    const k = rand(2, 8, rng);
    const a = rand(1, 9, rng);
    const x = b * k - a;
    return {
      prompt: {
        en: `Solve for x: (x + ${a})/${b} = ${k}`,
        sn: `Gadzirisa x: (x + ${a})/${b} = ${k}`,
        nd: `Sombulula u-x: (x + ${a})/${b} = ${k}`,
      },
      correct: x,
      distractors: [b * k + a, k + a, Math.round((k + a) / b)],
      explanation: {
        en: `Multiply by ${b}: x + ${a} = ${b * k}. Subtract ${a}: x = ${x}.`,
        sn: `Wanza ne ${b}: x + ${a} = ${b * k}. Bvisa ${a}: x = ${x}.`,
        nd: `Phindaphinda ngo-${b}: x + ${a} = ${b * k}. Susa ${a}: x = ${x}.`,
      },
    };
  },
  // word problem: data vouchers
  (rng) => {
    const price = rand(2, 6, rng);
    const bundles = rand(2, 7, rng);
    const budget = price * bundles + rand(3, 12, rng);
    const change = budget - price * bundles;
    return {
      prompt: {
        en: `Tinashe buys x data vouchers at $${price} each. He pays with $${budget} and receives $${change} change. How many vouchers did he buy?`,
        sn: `Tinashe anotenga x mavoucher edata nemadhora ${price} rimwe nerimwe. Anobhadhara nemadhora ${budget} uye anodzoserwa madhora ${change}. Akatenga mavoucher mangani?`,
        nd: `UTinashe uthenga ama-voucher edatha angu-x ngo-$${price} lilinye. Ukhokha ngo-$${budget} futhi uthola ushintsho luka-$${change}. Wathenga ama-voucher amangaki?`,
      },
      correct: bundles,
      distractors: [budget - price, Math.round((budget + change) / price), bundles + 1],
      explanation: {
        en: `Cost is ${price}x. ${price}x = ${budget} − ${change} = ${price * bundles}; x = ${bundles}.`,
        sn: `Mutengo ndi ${price}x. ${price}x = ${budget} − ${change} = ${price * bundles}; x = ${bundles}.`,
        nd: `Izindleko ngu-${price}x. ${price}x = ${budget} − ${change} = ${price * bundles}; x = ${bundles}.`,
      },
    };
  },
  // rectangle perimeter
  (rng) => {
    const x = rand(2, 9, rng);
    const extra = rand(2, 7, rng);
    const perimeter = 2 * (x + x + extra);
    return {
      prompt: {
        en: `A rectangle has length (x + ${extra}) m and width x m. Its perimeter is ${perimeter} m. Find x.`,
        sn: `Rekitanguru ine kureba (x + ${extra}) m uye upamhi x m. Perimita yayo ndi ${perimeter} m. Wana x.`,
        nd: `I-rectangle inobude (x + ${extra}) m nobubanzi x m. I-perimeter yayo ingu-${perimeter} m. Thola u-x.`,
      },
      correct: x,
      distractors: [perimeter / 2 - extra, perimeter / 2, x + extra],
      explanation: {
        en: `2(2x + ${extra}) = ${perimeter}; 2x + ${extra} = ${perimeter / 2}; x = ${x}.`,
        sn: `2(2x + ${extra}) = ${perimeter}; 2x + ${extra} = ${perimeter / 2}; x = ${x}.`,
        nd: `2(2x + ${extra}) = ${perimeter}; 2x + ${extra} = ${perimeter / 2}; x = ${x}.`,
      },
    };
  },
  // b - ax = c
  (rng) => {
    const a = rand(2, 6, rng);
    const x = rand(2, 9, rng);
    const c = rand(2, 9, rng);
    const b = a * x + c;
    return {
      prompt: {
        en: `Solve for x: ${b} − ${a}x = ${c}`,
        sn: `Gadzirisa x: ${b} − ${a}x = ${c}`,
        nd: `Sombulula u-x: ${b} − ${a}x = ${c}`,
      },
      correct: x,
      distractors: [Math.round((b + c) / a), b - c, x + 2],
      explanation: {
        en: `Subtract ${b}: −${a}x = ${c - b}. Divide by −${a}: x = ${x}.`,
        sn: `Bvisa ${b}: −${a}x = ${c - b}. Gova ne −${a}: x = ${x}.`,
        nd: `Susa ${b}: −${a}x = ${c - b}. Hlukanisa ngo-−${a}: x = ${x}.`,
      },
    };
  },
  // a(kx - m) = bx + d
  (rng) => {
    const a = rand(2, 4, rng);
    const k = rand(2, 3, rng);
    const m = rand(1, 5, rng);
    const x = rand(2, 9, rng);
    const b = rand(2, 5, rng);
    const d = a * (k * x - m) - b * x;
    if (d <= 0) return mathTemplates[0](rng);
    return {
      prompt: {
        en: `Solve for x: ${a}(${k}x − ${m}) = ${b}x + ${d}`,
        sn: `Gadzirisa x: ${a}(${k}x − ${m}) = ${b}x + ${d}`,
        nd: `Sombulula u-x: ${a}(${k}x − ${m}) = ${b}x + ${d}`,
      },
      correct: x,
      distractors: [Math.round((d + a * m) / (a * k + b)), Math.round((d - a * m) / k), x - 1],
      explanation: {
        en: `Expand: ${a * k}x − ${a * m} = ${b}x + ${d}; x = ${x}.`,
        sn: `Vhura: ${a * k}x − ${a * m} = ${b}x + ${d}; x = ${x}.`,
        nd: `Vula: ${a * k}x − ${a * m} = ${b}x + ${d}; x = ${x}.`,
      },
    };
  },
  // consecutive integers
  (rng) => {
    const x = rand(3, 12, rng);
    const sum = 3 * x + 3;
    return {
      prompt: {
        en: `The sum of three consecutive integers is ${sum}. What is the smallest of the three integers?`,
        sn: `Huwandu hwenhamba nhatu dzakatevedzana ndi ${sum}. Ndeipi nhamba diki pane dzose?`,
        nd: `Isibalo sezinombolo ezintathu ezilandelanayo singu-${sum}. Iyiphi inombolo encane kwezintathu?`,
      },
      correct: x,
      distractors: [x + 1, Math.round(sum / 3), x - 1],
      explanation: {
        en: `x + (x + 1) + (x + 2) = ${sum}, so 3x + 3 = ${sum} and x = ${x}.`,
        sn: `x + (x + 1) + (x + 2) = ${sum}, saka 3x + 3 = ${sum} uye x = ${x}.`,
        nd: `x + (x + 1) + (x + 2) = ${sum}, ngakho 3x + 3 = ${sum} futhi x = ${x}.`,
      },
    };
  },
  // proportion x/a = b/c
  (rng) => {
    const c = rand(2, 4, rng);
    const k = rand(2, 6, rng);
    const a = rand(2, 6, rng);
    const b = k * c;
    const x = a * k;
    return {
      prompt: {
        en: `Solve for x: x/${a} = ${b}/${c}`,
        sn: `Gadzirisa x: x/${a} = ${b}/${c}`,
        nd: `Sombulula u-x: x/${a} = ${b}/${c}`,
      },
      correct: x,
      distractors: [a * b, Math.round(b / c), a + b],
      explanation: {
        en: `Cross-multiply: ${c}x = ${a * b}; x = ${x}.`,
        sn: `Wanza muchinjikwa: ${c}x = ${a * b}; x = ${x}.`,
        nd: `Phindaphinda ngokunqamula: ${c}x = ${a * b}; x = ${x}.`,
      },
    };
  },
  // simplify then solve: (ax + bx)/c = d
  (rng) => {
    const a = rand(2, 4, rng);
    const b = rand(2, 5, rng);
    const c = rand(2, 4, rng);
    const k = rand(2, 7, rng);
    const x = Math.round((c * k) / (a + b)) || 2;
    const total = (a + b) * x;
    if (total % c !== 0) return mathTemplates[0](rng);
    return {
      prompt: {
        en: `Solve for x: (${a}x + ${b}x)/${c} = ${total / c}`,
        sn: `Gadzirisa x: (${a}x + ${b}x)/${c} = ${total / c}`,
        nd: `Sombulula u-x: (${a}x + ${b}x)/${c} = ${total / c}`,
      },
      correct: x,
      distractors: [Math.round(total / c), x + 1, Math.round((total + c) / (a + b))],
      explanation: {
        en: `Combine like terms: ${a + b}x/${c} = ${total / c}; x = ${x}.`,
        sn: `Batanidza mazwi akafanana: ${a + b}x/${c} = ${total / c}; x = ${x}.`,
        nd: `Hlanganisa amatemu afanayo: ${a + b}x/${c} = ${total / c}; x = ${x}.`,
      },
    };
  },
  // Zimbabwe context: maize harvest packed into 50 kg bags (ax + b = c)
  (rng) => {
    const x = rand(4, 20, rng);
    const remainder = rand(25, 45, rng);
    const harvest = 50 * x + remainder;
    return {
      prompt: {
        en: `A farmer near Mazowe harvests ${harvest} kg of maize and packs it into 50 kg bags. How many complete bags (x) does she fill, if ${remainder} kg is left over?`,
        sn: `Murimi wekuMazowe ane ${harvest} kg yechimbadzo (maize) anoisa mubhage dze50 kg nemabhage. Anozadza mabhage mangani (x), kana ${remainder} kg kasara?`,
        nd: `Umlimi wakwaMazowe unengqolowo ye-${harvest} kg yomumbila, ayifaka kumabhokisi ama-50 kg. Uzalisile ngaki amabhokisi (x), uma ${remainder} kg esele?`,
      },
      correct: x,
      distractors: [x + 1, x - 1, remainder],
      explanation: {
        en: `50x + ${remainder} = ${harvest}; 50x = ${harvest - remainder}; x = ${x}. The ${remainder} kg left over does not fill another bag.`,
        sn: `50x + ${remainder} = ${harvest}; 50x = ${harvest - remainder}; x = ${x}. ${remainder} kg dzarasirwo hadzizadze imwe bhage.`,
        nd: `50x + ${remainder} = ${harvest}; 50x = ${harvest - remainder}; x = ${x}. Ile-${remainder} kg eseleyo alizalisi ibhokisi elinye.`,
      },
    };
  },
  // Zimbabwe context: kombu fares (ax + b = c)
  (rng) => {
    const x = rand(5, 25, rng);
    const fuel = rand(3, 15, rng);
    const total = 2 * x + fuel;
    return {
      prompt: {
        en: `A kombu charges $2 per passenger. After a trip the conductor has $${total}, of which $${fuel} was set aside for fuel. How many passengers (x) paid the fare?`,
        sn: `Kombu inotora $2 panguva imwe nhengo yega (passenger). Mushure merwendo muridzi ane $${total}, iyo $${fuel} yakachengeterwa mafuta. Vazhinji vakabhada mari (x)vangani?`,
        nd: `Ikhombi ithatha ama-$2 ngesigaba sobunye. Emva kwehambo, umqhubi uthi uncwele $${total}, kanti $${fuel} kugcinwe uthwale. Abagibele ngaki (x)?`,
      },
      correct: x,
      distractors: [x + 1, x - 1, total - fuel],
      explanation: {
        en: `2x + ${fuel} = ${total}; 2x = ${total - fuel}; x = ${x} passengers.`,
        sn: `2x + ${fuel} = ${total}; 2x = ${total - fuel}; x = ${x} vapaseti.`,
        nd: `2x + ${fuel} = ${total}; 2x = ${total - fuel}; x = ${x} abagibele.`,
      },
    };
  },
  // Zimbabwe context: seasonal rainfall records (ax + b = c)
  (rng) => {
    const months = rand(3, 8, rng);
    const rate = 10 * rand(4, 9, rng);
    const extra = rand(5, 25, rng);
    const seasonTotal = rate * months + extra;
    return {
      prompt: {
        en: `A weather station near Gweru recorded ${rate} mm of rain in each rainy month, plus one unusual ${extra} mm shower. The season's total was ${seasonTotal} mm. How many rainy months (x) were recorded?`,
        sn: `Chiteshi chemamiriro ekunze pedyo neGweru chinorerwa ${rate} mm yemvura mumwedzi wekunaya woga, pamwe nekunaya kwakajairika ${extra} mm. Huwandu hwese waisvika ${seasonTotal} mm. Mwedzi yakanaya (x) yaiwanda sei?`,
        nd: `Isiteji sezulu laseduze leGweru lithwale ${rate} mm yemvula emnyeni owodwa, kanye lokudonsa okungejwayelekile ${extra} mm. Isamba sesikhathi saba ${seasonTotal} mm. Tizinyanga ezinemvula (x) bezingaki?`,
      },
      correct: months,
      distractors: [months + 1, seasonTotal - extra, seasonTotal],
      explanation: {
        en: `${rate}x + ${extra} = ${seasonTotal}; ${rate}x = ${seasonTotal - extra}; x = ${months} months.`,
        sn: `${rate}x + ${extra} = ${seasonTotal}; ${rate}x = ${seasonTotal - extra}; x = ${months} mwedzi.`,
        nd: `${rate}x + ${extra} = ${seasonTotal}; ${rate}x = ${seasonTotal - extra}; x = ${months} tizinyanga.`,
      },
    };
  },
  // Zimbabwe context: school trip collections (ax + b = c)
  (rng) => {
    const learners = rand(6, 20, rng);
    const bus = rand(10, 40, rng);
    const collected = 3 * learners + bus;
    return {
      prompt: {
        en: `A school in Bulawayo collects $${collected} for a trip. Each learner pays $3, and $${bus} must be kept for the bus hire. How many learners (x) paid, if 3x + ${bus} = ${collected}?`,
        sn: `Chikuru chepuraimari yekuBulawayo chinounganidza $${collected} yerwendo. Vhandudzidzi vega vega vanobhada $3, uye $${bus} inofanira kuchengetedzwa kubasa kwebhasi. Vadzidzi vakabhada (x)vangani, kana 3x + ${bus} = ${collected}?`,
        nd: `Isikole saseBulawayo siqalise $${collected} solwazi. Umfundi ngamunye ukhokha ama-$3, kanti $${bus} kufanele kugcinwe ngalo ukukhwisha ibhasi. Abafundi abakhokhile (x) bangaki, uma 3x + ${bus} = ${collected}?`,
      },
      correct: learners,
      distractors: [learners + 1, learners - 1, collected - bus],
      explanation: {
        en: `3x + ${bus} = ${collected}; 3x = ${collected - bus}; x = ${learners} learners.`,
        sn: `3x + ${bus} = ${collected}; 3x = ${collected - bus}; x = ${learners} vadzidzi.`,
        nd: `3x + ${bus} = ${collected}; 3x = ${collected - bus}; x = ${learners} abafundi.`,
      },
    };
  },
];

function generateMathQuestions(count, language, rng) {
  const pool = shuffle(mathTemplates, rng);
  while (pool.length < count) pool.push(mathTemplates[rand(0, mathTemplates.length - 1, rng)]);
  return pool.slice(0, count).map((factory, index) => {
    const data = factory(rng);
    const payload = numericQuestion(data, language, rng);
    return { id: `q${index + 1}`, ...payload };
  });
}

function generateStaticQuestions(pool, count, language, rng) {
  const questions = shuffle(pool, rng).slice(0, count);
  return questions.map((question, index) => {
    const order = shuffle([0, 1, 2, 3], rng);
    const options = order.map((optionIndex) => question.options[language]?.[optionIndex] ?? question.options.en[optionIndex]);
    return {
      id: `q${index + 1}`,
      prompt: question.prompt[language] || question.prompt.en,
      options,
      correctIndex: order.indexOf(question.correctIndex),
      explanation: question.explanation[language] || question.explanation.en,
    };
  });
}

/**
 * Generate a server-side assessment. The returned correctIndex/explanation
 * fields are never sent to the learner before submission.
 */
export function generateQuestions(count, { subjectKey = 'MATHEMATICS', language = 'en', seed = null } = {}) {
  const lang = resolveLanguage(language);
  const rng = seed === null ? Math.random : mulberry32(Number(seed));
  const key = String(subjectKey || '').toUpperCase();
  if (key === 'COMBINED_SCIENCE') {
    return generateStaticQuestions(SCIENCE_QUESTIONS, count, lang, rng);
  }
  if (key === 'GEOGRAPHY') {
    return generateStaticQuestions(GEOGRAPHY_QUESTIONS, count, lang, rng);
  }
  if (MISSION_QUESTIONS[key]) {
    return generateStaticQuestions(MISSION_QUESTIONS[key], count, lang, rng);
  }
  return generateMathQuestions(count, lang, rng);
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export { phrase, shuffle };
