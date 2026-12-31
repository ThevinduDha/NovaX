// IDs are stable across languages. Match complete phrases, longest first.
const terms = {
  batik: {
    saree: 'saree|sarees|sari|saris|සාරි|සාරිය|සාරි‍ය|சேலை|சேலைகள்|சாரி|புடவை',
    shirt: 'shirt|shirts|blouse|ෂර්ට්|කමිසය|කමිස|சட்டை',
    dress: 'dress|dresses|gown|ගවුම|ගවුම්|ஆடை',
    scarf: 'scarf|scarves|ස්කාෆ්|கழுத்துத் துணி',
    sarong: 'sarong|sarongs|සරම|සරම්|சாரம்|லுங்கி',
    wallHanging: 'wall hanging|wall hangings|tapestry|බිත්ති සැරසිලි|சுவர் அலங்காரம்',
    shawl: 'shawl|shawls|ශාලුව|சால்வை',
    runner: 'table runner|table runners',
  },
  crochet: {
    bag: 'bag|bags|tote|handbag|purse|බෑග්|බෑගය|බෑග් එක|මල්ල|පසුම්බිය|பை|கைப்பை|தோள்பை',
    blanket: 'blanket|blankets|බ්ලැන්කට්|போர்வை',
    toy: 'toy|toys|amigurumi|සෙල්ලම් බඩු|பொம்மை',
    mat: 'mat|mats|doily|පැදුර|பாய்',
    hat: 'hat|beanie|cap|තොප්පිය|தொப்பி',
  },
  wood: {
    mask: 'mask|masks|වෙස් මුහුණ|වෙස්මුහුණ|වෙස් මුහුණු|වෙස්මුහුණු|முகமூடி',
    figurine:
      'figurine|figurines|statue|sculpture|elephant|carving|අලියා|ඇතා|අලි|ප්‍රතිමාව|யானை|சிலை',
    bowl: 'bowl|bowls|බඳුන|கிண்ணம்',
    spoon: 'spoon|spoons|හැන්ද|கரண்டி',
    box: 'box|boxes|පෙට්ටිය|பெட்டி',
  },
  pottery: {
    flowerPot:
      'flower pot|flower pots|flowerpot|planter|plant pot|මල් පෝච්චිය|මල් පෝච්චි|பூந்தொட்டி|பூ தொட்டி|மலர் தொட்டி',
    vase: 'vase|vases|මල් බඳුන|මල් බදුන|பூச்சாடி|மலர்க்குவளை',
    bowl: 'bowl|bowls|පාත්‍රය|கிண்ணம்',
    cup: 'cup|cups|mug|mugs|කෝප්පය|கோப்பை',
    plate: 'plate|plates|පිඟාන|தட்டு',
  },
  jewellery: {
    necklace: 'necklace|necklaces|මාලය|மாலை',
    bracelet: 'bracelet|bangle|වළල්ල|வளையல்',
    pendant: 'pendant|පෙන්ඩන්ට්|பதக்கம்',
    earrings: 'earring|earrings|කරාබු|காதணி',
    ring: 'ring|rings|මුද්ද|மோதிரம்',
  },
  spices: {
    cinnamonSticks:
      'cinnamon sticks|cinnamon stick|cinnamon quills|cinnamon bark|කුරුඳු කූරු|කුරුඳු පොතු|இலவங்கப்பட்டை|பட்டை குச்சிகள்|இலவங்கப்பட்டை குச்சிகள்',
    cinnamonPowder:
      'cinnamon powder|ground cinnamon|කුරුඳු කුඩු|பட்டை தூள்|இலவங்கப்பட்டை தூள்',
    pepper: 'pepper|peppercorns|ගම්මිරිස්|மிளகு',
    turmeric: 'turmeric|කහ|மஞ்சள்',
    cardamom: 'cardamom|එනසාල්|ஏலக்காய்',
    cloves: 'cloves|කරාබු නැටි|கிராம்பு',
  },
  tea: {
    greenTea: 'green tea|green loose tea|හරිත තේ|பச்சை தேயிலை|பச்சை தேநீர்',
    blackTea: 'black tea|black breakfast tea|කළු තේ|கருப்பு தேநீர்|கருப்பு தேயிலை',
    whiteTea: 'white tea|silver tips|සුදු තේ|வெள்ளை தேயிலை',
    gingerTea: 'ginger tea|ඉඟුරු තේ|இஞ்சி தேநீர்',
    oolong: 'oolong|ஊலாங்|ඌලොන්ග්',
  },
  herbal: {
    soap: 'soap|soaps|සබන්|சோப்பு',
    balm: 'balm|බාම්|தைலம்',
    moringa: 'moringa powder|මුරුංගා කුඩු|முருங்கை தூள்',
    oil: 'oil|තෙල්|எண்ணெய்',
    gel: 'gel|ජෙල්|ஜெல்',
  },
  other: {
    basket: 'basket|baskets|කූඩය|கூடை',
    wallet: 'wallet|පසුම්බිය|பணப்பை',
    notebook: 'notebook|journal|සටහන් පොත|குறிப்பேடு',
    bag: 'bag|bags|tote|බෑගය|பை',
    candle: 'candle|candles|ඉටිපන්දම|மெழுகுவர்த்தி',
  },
};
function normalize(s: string) {
  return (
    ' ' +
    s
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[\u200c\u200d]/g, '')
      .replace(/[^\p{L}\p{M}]+/gu, ' ')
      .trim() +
    ' '
  );
}
const rules = new Map(
  Object.entries(terms).map(([category, types]) => [
    category,
    Object.entries(types)
      .flatMap(([id, names]) =>
        names.split('|').map((name) => ({ id, name: normalize(name) })),
      )
      .sort((a, b) => b.name.length - a.name.length),
  ]),
);
export function productType(category: string, title: string, description = '') {
  const options = rules.get(category) ?? [];
  for (const field of [title, description]) {
    const text = normalize(field);
    const match = options.find(({ name }) => text.includes(name));
    if (match) return match.id;
  }
  return null;
}
