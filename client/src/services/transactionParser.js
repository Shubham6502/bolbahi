const DEVANAGARI_DIGITS = {
  '०': '0',
  '१': '1',
  '२': '2',
  '३': '3',
  '४': '4',
  '५': '5',
  '६': '6',
  '७': '7',
  '८': '8',
  '९': '9',
};

const DEVANAGARI_NAME_MAP = {
  रमेश: 'Ramesh',
  अमित: 'Amit',
  सुरेश: 'Suresh',
  राहुल: 'Rahul',
  प्रिया: 'Priya',
  विजय: 'Vijay',
  अजय: 'Ajay',
  संजय: 'Sanjay',
  राजेश: 'Rajesh',
  महेश: 'Mahesh',
  दिनेश: 'Dinesh',
  गणेश: 'Ganesh',
  रोहन: 'Rohan',
  अनिता: 'Anita',
  सुनीता: 'Sunita',
  पूजा: 'Pooja',
  किरण: 'Kiran',
  विक्रम: 'Vikram',
  दीपक: 'Deepak',
  मनोज: 'Manoj',
  सचिन: 'Sachin',
  नितीन: 'Nitin',
  आकाश: 'Akash',
  विवेक: 'Vivek',
  नेहा: 'Neha',
  मीना: 'Meena',
  सीता: 'Sita',
  गीता: 'Geeta',
};

const NUMBER_WORDS = [
  ['दहा हजार', 10000],
  ['दस हजार', 10000],
  ['पांच हजार', 5000],
  ['पाच हजार', 5000],
  ['अडीच हजार', 2500],
  ['ढाई हजार', 2500],
  ['दो हजार', 2000],
  ['दोन हजार', 2000],
  ['दीड हजार', 1500],
  ['डेढ़ हजार', 1500],
  ['पंधराशे', 1500],
  ['एक हजार', 1000],
  ['हजार', 1000],
  ['नऊशे', 900],
  ['नौ सौ', 900],
  ['आठशे', 800],
  ['आठ सौ', 800],
  ['सातशे', 700],
  ['सात सौ', 700],
  ['सहाशे', 600],
  ['छह सौ', 600],
  ['पांच सौ', 500],
  ['पाचशे', 500],
  ['चार सौ', 400],
  ['चारशे', 400],
  ['तीन सौ', 300],
  ['तीनशे', 300],
  ['अडीचशे', 250],
  ['ढाई सौ', 250],
  ['दो सौ', 200],
  ['दोनशे', 200],
  ['दीडशे', 150],
  ['डेढ़ सौ', 150],
  ['एक सौ', 100],
  ['शंभर', 100],
  ['सौ', 100],
  ['पचास', 50],
  ['पन्नास', 50],
  ['five hundred', 500],
  ['four hundred', 400],
  ['three hundred', 300],
  ['two hundred', 200],
  ['one hundred', 100],
  ['one thousand', 1000],
  ['two thousand', 2000],
  ['five thousand', 5000],
];

const STOPWORDS = new Set([
  'i', 'me', 'my', 'we', 'you', 'he', 'she', 'they', 'today', 'yesterday', 'tomorrow',
  'gave', 'give', 'given', 'paid', 'pay', 'received', 'receive', 'got', 'take', 'took',
  'sold', 'sell', 'sale', 'credit', 'goods', 'worth', 'items', 'item', 'rupees', 'rupee',
  'rs', 'inr', 'bucks', 'on', 'to', 'from', 'for', 'of', 'in', 'the', 'a', 'an', 'and',
  'cash', 'expense', 'expenses', 'spent', 'bought', 'purchase', 'amount', 'money', 'payment', 'back',
  'electricity', 'rent', 'bill', 'bills', 'petrol', 'diesel', 'tea', 'coffee', 'water',
  'shop', 'store', 'dukaan', 'ration', 'groceries', 'rice', 'wheat', 'oil', 'sugar',
  'milk', 'flour', 'packet', 'packets', 'cleaning', 'transport', 'delivery', 'salary',
  'wages', 'restock', 'old', 'new',
  'aaj', 'kal', 'mi', 'mala', 'maine', 'humne', 'la', 'ne', 'ko', 'se', 'ka', 'ki', 'ke',
  'cha', 'chi', 'che', 'kadun', 'rupay', 'rupaye', 'rupayanchi', 'rupayancha', 'rupayanche',
  'rupaya', 'mal', 'maal', 'saman', 'saaman', 'udhar', 'udhari', 'udharivar', 'udharichi',
  'dila', 'dili', 'dile', 'diya', 'diye', 'di', 'aale', 'milale', 'mile', 'jama', 'kiye',
  'kiya', 'kharch', 'kharcha', 'rokh', 'nagad', 'parat', 'ghetle', 'liya', 'liye',
  'आज', 'काल', 'कल', 'मी', 'मला', 'माझ्या', 'मैंने', 'हमने', 'मुझे', 'माल', 'सामान', 'दुकान',
  'उधार', 'उधारी', 'उधारीवर', 'उधारीची', 'रुपये', 'रुपयांचा', 'रुपयांची', 'रुपयांचे',
  'रुपयां', 'रुपया', 'पैसे', 'दिला', 'दिली', 'दिले', 'दिया', 'दिए', 'दी', 'आले', 'मिळाले',
  'मिले', 'जमा', 'किए', 'किया', 'केले', 'खर्च', 'खर्चा', 'रोख', 'नगद', 'परत', 'घेतले',
  'भाडे', 'भाड़ा', 'किराया', 'बिल', 'बिजली', 'लाईट', 'चाय', 'नाश्ता', 'बिक्री', 'विक्री',
  'बेचा', 'विकला', 'विकली', 'हुआ', 'हुई', 'झाली', 'झाला', 'झाले', 'शंभर', 'सौ', 'हजार',
  'का', 'की', 'के', 'को', 'से', 'ने', 'ला', 'कडून', 'चा', 'ची', 'चे', 'च्या', 'मध्ये',
]);

const SUFFIXES = [
  'कडून', 'ला', 'ने', 'चा', 'ची', 'चे', 'च्या', 'मध्ये', 'को', 'से',
  'kadun', 'la', 'ne', 'ko', 'se',
];

export function normalizeDigits(text) {
  return String(text || '').replace(/[०-९]/g, (ch) => DEVANAGARI_DIGITS[ch] ?? ch);
}

function stripDevanagariSuffix(token) {
  let cleaned = token.replace(/[.,!?;:'"()₹]/g, '').trim();
  for (const suffix of SUFFIXES) {
    if (cleaned.length > suffix.length + 1 && cleaned.endsWith(suffix)) {
      cleaned = cleaned.slice(0, -suffix.length);
      break;
    }
  }
  return cleaned;
}

function transliterateDevanagariBasic(word) {
  const map = {
    अ: 'a', आ: 'aa', इ: 'i', ई: 'ee', उ: 'u', ऊ: 'oo', ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au',
    क: 'k', ख: 'kh', ग: 'g', घ: 'gh', च: 'ch', छ: 'chh', ज: 'j', झ: 'jh',
    ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n', त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n',
    प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ल: 'l', व: 'v',
    श: 'sh', ष: 'sh', स: 's', ह: 'h', ळ: 'l',
    'ा': 'a', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au',
    'ं': 'n', 'ः': 'h', '्': '',
  };
  let out = '';
  for (const ch of word) {
    out += map[ch] ?? ch;
  }
  if (!out) return '';
  return out.charAt(0).toUpperCase() + out.slice(1);
}

function toTitleCase(name) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

function extractAmount(normalizedText) {
  const sanitized = normalizedText.replace(/(\d),(?=\d{2,3}(?:,|\b))/g, '$1');
  const currencyRegex =
    /(?:₹|rs\.?|inr)\s*(\d+(?:\.\d{1,2})?)|(\d+(?:\.\d{1,2})?)\s*(?:₹|rs\.?|inr|rupees?|rupay[a-z]*|bucks|रुपय[ेांचीं]*|रुपये)/gi;

  const currencyMatches = [];
  let match;
  while ((match = currencyRegex.exec(sanitized)) !== null) {
    const val = Number(match[1] ?? match[2]);
    if (Number.isFinite(val) && val > 0) {
      currencyMatches.push(val);
    }
  }
  if (currencyMatches.length === 1) {
    return { amount: currencyMatches[0], ambiguous: false };
  }
  if (currencyMatches.length > 1) {
    const unique = [...new Set(currencyMatches)];
    if (unique.length === 1) {
      return { amount: unique[0], ambiguous: false };
    }
    return { amount: null, ambiguous: true, reason: 'Multiple different amounts detected.' };
  }

  const numberMatches = [];
  const numRegex = /\b(\d+(?:\.\d{1,2})?)\b/g;
  while ((match = numRegex.exec(sanitized)) !== null) {
    const val = Number(match[1]);
    if (Number.isFinite(val) && val > 0) {
      numberMatches.push(val);
    }
  }
  if (numberMatches.length === 1) {
    return { amount: numberMatches[0], ambiguous: false };
  }
  if (numberMatches.length > 1) {
    return { amount: null, ambiguous: true, reason: 'Multiple numbers detected; clarify the amount.' };
  }

  const lower = sanitized.toLowerCase();
  for (const [phrase, value] of NUMBER_WORDS) {
    if (lower.includes(phrase)) {
      return { amount: value, ambiguous: false };
    }
  }

  return { amount: null, ambiguous: false, reason: 'No valid amount found.' };
}

function extractCustomer(normalizedText, knownCustomers = []) {
  const customerLookup = new Map();
  for (const c of knownCustomers) {
    const name = typeof c === 'string' ? c : c?.name;
    if (name) {
      customerLookup.set(name.trim().toLowerCase(), {
        id: typeof c === 'object' ? c.id ?? null : null,
        name: name.trim(),
      });
    }
  }

  const tokens = normalizedText
    .replace(/[.,!?;:'"()₹।]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  // 1. Direct or postposition-stripped match against known customers (Latin + Devanagari)
  for (const rawToken of tokens) {
    const stripped = stripDevanagariSuffix(rawToken);
    if (!stripped || /^\d+$/.test(stripped)) continue;

    const directKnown = customerLookup.get(stripped.toLowerCase());
    if (directKnown) {
      return {
        customerId: directKnown.id,
        customerName: directKnown.name,
        customerMatched: true,
      };
    }

    const mappedDevanagari = DEVANAGARI_NAME_MAP[stripped];
    if (mappedDevanagari) {
      const known = customerLookup.get(mappedDevanagari.toLowerCase());
      return {
        customerId: known?.id ?? null,
        customerName: known?.name ?? mappedDevanagari,
        customerMatched: Boolean(known),
      };
    }

    if (/[\u0900-\u097F]/.test(stripped) && !STOPWORDS.has(stripped)) {
      const transliterated = transliterateDevanagariBasic(stripped);
      const known = customerLookup.get(transliterated.toLowerCase());
      if (known) {
        return {
          customerId: known.id,
          customerName: known.name,
          customerMatched: true,
        };
      }
    }
  }

  // 2. Structural pattern extraction for unknown customers (never silently matches wrong person)
  const patterns = [
    /(?:gave|give|to|from|for)\s+([A-Za-z]{2,24})\b/gi,
    /\b([A-Za-z]{2,24})\s+(?:la|ko|ne|kadun|paid|gave|took|borrowed)\b/gi,
    /\b([A-Za-z]{2,24})'s\b/gi,
    /(?:मैंने|मी|मला)\s+([\u0900-\u097F]{2,24})(?:ला|को|ने|कडून)?(?=\s|$|[.,!?;:'"()₹।])/g,
    /([\u0900-\u097F]{2,24})(?:ला|को|कडून|ने|से)(?=\s|$|[.,!?;:'"()₹।])/g,
    /([\u0900-\u097F]{2,24})\s+(?:ने|से|को|ला|कडून)(?=\s|$|[.,!?;:'"()₹।])/g,
  ];

  for (const regex of patterns) {
    for (const match of normalizedText.matchAll(regex)) {
      if (match && match[1]) {
        const rawCandidate = stripDevanagariSuffix(match[1]);
        const lower = rawCandidate.toLowerCase();
        if (!rawCandidate || STOPWORDS.has(lower) || STOPWORDS.has(rawCandidate)) {
          continue;
        }
        if (/[\u0900-\u097F]/.test(rawCandidate)) {
          const mapped =
            DEVANAGARI_NAME_MAP[rawCandidate] || transliterateDevanagariBasic(rawCandidate);
          const known = customerLookup.get(mapped.toLowerCase());
          return {
            customerId: known?.id ?? null,
            customerName: known?.name ?? mapped,
            customerMatched: Boolean(known),
          };
        }
        const title = toTitleCase(rawCandidate);
        const known = customerLookup.get(title.toLowerCase());
        return {
          customerId: known?.id ?? null,
          customerName: known?.name ?? title,
          customerMatched: Boolean(known),
        };
      }
    }
  }

  return {
    customerId: null,
    customerName: null,
    customerMatched: false,
  };
}

function detectTransactionType(normalizedText) {
  const lower = normalizedText.toLowerCase();

  // Explicit credit signals take high priority when accompanied by credit terms
  const hasCreditKeyword =
    /\b(credit|udhar|udhari|udharivar|udharichi|baaki|khate|on credit)\b/i.test(lower) ||
    /(उधार|उधारी|उधारीवर|उधारीची|खात्यात|बाकी)/.test(normalizedText);

  const hasPaymentKeyword =
    /\b(paid me|payment received|received from|got from|collected from|paid back|settled|jama|aale|milale|parat|vasool)\b/i.test(
      lower
    ) ||
    /\b(received|got|collected|payment)\b.*\bfrom\b/i.test(lower) ||
    /(आले|मिळाले|मिले|जमा|भरले|परत|लौटाए|वापस|कडून)/.test(normalizedText);

  const hasCustomerNeGave =
    !/\b(i|mi|maine|humne)\b/i.test(lower) &&
    !/^(आज\s+)?(मी|मैंने|हमने)/.test(normalizedText) &&
    (/\b[a-z]+\s+ne\b.*\b(dile|diya|diye|paid)\b/i.test(lower) ||
      /[\u0900-\u097F]+\s*ने(?=\s|$).*(दिले|दिलं|दिया|दिए)/.test(normalizedText) ||
      (/\b[a-z]+\s+paid\b/i.test(lower) && !hasCreditKeyword));

  const hasStrongExpenseKeyword =
    /\b(expense|expenses|kharch|kharcha|spent|rent|electricity|restock|petrol|diesel|salary|wages|transport)\b/i.test(
      lower
    ) || /(खर्च|खर्चा|भाडे|भाड़ा|किराया|लाईट बिल|बिजली)/.test(normalizedText);

  const hasBillExpenseKeyword =
    (/\bbill\b/i.test(lower) || /बिल/.test(normalizedText)) &&
    !hasPaymentKeyword &&
    !hasCustomerNeGave;

  const hasExpenseKeyword = hasStrongExpenseKeyword || hasBillExpenseKeyword;

  const hasCreditGivingCue =
    /\b(gave|give|took|borrowed)\b/i.test(lower) ||
    /\b[a-z]+\s+(la|ko)\b/i.test(lower) ||
    /([\u0900-\u097F]+)(ला|\s+को)(?=\s|$|[.,!?;:'"()₹।])/.test(normalizedText) ||
    /(दिला|दिली|दिले|दिया|दिए|नेला|नेले|घेतला|घेतले|लिया|लिए)/.test(normalizedText);

  const hasCashSaleKeyword =
    /\b(cash sale|counter sale|sold for cash|rokh|nagad)\b/i.test(lower) ||
    /(रोख|नगद|विक्री|बिक्री|बेचा|विकला|विकली)/.test(normalizedText) ||
    (/\b(sale|sold)\b/i.test(lower) &&
      !hasCreditKeyword &&
      !hasPaymentKeyword &&
      !hasExpenseKeyword &&
      !hasCreditGivingCue &&
      !/\bto\s+[a-z]+\b/i.test(lower));

  if (hasExpenseKeyword && !hasCreditKeyword) {
    return { type: 'expense', confidence: 'high' };
  }

  if (hasCreditKeyword) {
    return { type: 'credit_sale', confidence: 'high' };
  }

  if (hasPaymentKeyword || hasCustomerNeGave) {
    return { type: 'payment_received', confidence: 'high' };
  }

  if (hasCashSaleKeyword) {
    return { type: 'sale', confidence: 'high' };
  }

  if (hasCreditGivingCue) {
    return { type: 'credit_sale', confidence: 'medium' };
  }

  return { type: null, confidence: 'low' };
}

function buildDescription(normalizedText, type) {
  const lower = normalizedText.toLowerCase();
  const hasGoods =
    /\b(goods|items|ration|groceries|rice|wheat|oil|sugar|milk|tea|flour|mal|maal|saman)\b/i.test(
      lower
    ) || /(माल|सामान|किराणा)/.test(normalizedText);

  switch (type) {
    case 'credit_sale':
      return hasGoods ? 'Goods sold on credit' : 'Credit sale recorded';
    case 'payment_received':
      return 'Payment received from customer';
    case 'expense':
      return 'Shop expense recorded';
    case 'sale':
      return hasGoods ? 'Goods sold (cash sale)' : 'Cash sale recorded';
    default:
      return 'Transaction recorded';
  }
}

function extractTransactionDate(normalizedText) {
  const date = new Date();
  const lower = normalizedText.toLowerCase();
  if (/\byesterday\b|\bkal\b|काल|कल/.test(lower)) {
    date.setDate(date.getDate() - 1);
  }
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function parseTransactionSpeech(rawTranscript, knownCustomers = []) {
  const transcript = String(rawTranscript || '').trim();
  if (!transcript) {
    return {
      isValid: false,
      needsClarification: true,
      transcript: '',
      customerId: null,
      customerName: null,
      customerMatched: false,
      amount: null,
      type: null,
      description: '',
      currency: 'INR',
      transactionDate: extractTransactionDate(''),
      missingFields: ['transcript'],
      clarificationMessage: 'Please speak or enter a transaction sentence first.',
    };
  }

  const normalized = normalizeDigits(transcript);
  const amountResult = extractAmount(normalized);
  const rawCustomerResult = extractCustomer(normalized, knownCustomers);
  const typeResult = detectTransactionType(normalized);
  const customerResult =
    typeResult.type === 'expense' && !rawCustomerResult.customerMatched
      ? { customerId: null, customerName: null, customerMatched: false }
      : rawCustomerResult;
  const transactionDate = extractTransactionDate(normalized);

  const missingFields = [];
  const issues = [];

  if (!typeResult.type) {
    missingFields.push('type');
    issues.push('Could not determine transaction type (credit sale, payment received, sale, or expense).');
  }

  if (amountResult.amount === null) {
    missingFields.push('amount');
    issues.push(amountResult.reason || 'Could not identify a valid amount.');
  }

  const requiresCustomer =
    typeResult.type === 'credit_sale' ||
    typeResult.type === 'payment_received' ||
    typeResult.type === null;

  if (requiresCustomer && !customerResult.customerName) {
    missingFields.push('customerName');
    issues.push('Could not identify the customer name.');
  } else if (requiresCustomer && customerResult.customerName && !customerResult.customerMatched) {
    issues.push(
      `Customer "${customerResult.customerName}" was not found in your customer list. Select an existing customer or add them first.`
    );
  }

  const needsClarification =
    missingFields.length > 0 ||
    amountResult.ambiguous ||
    (requiresCustomer && !customerResult.customerMatched);

  const description = buildDescription(normalized, typeResult.type);

  return {
    isValid: !needsClarification,
    needsClarification,
    transcript,
    customerId: customerResult.customerId,
    customerName: customerResult.customerName,
    customerMatched: customerResult.customerMatched,
    amount: amountResult.amount,
    type: typeResult.type,
    description,
    currency: 'INR',
    transactionDate,
    missingFields,
    clarificationMessage:
      issues.length > 0
        ? issues.join(' ')
        : null,
  };
}
