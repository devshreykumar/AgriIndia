import type { LanguageCode } from '@/types/domain';

type Dictionary = Record<string, string>;

export const LANGUAGE_LABELS: { code: LanguageCode; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'or', label: 'ଓଡ଼ିଆ' },
];

export const TRANSLATIONS: Record<LanguageCode, Dictionary> = {
  en: {
    tagline: 'Empowering Farmers. Connecting India.',
    heroHeadline: 'From Indian Farms to Your Home',
    heroSubheading:
      'Buy fresh produce directly from verified farmers, source certified farm inputs, and rent agricultural machinery on one transparent marketplace.',
    shopFreshProduce: 'Shop Fresh Produce',
    sellYourHarvest: 'Sell Your Harvest',
    exploreEquipment: 'Explore Farm Equipment',
    navProduce: 'Produce',
    navEssentials: 'Essentials',
    navMachinery: 'Machinery',
    navMandi: 'Mandi Prices',
    navSchemes: 'Schemes',
    searchPlaceholder: 'Search vegetables, rice, seeds, tractors, or farmer...',
    addToCart: 'Add to Cart',
    buyNow: 'Buy Now',
    organicBadge: 'Organic',
    demoNotice:
      'Sample listings, mandi rates, and simulated logistics shown for marketplace evaluation.',
  },
  hi: {
    tagline: 'किसानों को सशक्त बनाना। भारत को जोड़ना।',
    heroHeadline: 'भारतीय खेतों से सीधे आपके घर तक',
    heroSubheading:
      'सीधे सत्यापित किसानों से ताज़ा उपज खरीदें, प्रमाणित कृषि सामग्री प्राप्त करें और कृषि मशीनरी किराए पर लें।',
    shopFreshProduce: 'ताज़ा उपज खरीदें',
    sellYourHarvest: 'अपनी फसल बेचें',
    exploreEquipment: 'कृषि उपकरण देखें',
    navProduce: 'ताज़ा उपज',
    navEssentials: 'कृषि सामग्री',
    navMachinery: 'मशीनरी',
    navMandi: 'मंडी भाव',
    navSchemes: 'सरकारी योजनाएं',
    searchPlaceholder: 'सब्जियां, चावल, बीज, ट्रैक्टर या किसान खोजें...',
    addToCart: 'कार्ट में जोड़ें',
    buyNow: 'अभी खरीदें',
    organicBadge: 'जैविक',
    demoNotice:
      'मूल्यांकन के लिए नमूना उत्पाद, मंडी भाव और सिम्युलेटेड लॉजिस्टिक्स दिखाए जा रहे हैं।',
  },
  or: {
    tagline: 'କୃଷକଙ୍କୁ ସଶକ୍ତ କରିବା। ଭାରତକୁ ଯୋଡ଼ିବା।',
    heroHeadline: 'ଭାରତୀୟ କ୍ଷେତରୁ ସିଧାସଳଖ ଆପଣଙ୍କ ଘରକୁ',
    heroSubheading:
      'ଯାଞ୍ଚ ହୋଇଥିବା ଚାଷୀଙ୍କଠାରୁ ସିଧାସଳଖ ତାଜା ଫସଲ କିଣନ୍ତୁ, ପ୍ରମାଣିତ ଚାଷ ସାମଗ୍ରୀ ପାଆନ୍ତୁ ଏବଂ କୃଷି ଯନ୍ତ୍ରପାତି ଭଡ଼ାରେ ନିଅନ୍ତୁ।',
    shopFreshProduce: 'ତାଜା ଫସଲ କିଣନ୍ତୁ',
    sellYourHarvest: 'ଆପଣଙ୍କ ଫସଲ ବିକ୍ରି କରନ୍ତୁ',
    exploreEquipment: 'କୃଷି ଯନ୍ତ୍ରପାତି ଦେଖନ୍ତୁ',
    navProduce: 'ତାଜା ଫସଲ',
    navEssentials: 'ଚାଷ ସାମଗ୍ରୀ',
    navMachinery: 'ଯନ୍ତ୍ରପାତି',
    navMandi: 'ମଣ୍ଡି ଦର',
    navSchemes: 'ସରକାରୀ ଯୋଜନା',
    searchPlaceholder: 'ପନିପରିବା, ଚାଉଳ, ବିହନ, ଟ୍ରାକ୍ଟର କିମ୍ବା ଚାଷୀ ଖୋଜନ୍ତୁ...',
    addToCart: 'କାର୍ଟରେ ଯୋଡ଼ନ୍ତୁ',
    buyNow: 'ଏବେ କିଣନ୍ତୁ',
    organicBadge: 'ଜୈବିକ',
    demoNotice:
      'ମୂଲ୍ୟାଙ୍କନ ପାଇଁ ନମୁନା ତାଲିକା, ମଣ୍ଡି ଦର ଏବଂ ସିମୁଲେଟେଡ୍ ଲଜିଷ୍ଟିକ୍ସ ପ୍ରଦର୍ଶିତ ହେଉଛି।',
  },
};
