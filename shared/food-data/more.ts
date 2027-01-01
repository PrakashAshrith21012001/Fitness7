/**
 * Second wave of foods (Jan 2027): dishes, street food, fish, fruit, drinks and
 * sweets that members searched for and could not find.
 *
 * One line is one food:   Name | other names | protein | carbs | fat | portion | grams
 * All numbers are per 100 g (100 ml for drinks). Calories are worked out from the
 * three macros, so the two can never disagree. Everything here is a home or
 * mess-style estimate and is marked so in the app.
 */
import type { FoodCategory, Row } from "../foods";

const slug = (s: string) => s.toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const unitOf = (label: string): Row[11] =>
  /katori/.test(label) ? "katori" : /glass/.test(label) ? "glass" : /cup/.test(label) ? "cup" : /plate/.test(label) ? "plate" : /bowl/.test(label) ? "bowl" : /serving|tbsp|tsp|handful|scoop|pack|bottle|can|ml\b/.test(label) ? "serving" : "piece";

/** Drinks whose calories come mostly from alcohol, which the three macros don't count. */
const ALCOHOL: Record<string, number> = { Brandy: 231, Vodka: 231, Rum: 231, Gin: 231, Tequila: 231, Champagne: 80, Breezer: 66, "Strong beer": 62, "Light beer": 29, "Gin and tonic": 76 };

function list(category: FoodCategory, text: string, pop = 1): Row[] {
  return text.trim().split("\n").map((line) => {
    const [name, also, p, c, f, label, grams] = line.split("|").map((x) => x.trim());
    const [P, C, F] = [Number(p), Number(c), Number(f)];
    return [slug(name), name, category, ALCOHOL[name] ?? Math.round(4 * P + 4 * C + 9 * F), P, C, F, label, Number(grams), also ? also.split(",").map((x) => x.trim()).filter(Boolean) : [], true, unitOf(label), { pop, src: "recipe" }];
  });
}

const breakfast = list("breakfast", `
Milagai podi idli|podi idli,idli podi fry,gunpowder idli|4.2|27|7|1 podi idli|45
Fried idli|idli fry,chilli idli dry|4.2|30|8|1 plate|150
Chilli idli|idli manchurian|4|28|7.5|1 plate|180
Soaked sambar idli|sambar idli plate,ghee sambar idli|3.6|17|1.5|1 plate|250
Kaima idli|kaima idly|4.3|30|10|1 plate|180
Rava idli (homemade)|sooji idli,rawa idli|4.2|22|4.5|1 rava idli|50
Oats idli|oats idly|5.2|22|2.8|1 oats idli|50
Millet idli|siru dhaniya idli,thinai idli|4.4|25|1|1 millet idli|45
Kambu idli|bajra idli|4.6|25|1.2|1 kambu idli|45
Vegetable idli|veg idli,carrot idli|4|25|1|1 vegetable idli|50
Oats dosa|instant oats dosa|5.5|24|5.5|1 oats dosa|80
Mushroom dosa||4.5|23|5.5|1 mushroom dosa|140
Mysore masala dosa (restaurant)|mysore dosa,red chutney masala dosa|4|26|9|1 dosa|180
Spring dosa|spring roll dosa,chinese dosa|4|26|8|1 dosa|180
Chicken dosa|kozhi dosai|10|20|7|1 chicken dosa|170
Keerai dosa|palak dosa,spinach dosa|4.2|25|4.8|1 keerai dosa|90
Murungai keerai adai|drumstick leaves adai|8|26|6|1 adai|100
Kara dosa|spicy rice dal dosa|5|27|5.5|1 kara dosa|90
Garlic dosa|poondu dosai|4|27|7|1 garlic dosa|95
Podi cheese dosa|cheese podi dosa|7|26|11|1 dosa|110
Mappillai samba dosa|red rice dosa|4.2|27|4|1 dosa|85
Jackfruit idli|kadubu,halasina kadubu|2.5|30|2|1 piece|70
Cucumber dosa|southekayi dosa|3.2|25|4|1 dosa|85
Moong dal idli|pasi paruppu idli|7.5|18|1.5|1 moong dal idli|50
Rava pongal|sooji pongal|4.5|21|6|1 katori|180
Samba rava pongal|godhumai rava pongal,broken wheat pongal|4.6|19|4.5|1 katori|180
Aval pongal|poha pongal|4|22|5|1 katori|170
Tomato upma|thakkali upma|3.3|20|5|1 katori|180
Bread upma|bread masala|6|32|7|1 plate|150
Oats upma|vegetable oats upma|4.4|17|4|1 katori|180
Quinoa upma||4.6|18|4|1 katori|180
Samba rava upma|godhumai rava upma,dalia upma|3.8|19|4|1 katori|180
Aval upma|poha upma,kara aval|3|24|5|1 katori|150
Lemon sevai|elumichai sevai,lemon idiyappam|2.6|27|5|1 plate|180
Coconut sevai|thengai sevai,coconut idiyappam|2.8|26|7.5|1 plate|180
Tomato sevai|thakkali sevai|2.6|25|5|1 plate|180
Tamarind sevai|puli sevai|2.6|28|6|1 plate|180
Idiyappam with coconut milk|idiyappam thengai paal,string hoppers with coconut milk|2.3|26|5|1 plate|220
Ragi idiyappam|finger millet idiyappam|3.2|30|0.9|1 ragi idiyappam|45
Wheat idiyappam|godhumai idiyappam|4.3|31|1|1 wheat idiyappam|45
Wheat puttu|godhambu puttu,godhumai puttu|4.5|32|4|1 cup|120
Red rice puttu|chemba puttu|3.6|33|4|1 cup|120
Masala paniyaram|kara paniyaram,kara kuzhi paniyaram|4|26|8|1 paniyaram|25
Sweet paniyaram|inippu paniyaram,inippu kuzhi paniyaram|3|38|8|1 paniyaram|28
Sundal paniyaram|moong paniyaram|7|22|6|1 paniyaram|28
Ulundhu kanji|urad dal porridge,ulundhanganji|2.8|11|1.5|1 bowl|250
Nombu kanji|ramadan kanji,nonbu kanji|3|11|2.5|1 bowl|300
Oats kanji|oats porridge salted|2|9|1|1 bowl|250
Pazhaya sadam|pazhaiya soru,fermented rice,neeragaram rice,old rice|1.6|16|0.2|1 bowl|300
Pazhaya sadam with curd|pazhaya soru with curd|2.2|14|1.2|1 bowl|300
Sathu maavu kanji|sathumavu kanji,health mix porridge,multigrain porridge|2.6|12|1.3|1 glass|250
Kambu dosai with onion|onion bajra dosa|4.3|25|5.5|1 dosa|90
Aval with milk and banana|poha with milk|3|24|1.8|1 bowl|250
Cornflakes with milk and banana||3.2|20|1.8|1 bowl|280
Muesli with curd||5|21|4|1 bowl|220
Ragi pancake|ragi banana pancake|4.6|28|4.5|1 pancake|60
Wheat banana pancake|banana pancake|5|30|5|1 pancake|65
Vegetable paratha (mixed veg)|mix veg paratha,veg paratha|5.5|33|8|1 paratha|110
Egg bhurji with toast|egg toast,bread egg bhurji|10.5|16|10|1 plate|180
Bread butter toast|butter toast,toast butter|7.5|45|12|1 slice|35
Milk bread toast|sweet toast,bread with milk|5|28|4|1 bowl|200
Bombay toast|sweet bread toast,indian french toast|7|32|10|1 slice|65
Kanda poha|onion poha,batata poha|2.8|25|5.5|1 plate|180
Indori poha|poha with sev,poha jalebi style|3.6|29|8|1 plate|180
Dahi poha|dahi chuda,doi chira,curd poha|3|20|2|1 bowl|200
Dahi chura with jaggery|dahi chuda gur|3.2|27|2|1 bowl|220
Puri bhaji|puri sabzi,poori bhaji,aloo puri|4.2|28|13|1 plate|250
Halwa puri|suji halwa puri|4.8|38|15|1 plate|250
Nihari kulcha|nahari kulcha|9|20|10|1 plate|350
Ghavan|amboli,malvani amboli|3|26|3|1 ghavan|70
Ukad|tandalachi ukad,tandul ukad|2.4|17|4|1 bowl|200
Sanjori|satori|5|50|16|1 sanjori|60
Bhakri pithla|pithla bhakri|6.5|24|6|1 plate|250
Cheela with paneer|paneer chilla,besan paneer chilla|10|17|9|1 chilla|90
Eggless omelette|vegetable omelette without egg,tomato omelette|6.5|20|7|1 omelette|90
Chana dal pancake|dal adai,dal cheela mixed|9|24|5|1 pancake|80
Ragi ambali|ragi ambli,raagi java|1.2|7.5|0.5|1 glass|250
Jonna ambali|jowar ambali,jonna java|1.2|8|0.4|1 glass|250
Dibba rotti|minapa rotti,dibbarotti|6|28|7|1 piece|120
Uggani bajji|uggani,borugula upma|4.5|32|8|1 plate|200
Bonda soup|urad bonda in soup|4.6|14|6|1 bowl|250
Shavige bath|semiya bath,vermicelli bath|3.2|23|5.5|1 katori|180
Akki shavige|rice shavige|2.5|26|4|1 plate|180
Kotte kadubu|moode,khotto|3.6|24|0.6|1 piece|70
Goli idli|podi kozhukattai,mani kozhukattai,ammini kozhukattai|2.8|26|5|1 katori|130
Kerala porotta with egg curry|parotta egg curry|8.5|24|11|1 plate|300
Puttu kadala|puttu with kadala curry,puttu kadala curry|5.5|24|5|1 plate|300
Appam with stew|appam ishtu|2.8|20|5|1 plate|300
Appam with egg curry|palappam mutta curry|6|18|6.5|1 plate|300
Idiyappam with egg curry|nool puttu mutta curry|6|19|5.5|1 plate|300
Kallappam|kalappam|3|30|4|1 kallappam|70
Vattayappam|vatteppam|3|38|4|1 slice|80
`, 2);

const rice = list("rice", `
Keerai sadam|spinach rice,palak rice|3|22|4|1 cup|200
Murungai keerai sadam|moringa rice,drumstick leaf rice|3.4|23|4.5|1 cup|200
Beetroot rice|beetroot sadam|2.5|22|4|1 cup|200
Carrot rice|carrot sadam|2.5|23|4|1 cup|200
Capsicum rice|kudamilagai sadam|2.6|23|4.5|1 cup|200
Peanut rice|verkadalai sadam,groundnut rice|4.8|26|7|1 cup|200
Garlic rice|poondu sadam|2.7|26|5|1 cup|200
Ginger rice|inji sadam|2.5|25|4.5|1 cup|200
Pepper rice|milagu sadam|2.6|25|5|1 cup|200
Nellikai sadam|amla rice,gooseberry rice|2.3|24|4|1 cup|200
Mushroom biryani|kaalan biryani|3.8|22|5.5|1 plate|300
Mushroom rice|mushroom pulao|3.5|22|4.5|1 cup|200
Paneer biryani|paneer dum biryani|6.5|21|8|1 plate|300
Soya biryani|meal maker biryani,soya chunks biryani|6.5|22|5|1 plate|300
Jackfruit biryani|palakkai biryani,kathal biryani|2.8|22|5.5|1 plate|300
Empty biryani|plain biryani,biryani rice only|3|26|6|1 plate|300
Dindigul biryani rice|seeraga samba biryani rice|3.2|27|6|1 plate|300
Coconut milk rice|thengai paal sadam,coconut milk pulao|2.8|24|7|1 cup|200
Peas pulao (light)|green peas rice|3.4|24|3.5|1 cup|200
Corn pulao|sweet corn rice|3|25|4|1 cup|200
Paneer pulao||6|22|7|1 cup|200
Chana pulao|channa biryani,chickpea pulao|5|25|4.5|1 cup|200
Rajma chawal|rajma rice|4.4|22|2.5|1 plate|350
Dal chawal|dal rice,paruppu sadam|4|22|2|1 plate|300
Chole chawal|chole rice|4.5|23|4|1 plate|350
Kadhi chawal|kadhi rice|3|21|3.5|1 plate|350
Bagala bath|bahala bath,special curd rice,curd rice with cream|3.5|18|5|1 cup|200
Mosaranna|karnataka curd rice|3.2|19|3|1 cup|200
Puliyogare|tamarind rice karnataka|3.2|28|6.5|1 cup|200
Chitranna|karnataka lemon rice|3|27|6|1 cup|200
Kadale bele chitranna|raw mango chitranna,mavinakai chitranna|3|26|6|1 cup|200
Bisi bele bath|bisibele bath,bisi bele huliyanna,sambar sadam karnataka|3.8|19|4.5|1 bowl|300
Pulihora|andhra tamarind rice,chintapandu pulihora|3.2|29|6.5|1 cup|200
Daddojanam|andhra curd rice,daddhojanam|3.3|18|3|1 cup|200
Kobbari annam|andhra coconut rice|3|26|9|1 cup|200
Gongura rice|gongura annam|2.8|25|5|1 cup|200
Avakaya annam|avakaya rice,pickle rice|2.8|27|7|1 cup|200
Vegetable dum biryani hyderabadi|hyderabadi veg biryani|3.6|22|6.5|1 plate|300
Chicken pulao|kozhi pulao,murgh pulao|9|20|6|1 plate|300
Mutton pulao|mutton yakhni rice|9|19|8|1 plate|300
Keema biryani|kheema biryani|9|19|8|1 plate|300
Chicken 65 biryani|65 biryani|10|20|8.5|1 plate|350
Boneless chicken biryani|chicken tikka biryani|11|19|7|1 plate|350
Tandoori chicken biryani|grill chicken biryani|11|18|7.5|1 plate|350
Bamboo chicken biryani|bamboo biryani|10|19|7|1 plate|350
Pot biryani chicken|matka biryani,clay pot biryani|9.5|19|7.5|1 plate|350
Kalyani biryani|buffalo biryani|10|19|7.5|1 plate|350
Kuzhi mandhi chicken|kuzhimanthi,mandi rice with chicken|10|18|7|1 plate|400
Chicken kabsa|kabsa rice,majboos|9.5|18|6.5|1 plate|400
Squid biryani|kanava biryani|8|21|5.5|1 plate|300
Crab biryani|nandu biryani|7.5|21|6|1 plate|300
Ghee bhat|ghee bhaat|2.6|27|7|1 cup|180
Dahi pakhala|curd pakhala|2|15|1|1 bowl|300
Moa bhaja khichuri|khichuri labra,niramish khichuri|4|20|4.5|1 plate|300
Masala khichdi|vegetable khichdi,sabzi khichdi|4|19|4|1 bowl|300
Bajra khichdi|kambu khichdi|4.4|20|4|1 bowl|300
Oats khichdi||4.2|15|3|1 bowl|300
Dalia khichdi|broken wheat khichdi|4|17|3|1 bowl|300
Sabudana kheer khichdi|vrat khichdi peanut|3.6|32|9|1 plate|180
Samo rice khichdi|sama ke chawal,vrat ke chawal,moraiyo|2.5|19|3.5|1 bowl|250
Red rice cooked|sigappu arisi sadam,matta rice cooked|2.6|24|0.8|1 cup|150
Black rice cooked|kavuni rice cooked,forbidden rice cooked|3.2|25|1.1|1 cup|150
Mappillai samba cooked|mappillai samba rice cooked|2.9|25|0.7|1 cup|150
Hand pounded rice cooked|kaikuthal arisi|2.6|25|0.7|1 cup|150
Cooked millet mix|siru dhaniya sadam,mixed millet rice|3|23|1.1|1 cup|150
Cauliflower fried rice|cauli rice fried,keto fried rice|3|6|5|1 cup|200
Paneer fried rice||6.5|24|8|1 plate|300
Mushroom fried rice||4|26|6|1 plate|300
Prawn fried rice|shrimp fried rice,eral fried rice|7.5|25|6.5|1 plate|300
Mixed fried rice|mixed non veg fried rice|8.5|24|7.5|1 plate|300
Burnt garlic fried rice|burnt garlic rice|3.6|28|6.5|1 plate|300
Schezwan chicken fried rice|chicken schezwan rice|8|25|7|1 plate|300
Singapore fried rice||4.5|26|6.5|1 plate|300
Kimchi fried rice|bokkeumbap|4.5|25|6|1 plate|300
Jollof rice||3|25|5|1 cup|200
Paella chicken|spanish paella|8|19|5|1 plate|300
`, 1);

const bread = list("bread", `
Phulka|pulka,fulka,dry chapati,chapati without oil|8.5|48|1.8|1 phulka|35
Multigrain chapati|multigrain roti|9|46|4|1 chapati|45
Ragi chapati|ragi wheat chapati|7.5|46|4|1 chapati|45
Oats chapati|oats roti|9|44|4.5|1 chapati|45
Bajra roti|bajre ki roti,kambu roti,sajje rotti|7.5|45|4|1 bajra roti|60
Jolada rotti|jonna rotte,jowar bhakri|6.8|47|2|1 rotti|60
Nachni bhakri|ragi bhakri|5.8|48|2|1 bhakri|65
Tandalachi bhakri|rice bhakri,chawal ki roti|5|53|1.2|1 bhakri|60
Kuttu ki roti|buckwheat roti|7.5|42|7|1 roti|60
Singhare ki puri|vrat puri,kuttu ki puri|6|46|18|1 puri|25
Khamiri roti|khameeri roti|8.5|52|3|1 roti|80
Roomali roti (tandoor)|roomali|8.5|54|4|1 roti|70
Lachha paratha|laccha paratha,layered paratha|7.5|48|15|1 paratha|90
Ajwain paratha|plain ajwain paratha|8|46|11|1 paratha|70
Paneer kulcha|stuffed paneer kulcha|11|42|10|1 kulcha|120
Aloo kulcha|stuffed aloo kulcha|7|43|9|1 kulcha|130
Onion kulcha|pyaz kulcha|7.5|45|8|1 kulcha|120
Keema naan|kheema naan|14|38|11|1 naan|140
Cheese naan|cheese garlic naan|12|42|13|1 naan|130
Peshawari naan|kabuli naan|8.5|50|11|1 naan|130
Butter roti tandoori|tandoori butter roti|8.5|50|7|1 roti|60
Cheese paratha||11|40|14|1 paratha|110
Chilli cheese toast|cheese chilli toast|11|33|14|1 slice|60
Sugar paratha|cheeni paratha|6.5|52|11|1 paratha|80
Poli with ghee|ghee poli,tup poli|8|46|9|1 poli|45
Puran poli|holige,obbattu,bobbatlu,paruppu poli,pooran poli|6.5|50|8|1 poli|80
Coconut poli|thengai poli,kayi holige|4.5|50|13|1 poli|75
Bun parotta|madurai bun parotta|7|49|18|1 bun parotta|110
Coin parotta|mini parotta|7|48|17|1 coin parotta|40
Ilai parotta|kizhi parotta,parotta in banana leaf,pothi parotta|9|27|11|1 plate|350
Labba|stuffed mutton parotta,murtabak,chicken murtabak|13|28|13|1 piece|200
Veg kothu parotta||5.5|30|10|1 plate|300
Chapati roll veg|chapati veg roll|5.5|30|7|1 roll|130
Chapati egg roll|egg chapati roll|9|26|9|1 roll|140
Ragi bread||8.5|46|3|1 slice|30
Milk bread|sandwich bread|8.5|50|4|1 slice|30
Burger bun wheat|whole wheat bun|9.5|46|4.5|1 bun|60
Kerala paal porotta|paal porotta|7|38|12|1 plate|250
Bhatura|bhature|7.5|46|17|1 bhatura|90
Matthi bread toast with ghee|ghee toast|8|46|13|1 slice|35
Pita bread|pita|9|54|1.3|1 pita|60
Ciabatta||8.8|50|3.5|1 piece|70
Baguette|french bread|9.5|54|2|1 piece|60
Rye bread||8.5|48|3.3|1 slice|32
Brioche|brioche bun|8.5|48|14|1 bun|60
English muffin||8.5|45|2|1 muffin|57
Pretzel|soft pretzel|8.5|62|3.5|1 pretzel|115
Cornbread||6.5|43|10|1 piece|60
`, 1);

const dal = list("dal", `
Kathirikai sambar|brinjal sambar|2.6|9|2.6|1 katori|150
Keerai sambar|spinach sambar|3|8|2.6|1 katori|150
Pumpkin sambar|parangikai sambar,poosanikai sambar|2.5|9|2.4|1 katori|150
Mixed vegetable sambar|kadamba sambar|2.7|9.5|2.6|1 katori|150
Tiffin sambar|hotel tiffin sambar|2.4|10|2.4|1 katori|150
Vendakkai sambar|okra sambar|2.7|9|2.6|1 katori|150
Udupi sambar|huli,kolu huli|2.7|10|3|1 katori|150
Karnataka huli saaru|saaru,bele saaru|1.8|5.5|1.5|1 katori|150
Tomato rasam|thakkali rasam|0.9|4.5|1.2|1 glass|200
Pepper rasam|milagu rasam|0.9|4|1.3|1 glass|200
Garlic rasam|poondu rasam|1|5|1.3|1 glass|200
Lemon rasam|elumichai rasam|1|4.2|1.1|1 glass|200
Paruppu rasam|dal rasam|1.8|5|1.2|1 glass|200
Mudavattukal rasam|mudavattukal soup|0.8|4|1|1 glass|200
Milagu jeera rasam|cumin rasam,jeeraga rasam|0.9|4|1.3|1 glass|200
Keerai kootu|spinach kootu,keerai masiyal paruppu|3.8|8.5|3|1 katori|150
Sorakkai kootu|bottle gourd kootu|2.8|8|2.8|1 katori|150
Chow chow kootu|chayote kootu|2.6|8.5|2.8|1 katori|150
Peerkangai kootu|ridge gourd kootu|2.7|7.5|2.8|1 katori|150
Vazhaithandu kootu|banana stem kootu|2.8|8.5|2.8|1 katori|150
Vazhaipoo kootu|banana flower kootu|3.2|9|3|1 katori|150
Mulai keerai masiyal|keerai masiyal,keerai kadaiyal|2.6|5|2|1 katori|150
Paruppu kadaiyal|paruppu masiyal,kongu paruppu|6|15|2.8|1 katori|150
Pacha payaru kadaiyal|green gram kadaiyal,pasi payaru masiyal|6.5|16|2|1 katori|150
Kollu kadaiyal|kollu masiyal,horse gram masiyal|7|17|2|1 katori|150
Kollu paruppu|horse gram dal|7|17|2.2|1 katori|150
Thattapayaru kuzhambu|thatta payir kulambu,cowpea kuzhambu|4.6|13|4|1 katori|150
Kathirikai murungakkai kuzhambu|brinjal drumstick kuzhambu,kathirikkai kulambu|1.6|8|5|1 katori|150
Murungakkai kuzhambu|drumstick kuzhambu,murungakkai kara kulambu|1.6|8.5|4.5|1 katori|150
Potato kuzhambu|urulai kizhangu kuzhambu,urulai kulambu|1.8|11|4.5|1 katori|150
Mushroom kuzhambu|kaalan kuzhambu,kaalan kulambu|2.8|7|5.5|1 katori|150
Meal maker kuzhambu|soya kuzhambu,soya chunks kuzhambu|7|9|5|1 katori|150
Muttai kuzhambu|egg kuzhambu,muttai kulambu,mutta kulambu|6.5|6|8|1 katori|180
Vatha kuzhambu|vathal kuzhambu,vatha kulambu home|1.4|10|6|1 katori|120
Kara kuzhambu|kaara kulambu,kara kulambu|1.5|9|6|1 katori|150
Puli kuzhambu|puli kulambu,tamarind kuzhambu|1.3|9|5|1 katori|150
Thengai paal kuzhambu|coconut milk kuzhambu,sodhi,tirunelveli sodhi|2.5|8|7|1 katori|180
Manathakkali kuzhambu fresh|black nightshade kuzhambu|1.5|9|6|1 katori|120
Parippu curry kerala|kerala parippu curry,nadan parippu|5|13|4.5|1 katori|150
Theeyal|ulli theeyal,varutharacha theeyal|2|10|8|1 katori|120
Majjiga pulusu|andhra buttermilk curry|2|5.5|3.5|1 katori|150
Pulusu|mukkala pulusu,andhra vegetable stew|1.5|10|2.5|1 katori|150
Dosakaya pappu|cucumber dal|4.5|11|2.8|1 katori|150
Beerakaya pappu|ridge gourd dal|4.4|11|2.8|1 katori|150
Mudda pappu|plain toor dal andhra|7|18|2|1 katori|150
Menthi kura pappu|methi dal,menthikura pappu|5|12|3|1 katori|150
Dal kolhapuri||5.5|14|6|1 katori|150
Dal bukhara||6.5|13|9|1 katori|150
Langar dal|gurudwara dal|6|15|3|1 katori|150
Dal maharani|urad rajma dal|6|14|6|1 katori|150
Chana dal fry|chana dal tadka|6.5|17|4|1 katori|150
Masoor dal tadka|red lentil curry|6|14|3.5|1 katori|150
Moong dal tadka|yellow moong dal tadka,pasi paruppu curry|5.5|13|3|1 katori|150
Lauki chana dal|sorakkai chana dal,doodhi chana dal|4|11|3.5|1 katori|150
Sabut moong dal|green moong dal,whole moong curry|6|15|2.8|1 katori|150
Mixed dal|mix dal,pancharatna dal|6|15|3.5|1 katori|150
Varan|varan bhaat dal,waran|5.5|14|2|1 katori|150
Katachi amti|kat amti|2.5|9|2.5|1 katori|150
Usal|moong usal,mix usal|6|15|4|1 katori|150
Misal rassa|misal gravy|5|12|7|1 katori|200
Kulith pithi|kulthachi pithi,horse gram pithla|6|14|3.5|1 katori|150
Bengali moong dal|bhaja moong dal,sona moong dal|5.5|14|3.5|1 katori|150
Musur dal bengali|musur dal bengali style|5.5|13|3|1 katori|150
Dal pitha|dal pithi,dal puri stuffed pitha|6|32|3|1 piece|60
Kali dal|whole urad dal curry|6.5|15|4|1 katori|150
Gahat dal|kulath dal,kulthi dal|7|17|2.5|1 katori|150
Bhatt ki churkani|black soybean curry|8|12|5|1 katori|150
Chainsoo||8|18|5|1 katori|150
`, 1);

const veg = list("veg", `
Keerai kadayal|arai keerai kadayal,siru keerai kadayal|2.8|5|2.4|1 katori|120
Murungai keerai poriyal|moringa leaves stir fry,drumstick leaves poriyal|5.5|9|6|1 katori|100
Murungai keerai poriyal with egg|moringa egg fry|8|7|8|1 katori|120
Carrot poriyal||1.8|10|4.5|1 katori|100
Cabbage carrot poriyal|muttaikose carrot poriyal|1.9|8|4|1 katori|100
Capsicum masala|kudamilagai poriyal,capsicum curry|1.8|8|6|1 katori|120
Mushroom pepper fry|kaalan milagu varuval,mushroom varuval,kaalan varuval|3.8|7|7|1 katori|120
Mushroom gravy|kaalan gravy,mushroom curry|3|8|7|1 katori|150
Mushroom 65|kaalan 65|5|18|11|1 plate|150
Meal maker varuval|soya chunks fry,meal maker fry|14|14|8|1 katori|100
Meal maker gravy|soya chunks gravy,soya curry|8|9|6|1 katori|150
Cauliflower gravy|gobi gravy,cauliflower kurma|2.4|8|6.5|1 katori|150
Urulai varuval|potato roast,urulai kizhangu varuval,potato varuval|2.2|20|7|1 katori|120
Baby potato roast|chinna urulai roast,small potato fry|2.2|20|7|1 katori|120
Kathirikai varuval|brinjal fry,brinjal varuval|1.4|8|8|1 katori|100
Kathirikai gothsu|brinjal gothsu,gotsu|1.5|8|4.5|1 katori|130
Vendakkai varuval|okra fry,ladies finger fry,vendakkai fry|2|9|8|1 katori|100
Vendakkai mor pachadi|okra raita,vendakkai pachadi|2.4|6|4|1 katori|100
Karunai kizhangu masiyal|karunai masiyal|1.7|17|4|1 katori|120
Mango pachadi|maanga pachadi,mangai pachadi|0.6|24|1.5|1 small katori|60
Vellarikai pachadi|cucumber pachadi,cucumber raita south|1.8|4.5|3|1 katori|100
Onion raita|onion pachadi,vengaya pachadi,biryani raita|2.4|5.5|2.5|1 katori|100
Boondi raita||3.6|10|6|1 katori|100
Cucumber raita||2.4|4.5|2.2|1 katori|100
Mixed vegetable raita|veg raita|2.3|5|2.3|1 katori|100
Pineapple raita||2.2|12|2.2|1 katori|100
Mint raita|pudina raita|2.6|5|2.3|1 katori|100
Coconut milk vegetable curry|veg stew|1.8|8|7|1 katori|150
Vegetable salna|veg salna,empty salna,parotta salna|1.6|7|7|1 katori|150
Vegetable kurma white|saravana kurma,hotel white kurma|2|8|7|1 katori|150
Tomato kurma|thakkali kurma|1.8|8|7|1 katori|150
Peas kurma|pattani kurma|3.4|10|6.5|1 katori|150
Paneer kurma||7.5|7|11|1 katori|150
Potato peas masala|pattani urulai masala|2.8|14|5|1 katori|150
Raw banana curry|vazhakkai curry,vazhakkai podimas|1.8|20|5|1 katori|100
Banana flower vadai curry|vazhaipoo usili|6|13|7|1 katori|100
Kovakkai curry|ivy gourd curry,tindora fry,dondakaya fry|1.8|7|7|1 katori|100
Bendakaya fry|andhra okra fry|2.2|10|9|1 katori|100
Vankaya kura|andhra brinjal curry|1.6|8|7|1 katori|120
Aloo fry andhra|bangaladumpa vepudu|2.2|20|8|1 katori|100
Cabbage pesara pappu|cabbage moong dal curry|4|10|4|1 katori|120
Badanekai ennegayi|ennegayi,yennegai|2.8|9|10|1 katori|120
Soppina palya|greens palya|3|6|4|1 katori|100
Hagalakai gojju|bitter gourd gojju|1.5|13|5|1 katori|100
Pineapple gojju||1|18|4.5|1 katori|100
Mavina hannina gojju|mango gojju|0.9|18|3|1 katori|120
Kerala kootu curry|kootu curry|4.5|15|8|1 katori|120
Cheera thoran|spinach thoran|3|6|5.5|1 katori|100
Payar mezhukkupuratti|long beans mezhukkupuratti|2.8|8|6|1 katori|100
Achinga payar curry|yardlong beans curry|2.8|8|5|1 katori|120
Chakka puzhukku|jackfruit puzhukku|2.4|18|5|1 katori|180
Kappa puzhukku|kappa vevichathu,mashed tapioca kerala|1.2|26|3.5|1 katori|180
Kappa with fish curry|kappa meen curry|5|19|4|1 plate|350
Inji curry|ginger curry kerala|1.2|22|5|1 tbsp|20
Kichadi pachadi cucumber|vellarikka kichadi|2|5|5|1 katori|100
Beetroot pachadi kerala|beetroot kichadi|2.2|8|5|1 katori|100
Aloo jeera sabzi dry|dry aloo sabzi|2|18|6|1 katori|120
Aloo gobi matar||2.6|12|5.5|1 katori|150
Aloo beans|beans aloo sabzi|2.2|12|5|1 katori|130
Aloo baingan|aloo baigan|1.9|12|6|1 katori|150
Aloo capsicum dry|shimla mirch aloo|2|14|6|1 katori|130
Aloo rasedar|dubki wale aloo,aloo tamatar jhol|1.8|12|4|1 katori|180
Aloo chokha|chokha,aloo bharta|2|17|4|1 katori|120
Baingan chokha|baigan chokha|1.5|7|4.5|1 katori|120
Bharwa bhindi|stuffed okra,stuffed bhindi|2.8|10|9|1 katori|120
Bharwa karela|stuffed karela|2.8|10|10|1 karela|60
Bharwa shimla mirch|stuffed capsicum|3|14|6|1 capsicum|120
Tori sabzi|turai sabzi,tori ki sabji|1.4|6|4.5|1 katori|150
Parwal sabzi|parwal aloo,potoler dorma,potol curry|2|10|6|1 katori|150
Cabbage matar|patta gobi matar|2.6|9|5|1 katori|130
Matar mushroom|mushroom matar,peas mushroom|3.8|9|6.5|1 katori|150
Mushroom do pyaza||3|8|7|1 katori|150
Gajar methi|carrot methi sabzi|2.2|10|5|1 katori|120
Palak sabzi|saag,palak saag,spinach sabzi|2.8|5|4.5|1 katori|150
Palak corn|corn palak|3.2|10|6|1 katori|150
Palak mushroom||3.4|6|5.5|1 katori|150
Bathua saag|bathua sabzi|3|6|4.5|1 katori|150
Chaulai saag|amaranth saag|3|6|4|1 katori|120
Veg makhanwala|vegetable makhani|2.5|10|9|1 katori|150
Veg handi|vegetable handi|2.5|9|7.5|1 katori|150
Veg kofta curry|lauki kofta,cabbage kofta|3.2|12|9|1 katori|180
Kacche kele ki sabzi|raw banana sabzi|1.7|18|5.5|1 katori|120
Suran sabzi|yam sabzi,jimikand sabzi|1.8|16|7|1 katori|120
Paneer lababdar||8.5|7.5|15|1 katori|150
Paneer makhani|paneer makhanwala|8|8|15|1 katori|150
Paneer pasanda||9|9|16|1 katori|150
Paneer khurchan||11|7|15|1 katori|130
Paneer kolhapuri||9|8|14|1 katori|150
Paneer kali mirch|paneer pepper masala|10|6|16|1 katori|150
Paneer hariyali curry|paneer hara masala|9.5|6|13|1 katori|150
Paneer jalfrezi||9|8|12|1 katori|150
Paneer capsicum|paneer shimla mirch|9.5|8|12|1 katori|130
Chilli soya chunks|soya chilli,chilli soya|12|16|8|1 plate|180
Soya keema|soya bhurji,soyabean keema|13|12|6.5|1 katori|130
Soya matar|soya peas curry|9|11|6|1 katori|150
Tofu bhurji||11|5|8|1 katori|130
Tofu curry|tofu masala,palak tofu|7.5|6|7|1 katori|150
Papad ki sabzi|papad sabzi|6|14|10|1 katori|130
Gwar phali sabzi|guar ki sabzi|2.6|9|5.5|1 katori|130
Panchkuta||5|15|13|1 katori|120
Besan ki sabzi|patodi rassa,patwadi rassa|7|17|11|1 katori|150
Dahi aloo|dahi wale aloo|2.6|12|5|1 katori|180
Dahi bhindi||2.6|8|7|1 katori|150
Batata nu shaak|gujarati potato sabzi|1.9|15|6|1 katori|150
Dudhi chana nu shaak|lauki chana sabzi|3.5|10|5|1 katori|150
Batata bhaji|maharashtrian potato bhaji|2|18|6|1 katori|120
Farasbi bhaji|maharashtrian beans bhaji|2.4|8|5|1 katori|100
Kelyachi bhaji|ripe banana bhaji|1.5|24|5|1 katori|100
Cabbage ghonto|bandhakopir ghonto,bandhakopi|2.2|10|5.5|1 katori|130
Labra|bengali mixed vegetable,panch mishali|2|11|5|1 katori|150
Aloor dom bengali|niramish aloor dom|2.2|17|7|1 katori|150
Potoler dolma|potol dolma|4|11|9|1 piece|70
Mochar ghonto|banana flower bengali|3|12|6|1 katori|130
Echorer dalna|raw jackfruit curry bengali|2.4|12|7|1 katori|150
Dhokar dalna|dhoka dalna|6.5|15|10|1 katori|180
Chhanar dalna|paneer bengali curry|8|9|11|1 katori|150
Begun pora|bengali brinjal mash|1.4|7|4|1 katori|120
Santula|odia santula|1.6|8|3|1 katori|150
Besara|odia mustard vegetable|2.4|10|6|1 katori|150
Saga bhaja|odia greens fry|3|6|4.5|1 katori|100
Nadru yakhni|lotus stem yakhni|3.2|11|6|1 katori|150
Kashmiri paneer|paneer ruangan,tamatar chaman|9|6|15|1 katori|150
Veg Jaipuri||2.6|10|8|1 katori|150
Veg diwani handi||2.5|9|8|1 katori|150
Corn capsicum masala|sweet corn masala|3.2|14|7|1 katori|150
Baby corn masala||2.4|9|7|1 katori|150
Corn salad|sweet corn salad|3|17|2|1 bowl|150
Kachumber salad|kachumber,onion tomato cucumber salad|1|5.5|0.3|1 bowl|120
Sprouted moong salad with peanuts||8|15|5|1 bowl|150
Beetroot salad||1.6|9|1.5|1 bowl|120
Carrot salad|grated carrot salad,carrot kosambari|1.5|10|2.5|1 bowl|120
Cabbage salad||1.4|7|2|1 bowl|120
Cucumber peanut salad|khamang kakdi|3.6|6|6|1 bowl|120
Green salad with olive oil|garden salad with dressing|1.3|5|5|1 bowl|150
Mediterranean chickpea salad|chickpea salad|6|17|5|1 bowl|200
Waldorf salad||2|13|12|1 bowl|150
Cobb salad|chicken cobb salad|11|4|11|1 bowl|300
Pasta salad veg light||4.5|22|4|1 bowl|200
Grilled vegetables|grilled veggies,roasted vegetables|2|9|4|1 plate|180
Steamed broccoli with garlic|garlic broccoli|3.2|7|2.5|1 katori|120
Sauteed mushrooms|butter garlic mushroom|3.2|5|7|1 katori|120
Sauteed spinach|garlic spinach|3.2|4|4.5|1 katori|100
Baked sweet potato|roasted sweet potato,sakkaravalli kizhangu roasted|2|21|0.2|1 medium|130
Baked potato|jacket potato|2.5|21|0.2|1 medium|170
Moringa soup|murungai keerai soup,drumstick leaf soup|1.5|4|1|1 bowl|200
Drumstick soup|murungakkai soup|1.2|5|1|1 bowl|200
Tomato soup homemade|thakkali soup|1.1|6.5|1.5|1 bowl|200
Mixed vegetable clear soup|veg clear soup|0.9|4|0.5|1 bowl|200
Spinach soup|palak soup,keerai soup|1.5|4|1.5|1 bowl|200
Carrot ginger soup|carrot soup|1|7|1.5|1 bowl|200
Beetroot soup||1.1|7|1|1 bowl|200
Broccoli almond soup||2.4|5|3.5|1 bowl|200
Lemon coriander soup||0.8|4|0.7|1 bowl|200
Vazhaithandu soup|banana stem soup|0.6|4|0.6|1 bowl|200
Garlic soup|poondu soup|1|5|1.5|1 bowl|200
Mushroom soup clear||1.5|3.5|1|1 bowl|200
Millet vegetable soup|kambu soup|1.6|8|0.8|1 bowl|200
Talumein soup|noodle soup veg|2|9|1.5|1 bowl|250
Wonton soup veg||2.4|9|1.8|1 bowl|250
`, 1);

const nonveg = list("nonveg", `
Chicken kuzhambu|kozhi kuzhambu,kozhi kulambu,chicken kulambu,chicken gravy|12|5|8|1 katori|180
Chicken varuval|kozhi varuval,chicken roast dry|21|5|12|1 plate|150
Pepper chicken|milagu chicken,chicken pepper fry|21|5|11|1 plate|150
Chicken chettinad|chettinad chicken curry,chettinad kozhi|15|5.5|10|1 katori|180
Chicken sukka mangalore|kori sukka|18|6|13|1 plate|150
Chicken kurma|kozhi kurma|12.5|5.5|11|1 katori|180
Chicken salna|chicken parotta salna|6|5|7|1 katori|150
Chicken vadakkam|kozhi rasam curry|11|4|6|1 katori|180
Ginger chicken||16|9|9|1 plate|180
Garlic chicken||16|10|10|1 plate|180
Lemon chicken||15|13|8|1 plate|180
Kung pao chicken||15|9|10|1 plate|200
Sweet and sour chicken||12|18|7|1 plate|200
Schezwan chicken||16|9|10|1 plate|180
Hong Kong chicken||15|13|10|1 plate|180
Chicken drumstick fry|chicken leg fry,leg piece fry|22|6|15|1 leg piece|100
Chicken pakoda|chicken pakora,chicken bajji|18|15|15|1 plate|150
Chicken roast kerala|kerala chicken roast,kozhi roast|18|7|12|1 plate|180
Nadan kozhi curry|kerala chicken curry,nadan chicken curry|12.5|5|10|1 katori|180
Chicken ularthiyathu|kozhi ularthiyathu|20|6|13|1 plate|150
Kozhi porichathu|kerala fried chicken,chicken porichathu|22|7|15|1 plate|150
Kodi kura|telangana chicken curry,natu kodi pulusu|13|5|9|1 katori|180
Natu kodi curry|country chicken curry,nattu kozhi curry|14|5|9|1 katori|180
Nattu kozhi kulambu kongu|gramathu kozhi kuzhambu|14|5|8|1 katori|180
Chicken ghee roast dry||19|5|16|1 plate|150
Chicken liver fry|kozhi eeral varuval|20|6|10|1 plate|120
Chicken gizzard fry|kozhi koththu,mannikai fry|22|5|9|1 plate|120
Chicken heart fry||20|4|12|1 plate|100
Chicken feet|chicken legs soup,kozhi kaal|16|1|12|1 plate|120
Chicken bone broth|bone broth,chicken stock|3.2|0.8|0.6|1 cup|240
Chicken clear soup|kozhi soup clear,chicken broth|4.5|2|1.5|1 bowl|200
Chicken noodle soup||5|8|1.8|1 bowl|250
Chicken lemon coriander soup||4.5|3.5|1.5|1 bowl|200
Mutton soup|aattu kaal soup,mutton bone soup,goat soup|4.5|2|3.5|1 bowl|200
Aattukal paya with idiyappam|paya idiyappam|7|18|5|1 plate|350
Nalli fry|mutton nalli,bone marrow fry|18|4|20|1 plate|150
Mutton chukka madurai|mutton sukka varuval,aattukari chukka|23|5|14|1 plate|150
Mutton pepper fry|mutton milagu varuval|23|5|13|1 plate|150
Mutton kuzhambu|aattukari kuzhambu,mutton kulambu,kari kulambu|12.5|5|10|1 katori|180
Mutton kola curry|mutton meatball curry|11|8|12|1 katori|180
Mutton chops|mutton chops masala|19|5|16|1 chop|70
Mutton uppu kari|uppu kari|23|4|14|1 plate|150
Mutton kheema fry|kothu kari,kothukari|20|6|14|1 katori|130
Mutton cutlet||13|16|12|1 cutlet|60
Mutton kidney fry||18|4|9|1 plate|120
Mutton head curry|thalakari kuzhambu|12|4|11|1 katori|180
Mutton blood fry|ratha poriyal,rattham poriyal,goat blood fry|16|5|7|1 katori|120
Mutton bone curry|nalli nihari|12|4|13|1 katori|200
Mutton do pyaza||14|7|12|1 katori|180
Mutton rara|rara gosht|15|6|14|1 katori|180
Mutton kali mirch||15|5|14|1 katori|180
Mutton handi||14|6|13|1 katori|180
Mutton saagwala|palak gosht,saag gosht|12|5|10|1 katori|180
Railway mutton curry||13|7|10|1 katori|180
Mutton roast kerala|kerala mutton roast|19|6|14|1 plate|150
Gosht pulusu|telangana mutton curry,mamsam kura|13.5|5|11|1 katori|180
Pandi curry|coorg pork curry|16|4|19|1 katori|150
Pork fry|pork roast,panni varuval|20|4|22|1 plate|150
Pork chilli|chilli pork|16|8|18|1 plate|180
Smoked pork|naga pork|20|4|22|1 plate|150
Pork chops||24|0|14|1 chop|120
Ham|cooked ham|18|2|6|2 slices|56
Pepperoni||20|1|44|5 slices|25
Turkey breast|roast turkey|29|0|2|1 serving|100
Duck curry|vaathu kari,tharavu curry|13|5|15|1 katori|180
Duck roast|tharavu roast|19|5|21|1 plate|150
Rabbit curry|muyal kari|17|5|8|1 katori|180
Quail curry|kaadai kuzhambu|14|5|9|1 katori|180
Turkey curry|vaankozhi curry,vaan kozhi kuzhambu|16|5|7|1 katori|180
Beef chilli|chilli beef|18|8|12|1 plate|180
Beef keema||18|4|13|1 katori|130
Beef burger patty||22|2|18|1 patty|100
Meen kuzhambu|fish kuzhambu,meen kulambu,fish kulambu|9.5|6|6|1 katori|180
Madurai ayira meen kuzhambu|ayira meen kulambu|9|7|7|1 katori|180
Meen varuval|fish varuval,meen fry tamil|20|5|11|1 piece|80
Vanjaram fry|seer fish fry,vanjaram varuval|21|4|12|1 slice|100
Vaval fry|pomfret fry,vavval meen fry|19|5|12|1 fish|150
Nethili meen crispy|anchovy crispy fry,natholi fry|21|12|15|1 plate|100
Mathi fry|sardine fry,chaala fry,mathi varuval|21|4|15|3 fish|100
Mathi curry|sardine curry,mathi kuzhambu|11|5|9|1 katori|180
Ayala fry|mackerel fry,bangda fry,kanangeluthi fry|20|4|15|1 fish|110
Ayala curry|mackerel curry,bangda curry|11|5|9|1 katori|180
Sura puttu|shark puttu,sura meen puttu|19|5|8|1 katori|120
Karuvadu fry|dry fish fry,karuvadu varuval|34|4|16|1 small plate|40
Karuvadu thokku|dry fish thokku|20|8|14|1 tbsp|25
Jilebi meen fry|tilapia fry,jilebi fish varuval|20|5|10|1 fish|130
Rohu fry|rui fry,rui mach bhaja|18|4|12|1 piece|80
Catla curry|katla kalia,katla fish curry|10.5|6|8|1 katori|180
Viral meen kuzhambu|murrel fish curry,korameenu pulusu|11|5|6|1 katori|180
Tuna fry|choora fry,soorai fry|24|4|9|1 piece|80
Tuna curry|choora curry,soorai kuzhambu|13|5|5|1 katori|180
Kilanga fry|lady fish fry|19|6|11|2 fish|100
Sankara meen fry|red snapper fry|20|5|10|1 fish|140
Basa grilled|grilled basa|17|1|5|1 fillet|150
Salmon grilled|grilled salmon,baked salmon|24|0|13|1 fillet|150
Koli fish curry|maharashtrian fish curry|10|5|7|1 katori|180
Bombil fry|bombay duck fry|12|16|12|3 pieces|100
Surmai fry|king fish rava fry|20|8|12|1 slice|100
Fish 65||18|12|13|1 plate|150
Fish manchurian||13|13|9|1 plate|180
Fish cutlet|meen cutlet,tuna cutlet|13|17|10|1 cutlet|55
Fish pakora|fish pakoda,fish koliwada|16|14|13|1 plate|150
Fish masala|fish tawa masala|15|7|10|1 plate|180
Fish soup||5|3|1.5|1 bowl|200
Steamed fish|meen avial steamed|19|1|3|1 piece|100
Fish biryani seer fish|vanjaram biryani|9|20|6|1 plate|300
Fish puttu||18|5|7|1 katori|120
Prawn fry|eral varuval,eral fry,prawn varuval|20|6|11|1 plate|120
Prawn 65|eral 65|17|14|13|1 plate|150
Prawn pepper fry|eral milagu varuval|19|5|10|1 plate|120
Prawn thokku|eral thokku|15|8|11|1 katori|120
Prawn curry|eral curry,chemmeen kari|11|6|8|1 katori|180
Prawn roast kerala|chemmeen roast|18|8|11|1 plate|130
Chilli prawns|prawn chilli|15|10|9|1 plate|180
Butter garlic prawns||17|4|13|1 plate|150
Prawn tempura||12|20|13|4 pieces|100
Prawn cutlet||12|17|10|1 cutlet|55
Dried prawn chutney|chemmeen chammanthi|26|12|14|1 tbsp|15
Crab fry|nandu varuval,nandu fry,crab roast|14|6|9|1 plate|200
Crab lollipop||13|18|13|1 piece|40
Squid rings|fried calamari,calamari rings|15|15|12|1 plate|120
Kadamba thokku|squid thokku|14|8|10|1 katori|120
Mussels fry|kallumakkaya fry,kadukka fry|15|10|12|1 plate|100
Clams curry|kakka irachi,tisrya|12|7|8|1 katori|150
Oyster|oysters raw|9|5|2.3|6 pieces|85
Octopus grilled||22|3|4|1 serving|100
Fish eggs fry|meen sinai fry,meen muttai|22|4|12|1 small plate|80
Chicken lababdar||13.5|7|13|1 katori|180
Chicken rara||15|6|13|1 katori|180
Chicken kali mirch|murgh kali mirch|15|5|13|1 katori|180
Chicken rezala||13|6|13|1 katori|180
Chicken bharta||14|6|13|1 katori|180
Chicken jalfrezi||14|7|8|1 katori|180
Chicken methi|methi chicken,methi murgh|14|5|9|1 katori|180
Chicken tikka masala||14|7|11|1 katori|180
Chicken angara||15|6|12|1 katori|180
Chicken patiala|patiala chicken|13|6|13|1 katori|180
Chicken afghani|afghani chicken,malai tikka|20|4|14|4 pieces|160
Chicken hyderabadi curry|hyderabadi chicken masala|14|6|11|1 katori|180
Chicken seekh kebab||17|5|11|1 seekh|70
Chicken shami kebab|chicken shammi|17|9|9|1 piece|50
Kalmi kebab||21|4|13|1 piece|100
Pahadi chicken kebab|pahadi kebab|21|4|9|4 pieces|150
Chicken reshmi tikka|reshmi tikka|20|4|12|4 pieces|150
Mutton tikka||22|3|13|4 pieces|120
Kakori kebab||14|6|20|1 piece|60
Mutton burra kebab|barrah kebab|21|3|17|2 pieces|140
Tandoori prawns||20|4|7|4 pieces|100
Chicken tandoori half|half tandoori chicken|22|3|9|1 half|300
Grilled chicken full|full grill chicken|25|2|12|1 whole|900
Grilled chicken half|half grill chicken|25|2|12|1 half|450
Chicken barbeque leg|bbq leg piece|22|5|12|1 leg|130
Chicken meatballs|chicken kofta|17|7|10|4 pieces|120
Chicken schnitzel||18|15|13|1 piece|150
Chicken cordon bleu||19|10|14|1 piece|180
Chicken kiev||16|12|18|1 piece|160
Chicken parmigiana|chicken parmesan|17|11|11|1 piece|200
Chicken salami slices|chicken cold cuts|16|3|14|2 slices|40
Beef stroganoff||12|6|12|1 bowl|250
Shepherds pie|cottage pie|8|11|8|1 plate|300
Fish with lemon butter sauce||18|3|12|1 plate|200
Chicken ularthu masala dosa filling|chicken masala dry|16|7|9|1 katori|120
Chicken khao suey|khao suey chicken|8|12|9|1 bowl|350
Chicken chow mein|chicken hakka noodles home|9|21|7|1 plate|300
Chicken chop suey||8|20|9|1 plate|350
Egg kothu idli|muttai kothu idli|7|22|8|1 plate|250
`, 1);

const egg = list("egg", `
Masala omelette|onion omelette,muttai omelette|11|3|14|1 omelette|110
Cheese omelette||14|2|18|1 omelette|120
Mushroom omelette||10|3|11|1 omelette|130
Spinach omelette|palak omelette|10|2.5|11|1 omelette|130
Chicken omelette||15|2.5|12|1 omelette|140
Half boiled egg|half boil,poached egg,runny egg|12.5|0.8|9.5|1 egg|50
Scrambled eggs|scrambled egg|11|2|13|1 plate|110
Muttai podimas|egg podimas|12|5|12|1 katori|110
Muttai thokku|egg thokku|9|7|11|1 katori|130
Egg pepper fry|muttai milagu varuval,egg pepper roast|11|4|12|1 plate|120
Egg kurma|muttai kurma|7.5|6|11|1 katori|180
Egg masala|egg gravy,anda masala|8|6|9|1 katori|180
Egg keema|anda keema,egg ghotala|11|5|13|1 katori|140
Anda bhurji pav|egg bhurji pav|10|24|11|1 plate|220
Egg manchurian||9|14|11|1 plate|180
Chilli egg|egg chilli|9|10|10|1 plate|180
Egg pakora|egg bajji,muttai bajji|9|15|14|1 piece|50
Egg cutlet||9|17|11|1 cutlet|60
Egg kebab||11|10|12|1 piece|50
Egg salad sandwich|egg sandwich,egg mayo sandwich|9|25|11|1 sandwich|150
Egg toast sandwich|bread omelette sandwich|10.5|24|10|1 sandwich|150
Egg kothu parotta home|muttai kothu parotta|9|27|11|1 plate|300
Egg noodles||7|24|7|1 plate|300
Egg puttu|mutta puttu|9|24|8|1 cup|150
Egg drop soup||3.5|4|2|1 bowl|200
Egg shawarma||9|22|12|1 roll|200
Egg hash|eggs and potato|7.5|12|8|1 plate|200
Eggs florentine||9|9|12|1 plate|220
Frittata|vegetable frittata|10|4|10|1 slice|120
Kadai muttai fry|kaadai muttai fry,quail egg fry|12|4|13|1 plate|80
Salted egg||13|2|14|1 egg|60
Devilled egg|deviled egg|11|1.5|21|1 half|30
`, 2);

const snack = list("snack", `
Onion bajji|vengaya bajji|5|26|14|1 bajji|35
Potato bajji|urulai bajji,aloo bajji|4.5|28|13|1 bajji|35
Raw banana bajji|vazhakkai bajji|4.3|28|13|1 bajji|35
Chilli bajji|milagai bajji|5|25|14|1 bajji|45
Bread bajji|bread bhajji|7|34|15|1 piece|55
Cauliflower bajji|gobi bajji|4.5|22|13|1 bajji|35
Onion pakoda|vengaya pakoda,pyaz pakora,ulli pakodi|7|34|22|1 plate|100
Medhu pakoda|soft pakoda|7.5|32|18|1 plate|100
Cabbage pakoda|muttaikose pakoda|6.5|30|19|1 plate|100
Keerai vadai|spinach vada,keerai vada|8.5|26|16|1 vadai|45
Vazhaipoo vadai|banana flower vada|9|26|14|1 vadai|40
Paruppu vadai|parippu vada,masal vadai small,aama vadai|10|29|15|1 vadai|40
Medhu vadai|ulundhu vadai,uzhunnu vada,medu vada hotel|8|28|15|1 vadai|50
Sambar vadai|vada in sambar|4.8|15|6|1 plate|200
Thayir vadai|curd vadai,perugu vada|5.5|15|7|1 piece|100
Mini samosa|onion samosa,cocktail samosa|6|38|20|1 mini samosa|20
Chicken samosa|keema samosa,mutton samosa|10|30|18|1 samosa|50
Paneer samosa||10|32|20|1 samosa|60
Veg cutlet|vegetable cutlet,beetroot cutlet|4|24|11|1 cutlet|55
Paneer cutlet||10|20|13|1 cutlet|55
Corn cutlet|corn tikki|5|27|10|1 cutlet|50
Soya cutlet||11|20|9|1 cutlet|55
Veg lollipop||5|24|12|1 piece|35
Kaalan roadside|roadside kaalan,mushroom kaalan,rodu kadai kaalan|4|16|9|1 plate|200
Thattu vadai set|thattu vadai set salem,salem thattu vadai set|6|32|14|1 set|60
Norukkal|norukkal set,salem norukkal|6|30|13|1 plate|120
Masala puri chennai|channa masala puri|5|22|7|1 plate|200
Masala sundal|beach sundal,thenga manga pattani sundal|7.5|19|5|1 cup|120
Pattani sundal|peas sundal,white peas sundal|7.5|20|4|1 cup|120
Rajma sundal||7.5|20|4|1 cup|120
Thenga manga pattani|sundal with mango|7|20|4.5|1 cup|120
Sprouts sundal|green gram sprouts sundal|7|15|3|1 cup|120
Boiled sweet corn cup|cup corn,butter corn|3.2|19|4|1 cup|130
Masala corn cup|chatpata corn|3.2|20|4.5|1 cup|130
Roasted corn cob|bhutta,roasted bhutta,sutta makkacholam|3.5|23|1.8|1 cob|130
Boiled groundnut masala|boiled peanut chaat|11|16|18|1 cup|100
Masala peanuts|masala kadalai,masala verkadalai|20|28|36|1 handful|30
Pepper cashews|masala cashew,munthiri fry|17|28|46|1 handful|30
Kara boondi|khara boondi|12|48|34|1 handful|30
Omapodi|ompodi,sev plain,nylon sev|12|48|36|1 handful|30
Pepper sev|milagu sev|12|48|34|1 handful|30
Madras mixture|south indian mixture,kara mixture|13|46|34|1 handful|30
Cornflakes mixture|corn flakes chivda|8|55|28|1 handful|30
Aval mixture|poha mixture|9|52|26|1 handful|30
Kai murukku|hand murukku,suthu murukku|8|58|24|1 murukku|25
Mullu murukku|magizhampoo murukku|9|56|26|1 murukku|12
Rice murukku|arisi murukku,chakli,chakri|8|57|25|1 murukku|15
Banana chips|nendran chips,vazhakkai chips,ethakka upperi|2.2|58|34|1 handful|30
Potato chips homemade|urulai chips,aloo chips|6|53|35|1 handful|30
Tapioca chips|maravalli chips,kappa chips|1.8|65|27|1 handful|30
Jackfruit chips|chakka varuthathu,chakka chips|4|58|33|1 handful|30
Bitter gourd chips|pavakkai chips|7|42|32|1 handful|25
Rice vathal|vadagam,javvarisi vadam,fryums,vadam|4|60|30|1 handful|15
Sago vada small|javvarisi vadai|5|36|16|1 vada|45
Roasted papad|suttta appalam,papad roasted,roasted appalam|24|56|3|1 papad|10
Masala papad|masala appalam|10|32|9|1 piece|40
Fried appalam|appalam fried,pappadam fried|18|44|26|1 appalam|10
Chakoli|kodubale,ring murukku|9|54|27|1 piece|15
Congress kadlekai|congress peanuts|23|20|44|1 handful|30
Mysore bonda|mysore bajji|5.5|33|15|1 bonda|40
Aloo bonda|potato bonda,batata vada|5|27|13|1 bonda|60
Egg bonda chaat|egg bonda masala|8.5|14|12|1 plate|180
Banana bonda|banana buns fried|5|42|13|1 bonda|45
Parippu vada kerala|kerala parippu vada|10|28|15|1 vada|45
Neyyappam kerala snack|unniyappam,unni appam|4|48|17|1 unniyappam|25
Chicken roll kerala|kerala chicken roll|11|26|14|1 roll|90
Kappa bonda|tapioca bonda|2.8|32|12|1 bonda|45
Erachi pathiri|meat pathiri|12|26|12|1 piece|120
Chatti pathiri||10|22|13|1 slice|120
Khara puffs|masala puff,curry puff|6.5|36|24|1 puff|80
Kanda bhaji|onion bhaji,khekda bhaji|6.5|32|21|1 plate|100
Surali wadi|suralichi vadi|6|14|8|1 plate|100
Chakli bhajani|bhajani chakli|10|50|27|1 chakli|18
Chivda|patal poha chivda,lasun chivda|9|48|28|1 handful|30
Farsan|gathiya,ganthiya,bhavnagari gathiya|12|46|34|1 handful|30
Sev mamra|sev murmura,mamra chivda|9|58|18|1 cup|40
Khaman|khaman dhokla,nylon khaman|8|26|7|1 piece|40
Khichu|papdi no lot|2.5|25|4|1 bowl|150
Dal vada|dal wada gujarati|10|26|15|1 vada|25
Dal kachori|moong dal kachori,khasta kachori|9|42|26|1 kachori|60
Kachori sabzi|kachori with aloo sabzi|5.5|28|15|1 plate|250
Gobi pakora||5|22|14|1 plate|100
Palak pakora|spinach pakora|6.5|26|18|1 plate|100
Mix veg pakora|vegetable pakora,bhajiya|6|26|17|1 plate|100
Moong dal pakora|mangode,bhajia moong|10|26|16|1 plate|100
Paneer tikka roll snack|paneer tikka bites|13|9|15|4 pieces|120
Soya chaap tikka|malai soya chaap tikka|13|14|13|1 plate|180
Aloo tikki burger snack|tikki bun|6|33|10|1 piece|130
Dahi bhalla|dahi bhalle,dahi bada|5.5|17|6|1 plate|180
Palak patta chaat||5|22|13|1 plate|150
Tokri chaat|basket chaat,katori chaat|5|26|13|1 plate|200
Dahi bhalla papdi|bhalla papdi chaat|5|22|8|1 plate|200
Ram ladoo||9|24|16|1 plate|120
Gol gappa|golgappe,puchka,phuchka,gupchup|3.5|27|8|6 pieces|150
Jhal muri|jhalmuri,masala muri|7|48|12|1 cup|60
Telebhaja|beguni,peyaji|5|28|18|1 piece|40
Kolkata egg roll snack|egg kathi roll|9|27|15|1 roll|170
Mughlai fish fry bengali|fish fry kolkata,bhetki fry|15|16|13|1 piece|110
Vegetable chop|bhejitebil chop,veg chop|4|28|14|1 chop|70
Singara|shingara|5|32|17|1 piece|70
Ghugni chaat||7|20|5|1 plate|180
Sattu litti with ghee||9|44|12|1 litti|85
Dhuska|dhuska jharkhand|7|34|16|1 piece|70
Thekua savoury|nimki bihari|7|54|26|1 handful|30
Makhana roasted masala|phool makhana roasted,lotus seeds roasted|10|70|9|1 cup|25
Roasted chickpeas|roasted kabuli chana,crunchy chickpeas|19|56|8|1 handful|30
Roasted soya nuts|soya nuts|38|30|22|1 handful|30
Roasted pumpkin seeds masala||29|14|47|1 handful|25
Roasted makkhana jaggery|gur makhana|7|76|8|1 cup|30
Ragi murukku|ragi chakli|8|57|24|1 piece|15
Ragi chips|ragi ribbon pakoda|8|56|26|1 handful|30
Ragi cookies|millet cookies|7|60|24|1 cookie|18
Oats cookies homemade||7.5|58|20|1 cookie|20
Oats murukku||10|54|25|1 piece|15
Baked samosa||6.5|36|9|1 samosa|60
Baked nachos home|ragi nachos|8|62|16|1 handful|30
Air fried potato|air fryer fries|3|28|4|1 plate|120
Cheese balls|cheese corn balls|9|27|20|1 piece|25
Cheese cutlet|paneer cheese cutlet|10|22|17|1 piece|50
Garlic bread stick||8.5|44|14|1 piece|35
Bread roll stuffed|aloo bread roll|6|34|13|1 roll|70
Chicken cheese puff||11|28|22|1 puff|95
Khakhra methi|methi khakhra|12|58|12|1 khakhra|20
Murmura chaat|churumuri,nargis mandakki,girmit|5|34|8|1 plate|100
Masala mandakki|mandakki oggarane,puffed rice upma|5|44|9|1 plate|100
Menasinakai bajji|karnataka mirchi bajji|5|26|15|1 bajji|50
Ambode|chattambade,masala vade karnataka|10|28|15|1 vade|40
Hurihittu|huri hittu|12|68|4|1 tbsp|15
Sweet potato fries|sweet potato chips baked|2|28|8|1 plate|120
Sweet potato chaat|shakarkandi chaat|1.9|24|0.6|1 plate|150
Peanut chaat|peanut salad masala|12|14|20|1 bowl|100
Chana jor garam||18|54|14|1 cup|40
Chikhalwali|corn bhel|4|24|5|1 plate|150
Sprouts bhel|healthy bhel|6|22|4|1 plate|150
`, 1);

const fastfood = list("fastfood", `
Veg shawarma|paneer shawarma,falafel shawarma|7|26|12|1 roll|200
Chicken shawarma plate with kuboos|plate shawarma|13|16|12|1 plate|350
Shawarma no mayo|chicken shawarma diet,shawarma without mayonnaise|14|22|6|1 roll|180
Mexican shawarma|spicy shawarma|12|23|13|1 roll|220
Kathi roll veg|veg kathi roll,veg frankie roll|5|30|10|1 roll|170
Paneer frankie||9|28|13|1 roll|180
Mutton frankie|mutton roll|11|25|13|1 roll|180
Peri peri chicken burger||12|25|12|1 burger|200
Paneer burger||10|27|13|1 burger|200
Cheese burger|veg cheese burger|8|27|13|1 burger|180
Double patty chicken burger|chicken double burger|14|20|15|1 burger|260
Fish burger||10|26|12|1 burger|180
Egg burger||10|25|12|1 burger|170
Bombay masala sandwich|masala toast sandwich,mumbai sandwich|6|28|10|1 sandwich|180
Paneer tikka sandwich|paneer grilled sandwich|10|26|11|1 sandwich|180
Corn cheese sandwich|corn spinach sandwich|8.5|27|11|1 sandwich|170
Chocolate sandwich|nutella sandwich|7|48|18|1 sandwich|110
Peanut butter banana sandwich||10|37|12|1 sandwich|130
Chicken tikka sandwich||13|24|8|1 sandwich|180
Cucumber sandwich|veg cucumber sandwich|5.5|28|6|1 sandwich|130
Jungle sandwich|triple layer sandwich|7|26|13|1 sandwich|300
Sub sandwich veg|veg sub|6|27|6|1 sub|220
Hakka noodles|veg hakka noodles,chowmein,veg chowmein|4.5|26|7|1 plate|300
Chicken schezwan noodles||8.5|24|8|1 plate|300
Singapore noodles||6|24|7|1 plate|300
Paneer noodles||7.5|24|9|1 plate|300
Mushroom noodles||5|25|7|1 plate|300
Pan fried noodles||6|24|9|1 plate|320
Egg maggi|maggi with egg|7.5|20|8|1 bowl|250
Vegetable maggi|veg masala maggi|4|21|5.5|1 bowl|250
Cheese maggi||6.5|22|10|1 bowl|230
Gobi manchurian dry|cauliflower manchurian,gobi manchurian|4|20|11|1 plate|180
Gobi manchurian gravy||3.2|14|7|1 plate|250
Paneer 65|paneer pakoda 65|12|15|17|1 plate|150
Paneer manchurian||10|13|13|1 plate|180
Mushroom manchurian||4|16|9|1 plate|180
Chilli gobi|gobi chilli|3.5|17|10|1 plate|180
Chilli parotta veg||6.5|32|13|1 plate|250
Chilli potato|potato chilli|3|26|10|1 plate|180
Honey cauliflower|honey gobi|3.2|27|10|1 plate|180
Veg spring roll|vegetable spring roll|4.5|28|12|1 roll|60
Chicken spring roll||9|24|12|1 roll|65
Steamed veg momos|veg momo steamed|5.5|27|3|6 pieces|150
Chicken momos pan fried|kothey momo|11|23|9|6 pieces|150
Jhol momo|momo in soup|7|14|5|1 bowl|300
Cheese momos||8|26|9|6 pieces|150
Peri peri fries|masala fries|3.5|40|16|1 plate|120
Cheese fries|cheesy fries|6.5|32|18|1 plate|150
Potato cheese shots|cheesy bites|6|30|15|1 plate|120
Chicken cheese fries||10|26|16|1 plate|200
Veg cheese pizza homemade|home pizza,pan pizza veg|9|30|10|1 slice|100
Paneer pizza|paneer tikka pizza|10.5|29|11|1 slice|110
Chicken pizza|bbq chicken pizza|12.5|28|10|1 slice|110
Pepperoni pizza||12|30|13|1 slice|110
Corn cheese pizza||9.5|31|10|1 slice|105
Thin crust pizza veg|thin crust margherita|10|29|9|1 slice|75
Bread pizza||9|28|10|1 piece|80
Calzone||10|30|11|1 piece|200
Red sauce pasta|penne in red sauce|4.5|22|4.5|1 plate|300
White sauce pasta|pasta in white sauce,bechamel pasta|6|21|8|1 plate|300
Masala pasta|indian style pasta,desi pasta|4.5|23|5.5|1 plate|300
Chicken pasta red sauce||9|19|5|1 plate|300
Tuna pasta||9|19|5|1 plate|300
Carbonara|spaghetti carbonara|9|22|12|1 plate|300
Ravioli|cheese ravioli|8|24|7|1 plate|250
Gnocchi||4|28|4|1 plate|250
Ratatouille||1.2|6|4|1 bowl|200
Quiche|vegetable quiche|8|18|17|1 slice|120
Corn dog||9|27|15|1 piece|120
Chicken hot wings|buffalo wings|19|4|18|6 pieces|150
Chicken strips homemade|air fried chicken strips|21|13|7|4 pieces|130
Chicken 555||18|12|13|1 plate|180
Chicken hariyali roll||13|23|9|1 roll|190
Mandi plate half chicken|half chicken mandi|12|17|8|1 plate|600
Falafel plate||8|20|13|1 plate|250
Shish kebab||18|4|13|1 skewer|90
Doner kebab|gyros,gyro|13|19|11|1 roll|250
Poutine||6|22|11|1 plate|250
Bibimbap chicken||8.5|19|5|1 bowl|400
Korean corn dog||8|31|15|1 piece|130
Japchae||4|21|6|1 plate|250
Bulgogi|beef bulgogi|16|9|9|1 plate|180
Dan dan noodles||8|22|10|1 bowl|350
Mapo tofu||8|5|10|1 bowl|200
Dumplings fried|potstickers|9|25|10|6 pieces|150
Khao pad kai|thai basil fried rice|9|23|6|1 plate|300
Pad kra pao|thai basil chicken|15|5|9|1 plate|180
Vietnamese rice paper roll|summer roll|6|17|1.5|2 rolls|150
Banh mi||11|26|9|1 sandwich|220
Tempura vegetables|veg tempura|3|24|12|1 plate|120
Sushi tuna roll|tuna maki,spicy tuna roll|8|27|4|6 pieces|170
Okonomiyaki||7|18|9|1 piece|250
Takoyaki||7|20|9|6 pieces|130
Chicken teppanyaki||18|5|7|1 plate|250
Yakisoba||6.5|22|7|1 plate|300
Onigiri|rice ball|4|32|1|1 piece|100
Veg sushi platter|cucumber avocado roll|3|28|4|8 pieces|200
Chimichanga||9|26|13|1 piece|250
Chilli con carne||9|10|6|1 bowl|250
Bean chilli|veg chilli,mexican beans|5.5|15|2.5|1 bowl|250
Veg taco bowl|mexican bowl veg|5|19|5|1 bowl|350
Nachos with beans||6|30|14|1 plate|200
`, 1);

const sweet = list("sweet", `
Rava laddu|rava urundai,sooji laddu|6|60|17|1 laddu|35
Motichoor laddu|motichur ladoo|5.5|58|20|1 laddu|40
Boondi laddu|boondhi laddu,tirupati laddu|6|59|20|1 laddu|45
Kadalai urundai|peanut ladoo,groundnut laddu,verkadalai urundai|15|50|28|1 laddu|30
Dry fruit laddu|dry fruits ladoo,dates nuts laddu|9|52|24|1 laddu|30
Methi laddu||9|48|28|1 laddu|35
Aate ke laddu|atta laddu,wheat laddu|8|55|24|1 laddu|35
Kambu laddu|bajra laddu|9|58|18|1 laddu|30
Thinai laddu|thinai maavu urundai|9|60|15|1 laddu|30
Kollu laddu|horse gram laddu|14|58|10|1 laddu|30
Pasi payaru urundai|green gram laddu|14|58|14|1 laddu|30
Karuppu ulundhu laddu|black urad laddu,karuppu ulundhu urundai|13|55|17|1 laddu|30
Semiya payasam|vermicelli payasam,semiya kheer|3.5|21|4.5|1 cup|150
Javvarisi payasam|sago payasam,sabudana kheer|2.8|22|4|1 cup|150
Parippu payasam|paruppu payasam,pradhaman|4|25|6|1 cup|150
Carrot payasam|carrot kheer|3|16|4.5|1 cup|150
Arisi payasam|paal payasam,pal payasam|3.6|20|4.5|1 cup|150
Ada pradhaman||2.4|30|7|1 cup|150
Badam kheer|almond kheer|5|16|7.5|1 cup|150
Apple kheer||3|17|4|1 cup|150
Beetroot halwa||3.5|28|10|1 katori|100
Wheat halwa|godhumai halwa,muscoth halwa|2.5|52|16|1 piece|50
Banana halwa|nendran halwa|2|48|15|1 piece|50
Bread halwa||5|42|17|1 katori|80
Suji halwa|sheera,sooji halwa,rava sheera|4|40|15|1 katori|100
Atta halwa|aate ka halwa,kada prasad,karah prashad|5|42|22|1 katori|80
Besan halwa||8|40|24|1 katori|80
Lauki halwa|bottle gourd halwa|4|24|9|1 katori|100
Karachi halwa|bombay halwa,cornflour halwa|1|68|13|1 piece|30
Kasi halwa|kashi halwa,poosanikai halwa,white pumpkin halwa|1.5|38|10|1 katori|80
Pumpkin halwa|parangikai halwa|2.5|28|9|1 katori|100
Coconut barfi|nariyal barfi,thengai barfi|4.5|52|24|1 piece|35
Besan barfi||9|50|26|1 piece|35
Milk barfi|doodh barfi,milk cake,mawa barfi|10|52|18|1 piece|35
Chocolate barfi||8|52|20|1 piece|35
7 cup cake|seven cup burfi,7 cups burfi|6|56|24|1 piece|35
Kaju roll|kaju pista roll|12|52|24|1 piece|25
Dry fruit halwa||6|48|20|1 piece|30
Jangiri|jangri|5|62|13|1 jangiri|50
Kala jamun|black jamun|6|48|15|1 piece|50
Peda|milk peda,mathura peda|12|56|15|1 peda|20
Kesar peda||11|56|15|1 peda|20
Chandrakala|suryakala,chandrakala sweet|6|48|24|1 piece|50
Ellu kozhukattai|sesame kozhukattai|4.5|38|9|1 kozhukattai|40
Susiyam|suyyam,sugiyan|6|42|12|1 piece|40
Athirasam|ariselu,arisalu,kajjaya|4|58|20|1 piece|40
Appam sweet karthigai|nei appam karthigai,sweet kuzhi appam|4|48|15|1 piece|30
Kamarkat|kamarkattu,coconut jaggery candy|2.5|74|15|1 piece|8
Kadalai mittai kovilpatti|kovilpatti kadalai mittai|16|48|28|1 piece|20
Ellu mittai|til chikki,sesame chikki,gajak,tilkut|13|50|30|1 piece|20
Rajgira chikki|amaranth chikki|9|72|7|1 piece|20
Coconut chikki||4|58|24|1 piece|20
Mysore pa soft|ghee mysore pak,krishna sweets mysorepa|5|42|38|1 piece|30
Rose milk kulfi|rose kulfi|4.5|24|10|1 kulfi|70
Mango kulfi||4.5|26|9|1 kulfi|70
Malai kulfi||5.5|24|12|1 kulfi|70
Mango ice cream||3.3|25|9.5|1 scoop|65
Strawberry ice cream||3.2|27|8.5|1 scoop|65
Chocolate ice cream|choco ice cream|3.8|28|11|1 scoop|65
Butterscotch ice cream||3.5|28|11|1 scoop|65
Black currant ice cream||3.4|27|9|1 scoop|65
Tender coconut ice cream|elaneer ice cream|3|22|11|1 scoop|65
Ice cream cone|cone ice cream,chocolate cone|3.8|32|14|1 cone|75
Ice lolly|ice candy,pepsi ice,kuchi ice,popsicle|0|18|0|1 stick|60
Gola|ice gola,baraf gola,chuski|0|22|0|1 gola|150
Banana split||3.3|26|8|1 bowl|250
Milk agar agar|kadalpasi,china grass pudding|2.6|16|2.5|1 cup|120
Elaneer pudding|tender coconut pudding|2|14|4|1 cup|120
Mango pudding|mango mousse|2.6|20|7|1 cup|120
Chocolate cake slice|choco cake|4.5|50|17|1 slice|80
Vanilla cake|sponge cake,plain cake|5.5|54|13|1 slice|60
Carrot cake||4.5|50|19|1 slice|80
Rava cake|semolina cake,basbousa|5|50|13|1 piece|60
Marble cake||5|52|18|1 slice|60
Cupcake vanilla|cup cake,muffin vanilla|5|54|17|1 cupcake|50
Banana walnut cake|banana cake|5.5|48|17|1 slice|65
Ghee cake|butter cake|5|50|24|1 slice|50
Japanese cheesecake||8|28|15|1 slice|80
Birthday cake with cream|cream cake,fresh cream cake|4|42|18|1 slice|90
Lava cake homemade|choco lava|6|45|22|1 cake|80
Macaron||8|58|20|1 macaron|15
Meringue||6|80|0.2|1 piece|12
Marshmallow||2|80|0.2|4 pieces|28
Gummy candy|jelly beans,gummies,jelly candy|4|78|0.3|1 handful|30
Lollipop candy|hard candy,mittai|0|96|0.2|1 piece|10
Cotton candy|panju mittai,candy floss,sohan papdi pink|0|99|0|1 stick|25
Peanut brittle||10|68|20|1 piece|20
Milk chocolate almonds|chocolate coated almonds,choco almonds|11|44|40|1 handful|30
White chocolate||6|59|32|4 squares|25
Dark chocolate 85%|85 dark chocolate|10|22|46|2 squares|20
Chocolate fudge|fudge|2.5|74|11|1 piece|25
Khubani malai||4|36|9|1 bowl|120
Double ka meetha hyderabadi|double ka meetha|5|42|13|1 piece|90
Sheera pineapple|pineapple sheera|3|38|12|1 katori|100
Anarsa||4|60|18|1 piece|30
Chirote maharashtrian||5|58|26|1 piece|25
Sutarfeni|feni sweet,pheni|6|60|26|1 piece|40
Ghari surti||8|48|30|1 piece|50
Magas|magaj,mohanthal soft|10|46|30|1 piece|30
Doodhpak||4.5|19|5|1 cup|150
Lavang latika|laung lata|6|50|20|1 piece|60
Parwal ki mithai||6|48|10|1 piece|40
Chhena jhili||9|44|14|1 piece|60
Rasabali||8|30|9|1 cup|150
Kheer kadam|raskadam|10|50|13|1 piece|40
Nolen gur sandesh|notun gur sandesh|12|48|13|1 piece|30
Patishapta|patishapta pitha|5|38|9|1 piece|70
Pithe puli|puli pithe,dudh puli|4|28|6|1 cup|150
Til laddu|ellu laddu,sesame ladoo|12|50|30|1 laddu|25
Lapsi|fada lapsi,dalia sweet|4|38|12|1 katori|120
Rajbhog||7|42|6|1 piece|80
Kesar rasgulla|orange rasgulla|5|40|2|1 piece|45
Chum chum bengali malai|malai chum chum|8|40|9|1 piece|60
`, 1);

const drink = list("drink", `
Lemon tea|lime tea,sulaimani without sugar|0.1|4|0|1 cup|150
Green tea||0|0.2|0|1 cup|200
Green tea with honey||0|3.5|0|1 cup|200
Ginger tea|inji tea,adrak chai,ginger milk tea|1.6|7|1.7|1 cup|150
Masala chai|masala tea,spiced tea|1.7|7.5|1.8|1 cup|150
Cardamom tea|elaichi chai,elakkai tea|1.6|7|1.7|1 cup|150
Jaggery tea|vellam tea,gur chai,karupatti tea|1.6|7|1.7|1 cup|150
Tandoori chai||2|8|2.2|1 cup|150
Cutting chai|half tea,small tea|1.6|7|1.7|1 small glass|80
Herbal tea|tulsi tea,chamomile tea,hibiscus tea|0|0.3|0|1 cup|200
Avaram poo tea|avarampoo tea|0|0.5|0|1 cup|200
Milk coffee|paal coffee,coffee with milk and sugar|1.9|7|2|1 cup|150
Filter coffee without sugar|strong coffee no sugar|1.9|3|2|1 tumbler|120
Jaggery coffee|vellam coffee|1.8|7|1.9|1 cup|150
Cold coffee|iced coffee with milk|2.8|12|2.8|1 glass|250
Dalgona coffee||2.8|12|2.8|1 glass|250
Espresso|espresso shot|0.1|0.5|0.1|1 shot|30
Americano|long black|0.1|0.3|0|1 cup|240
Flat white||3.2|4.8|3|1 cup|180
Iced americano||0.1|0.2|0|1 glass|300
Milk with sugar|paal with sugar,sweet milk|3.1|10|3.2|1 glass|200
Milk with honey||3|10|3|1 glass|200
Dates milk|pericham pazham paal|3.2|13|3|1 glass|220
Fig milk|athipazham milk|3.2|12|3|1 glass|220
Dry fruit milkshake|dry fruits shake|4.5|15|5|1 glass|250
Papaya milkshake|papaya shake|2.3|12|2|1 glass|250
Apple milkshake|apple shake|2.4|13|2.2|1 glass|250
Sitaphal milkshake|custard apple shake|2.8|17|2.5|1 glass|250
Fig milkshake|athipazham juice,anjeer shake|3|16|2.8|1 glass|250
Kiwi smoothie||1.8|13|0.8|1 glass|250
Berry smoothie|mixed berry smoothie|2.5|12|1|1 glass|250
Spinach banana smoothie|green smoothie|2|11|1|1 glass|250
Oats banana smoothie|oats smoothie,oats shake|3.5|15|2|1 glass|300
Papaya smoothie with curd||2|10|1|1 glass|250
Dragon fruit smoothie||1.8|12|0.8|1 glass|250
Ragi milk malt|ragi malt with milk,ragi milk|2.8|13|2|1 glass|250
ABC juice no sugar|apple beetroot carrot juice plain|0.6|10|0.2|1 glass|250
Amla juice|nellikai juice,gooseberry juice|0.3|3|0.1|1 glass|200
Beetroot juice|beet juice|1|9|0.1|1 glass|200
Bitter gourd juice|pavakkai juice,karela juice|0.6|3|0.1|1 glass|150
Ash gourd juice|vellai poosani juice,white pumpkin juice,winter melon juice|0.3|2.5|0.1|1 glass|250
Bottle gourd juice|lauki juice,sorakkai juice|0.4|3|0.1|1 glass|200
Cucumber juice||0.5|3|0.1|1 glass|250
Celery juice||0.6|3|0.2|1 glass|250
Wheatgrass juice|arugampul juice|1|2|0.1|1 small glass|100
Aloe vera juice|katrazhai juice|0.1|3|0|1 small glass|100
Spinach juice|green juice,vegetable juice|1.2|4|0.2|1 glass|250
Tomato juice||0.9|4|0.1|1 glass|200
Apple juice fresh|apple juice|0.2|12|0.1|1 glass|250
Guava juice|koyya juice|0.5|12|0.3|1 glass|250
Kiwi juice||0.8|13|0.3|1 glass|250
Papaya juice||0.4|10|0.2|1 glass|250
Sweet lime juice no sugar|sathukudi juice plain,mosambi plain|0.7|8|0.2|1 glass|250
Mixed fruit juice fresh|fruit mix juice|0.5|13|0.2|1 glass|250
Jamun juice|naval pazham juice|0.5|11|0.2|1 glass|250
Strawberry juice||0.5|11|0.2|1 glass|250
Pomegranate juice no sugar|mathulai juice plain|0.4|13|0.2|1 glass|250
Musk melon milkshake|mulam pazham juice with milk|1.8|12|1.4|1 glass|250
Lemon soda sweet|fresh lime soda sweet|0|10|0|1 glass|300
Lemon soda salted|fresh lime soda salt|0|1|0|1 glass|300
Lemon mint juice|mint lime,pudina lemon juice|0.1|9|0|1 glass|250
Ginger lemon honey water|honey lemon water,warm lemon honey water|0|3|0|1 glass|250
Apple cider vinegar water|acv water|0|0.2|0|1 glass|250
Chia seed water|chia water,chia lemon water|0.6|1.5|1|1 glass|300
Sabja lemon water|sabja water|0.4|3|0.4|1 glass|300
Fenugreek water|vendhaya thanni,methi water|0.1|0.3|0|1 glass|250
Barley water|barli thanni|0.4|4|0.1|1 glass|250
Rice water|kanji thanni,sadham vadicha thanni|0.3|4|0|1 glass|250
Neer mor|spiced buttermilk,masala mor,masala chaas,chaas|0.9|1.5|0.6|1 glass|250
Sweet buttermilk|inippu mor|1|7|0.7|1 glass|250
Strawberry lassi||2.6|14|2.4|1 glass|250
Rose lassi||2.6|14|2.4|1 glass|250
Dry fruit lassi||3.4|15|4|1 glass|250
Falooda drink|royal falooda|3|22|4|1 glass|350
Basil seed sherbet|sabja sarbath|0.5|12|0.4|1 glass|250
Rose syrup drink|rooh afza drink,rose sarbath|0|12|0|1 glass|250
Goli soda|paneer soda,goti soda|0|11|0|1 bottle|200
Ginger ale|ginger beer drink|0|9|0|1 can|300
Tonic water||0|8.5|0|1 glass|200
Soda water|club soda,sparkling water|0|0|0|1 glass|250
Electrolyte water|electrolyte drink sugar free,electral water|0|0.8|0|1 glass|250
Black coffee with honey||0.1|4|0|1 cup|200
Whey with milk|protein shake with milk,whey milk|9.5|5.5|3.4|1 glass|280
Whey with water|protein with water|9|1|0.7|1 glass|280
Whey banana oats shake|mass gainer homemade,bulk shake|7.5|15|3|1 glass|400
Peanut butter shake|pb milkshake|6|13|7|1 glass|300
Soya protein shake|soy protein shake,plant protein shake|8.5|2|1|1 glass|280
Casein shake||8.5|2|0.5|1 glass|300
BCAA drink|bcaa,eaa drink|0.5|0.5|0|1 glass|400
Pre workout drink|preworkout|0|1|0|1 glass|250
Almond banana smoothie||3|13|4|1 glass|250
Sattu drink sweet|sattu sharbat meetha|3|14|0.8|1 glass|250
Kulfi milkshake||4|20|6|1 glass|250
Chocolate banana milkshake||3|18|3|1 glass|300
Kesar badam milkshake||4.5|15|6|1 glass|250
Bubble tea|boba tea|0.6|17|1|1 glass|400
Thai iced tea||1|13|3|1 glass|350
Frappe||2|16|4|1 glass|350
Iced mocha||2.4|15|4|1 glass|350
Hot milk with cocoa|cocoa milk|3.6|12|3.4|1 cup|200
Gin and tonic||0|6.5|0|1 glass|200
Pathaneer|neera,padhaneer|0.2|11|0|1 glass|250
`, 1);

const fruit = list("fruit", `
Alphonso mango|hapus mango|0.7|16|0.3|1 mango|200
Banganapalli mango|banganapalle mango,safeda mango|0.6|15|0.3|1 mango|300
Mango slices|cut mango,ripe mango bowl|0.7|15.5|0.3|1 cup|165
Green apple|granny smith apple|0.4|13.5|0.2|1 apple|170
Yellow banana small|karpooravalli banana,malai vazhaipazham,hill banana|1.2|25|0.3|1 banana|70
Pachai banana|pachai pazham,cavendish banana,green skin banana|1.1|23|0.3|1 banana|115
Pink guava|sivappu koyya|2.5|14|1|1 guava|120
Black grapes|karuppu dratchai,paneer grapes|0.7|17|0.3|1 cup|150
Green grapes|seedless grapes|0.7|18|0.2|1 cup|150
Tangerine|kamala orange,mandarin,kinnow|0.8|13|0.3|1 fruit|100
Grapefruit|bablimas,pomelo,chakotra|0.7|9.5|0.1|1 cup|180
Passion fruit||2.2|23|0.7|1 fruit|18
Rambutan||0.9|20|0.3|5 pieces|100
Mangosteen||0.5|18|0.6|2 fruits|100
Longan||1.3|15|0.1|10 pieces|60
Persimmon|japani phal|0.6|18.5|0.2|1 fruit|165
Apricot fresh|khubani fresh|1.4|11|0.4|2 fruits|80
Nectarine||1.1|10.5|0.3|1 fruit|140
Raspberries||1.2|12|0.7|1 cup|120
Blackberries||1.4|9.6|0.5|1 cup|140
Gooseberry small|arai nellikai,star gooseberry|0.9|9|0.2|5 pieces|40
Soursop|mullu seetha,lakshman phal|1|17|0.3|1 cup|200
Water apple|jambakka,rose apple,jambu fruit|0.6|5.7|0.3|1 fruit|60
Palm fruit|panampazham|1|22|0.4|1 piece|100
Palm sprout|panangkizhangu,panai kizhangu,boiled palm sprout|3.5|32|0.3|1 piece|60
Korukkapuli|kodukkapuli,manila tamarind,jungle jalebi|3|18|0.4|1 handful|50
Papaya raw|green papaya|0.5|9|0.1|1 cup|140
Cut fruit bowl mixed|mixed fruit cup,fruit plate|0.8|13|0.3|1 bowl|200
Fruit salad with honey|fruit salad|0.7|17|0.3|1 bowl|200
Fruit salad with custard||2.3|18|2.3|1 bowl|200
Mango with chilli salt|maanga with salt,raw mango chilli|0.7|14|0.4|1 cup|100
Guava with chilli salt|koyya with masala|2.4|14|1|1 guava|120
Banana with peanut butter||6.5|22|13|1 banana|140
Apple with peanut butter||5|17|11|1 apple|200
Black raisins|karuppu thiratchai|3.2|77|0.5|1 handful|30
Medjool dates||1.8|73|0.2|1 date|24
Dates with almonds|stuffed dates|6|58|14|2 dates|30
Banana dried|dried banana,pazham vathal|3.5|84|1.5|4 pieces|40
Coconut fresh|fresh coconut,thengai piece,thengai pathai|3.3|8|33|1 piece|25
Coconut grated|thengai thuruval,grated coconut|3.3|8|33|2 tbsp|15
`, 1);

const dairy = list("dairy", `
Full cream milk|full fat milk,standardised milk|3.3|4.8|6|1 glass|200
A2 cow milk|country cow milk,nattu maadu paal|3.3|4.7|4|1 glass|200
Lactose free milk||3.3|4.8|1.5|1 glass|200
Thick curd|getti thayir,homemade curd full cream|3.5|4.5|6|1 katori|100
Buffalo curd|erumai thayir|4.2|5|7.5|1 katori|100
Curd with sugar|sweet curd,dahi cheeni|3.2|14|3.6|1 katori|110
Curd with honey||3.3|13|3.6|1 katori|110
Goat cheese|chevre|18|1|21|1 piece|28
Feta cheese|feta|14|4|21|1 piece|28
Parmesan|parmesan cheese|36|4|26|1 tbsp|5
Gouda cheese||25|2|27|1 slice|28
Ricotta||11|3|13|2 tbsp|30
Halloumi||22|2|25|2 slices|60
Paneer fried|fried paneer cubes|19|3|28|1 katori|80
Paneer grilled|tawa paneer,grilled paneer|19|4|21|1 plate|100
Paneer raw cubes with pepper||18|3|20|1 katori|80
Whipped cream||2.5|12|30|2 tbsp|15
Skyr|icelandic yogurt|11|4|0.2|1 cup|150
Fruit yogurt|flavoured curd,strawberry yogurt|3.6|15|2.5|1 cup|100
Kefir||3.4|4.5|2|1 glass|200
Butter unsalted|white butter,vennai,makkhan|0.9|0.1|81|1 tsp|5
Cheese slice low fat||22|6|9|1 slice|20
`, 1);

const protein = list("protein", `
Chicken breast boiled|boiled chicken breast,steamed chicken breast|30|0|3.3|1 breast|150
Chicken breast grilled with oil|pan fried chicken breast|30|1|7|1 breast|150
Chicken breast curry less oil|diet chicken curry|15|4|4|1 katori|180
Air fried chicken breast||29|3|4.5|1 breast|150
Chicken thigh grilled||25|1|11|1 thigh|100
Chicken salad with curd dressing||13|4|3.5|1 bowl|250
Chicken broccoli bowl|chicken and broccoli|15|4|4|1 bowl|300
Chicken sweet potato bowl||12|12|3|1 bowl|350
Chicken quinoa bowl||12|14|4|1 bowl|350
Chicken soup protein|chicken vegetable soup|6|4|1.5|1 bowl|300
Chicken lettuce wrap||13|5|5|2 wraps|180
Chicken oats||9|12|4|1 bowl|300
Minced chicken bowl|chicken keema rice bowl|11|16|6|1 bowl|350
Turkey sandwich||12|22|5|1 sandwich|180
Fish with vegetables|fish and veg meal prep|12|5|4|1 plate|300
Fish rice bowl||9|17|3.5|1 bowl|350
Tuna rice bowl|tuna rice|11|16|3|1 bowl|350
Tuna cucumber salad||14|3|4|1 bowl|200
Prawn salad|shrimp salad|12|4|4|1 bowl|200
Egg white curry|egg white masala|8|5|4|1 katori|180
Egg white wrap||12|19|4|1 wrap|180
Boiled eggs 2|two boiled eggs,2 boiled eggs|12.6|1|10.6|2 eggs|100
Boiled egg whites 4|four egg whites,4 egg whites|11|0.7|0.2|4 whites|132
Paneer salad bowl|paneer bowl|9|6|9|1 bowl|250
Paneer wrap|paneer roll wheat|11|24|11|1 wrap|180
Paneer tikka less oil|air fried paneer tikka|16|6|15|6 pieces|150
Paneer rice bowl||7|19|7|1 bowl|350
Tofu scramble||11|4|7|1 katori|150
Tofu rice bowl||7|17|4.5|1 bowl|350
Tofu salad||8|5|5|1 bowl|200
Tempeh||19|9|11|1 serving|100
Seitan||25|6|2|1 serving|100
Soya chunks boiled|boiled meal maker,boiled soya chunks|17|11|0.3|1 katori|100
Soya chunks salad||12|10|3|1 bowl|180
Soya chunks pulao||7|23|4|1 cup|200
Sprouts boiled|steamed sprouts,mixed sprouts boiled|6.5|15|0.5|1 cup|120
Black chana sprouts||9|22|2|1 cup|100
Chickpea bowl|hummus bowl,buddha bowl|6|18|6|1 bowl|350
Rajma salad|kidney bean salad|7|17|2|1 bowl|180
Lentil salad||7.5|16|3|1 bowl|180
Edamame salad||9|8|4|1 bowl|150
Besan chilla high protein|protein chilla|13|18|7|1 chilla|80
Moong paneer chilla||13|17|7|1 chilla|90
Oats egg omelette|oats omelette|10|12|8|1 omelette|130
Egg oats upma||8|13|5|1 bowl|250
Protein overnight oats|whey oats|10|18|4|1 bowl|300
Protein pudding|whey pudding|10|9|2.5|1 cup|150
Protein ice cream||8|15|4|1 scoop|80
Protein cookie||20|45|15|1 cookie|60
Protein ladoo|whey laddu|18|40|18|1 laddu|30
Energy balls|dates energy balls,bliss balls|9|48|20|1 ball|20
Protein chips||21|48|18|1 pack|30
Rice and chicken breast meal prep|chicken and rice|13|17|2.5|1 box|400
Sattu paratha protein|sattu roti|11|42|8|1 paratha|90
Curd with sprouts||5.5|10|2|1 bowl|200
Peanut sprouts salad||10|13|9|1 bowl|150
Kollu sprouts|horse gram sprouts|8|18|0.5|1 cup|100
Vegan protein powder|pea protein,plant protein powder|75|8|6|1 scoop|33
Whey concentrate|whey powder|75|8|7|1 scoop|33
Whey isolate|isolate powder|86|3|1.5|1 scoop|30
Casein powder||80|4|2|1 scoop|33
Mass gainer powder|weight gainer|18|72|3.5|1 scoop|75
Soy protein powder|soya protein isolate powder|83|3|1.5|1 scoop|30
Beef jerky|chicken jerky|40|15|10|1 pack|30
`, 2);

const condiment = list("condiment", `
Kara chutney|onion tomato chutney,red chutney,kaara chutney|1.8|10|7|2 tbsp|40
Vengaya chutney|onion chutney,ulli chutney|1.5|11|8|2 tbsp|40
Kothamalli chutney|coriander chutney,hari chutney|2.4|7|4|2 tbsp|30
Pudina thuvaiyal|mint thuvaiyal,pudina thogayal|4|12|8|1 tbsp|20
Poondu chutney|garlic chutney,lasun chutney|4|16|12|1 tbsp|15
Ginger chutney|allam pachadi,inji chutney|1.5|25|6|1 tbsp|20
Peerkangai thuvaiyal|ridge gourd chutney,beerakaya pachadi|2.5|8|7|2 tbsp|40
Kollu thuvaiyal|horse gram chutney|9|20|7|1 tbsp|20
Thengai thuvaiyal|coconut thogayal|5|13|22|1 tbsp|20
Carrot chutney||2|9|7|2 tbsp|40
Beetroot chutney||2|10|7|2 tbsp|40
Kathirikai chutney|brinjal chutney,vankaya pachadi|1.6|8|7|2 tbsp|40
Ellu chutney|sesame chutney,nuvvula pachadi|7|12|22|1 tbsp|20
Raw mango chutney|maangai chutney,kairi chutney|1.5|12|7|1 tbsp|20
Curry leaf chutney|karuveppilai thuvaiyal,karivepaku pachadi|3.5|13|9|1 tbsp|20
Sweet tamarind chutney|imli chutney,meethi chutney,saunth|0.6|48|0.3|1 tbsp|20
Dates chutney||0.9|50|0.3|1 tbsp|20
Schezwan sauce|schezwan chutney home|1.5|16|16|1 tbsp|15
Vada curry hotel|vadacurry saidapet|5|15|9|1 katori|150
Paruppu podi|dal powder,kandi podi|20|50|8|1 tbsp|12
Curry leaves podi with ghee rice mix|curry leaf powder|12|40|18|1 tsp|6
Ellu podi|sesame powder podi,til chutney powder|16|30|36|1 tbsp|10
Poondu podi|garlic podi,lasun chutney powder,vellulli karam|12|42|22|1 tbsp|10
Flax seed podi|alsi chutney powder,flax chutney powder|17|32|33|1 tbsp|10
Moringa powder|murungai keerai podi|27|38|2.3|1 tbsp|6
Mango pickle|maangai oorugai,aam ka achar,mango achar|1.2|9|16|1 tsp|10
Lemon pickle|elumichai oorugai,nimbu achar,lime pickle|1|11|9|1 tsp|10
Garlic pickle|poondu oorugai,lahsun achar|3.5|18|18|1 tsp|10
Tomato pickle|thakkali oorugai|2|13|15|1 tsp|10
Mixed pickle|mixed vegetable pickle|1.3|9|15|1 tsp|10
Ginger pickle|inji oorugai,allam pickle|1.3|18|11|1 tsp|10
Vadu mangai|vadu maangai,baby mango pickle,maavadu|0.8|5|1.5|2 pieces|15
Nellikai pickle|amla pickle|0.8|9|11|1 tsp|10
Chicken pickle||18|6|28|1 tbsp|20
Prawn pickle|eral oorugai,chemmeen achar|16|7|24|1 tbsp|20
Fish pickle|meen achar|16|7|22|1 tbsp|20
Mutton pickle||20|5|28|1 tbsp|20
Green chilli sauce||0.9|8|0.2|1 tbsp|15
Red chilli sauce|hot sauce,chilli sauce|1|19|0.5|1 tbsp|15
Soy sauce|soya sauce|8|5|0.1|1 tbsp|15
Vinegar|synthetic vinegar,apple cider vinegar|0|0.6|0|1 tbsp|15
Oyster sauce||1.3|11|0.3|1 tbsp|15
Peri peri sauce||1|9|8|1 tbsp|15
Barbecue sauce|bbq sauce|0.8|40|0.6|1 tbsp|17
Mustard sauce|yellow mustard|4|6|3.5|1 tsp|5
Honey mustard||1|32|16|1 tbsp|15
Thousand island dressing||1|15|35|1 tbsp|15
Caesar dressing||2|4|56|1 tbsp|15
Ranch dressing||1.3|7|44|1 tbsp|15
Vinaigrette|italian dressing,balsamic dressing|0.3|8|32|1 tbsp|15
Olive oil lemon dressing||0.2|3|60|1 tbsp|14
Eggless mayonnaise|veg mayonnaise|0.6|10|48|1 tbsp|14
Light mayonnaise|low fat mayo|0.6|9|27|1 tbsp|15
Tartar sauce||1|13|32|1 tbsp|15
Tahini|sesame paste|17|21|54|1 tbsp|15
Tzatziki||4|5|5|2 tbsp|30
Pesto|basil pesto|5|6|44|1 tbsp|15
Almond butter||21|19|55|1 tbsp|16
Date syrup|pericham syrup,dates syrup|1.2|72|0.2|1 tbsp|20
Jaggery powder|nattu sakkarai,country sugar|0.4|93|0.1|1 tsp|5
Karupatti|palm jaggery,panai vellam|1|90|0.1|1 piece|10
Erythritol|sugar free powder,monk fruit sweetener|0|0|0|1 tsp|4
Butter garlic sauce||1|4|45|1 tbsp|15
Alfredo sauce|white sauce|3|6|14|4 tbsp|60
Pasta sauce tomato|marinara sauce,pizza sauce|1.5|8|2|4 tbsp|60
Salna masala gravy|hotel gravy|1.8|7|9|1 katori|100
Pickled onions|sirka onion,vinegar onion|0.9|8|0.1|1 small katori|40
Olives|black olives,green olives|0.9|5|12|5 olives|20
Jalapenos pickled||0.9|4.5|0.4|1 tbsp|15
Gherkins|pickled cucumber|0.5|3|0.2|3 pieces|30
`, 1);

const nuts = list("nuts", `
Soaked almonds|badam soaked,ooravaitha badam|18|18|42|10 almonds|20
Roasted almonds salted||21|21|52|1 handful|28
Roasted cashews salted||17|31|46|1 handful|28
Roasted peanuts salted|varutha verkadalai,salted groundnuts|25|20|49|1 handful|30
Pecans||9|14|72|1 handful|28
Mixed seeds|seed mix,pumpkin sunflower flax mix|22|20|46|1 tbsp|12
Roasted flax seeds|alsi roasted|18|29|42|1 tbsp|10
Chironji|charoli,saara paruppu|20|16|58|1 tbsp|10
Tiger nuts||5|64|24|1 handful|30
Sattu chana roasted powder|roasted gram powder,pottukadalai maavu|21|58|6|2 tbsp|25
Pottukadalai|roasted gram,fried gram,dalia split,putnala pappu|22|58|5|1 handful|30
`, 1);

const north = list("north", `
Chur chur naan|amritsari chur chur naan|8|40|13|1 naan|150
Chole kulche amritsari plate||7|32|8|1 plate|350
Dal pakwan||9|36|16|1 plate|250
Sindhi kadhi||2.5|9|5|1 katori|200
Sai bhaji||4|8|4|1 katori|200
Koki|sindhi koki|7.5|45|14|1 koki|90
Punjabi chole (less oil)|light chole|7|18|3.5|1 katori|180
Langarwali kheer|gurudwara kheer|3.8|21|4|1 cup|150
Rajma masala (less oil)|light rajma|6.5|17|2.5|1 katori|180
Paneer bhurji gravy||9|7|12|1 katori|150
Tandoori aloo|bharwan aloo tandoori|3.5|19|7|4 pieces|160
Tandoori gobi||4|9|6|1 plate|160
Tandoori mushroom||5|7|7|6 pieces|150
Veg seekh kebab|vegetable seekh|6|20|9|1 seekh|60
Dahi ke sholey|bread dahi roll|8|30|15|1 piece|60
Gatta pulao||5|24|8|1 cup|200
Rajasthani kadhi||2.6|7|4.5|1 katori|180
Mangodi ki sabzi|mangodi aloo|6|14|6|1 katori|150
Methi dana sabzi|dana methi|8|22|10|1 katori|100
Bajra rabdi|bajre ki raab,raab|1.5|7|1|1 glass|250
Khoba roti||8|46|12|1 roti|90
Dal dhokli with peanuts|dal dhokri|5.5|19|5|1 bowl|300
Rotlo|bajra no rotlo|8|48|4|1 rotlo|100
Bhakri gujarati|gujarati bhakhri|8|54|17|1 bhakri|50
Khaman kakdi||3.5|6|6|1 katori|120
Dhebra|bajra methi dhebra|8|42|14|1 dhebra|50
Undhiyu surti less oil||3.6|14|9|1 katori|180
Thali gujarati|gujarati thali|4.5|22|7|1 plate|600
Rajasthani thali||5|22|9|1 plate|600
Punjabi thali veg|north indian thali,north indian meals|5|21|7|1 plate|600
Maharashtrian thali||4.5|22|6.5|1 plate|600
South Indian meals|south indian thali,banana leaf meals,full meals veg|3.2|21|3.5|1 plate|700
Non veg meals|non veg thali,mess meals non veg|6.5|19|5.5|1 plate|700
Mini meals|quick lunch,business lunch|3.5|21|4.5|1 plate|450
Andhra meals|andhra thali|3.6|22|5|1 plate|700
Kerala sadya|onam sadya,sadhya|3|20|6|1 plate|800
`, 1);

/* What a second look at everyday searches still missed */
const gaps: Row[] = [
  ...list("snack", `
Ooty varkey|varkey,ooty varki|8|58|24|1 varkey|20
Ghee biscuit|nei biscuit|6|60|27|1 biscuit|15
Salt biscuit|uppu biscuit|8|62|18|1 biscuit|12
Ragi biscuit|ragi bakery biscuit|7|64|20|1 biscuit|12
Coconut biscuit|coconut cookie,macaroon biscuit|6|62|24|1 biscuit|12
Cashew biscuit|cashew cookie|8|60|25|1 biscuit|12
Nankhatai|naan khatai,ghee nankhatai|6|60|28|1 piece|20
Curd chilli|mor milagai,more milagai,sun dried chilli|8|38|30|3 pieces|6
Cheese popcorn||9|50|30|1 cup|25
Caramel popcorn|popcorn caramel|4|78|13|1 cup|35
Jam bun|bun with jam|7|56|5|1 bun|70
Tea bun|plain bun tea shop|8|54|5|1 bun|50
Butter bun|bun butter,butter bun jam|7|46|17|1 bun|80
Banana cake bakery slice|bakery slice cake|5|50|15|1 slice|45
Vegetable roll bakery|veg roll bakery|6|34|14|1 roll|80
Mushroom puff||6|33|21|1 puff|85
Chicken sandwich bakery||11|26|10|1 sandwich|130
Peanut pakoda|kadalai pakoda|15|40|28|1 handful|30
Pagoda thool|pakoda thool,bajji thool|7|42|28|1 handful|30
Murukku wheat|wheat murukku|9|55|24|1 murukku|15
`),
  ...list("drink", `
Campa Cola|campa,campa soft drink|0|10.5|0|1 bottle|250
7UP|seven up,7 up|0|10.6|0|1 can|300
Limca||0|10.3|0|1 can|300
Mirinda|orange soda|0|12.5|0|1 can|300
Coke Zero|diet coke,pepsi black,zero sugar cola|0|0|0|1 can|300
Torino|paneer soda torino,local soda|0|11|0|1 bottle|200
Nannari sarbath|nannari sarbat,sarbath,sarasaparilla drink|0|12|0|1 glass|250
Milo drink|milo milk|3.3|11|3|1 glass|200
ORS drink|oral rehydration solution,ors,electral|0|1.4|0|1 glass|200
Brandy|cognac|0|0|0|1 peg (30 ml)|30
Vodka||0|0|0|1 peg (30 ml)|30
Rum|dark rum,old monk|0|0|0|1 peg (30 ml)|30
Gin||0|0|0|1 peg (30 ml)|30
Tequila||0|0|0|1 shot|30
Champagne|sparkling wine,prosecco|0.1|1.5|0|1 glass|120
Breezer|alcopop,bacardi breezer|0|10|0|1 bottle|275
Strong beer|kingfisher strong,premium strong beer|0.4|4|0|1 bottle|650
Light beer||0.2|1.5|0|1 can|330
Buttermilk with millet|kambu mor,ragi mor|1.4|7|0.6|1 glass|250
Sukku kaapi|sukku coffee,dry ginger coffee|0.1|6|0.1|1 cup|150
Karuvepillai juice|curry leaf juice|0.6|2|0.1|1 glass|150
Nellikai mor|amla buttermilk|1|2.5|0.6|1 glass|200
Panangkarkandu paal|palm candy milk|3.1|9.5|3.2|1 glass|200
`),
  ...list("condiment", `
Chyawanprash|lehiyam,chyawanprash jam|1|70|5|1 tsp|10
Isabgol|psyllium husk,sat isabgol|2|80|0.5|1 tbsp|7
Salt|table salt,uppu|0|0|0|1 tsp|5
Sambar powder|sambar podi raw|12|50|8|1 tbsp|8
Rasam powder||12|48|9|1 tbsp|8
Garam masala||12|45|14|1 tsp|3
Chilli powder|milagai thool,red chilli powder|12|30|14|1 tsp|3
Coriander powder|malli thool,dhania powder|12|35|17|1 tsp|3
Turmeric powder|manjal thool,haldi|8|62|4|1 tsp|3
Cumin seeds|jeeragam,jeera|18|38|22|1 tsp|3
Mustard seeds|kadugu,rai|26|20|36|1 tsp|4
Fenugreek seeds|vendhayam,methi seeds|23|40|6|1 tsp|4
Black pepper|milagu,kali mirch powder|10|52|3.3|1 tsp|2
Cinnamon powder|pattai,dalchini|4|55|1.2|1 tsp|3
Cardamom|elakkai,elaichi|11|56|7|1 tsp|2
Asafoetida|perungayam,hing|4|68|1|1 pinch|1
`),
  ...list("protein", `
Fish oil capsule|omega 3,omega 3 capsule,cod liver oil|0|0|100|1 capsule|1
Creatine|creatine monohydrate|0|0|0|1 scoop|5
Multivitamin tablet|multivitamin,vitamin tablet|0|20|0|1 tablet|1
Collagen powder|collagen peptides|88|1|0|1 scoop|10
Glutamine powder|glutamine|90|0|0|1 scoop|5
Pediasure|pediasure powder|15|60|17|1 scoop|9
`),
  ...list("veg", `
Asparagus|asparagus boiled|2.4|4|0.2|6 spears|90
Leek|leeks|1.5|13|0.3|1 cup|90
Celery raw|celery,celery sticks|0.7|3|0.2|1 cup|100
Artichoke||3.3|11|0.2|1 medium|120
Brussels sprouts||3.4|8|0.3|1 cup|90
Bok choy|pak choi,chinese cabbage|1.5|2.2|0.2|1 cup|100
Bell pepper stir fry||1.5|7|5|1 katori|120
Cherry tomatoes||0.9|4|0.2|1 cup|150
Dosakaya raw|yellow cucumber,sambar cucumber|0.6|3|0.1|1 cup|120
Pirandai|veldt grape raw,adamant creeper|1.2|7|0.3|1 katori|80
Mudavattukal|balsam fern root|2|16|0.3|1 piece|50
Modakathan keerai dosa|mudakathan dosa|4|27|4.5|1 dosa|85
Sundakkai raw|turkey berry fresh|3|9|0.6|1 katori|80
Panneer rose salad|beetroot carrot salad|1.5|9|0.4|1 bowl|120
`),
  ...list("rice", `
Couscous cooked|couscous|3.8|23|0.2|1 cup|160
Bulgur cooked|bulgur,bulgur wheat|3.1|18.5|0.3|1 cup|180
Barley cooked|barley,barli cooked|2.3|28|0.4|1 cup|157
Parcel meals|meals parcel,hotel parcel meals|3.2|21|3.5|1 pack|700
Amma unavagam sambar rice|amma unavagam,amma canteen sambar sadam|2.8|19|2|1 plate|350
Amma unavagam pongal|amma canteen pongal|3.4|19|4|1 plate|300
Rice noodles cooked|rice noodles|1.8|24|0.2|1 cup|175
Soba noodles cooked|soba|5|21|0.1|1 cup|115
Ramjan biryani mutton|bai veetu biryani,muslim wedding biryani,bhai biryani|9.5|18|9|1 plate|350
`),
  ...list("sweet", `
Karachi biscuit|fruit biscuit hyderabad|5.5|64|22|1 biscuit|18
Ragi halwa||4|38|13|1 katori|90
Panchamirtham|panchamirdham,palani panchamirtham|1.2|62|1.5|1 tbsp|25
Aravana payasam|aravanai|2.5|66|12|1 tbsp|30
Thirupakam||8|50|28|1 tbsp|25
Inippu boondi|sweet boondi,kara sweet boondi|4|62|18|1 handful|30
Sweet bun|cream bun sweet|6.5|52|13|1 bun|70
`),
  ...list("nonveg", `
Aattukal soup|attukal soup,goat leg soup,kaal soup|4.5|2|3|1 bowl|250
Wazwan platter|wazwan|14|12|15|1 plate|500
Chicken biryani half plate|half plate chicken biryani,half biryani|9.5|20|7.5|1 half plate|200
Mutton biryani half plate|half plate mutton biryani|9|19|9|1 half plate|200
Chicken rice roadside|chicken rice tamil nadu|9|25|8|1 plate|350
Kozhi nei soru|ghee rice with chicken curry,nei soru chicken|8|20|8|1 plate|400
Chicken idiyappam biryani|idiyappam chicken biryani|8.5|21|7|1 plate|350
`),
];

/** The lists without their repeats: the first tables own a dish, so a row they already hold is left out. */
export const rows: Row[] = [...breakfast, ...rice, ...bread, ...dal, ...veg, ...nonveg, ...egg, ...snack, ...fastfood, ...sweet, ...drink, ...fruit, ...dairy, ...protein, ...condiment, ...nuts, ...north, ...gaps];

/** Foods whose name alone doesn't say that they hold meat, fish or egg. */
export const MORE_NONVEG = new Set(["erachi-pathiri", "chatti-pathiri", "labba", "banh-mi", "bulgogi", "khao-pad-kai", "pad-kra-pao", "dan-dan-noodles", "mapo-tofu", "takoyaki", "okonomiyaki", "yakisoba", "carbonara", "corn-dog", "korean-corn-dog", "dumplings-fried", "chimichanga", "chilli-con-carne", "cobb-salad", "mixed-fried-rice", "singapore-noodles", "pan-fried-noodles", "non-veg-meals", "quiche", "bombay-toast", "caesar-dressing", "muttai-kuzhambu", "banana-oats-pancake", "protein-pancakes", "meringue", "macaron", "marshmallow", "caramel-pudding"]);

/** Names that belong to the dish here, though an older row used to answer to them. */
export const MORE_TAKES = new Set(["podi idli", "pita", "plain biryani", "double ka meetha", "choco lava", "whey oats", "weight gainer", "diet coke", "sarbath", "ors", "lehiyam", "asparagus", "egg bajji", "muttai bajji", "veg stew", "chickpea salad", "nalli nihari"]);
