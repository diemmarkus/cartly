// Aisles and item icons. A new item gets its aisle and emoji from the first keyword that
// matches its name (English and German). Aisles are listed in a typical walk through a
// supermarket, so a list grouped by aisle reads in shopping order. Clothing, travel, electronics and
// leisure follow after the groceries, for packing lists and other lists that aren't for the supermarket.

export const CATS = ["produce", "bakery", "dairy", "meat", "deli", "frozen", "pantry", "breakfast", "drinks", "snacks", "household", "care", "baby", "pets", "clothes", "travel", "tech", "leisure", "other"];
export const CAT_ICON = { produce: "🥦", bakery: "🥖", dairy: "🧀", meat: "🥩", deli: "🥪", frozen: "🧊", pantry: "🍝", breakfast: "🥣", drinks: "🥤", snacks: "🍫", household: "🧻", care: "🧴", baby: "🍼", pets: "🐾", clothes: "👕", travel: "🧳", tech: "🔌", leisure: "⚽", other: "🛒" };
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
  ["care", "🪥", "toothpaste", "zahnpasta", "zahncreme", "toothbrush", "zahnbürste", "zahnseide", "floss", "mundwasser", "mouthwash", "zahnbürstenköpfe", "aufsteckbürsten", "zahnputzzeug"],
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
  // Words that would otherwise be caught by a shorter packing-list word below
  ["produce", "🍈", "passionsfrucht", "passionfruit", "rockmelon"],
  ["produce", "🍍", "flugananas"],
  ["produce", "🥦", "romanesco"],
  ["produce", "🥬", "romana", "romaine", "römersalat"],
  ["bakery", "🍰", "buchtel", "geburtstagstorte", "geburtstagskuchen", "birthday cake"],
  ["bakery", "🥨", "partybreze"],
  ["meat", "🦐", "kammmuschel", "jakobsmuschel", "scallop"],
  ["meat", "🌭", "partywürst"],
  ["pantry", "🫒", "reisessig"],
  ["pantry", "🌾", "dekozucker", "ballaststoff"],
  ["drinks", "💧", "water bottles", "wasserflaschen"],
  ["snacks", "🍫", "ballisto"],
  ["household", "🧹", "polsterreiniger"],
  ["household", "📦", "deckel"],
  // Travel & documents
  ["travel", "🛂", "passport", "reisepass", "pass", "reisepässe", "kinderpass", "visa", "visum"],
  ["travel", "🪪", "id card", "ausweis", "personalausweis", "driver s licen", "drivers licen", "driving licen", "führerschein", "e card", "ecard", "krankenkassenkarte", "health card", "insurance card", "versicherungskarte", "student card", "studentenausweis"],
  ["travel", "🎫", "ticket", "fahrkarte", "zugticket", "bahnticket", "eintrittskarte", "vignette", "reservation", "reservierung", "booking", "buchung"],
  ["travel", "✈️", "flight", "flug", "boarding", "bordkarte", "flugticket", "plane ticket"],
  ["travel", "🏨", "hotel", "accommodation", "unterkunft"],
  ["travel", "📄", "document", "dokument", "unterlagen", "paperwork", "travel insurance", "reiseversicherung", "versicherung", "impfpass", "vaccination", "allergiepass"],
  ["travel", "💳", "credit card", "debit card", "bank card", "kreditkarte", "bankkarte", "bankomatkarte", "ec karte", "girokarte"],
  ["travel", "💶", "cash", "bargeld", "money", "geld", "currency", "fremdwährung", "euros", "münzen", "coins"],
  ["travel", "👛", "wallet", "purse", "geldbörse", "geldbeutel", "brieftasche", "portemonnaie", "portmonee"],
  ["travel", "🔑", "key", "keys", "schlüssel", "hausschlüssel", "autoschlüssel", "car key", "house key"],
  ["travel", "🔒", "padlock", "vorhängeschloss", "kofferschloss", "luggage lock", "fahrradschloss", "bike lock"],
  ["travel", "🧳", "suitcase", "luggage", "koffer", "gepäck", "handgepäck", "carry on", "trolley", "reisetasche", "travel bag", "duffel", "packing cube", "packwürfel", "reise", "travel", "kofferwaage", "luggage scale", "gepäckanhänger"],
  ["travel", "🎒", "backpack", "rucksack", "daypack", "wanderrucksack", "tagesrucksack", "schultasche", "school bag"],
  ["travel", "🗺️", "map", "maps", "landkarte", "stadtplan", "wanderkarte", "reiseführer", "guidebook", "travel guide"],
  ["travel", "☂️", "umbrella", "regenschirm", "schirm"],
  ["travel", "🛌", "neck pillow", "travel pillow", "nackenkissen", "nackenhörnchen", "reisekissen", "pillow", "kissen", "polster", "blanket", "decke", "reisedecke", "bettwäsche", "bed linen", "bed sheet", "leintuch", "bettlaken", "schlafsack", "sleeping bag", "hüttenschlafsack"],
  ["travel", "😴", "sleep mask", "eye mask", "schlafmaske", "schlafbrille", "earplug", "ear plug", "ohrstöpsel", "ohropax", "oropax"],
  ["travel", "🚰", "water bottle", "trinkflasche", "wasserflasche", "thermosflasche", "thermoskanne", "thermos", "drinking bottle"],
  ["travel", "🚗", "warnweste", "safety vest", "autopapiere", "car papers", "zulassung", "zulassungsschein", "fahrzeugschein", "kindersitz", "car seat", "dachbox", "roof box", "mietwagen", "rental car"],
  // Clothing
  ["clothes", "👕", "t shirt", "tshirt", "shirt", "leiberl", "top", "tops", "tank top", "polo", "poloshirt", "unterhemd", "undershirt", "clothes", "clothing", "kleidung", "gewand", "langarmshirt", "sportkleidung", "kinderkleidung", "kindergewand", "kleiderbügel", "sportswear"],
  ["clothes", "👔", "dress shirt", "hemd", "tie", "krawatte", "suit", "anzug"],
  ["clothes", "👚", "blouse", "bluse", "cardigan", "strickjacke"],
  ["clothes", "🧶", "sweater", "jumper", "pullover", "pulli", "hoodie", "sweatshirt", "fleece", "wolle", "wool", "yarn"],
  ["clothes", "👖", "trousers", "jeans", "hose", "hosen", "leggings", "jogginghose", "sweatpants", "regenhose", "wanderhose", "skihose", "ski pants", "pants", "chino"],
  ["clothes", "🩳", "shorts", "kurze hose", "kurze hosen", "badehose", "badeshorts", "swim trunks", "swim shorts", "swimming trunks"],
  ["clothes", "👗", "dress", "dresses", "kleid", "kleider", "sommerkleid", "abendkleid", "skirt", "rock", "röcke", "dirndl"],
  ["clothes", "🩲", "underwear", "underpants", "unterwäsche", "unterhose", "unterhosen", "boxershorts", "boxers", "boxer shorts", "briefs", "panties", "slip", "slips", "thermal underwear", "thermounterwäsche"],
  ["clothes", "👙", "bikini", "bra", "bras", "bh", "bhs", "sport bh", "sports bra"],
  ["clothes", "🩱", "swimsuit", "swimwear", "badeanzug", "badesachen", "schwimmsachen", "badekleidung", "swimming costume", "bathing suit"],
  ["clothes", "🧦", "sock", "socke", "socken", "strumpf", "strümpfe", "strumpfhose", "tights", "wandersocken", "skisocken"],
  ["clothes", "🧥", "jacket", "jacke", "coat", "mantel", "regenjacke", "rain jacket", "raincoat", "winterjacke", "winter jacket", "winter coat", "skijacke", "ski jacket", "daunenjacke", "down jacket", "softshell", "windbreaker", "regenmantel", "regenponcho", "poncho", "lederjacke"],
  ["clothes", "👟", "shoes", "shoe", "schuh", "sneaker", "turnschuh", "laufschuh", "sportschuh", "trainers", "running shoe", "hausschuh", "slippers"],
  ["clothes", "🥾", "boots", "stiefel", "hiking boot", "hiking shoe", "wanderschuh", "bergschuh", "winterschuh", "gummistiefel", "wellies"],
  ["clothes", "👠", "heels", "high heels", "stöckelschuh", "pumps"],
  ["clothes", "🩴", "flip flop", "flipflop", "sandal", "schlapfen", "badeschlapfen", "badeschuh", "badelatschen", "water shoe"],
  ["clothes", "🧢", "cap", "caps", "kappe", "kapperl", "baseball cap", "basecap", "beanie", "haube", "mütze", "wollmütze"],
  ["clothes", "👒", "hat", "hats", "hut", "hüte", "sun hat", "sonnenhut", "strohhut"],
  ["clothes", "🧣", "scarf", "scarves", "schal", "halstuch"],
  ["clothes", "🧤", "gloves", "handschuh", "fäustlinge", "mittens", "skihandschuh"],
  ["clothes", "🕶️", "sunglasses", "sonnenbrille"],
  ["clothes", "👓", "glasses", "brille", "lesebrille", "reading glasses", "brillenetui", "ersatzbrille"],
  ["clothes", "👜", "handbag", "handtasche", "umhängetasche", "bauchtasche", "belt bag", "fanny pack", "belt", "gürtel"],
  ["clothes", "🛏️", "pyjama", "pajama", "schlafanzug", "nachthemd", "nightgown", "sleepwear", "bathrobe", "bademantel"],
  ["clothes", "💍", "jewelry", "jewellery", "schmuck", "necklace", "halskette", "earring", "ohrring", "bracelet", "armband"],
  ["clothes", "⌚", "watch", "uhr", "armbanduhr", "smartwatch", "apple watch"],
  // Electronics
  ["tech", "🔌", "charger", "charging cable", "ladegerät", "ladekabel", "ladestation", "adapter", "reiseadapter", "travel adapter", "steckdosenadapter", "power adapter", "plug adapter", "usb", "usb kabel", "usb cable", "cable", "kabel", "verlängerungskabel", "extension cord", "mehrfachstecker", "power strip", "netzteil", "handyladegerät", "phone charger"],
  ["tech", "🔋", "power bank", "powerbank"],
  ["tech", "📱", "phone", "mobile phone", "handy", "smartphone", "iphone", "handyhülle", "phone case", "sim card", "sim karte", "esim", "tablet", "ipad", "kindle", "e reader", "ereader", "ebook reader"],
  ["tech", "💻", "laptop", "notebook", "macbook", "computer"],
  ["tech", "🎧", "headphone", "earphone", "earbud", "airpods", "headset", "kopfhörer"],
  ["tech", "📷", "camera", "kamera", "gopro", "tripod", "stativ", "selfie stick", "objektiv"],
  ["tech", "💾", "sd card", "sd karte", "memory card", "speicherkarte", "usb stick", "festplatte", "hard drive"],
  ["tech", "🔊", "speaker", "lautsprecher", "bluetooth box", "musikbox"],
  ["tech", "🎮", "nintendo", "playstation", "xbox", "controller", "spielkonsole", "game console"],
  // Sport, beach, camping & leisure
  ["leisure", "🏖️", "beach", "strand", "strandtuch", "beach towel", "badetuch", "handtuch", "handtücher", "towel", "strandtasche", "beach bag", "strandmatte", "sonnenschirm", "parasol", "strandmuschel"],
  ["leisure", "🤿", "snorkel", "schnorchel", "diving", "taucher", "taucherbrille", "diving mask", "flossen"],
  ["leisure", "🥽", "goggles", "swimming goggles", "schwimmbrille", "skibrille", "ski goggles"],
  ["leisure", "🛟", "schwimmflügel", "armbands", "schwimmreifen", "swim ring", "life jacket", "life vest", "schwimmweste", "luftmatratze", "air mattress", "lilo"],
  ["leisure", "⛺", "tent", "zelt", "camping", "heringe zelt", "tent pegs", "isomatte", "sleeping mat", "sleeping pad", "campingkocher", "camping stove", "campingstuhl", "camping chair", "hängematte", "hammock"],
  ["leisure", "🔦", "flashlight", "torch", "taschenlampe", "stirnlampe", "headlamp", "head torch"],
  ["leisure", "🧭", "compass", "kompass", "hiking", "wandern", "wanderstock", "wanderstöcke", "hiking pole", "trekking"],
  ["leisure", "🎿", "ski", "skis", "schi", "skischuh", "ski boot", "skistock", "skistöcke", "ski pole", "skipass", "ski pass", "langlauf"],
  ["leisure", "🏂", "snowboard"],
  ["leisure", "🛷", "sled", "sledge", "schlitten", "rodel", "bob"],
  ["leisure", "⛑️", "helmet", "helm", "skihelm", "fahrradhelm", "radhelm", "bike helmet"],
  ["leisure", "🚲", "bike", "bicycle", "fahrrad", "fahrradpumpe", "bike pump", "radhose"],
  ["leisure", "🎣", "fishing", "angelrute", "angelschein", "angelzeug"],
  ["leisure", "⚽", "ball", "football", "fußball", "soccer"],
  ["leisure", "🎾", "tennis"],
  ["leisure", "🏸", "badminton", "federball"],
  ["leisure", "🧘", "yoga", "yogamatte", "yoga mat"],
  ["leisure", "🏋️", "gym", "fitness", "sportsachen", "sportzeug", "hantel", "dumbbell"],
  ["leisure", "📚", "book", "books", "buch", "bücher", "novel", "roman", "magazine", "zeitschrift", "zeitung", "newspaper", "kinderbuch"],
  ["leisure", "🃏", "playing cards", "card game", "spielkarten", "kartenspiel", "uno"],
  ["leisure", "🎲", "board game", "brettspiel", "game", "games", "spiel", "spiele", "reisespiel", "travel game", "würfel"],
  ["leisure", "🧩", "puzzle", "lego"],
  ["leisure", "🧸", "toy", "toys", "spielzeug", "kuscheltier", "stofftier", "teddy", "cuddly toy", "sandspielzeug", "beach toys"],
  ["leisure", "🔥", "charcoal", "grillkohle", "holzkohle", "grillanzünder", "firelighter", "firewood", "brennholz", "feuerholz"],
  ["leisure", "🧺", "picnic", "picknick", "picknickdecke", "picnic blanket", "cool box", "coolbox", "cooler", "kühlbox", "kühltasche", "cool bag"],
  // Toiletries and first aid for the washbag
  ["care", "👝", "toiletr", "waschzeug", "wash bag", "washbag", "toiletry bag", "kulturbeutel", "kulturtasche", "waschbeutel", "necessaire", "kosmetiktasche", "makeup bag"],
  ["care", "🧴", "sun cream", "suncream", "sun lotion", "sonnenmilch", "sonnenspray", "sonnenöl", "aftersun", "feuchtigkeitscreme", "moisturiser", "moisturizer"],
  ["care", "🦟", "insect repellent", "insect spray", "bug spray", "mosquito", "insektenspray", "insektenschutz", "mückenspray", "mückenschutz", "gelsenspray", "gelsenschutz", "gelsenstecker", "moskitonetz", "zeckenspray", "zeckenzange", "tick remover"],
  ["care", "🩹", "first aid", "erste hilfe", "verband", "verbandszeug", "verbandskasten", "bandage", "blister plaster", "blasenpflaster"],
  ["care", "💊", "reiseapotheke", "medication", "painkiller", "schmerzmittel", "schmerztabletten", "motion sickness", "reisetabletten", "reisekaugummi", "allergietabletten", "antihistamin", "durchfallmittel", "elektrolyte", "electrolytes", "the pill", "antibabypille"],
  ["care", "🪮", "comb", "kamm", "hairbrush", "hair brush", "haarbürste", "bürste"],
  ["care", "💨", "hair dryer", "hairdryer", "föhn", "haartrockner", "glätteisen", "hair straightener", "lockenstab"],
  ["care", "💄", "lipstick", "lippenstift", "foundation", "concealer", "eyeliner", "lidschatten", "kosmetik", "cosmetics", "perfume", "parfum", "parfüm"],
  ["care", "💅", "nail file", "nagelfeile", "nail scissors", "nagelschere", "nail clipper", "nagelzwicker", "nagelknipser", "tweezers", "pinzette"],
  ["care", "👁️", "contact lens", "contacts", "kontaktlinsen", "linsenmittel", "contact solution", "eye drops", "augentropfen"],
  ["care", "😷", "ffp2", "face mask", "mundschutz"],
  // Baby on the road
  ["baby", "👶", "stroller", "pushchair", "buggy", "kinderwagen", "babyphone", "babyfon", "baby monitor", "babytrage", "baby carrier", "travel cot", "reisebett", "lätzchen", "strampler", "babykleidung", "baby clothes"],
  // Home, tools & school
  ["household", "🧺", "wäschesack", "laundry bag", "wäscheleine", "clothesline", "reisewaschmittel", "travel detergent"],
  ["household", "🔧", "tools", "werkzeug", "screwdriver", "schraubenzieher", "schraubendreher", "schrauben", "screws", "hammer", "bohrer", "drill", "dübel", "klebeband", "duct tape", "taschenmesser", "pocket knife", "swiss army knife"],
  ["household", "🪡", "sewing kit", "nähset", "nähzeug", "sicherheitsnadel", "safety pin"],
  ["household", "✂️", "scissors", "schere"],
  ["household", "🎨", "paint", "wandfarbe", "malfarben", "pinsel", "paintbrush", "buntstifte", "crayons", "coloured pencils", "colored pencils"],
  ["household", "🖊️", "pen", "pens", "pencil", "stift", "kugelschreiber", "kuli", "bleistift", "filzstift"],
  ["household", "📓", "notepad", "exercise book", "notizbuch", "notizblock", "schulheft", "hefte", "diary", "tagebuch"],
  ["household", "🪴", "houseplant", "zimmerpflanze", "blumenerde", "potting soil", "blumentopf", "plant pot"],
  // Parties
  ["other", "🎈", "balloon", "luftballon", "ballon"],
  ["other", "🎉", "party", "partydeko", "decoration", "dekoration", "deko", "konfetti", "confetti", "girlande"],
  ["other", "🎂", "birthday", "geburtstag"],
  // Other
  ["other", "💐", "flower", "flowers", "blume", "blumen", "blumenstrauß", "bouquet", "tulpen", "tulips", "rosen", "roses"],
  ["other", "🎁", "geschenk", "gift", "present", "geschenkpapier", "wrapping paper", "karte", "card", "birthday card", "geburtstagskarte"],
  ["other", "🛍️", "tasche", "bag", "tragetasche", "einkaufstasche", "shopping bag"],
];

const norm = s => String(s || "").toLowerCase().normalize("NFC").replace(/\s+/g, " ").trim();
const words = s => (" " + norm(s).replace(/[^\p{L}\p{N} ]/gu, " ") + " ");

// The longest matching keyword wins, so "Eistee" is a drink (not "Eis") and "Salzstangen" a snack (not "Salz").
// Keywords of up to three letters must be a whole word ("ei" is not the start of "eis").
const guessed = new Map(); // every redraw asks for every item, and each answer means ~2000 comparisons
export function guess(name) {
  let g = guessed.get(name);
  if (!g) { if (guessed.size > 1000) guessed.clear(); guessed.set(name, g = lookUp(name)); }
  return { ...g };
}
function lookUp(name) {
  const w = words(name); let best = null, len = 0;
  for (const [cat, icon, ...keys] of RULES)
    for (const raw of keys) {
      const k = raw.trim(), hit = k.length <= 3 ? w.includes(" " + k + " ") : w.includes(" " + k);
      if (hit && k.length > len) { best = { cat, icon }; len = k.length; }
    }
  return best || { cat: "other", icon: DEFAULT_ICON };
}

// Items added before Cartly knew their word sit under "Other" with the default icon. Show them as the
// vocabulary knows them now, unless the category was picked by hand.
export function relearn(i) {
  if (i.catSet || (i.cat && i.cat !== "other") || (i.icon && i.icon !== DEFAULT_ICON)) return i;
  const g = guess(i.name); return g.icon === DEFAULT_ICON ? i : { ...i, ...g };
}

// "2 milk", "milk 2", "2–3 lemons", "500g Mehl", "3x Äpfel", "Eier x10" → { name, qty }.
const QTY = String.raw`(\d+(?:[.,]\d+)?(?:\s*[–-]\s*\d+(?:[.,]\d+)?)?\s*(?:x|×|g|kg|dag|l|ml|cl|stk|stück|pcs|pc|pack|pkg|packs?|dose|dosen|bund|becher|flaschen?|bottles?)?|x\s*\d+|×\s*\d+|½|¼)`;
const LEAD = new RegExp(`^${QTY}\\s+(.+)$`, "i"), TRAIL = new RegExp(`^(.+?)\\s+${QTY}$`, "i");
export function parseQuick(input) {
  const s = String(input || "").trim().replace(/\s+/g, " ");
  let m = s.match(LEAD); if (m) return { name: m[2].trim(), qty: tidyQty(m[1]) };
  m = s.match(TRAIL); if (m) return { name: m[1].trim(), qty: tidyQty(m[2]) };
  return { name: s, qty: "" };
}
const tidyQty = q => q.replace(/\s+/g, "").replace(/^[x×](\d)/i, "$1").replace(/(\d)[x×]$/i, "$1").replace(/(\d)(stk|stück|pcs|pc)$/i, "$1");

// Text from the add sheet → [{ text, cat }]. One line ("milk, bread, 2 eggs") splits at commas and semicolons,
// but not between digits ("1,5 kg"), in brackets or inside a link. A pasted list has one item per line:
// bullets, numbers and checkboxes go, and a heading becomes the category (cat) of the lines below it.
const BULLET = /^\s*(?:[-*+•◦‣▪▫●○·–—]\s+(?:\[[ xX]?\]\s*)?|[•◦‣▪●]|\[[ xX]?\]\s*|[☐☑☒✓✔]\s*|\d{1,2}[.)]\s+)/;
// A part starting like this only makes sense with what's before it ("Passport, and check it's valid").
const TAIL = /^(and|or|but|if|when|in case|including|incl|e\.?g|for|with|without|not|plus|as|und|oder|aber|falls|wenn|inkl|inklusive|z\. ?B|für|mit|ohne|nicht|sowie|bzw|am besten)(?![\p{L}\p{N}])/iu;
const plain = s => s.replace(/\*\*|__/g, "").trim();
function splitCommas(line) {
  const kept = [], keep = m => { kept.push(m); return `\u0000${kept.length - 1}\u0000`; };
  const t = line.replace(/https?:\/\/\S*[^\s,;]/gi, keep).replace(/\([^()]*\)/g, keep);
  const back = x => { while (/\u0000\d+\u0000/.test(x)) x = x.replace(/\u0000(\d+)\u0000/g, (_, n) => kept[n]); return x.trim(); };
  return t.split(/;|(?<!\d),|,(?!\d)/).map(back).filter(Boolean);
}
// Within a pasted list, a line is several items only if it reads like an enumeration ("hat, gloves, scarf"):
// short parts, no half sentences, and not one amount with a remark ("2 onions, chopped").
function splitLine(line) {
  const parts = splitCommas(line), amount = s => /^[\d½¼]/.test(s);
  const list = parts.every(p => !TAIL.test(p) && (splitLink(p).link || (p.replace(/\([^()]*\)/g, "").trim().split(/\s+/).length <= 4 && !/:\s/.test(p))))
    && (!amount(parts[0]) || parts.every(amount));
  return list ? parts : [line];
}
export function parseList(input) {
  const lines = String(input || "").split(/\r\n?|\n|\u2028/).map(s => s.trim()).filter(Boolean);
  if (lines.length < 2) return lines.flatMap(l => splitCommas(l.replace(/^[•◦‣▪●☐☑☒]\s*/, ""))).map(text => ({ text, cat: "" }));
  const out = []; let cat = "";
  lines.forEach((line, n) => {
    const bullet = BULLET.test(line), next = lines[n + 1];
    const head = /^#{1,6}\s+\S/.test(line) || (!bullet && next && !/^#{1,6}\s/.test(next) && (/:(\*\*|__)?$/.test(line) || BULLET.test(next)));
    if (head) { // "## Bathroom bag (until Friday):" → "Bathroom bag"
      const name = plain(line.replace(/^#+\s*/, "")).replace(/:$/, "").trim();
      cat = name.replace(/\s*\([^()]*\)$/, "") || name;
    } else { const text = plain(line.replace(BULLET, "")); if (text) out.push(...splitLine(text).map(text => ({ text, cat }))); }
  });
  return out;
}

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
