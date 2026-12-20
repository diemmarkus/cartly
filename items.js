// Aisles and item icons. A new item gets its aisle and emoji from the first keyword that
// matches its name (English and German). Aisles are listed in a typical walk through a
// supermarket, so a list grouped by aisle reads in shopping order.

export const CATS = ["produce", "bakery", "dairy", "meat", "deli", "frozen", "pantry", "breakfast", "drinks", "snacks", "household", "care", "baby", "pets", "other"];
export const CAT_ICON = { produce: "🥦", bakery: "🥖", dairy: "🧀", meat: "🥩", deli: "🥪", frozen: "🧊", pantry: "🍝", breakfast: "🥣", drinks: "🥤", snacks: "🍫", household: "🧻", care: "🧴", baby: "🍼", pets: "🐾", other: "🛒" };
export const DEFAULT_ICON = "🛒";

// [aisle, emoji, keywords…] — English and German (incl. Austrian) words. A keyword matches the start
// of any word in the name ("tomaten" matches "tomat"); see guess() for how ties are resolved.
const RULES = [
  // Fruit
  ["produce", "🍎", "apple", "apfel", "äpfel"],
  ["produce", "🍌", "banana", "banane"],
  ["produce", "🍋", "lemon", "zitrone", "lime", "limette"],
  ["produce", "🍊", "orange", "mandarin", "clementine", "satsuma", "grapefruit", "pomelo"],
  ["produce", "🍇", "grape", "traube", "weintraube"],
  ["produce", "🍓", "strawberr", "erdbeer"],
  ["produce", "🫐", "blueberr", "heidelbeer", "blaubeer", "berry", "berries", "beere", "himbeer", "raspberr", "brombeer", "blackberr", "johannisbeer", "ribisel", "currant", "cranberr", "preiselbeer"],
  ["produce", "🍒", "cherr", "kirsche", "kirschen", "weichsel"],
  ["produce", "🍐", "pear", "birne"],
  ["produce", "🍑", "peach", "pfirsich", "nektarine", "nectarine", "apricot", "marille", "aprikose"],
  ["produce", "🍑", "plum", "pflaume", "zwetschke", "zwetschge"],
  ["produce", "🍉", "watermelon", "wassermelone"],
  ["produce", "🍈", "melon", "melone", "honigmelone", "cantaloupe"],
  ["produce", "🍍", "pineapple", "ananas"],
  ["produce", "🥭", "mango"],
  ["produce", "🥝", "kiwi"],
  ["produce", "🥥", "coconut", "kokos"],
  ["produce", "🍈", "papaya", "passion fruit", "maracuja", "granatapfel", "pomegranate", "feige", "fig", "dattel", "date"],
  ["produce", "🥑", "avocado"],
  ["produce", "🍎", "fruit", "obst"],
  // Vegetables
  ["produce", "🍅", "tomat", "paradeis", "cherry tomat", "cocktailtomat"],
  ["produce", "🥒", "cucumber", "gurke", "gurken", "essiggurk", "pickle"],
  ["produce", "🥒", "zucchini", "courgette"],
  ["produce", "🍆", "aubergine", "eggplant", "melanzani"],
  ["produce", "🥕", "carrot", "karotte", "möhre", "rübe", "rote rübe", "beetroot", "rote bete", "pastinake", "parsnip"],
  ["produce", "🥔", "potato", "kartoffel", "erdäpfel", "erdapfel", "süßkartoffel", "sweet potato"],
  ["produce", "🧅", "onion", "zwiebel", "shallot", "schalotte", "jungzwiebel", "frühlingszwiebel", "spring onion", "scallion", "leek", "lauch", "porree"],
  ["produce", "🧄", "garlic", "knoblauch", "knofi"],
  ["produce", "🌶️", "chili", "chilli", "pfefferoni", "pepperoni", "jalapeño", "jalapeno"],
  ["produce", "🫑", "paprika", "bell pepper", "pepper red", "red pepper", "green pepper"],
  ["produce", "🥬", "salad", "salat", "lettuce", "eisberg", "iceberg", "vogerl", "feldsalat", "rucola", "ruccola", "rocket", "endivie", "chicorée", "radicchio"],
  ["produce", "🥬", "spinach", "spinat", "mangold", "chard", "kale", "grünkohl", "kohl", "cabbage", "kraut", "weißkraut", "rotkraut", "chinakohl", "pak choi", "bok choy", "wirsing", "kohlsprossen", "rosenkohl", "brussels"],
  ["produce", "🥦", "broccoli", "brokkoli", "karfiol", "cauliflower", "blumenkohl", "kohlrabi"],
  ["produce", "🍄", "mushroom", "pilz", "champignon", "schwammerl", "eierschwammerl", "pfifferling", "steinpilz", "shiitake"],
  ["produce", "🌽", "corn", "mais", "zuckermais"],
  ["produce", "🫛", "peas", "erbsen", "fisolen", "green beans", "grüne bohnen", "zuckerschoten", "edamame"],
  ["produce", "🥬", "celery", "sellerie", "fenchel", "fennel", "spargel", "asparagus", "artischocke", "artichoke", "radieschen", "radish", "rettich", "kren", "meerrettich", "horseradish"],
  ["produce", "🎃", "kürbis", "pumpkin", "squash", "butternut", "hokkaido"],
  ["produce", "🌿", "herb", "kräuter", "basil", "basilikum", "petersilie", "parsley", "schnittlauch", "chives", "dill", "minze", "mint", "koriander", "coriander", "cilantro", "rosmarin", "rosemary", "thymian", "thyme", "oregano", "salbei", "sage"],
  ["produce", "🫚", "ingwer", "ginger", "kurkuma frisch"],
  ["produce", "🥗", "vegetable", "gemüse", "veggies", "suppengrün", "wurzelgemüse"],
  // Bakery
  ["bakery", "🥐", "croissant", "kipferl", "gipfel", "buttercroissant", "plunder", "danish"],
  ["bakery", "🥨", "brezel", "pretzel", "breze", "laugen"],
  ["bakery", "🥖", "baguette", "semmel", "semmeln", "weckerl", "roll", "rolls", "brötchen", "bun", "buns", "ciabatta", "kaisersemmel", "salzstangerl"],
  ["bakery", "🍞", "bread", "brot", "toast", "toastbrot", "loaf", "vollkornbrot", "schwarzbrot", "roggenbrot", "sourdough", "sauerteig", "bauernbrot", "wrap", "wraps", "tortilla", "pita", "fladenbrot", "naan", "knäckebrot", "crispbread"],
  ["bakery", "🍰", "cake", "kuchen", "torte", "muffin", "donut", "doughnut", "krapfen", "strudel", "kekse vom bäcker", "brownie", "cupcake", "biskotten", "ladyfinger", "zwieback"],
  // Dairy & eggs
  ["dairy", "🥛", "milk", "milch", "vollmilch", "halbfett", "laktosefrei", "buttermilch", "buttermilk"],
  ["dairy", "🥛", "hafermilch", "oat milk", "oatly", "sojamilch", "soy milk", "mandelmilch", "almond milk", "reismilch", "pflanzenmilch", "haferdrink", "sojadrink"],
  ["dairy", "🧈", "butter", "margarine", "rama", "ghee"],
  ["dairy", "🧀", "cheese", "käse", "mozzarella", "parmesan", "parmigiano", "grana", "gouda", "feta", "schafkäse", "emmentaler", "emmental", "cheddar", "brie", "camembert", "gorgonzola", "bergkäse", "edamer", "frischkäse", "cream cheese", "philadelphia", "mascarpone", "ricotta", "hüttenkäse", "cottage", "halloumi", "raclette", "streukäse", "reibkäse", "grated cheese", "scheibletten", "gruyère", "gruyere", "pecorino", "manchego", "burrata"],
  ["dairy", "🥚", "egg", "eggs", "eier", "ei", "freilandeier", "bio eier"],
  ["dairy", "🥣", "yogurt", "yoghurt", "joghurt", "jogurt", "naturjoghurt", "fruchtjoghurt", "skyr", "kefir", "ayran"],
  ["dairy", "🥛", "quark", "topfen", "cream", "sahne", "schlagobers", "schlagsahne", "obers", "kochobers", "rahm", "sauerrahm", "sour cream", "creme fraiche", "crème fraîche", "schmand", "pudding", "vanillepudding", "milchreis"],
  // Meat & fish
  ["meat", "🍗", "chicken", "hähnchen", "hendl", "huhn", "hühner", "hühnerbrust", "putenbrust", "pute", "turkey", "chicken breast", "chicken wings", "drumsticks", "keulen", "ente", "duck"],
  ["meat", "🥩", "beef", "rind", "rindfleisch", "steak", "pork", "schwein", "schweinefleisch", "schnitzel", "kotelett", "faschiert", "faschiertes", "hack", "hackfleisch", "mince", "minced", "ground beef", "meat", "fleisch", "lamm", "lamb", "kalb", "veal", "gulasch", "goulash", "braten", "roast", "filet", "tafelspitz", "ribs", "rippchen", "spareribs"],
  ["meat", "🌭", "sausage", "wurst", "würstel", "würstchen", "frankfurter", "wiener", "bratwurst", "käsekrainer", "debreziner", "chorizo", "hot dog", "leberkäse", "fleischkäse", "burger patties", "patties"],
  ["meat", "🐟", "fish", "fisch", "salmon", "lachs", "räucherlachs", "tuna", "thunfisch", "forelle", "trout", "kabeljau", "cod", "dorsch", "pangasius", "zander", "saibling", "hering", "herring", "matjes", "sardine", "sardellen", "anchov", "makrele", "mackerel", "tintenfisch", "squid", "calamari"],
  ["meat", "🦐", "shrimp", "garnele", "garnelen", "prawn", "scampi", "crevetten", "mussels", "muscheln", "seafood", "meeresfrüchte"],
  ["meat", "🌱", "tofu", "tempeh", "seitan", "veggie burger", "vegan burger", "beyond", "fleischersatz", "plant-based", "falafel"],
  // Deli
  ["deli", "🥓", "bacon", "speck", "frühstücksspeck", "schinken", "ham", "kochschinken", "rohschinken", "prosciutto", "parmaschinken", "serrano", "salami", "aufschnitt", "extrawurst", "mortadella", "pastrami", "pute aufschnitt", "putenschinken", "leberwurst", "leberpastete", "pâté", "pastete", "aufstrich", "liptauer"],
  ["deli", "🫒", "olive", "oliven", "antipasti", "pesto", "hummus", "humus", "tzatziki", "dip", "guacamole", "salsa", "sun-dried", "getrocknete tomaten", "kapern", "capers"],
  ["deli", "🥪", "sandwich", "sushi", "fertigsalat", "nudelsalat", "kartoffelsalat", "potato salad", "coleslaw", "krautsalat"],
  // Frozen
  ["frozen", "🍦", "ice cream", "eis", "eiscreme", "gelato", "magnum", "cornetto", "sorbet", "eislutscher"],
  ["frozen", "🍕", "pizza", "tiefkühlpizza", "frozen pizza"],
  ["frozen", "🍟", "pommes", "fries", "chips frozen", "kroketten", "croquettes", "rösti", "hash brown", "wedges"],
  ["frozen", "🧊", "frozen", "tiefkühl", "tk", "ice cube", "eiswürfel", "fischstäbchen", "fish fingers", "fish sticks", "tk gemüse", "frozen veg", "frozen peas", "tk erbsen", "tk spinat", "blattspinat", "lasagne tk", "germknödel", "marillenknödel", "tk beeren"],
  // Pantry
  ["pantry", "🍝", "pasta", "nudel", "nudeln", "spaghetti", "penne", "fusilli", "farfalle", "tagliatelle", "rigatoni", "macaroni", "makkaroni", "maccheroni", "linguine", "lasagne", "lasagna", "noodle", "noodles", "gnocchi", "tortellini", "ravioli", "spätzle", "spätzli", "fleckerl", "suppennudeln", "ramen", "udon", "glasnudeln", "reisnudeln"],
  ["pantry", "🍚", "rice", "reis", "basmati", "jasmin", "risotto", "risottoreis", "sushireis", "couscous", "quinoa", "bulgur", "polenta", "grieß", "semolina", "hirse", "millet", "buchweizen", "buckwheat"],
  ["pantry", "🥫", "can", "cans", "dose", "konserve", "canned", "tinned", "tomatensauce", "passata", "passierte", "tomatenmark", "tomato paste", "tomato puree", "gehackte tomaten", "chopped tomatoes", "pelati", "sauce", "soße", "sugo", "pasta sauce", "beans", "bohnen", "kidney", "kidneybohnen", "baked beans", "kichererbsen", "chickpea", "lentil", "linsen", "soup", "suppe", "suppenwürfel", "mais dose", "thunfisch dose", "kokosmilch", "coconut milk"],
  ["pantry", "🫙", "ketchup", "mayo", "mayonnaise", "mustard", "senf", "estragon", "remoulade", "soy sauce", "sojasauce", "sojasoße", "worcester", "tabasco", "sriracha", "bbq", "barbecue", "dressing", "balsamico", "balsamic", "curry paste", "currypaste", "fish sauce", "hoisin", "teriyaki", "sambal", "harissa", "chutney", "relish"],
  ["pantry", "🫒", "oil", "öl", "olivenöl", "olive oil", "sonnenblumenöl", "sunflower oil", "rapsöl", "rapeseed", "canola", "kürbiskernöl", "sesamöl", "vinegar", "essig", "apfelessig", "weinessig", "frying oil", "bratöl"],
  ["pantry", "🧂", "salt", "salz", "meersalz", "pepper", "pfeffer", "spice", "spices", "gewürz", "gewürze", "zimt", "cinnamon", "paprikapulver", "kurkuma", "turmeric", "kreuzkümmel", "cumin", "kümmel", "muskat", "nutmeg", "curry", "currypulver", "chilipulver", "chili flakes", "oregano getrocknet", "lorbeer", "bay leaves", "vanille", "vanilla", "vanillezucker", "nelken", "cloves", "kardamom", "brühe", "bouillon", "stock", "suppenpulver", "gemüsebrühe", "rindsuppe", "maggi", "knorr"],
  ["pantry", "🌾", "flour", "mehl", "vollkornmehl", "dinkelmehl", "sugar", "zucker", "staubzucker", "puderzucker", "icing sugar", "brauner zucker", "brown sugar", "rohrzucker", "yeast", "hefe", "germ", "trockengerm", "trockenhefe", "backpulver", "baking powder", "baking soda", "natron", "speisestärke", "maizena", "cornstarch", "gelatine", "kakao", "cocoa", "kuvertüre", "backschokolade", "streusel", "sprinkles", "mandeln gemahlen", "ground almonds", "nüsse gerieben", "rosinen", "raisins", "breadcrumbs", "semmelbrösel", "paniermehl", "brösel"],
  ["pantry", "🥜", "nuts", "nüsse", "nuss", "walnut", "walnuss", "walnüsse", "hazelnut", "haselnuss", "haselnüsse", "almond", "mandel", "mandeln", "cashew", "pistazie", "pistachio", "pinienkerne", "pine nuts", "sonnenblumenkerne", "kürbiskerne", "pumpkin seeds", "sesam", "sesame", "chiasamen", "chia", "leinsamen", "flaxseed", "trockenobst", "dried fruit", "datteln", "cranberries getrocknet"],
  // Breakfast
  ["breakfast", "🍯", "honey", "honig", "jam", "marmelade", "konfitüre", "jelly", "nutella", "nougatcreme", "peanut butter", "erdnussbutter", "erdnussmus", "sirup", "syrup", "maple", "ahornsirup", "agave", "agavendicksaft"],
  ["breakfast", "🥣", "cereal", "cerealien", "müsli", "muesli", "cornflakes", "frosties", "oats", "porridge", "haferflocken", "oatmeal", "granola", "knuspermüsli", "crunchy", "smacks", "cheerios"],
  ["breakfast", "☕", "coffee", "kaffee", "espresso", "kaffeebohnen", "coffee beans", "ground coffee", "kapseln", "capsules", "nespresso", "pads", "instant coffee", "löskaffee", "nescafé", "nescafe"],
  ["breakfast", "🍵", "tea", "tee", "teebeutel", "tea bags", "grüntee", "green tea", "schwarztee", "black tea", "früchtetee", "kräutertee", "kamille", "chamomile", "pfefferminztee", "earl grey", "chai", "matcha", "rooibos"],
  ["breakfast", "🥞", "pancake", "palatschinken", "pfannkuchen", "waffle mix", "crêpe", "crepe"],
  // Drinks
  ["drinks", "💧", "water", "wasser", "mineral", "mineralwasser", "sprudel", "sparkling water", "still water", "stilles wasser", "soda water", "sodawasser", "römerquelle", "vöslauer", "gasteiner"],
  ["drinks", "🧃", "juice", "saft", "orangensaft", "apfelsaft", "orange juice", "apple juice", "multivitamin", "smoothie", "nektar", "nectar", "sirup", "holunder", "himbeersirup", "cordial", "squash drink", "apfelsaft gespritzt"],
  ["drinks", "🍺", "beer", "bier", "radler", "lager", "pils", "pilsner", "märzen", "weißbier", "weizen", "ipa", "ale", "stout", "alkoholfrei bier", "dosenbier", "ottakringer", "stiegl", "gösser", "zipfer"],
  ["drinks", "🍷", "wine", "wein", "rotwein", "weißwein", "rosé", "rose wine", "red wine", "white wine", "grüner veltliner", "veltliner", "zweigelt", "riesling", "blaufränkisch", "glühwein", "mulled wine"],
  ["drinks", "🍾", "prosecco", "sekt", "champagne", "champagner", "cava", "frizzante", "spritzer", "aperol", "hugo"],
  ["drinks", "🥃", "whisky", "whiskey", "vodka", "wodka", "gin", "rum", "schnaps", "obstler", "tequila", "liqueur", "likör", "jägermeister", "baileys", "campari", "martini", "vermouth", "wermut", "tonic", "tonic water"],
  ["drinks", "🥤", "cola", "coke", "coca", "pepsi", "limo", "limonade", "lemonade", "soda", "sprite", "fanta", "almdudler", "eistee", "iced tea", "icetea", "ice tea", "energy", "red bull", "redbull", "mate", "club mate", "kombucha", "ginger ale", "ginger beer", "spezi", "skiwasser", "isotonic", "gatorade", "powerade"],
  // Snacks & sweets
  ["snacks", "🍫", "chocolate", "schoko", "schokolade", "milka", "lindt", "ritter sport", "kinder", "toblerone", "praline", "pralinen", "mozartkugel", "riegel", "bar", "bars", "snickers", "mars", "twix", "kitkat", "bounty", "nutella b-ready"],
  ["snacks", "🍪", "cookie", "cookies", "keks", "kekse", "biscuit", "biscuits", "waffel", "waffeln", "manner", "oreo", "leibniz", "butterkeks", "lebkuchen", "gingerbread", "vanillekipferl", "shortbread", "digestive"],
  ["snacks", "🍿", "chips", "crisps", "kartoffelchips", "pringles", "popcorn", "snack", "snacks", "salzstangen", "soletti", "pretzels snack", "cracker", "crackers", "tortilla chips", "nachos", "erdnussflips", "flips", "reiswaffeln", "rice cakes", "grissini"],
  ["snacks", "🍬", "gummibär", "gummibärchen", "gummy", "haribo", "candy", "sweets", "süßigkeit", "süßigkeiten", "zuckerl", "bonbon", "lakritz", "liquorice", "licorice", "marshmallow", "kaugummi", "chewing gum", "gum", "mentos", "tic tac", "lollipop", "lolli"],
  // Household
  ["household", "🧻", "toilet paper", "klopapier", "toilettenpapier", "loo roll", "küchenrolle", "küchenpapier", "kitchen roll", "paper towel", "paper towels", "taschentuch", "taschentücher", "tissue", "tissues", "tempo", "servietten", "napkins"],
  ["household", "🧽", "sponge", "schwamm", "schwämme", "spülmittel", "geschirrspülmittel", "dish soap", "washing-up liquid", "geschirrspültabs", "dishwasher", "spülmaschine", "spülmaschinentabs", "tabs", "klarspüler", "rinse aid", "regeneriersalz", "spültuch", "abwaschtuch", "dishcloth"],
  ["household", "🧺", "laundry", "waschmittel", "waschpulver", "detergent", "flüssigwaschmittel", "weichspüler", "softener", "fabric softener", "fleckentferner", "stain remover", "wäscheklammern", "pegs"],
  ["household", "🗑️", "bin bag", "bin bags", "trash bag", "trash bags", "müllsack", "müllsäcke", "müllbeutel", "garbage", "bio sackerl", "biomüllbeutel", "sackerl"],
  ["household", "🧹", "cleaner", "reiniger", "allzweckreiniger", "putzmittel", "bleach", "chlor", "essigreiniger", "badreiniger", "wc reiniger", "toilet cleaner", "glasreiniger", "glass cleaner", "entkalker", "descaler", "scheuermilch", "putztuch", "microfaser", "mikrofaser", "gummihandschuhe", "rubber gloves"],
  ["household", "🔋", "batter", "battery", "batteries", "batterie", "batterien", "light bulb", "glühbirne", "leuchtmittel", "lampe", "kerze", "kerzen", "candle", "candles", "teelichter", "tealights", "feuerzeug", "lighter", "streichhölzer", "matches"],
  ["household", "📦", "alufolie", "aluminium foil", "foil", "tin foil", "frischhaltefolie", "cling film", "backpapier", "baking paper", "gefrierbeutel", "freezer bags", "zip bags", "ziploc", "sandwich bags", "jausensackerl", "strohhalme", "straws", "pappteller", "paper plates", "plastikbecher", "cups"],
  // Personal care
  ["care", "🪥", "toothpaste", "zahnpasta", "zahncreme", "toothbrush", "zahnbürste", "zahnseide", "floss", "mundwasser", "mouthwash", "zahnbürstenköpfe", "aufsteckbürsten"],
  ["care", "🧴", "shampoo", "conditioner", "spülung", "haarspülung", "shower", "duschgel", "shower gel", "body wash", "lotion", "bodylotion", "body lotion", "creme", "handcreme", "hand cream", "gesichtscreme", "face cream", "nivea", "sonnencreme", "sunscreen", "sonnenschutz", "after sun", "deo", "deodorant", "antitranspirant", "haargel", "hair gel", "haarspray", "hairspray", "lippenpflege", "lip balm", "labello", "vaseline"],
  ["care", "🧼", "soap", "seife", "handseife", "flüssigseife", "hand soap", "hand wash", "desinfektion", "sanitizer"],
  ["care", "💊", "medicine", "medikament", "medikamente", "pills", "tabletten", "vitamin", "vitamine", "vitamins", "magnesium", "plaster", "pflaster", "band-aid", "ibuprofen", "aspirin", "paracetamol", "mexalen", "nasenspray", "nose spray", "hustensaft", "cough syrup", "halstabletten", "lozenges", "thermometer", "kondome", "condoms"],
  ["care", "🪒", "razor", "rasierer", "rasierklingen", "rasierschaum", "shaving", "wattepads", "cotton pads", "wattestäbchen", "cotton buds", "q-tips", "abschminktücher", "makeup remover", "make-up", "makeup", "mascara", "nagellack", "nail polish", "haargummi", "hair ties"],
  ["care", "🩸", "binden", "tampon", "tampons", "pads hygiene", "sanitary", "slipeinlagen", "panty liners", "menstrual", "o.b."],
  // Baby
  ["baby", "🍼", "windel", "windeln", "diaper", "diapers", "nappies", "nappy", "pampers", "feuchttücher", "wet wipes", "baby wipes", "babybrei", "baby food", "gläschen", "babynahrung", "formula", "säuglingsmilch", "pre milch", "folgemilch", "schnuller", "pacifier", "dummy", "babyöl", "baby oil", "wundcreme", "nappy cream", "penaten", "quetschie", "pouch"],
  // Pets
  ["pets", "🐱", "cat food", "katzenfutter", "katzen", "whiskas", "felix", "sheba", "katzenstreu", "cat litter", "litter", "katzensnack"],
  ["pets", "🐶", "dog food", "hundefutter", "hunde", "pedigree", "hundeleckerli", "dog treats", "kauknochen", "gassisackerl", "poop bags", "kotbeutel"],
  ["pets", "🐾", "tierfutter", "pet food", "vogelfutter", "bird seed", "fischfutter", "fish food", "kleintierstreu", "heu", "hay"],
  // Other
  ["other", "💐", "flower", "flowers", "blume", "blumen", "blumenstrauß", "bouquet", "tulpen", "tulips", "rosen", "roses"],
  ["other", "🎁", "geschenk", "gift", "present", "geschenkpapier", "wrapping paper", "karte", "card", "birthday card", "geburtstagskarte"],
  ["other", "🛍️", "tasche", "bag", "tragetasche", "einkaufstasche", "shopping bag"],
];

const norm = s => String(s || "").toLowerCase().normalize("NFC").replace(/\s+/g, " ").trim();
const words = s => (" " + norm(s).replace(/[^\p{L}\p{N} ]/gu, " ") + " ");

// The longest matching keyword wins, so "Eistee" is a drink (not "Eis") and "Salzstangen" a snack (not "Salz").
// Keywords of up to three letters must be a whole word ("ei" is not the start of "eis").
export function guess(name) {
  const w = words(name); let best = null, len = 0;
  for (const [cat, icon, ...keys] of RULES)
    for (const raw of keys) {
      const k = raw.trim(), hit = k.length <= 3 ? w.includes(" " + k + " ") : w.includes(" " + k);
      if (hit && k.length > len) { best = { cat, icon }; len = k.length; }
    }
  return best || { cat: "other", icon: DEFAULT_ICON };
}

// "2 milk", "milk 2", "500g Mehl", "3x Äpfel", "Eier x10" → { name, qty }.
const QTY = String.raw`(\d+(?:[.,]\d+)?\s*(?:x|×|g|kg|dag|l|ml|cl|stk|stück|pcs|pc|pack|pkg|packs?|dose|dosen|bund|becher|flaschen?|bottles?)?|x\s*\d+|×\s*\d+|½|¼)`;
const LEAD = new RegExp(`^${QTY}\\s+(.+)$`, "i"), TRAIL = new RegExp(`^(.+?)\\s+${QTY}$`, "i");
export function parseQuick(input) {
  const s = String(input || "").trim().replace(/\s+/g, " ");
  let m = s.match(LEAD); if (m) return { name: m[2].trim(), qty: tidyQty(m[1]) };
  m = s.match(TRAIL); if (m) return { name: m[1].trim(), qty: tidyQty(m[2]) };
  return { name: s, qty: "" };
}
const tidyQty = q => q.replace(/\s+/g, "").replace(/^[x×](\d)/i, "$1").replace(/(\d)[x×]$/i, "$1").replace(/(\d)(stk|stück|pcs|pc)$/i, "$1");

// Key for remembering items across the list ("Milch", " milch " → "milch").
export const itemKey = s => norm(s);

// A link typed or pasted with an item ("Kaffeefilter https://shop.example/filter-4") is kept apart:
// splitLink → { text: "Kaffeefilter", link: "https://…" }. Only http(s) links count.
const URL_RE = /\b((?:https?:\/\/|www\.)[^\s<>"]+[^\s<>".,;:!?)\]'])/i;
export function splitLink(input) {
  const s = String(input || ""), m = s.match(URL_RE);
  if (!m) return { text: s.trim(), link: "" };
  return { text: (s.slice(0, m.index) + " " + s.slice(m.index + m[1].length)).replace(/\s+/g, " ").trim(), link: safeLink(m[1]) };
}
export function safeLink(u) {
  u = String(u || "").trim(); if (!u) return "";
  if (/^www\./i.test(u)) u = "https://" + u;
  try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ""; } catch { return ""; }
}
// A readable name when only a link was given: the last meaningful part of the path
// ("…/de/p/barista-kaffeebohnen-1kg/12345" → "Barista kaffeebohnen 1kg"), else the site name.
export function nameFromLink(link) {
  try {
    const u = new URL(link);
    if (/^(amzn\.[a-z.]+|a\.co)$/i.test(u.hostname)) return "Amazon"; // short share links carry only a code
    const parts = u.pathname.split("/").map(p => decodeURIComponent(p).replace(/\.[a-z0-9]{2,5}$/i, "")).filter(p => /[a-zäöüß]{3}/i.test(p) && !/^(p|dp|product|products|produkt|item|artikel|de|en|at|shop)$/i.test(p));
    const best = parts.sort((a, b) => b.length - a.length)[0];
    const text = best ? best.replace(/[-_+]+/g, " ").replace(/\s+/g, " ").trim() : u.hostname.replace(/^www\./, "");
    return (text.charAt(0).toUpperCase() + text.slice(1)).slice(0, 60);
  } catch { return ""; }
}
export const linkHost = link => { try { return new URL(link).hostname.replace(/^www\./, ""); } catch { return ""; } };

// Emojis offered in the picker: every icon the vocabulary uses, then a few extras. Any other emoji
// can be typed with the phone's emoji keyboard.
const EXTRA = ["🫐","🥥","🍠","🫘","🧆","🥙","🌮","🌯","🍔","🍟","🥟","🍜","🍲","🍛","🍣","🥘","🧇","🥯","🫓","🧁","🍩","🎂","🍮","🍭","🍯","🥛","🧋","🍹","🧉","🫖","🍶","🧃","🧊","🧈","🥄","🍴","🔪","🫙","🧴","🧽","🪣","🪥","🧻","🧸","🎈","🎉","🕯️","🪴","🌸","🎁","📦","🛍️","🧾","💡","🔧","🪛","🖊️","📎","✂️","🧦","👕","👟","🔋","🐟","🐦","🐹","🍽️","⭐","❤️","❗"];
export const ALL_ICONS = [...new Set([...Object.values(CAT_ICON), ...RULES.map(r => r[1]), ...EXTRA])];
// One emoji (incl. flags, skin tones, ZWJ sequences) and nothing else.
export function oneEmoji(s) {
  s = String(s || "").trim(); if (!s) return "";
  const seg = typeof Intl.Segmenter === "function" ? [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(s)].map(x => x.segment) : [s];
  const g = seg[seg.length - 1]; // the last one typed
  return /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(g) ? g : "";
}
