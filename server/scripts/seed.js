import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

// ── inline data from client/src/data/places.js ──────────────────────────────
const placeDetails = {
  Goa: { emoji:"🏖️", region:"West coast · Beach & culture hub", country:"Goa, India", bestSeason:"November to February", budgetRange:"₹2,000 - ₹8,000 / day", tags:["beach","historical","culture"], summary:"Goa fits beach lovers who want lively shores, cafes, forts, churches, and easy transport.", attractions:["Baga Beach","Fort Aguada","Old Goa Churches","Anjuna Market"], coordinates:{lat:15.2993,lon:74.1240} },
  Pondicherry: { emoji:"🌊", region:"South India · French colonial town", country:"Pondicherry, India", bestSeason:"October to March", budgetRange:"₹1,800 - ₹6,500 / day", tags:["beach","historical","culture"], summary:"Pondicherry mixes beach views with cafés, colorful streets, and a calm heritage vibe.", attractions:["Promenade Beach","White Town","Auroville","Paradise Beach"], coordinates:{lat:11.9416,lon:79.8083} },
  Gokarna: { emoji:"🌅", region:"Karnataka coast · Quiet beach escape", country:"Gokarna, India", bestSeason:"October to March", budgetRange:"₹1,200 - ₹4,500 / day", tags:["beach","nature","spiritual"], summary:"Gokarna is a peaceful option for beach lovers who prefer a slower and less crowded trip.", attractions:["Om Beach","Kudle Beach","Half Moon Beach","Mahabaleshwar Temple"], coordinates:{lat:14.5479,lon:74.3188} },
  Varkala: { emoji:"🪂", region:"Kerala coast · Cliffside beach town", country:"Varkala, India", bestSeason:"November to February", budgetRange:"₹1,500 - ₹5,000 / day", tags:["beach","nature","adventure"], summary:"Varkala stands out for its cliffs, sea views, yoga stays, and laid-back atmosphere.", attractions:["Varkala Cliff","Papanasam Beach","Janardanaswamy Temple","Black Sand Beach"], coordinates:{lat:8.7379,lon:76.7163} },
  Lakshadweep: { emoji:"🐚", region:"Island getaway · Luxury beach pick", country:"Lakshadweep, India", bestSeason:"October to May", budgetRange:"₹4,500 - ₹12,000 / day", tags:["beach","nature","adventure"], summary:"Lakshadweep is ideal when the goal is crystal-clear water, island stays, and a premium beach experience.", attractions:["Agatti Island","Bangaram Island","Snorkeling reefs","Lagoon boating"], coordinates:{lat:10.5667,lon:72.6417} },
  Kashmir: { emoji:"🏔️", region:"North India · Valley landscapes", country:"Kashmir, India", bestSeason:"December to March", budgetRange:"₹3,000 - ₹9,000 / day", tags:["nature","mountain","adventure"], summary:"Kashmir works beautifully for winter scenery, snow experiences, and iconic mountain landscapes.", attractions:["Gulmarg","Dal Lake","Pahalgam","Sonmarg"], coordinates:{lat:34.0837,lon:74.7973} },
  Darjeeling: { emoji:"🚞", region:"Himalayan hills · Tea and views", country:"Darjeeling, India", bestSeason:"October to February", budgetRange:"₹1,800 - ₹5,500 / day", tags:["nature","mountain","culture"], summary:"Darjeeling is great for mountain views, toy train charm, and a cool-weather scenic trip.", attractions:["Tiger Hill","Toy Train","Batasia Loop","Tea Gardens"], coordinates:{lat:27.0360,lon:88.2627} },
  Araku: { emoji:"🌿", region:"Andhra hills · Quiet nature valley", country:"Araku Valley, India", bestSeason:"October to February", budgetRange:"₹1,000 - ₹3,500 / day", tags:["nature","budget","mountain"], summary:"Araku is a softer, greener, and more affordable nature trip.", attractions:["Borrah Caves","Coffee Museum","Tribal Museum","Valley viewpoints"], coordinates:{lat:18.3270,lon:82.8795} },
  Ooty: { emoji:"🚂", region:"Tamil Nadu hills · Classic hill station", country:"Ooty, India", bestSeason:"October to February", budgetRange:"₹1,800 - ₹5,500 / day", tags:["nature","mountain","family"], summary:"Ooty remains a dependable hill-station choice with lakes, gardens, and cozy weather.", attractions:["Ooty Lake","Botanical Garden","Doddabetta Peak","Toy Train"], coordinates:{lat:11.4064,lon:76.6932} },
  Munnar: { emoji:"🍃", region:"Kerala highlands · Tea estate escape", country:"Munnar, India", bestSeason:"October to February", budgetRange:"₹1,800 - ₹5,000 / day", tags:["nature","mountain","romantic"], summary:"Munnar is known for rolling tea estates, fresh air, and relaxing views.", attractions:["Tea Gardens","Eravikulam Park","Mattupetty Dam","Top Station"], coordinates:{lat:10.0889,lon:77.0595} },
  Hyderabad: { emoji:"🏰", region:"Telangana city · Heritage and food", country:"Hyderabad, India", bestSeason:"October to February", budgetRange:"₹2,000 - ₹7,000 / day", tags:["historical","city","food"], summary:"Hyderabad works well when travelers want a city that still feels historical.", attractions:["Charminar","Golconda Fort","Salar Jung Museum","Hussain Sagar"], coordinates:{lat:17.3850,lon:78.4867} },
  Delhi: { emoji:"🕌", region:"Capital city · Monuments and markets", country:"Delhi, India", bestSeason:"October to March", budgetRange:"₹2,500 - ₹8,000 / day", tags:["historical","city","culture"], summary:"Delhi is a strong recommendation for travelers interested in iconic historical landmarks.", attractions:["Red Fort","India Gate","Qutub Minar","Humayun's Tomb"], coordinates:{lat:28.6139,lon:77.2090} },
  Bangalore: { emoji:"🌆", region:"Urban India · Modern city life", country:"Bangalore, India", bestSeason:"October to February", budgetRange:"₹2,500 - ₹8,500 / day", tags:["city","food","culture"], summary:"Bangalore is best for travelers who want modern cafes, nightlife, and weather-friendly city exploration.", attractions:["Cubbon Park","MG Road","Bangalore Palace","Nandi Hills"], coordinates:{lat:12.9716,lon:77.5946} },
  "Ajanta Caves": { emoji:"🪨", region:"Maharashtra · Cave heritage site", country:"Ajanta Caves, India", bestSeason:"July to February", budgetRange:"₹1,500 - ₹4,500 / day", tags:["historical","culture","nature"], summary:"Ajanta Caves is ideal for art, history, and architecture lovers.", attractions:["Rock-cut caves","Buddhist paintings","View points","Museum zone"], coordinates:{lat:20.5519,lon:75.7033} },
  Agra: { emoji:"🕍", region:"Uttar Pradesh · Mughal landmark city", country:"Agra, India", bestSeason:"October to March", budgetRange:"₹2,000 - ₹6,000 / day", tags:["historical","culture","popular"], summary:"Agra remains one of the easiest historical recommendations because it gives immediate landmark value.", attractions:["Taj Mahal","Agra Fort","Mehtab Bagh","Fatehpur Sikri"], coordinates:{lat:27.1767,lon:78.0081} },
  Madurai: { emoji:"🛕", region:"Tamil Nadu · Temple heritage city", country:"Madurai, India", bestSeason:"November to February", budgetRange:"₹1,500 - ₹4,500 / day", tags:["temple","culture","historical"], summary:"Madurai is a classic temple and culture destination with strong South Indian identity.", attractions:["Meenakshi Temple","Thirumalai Nayakkar Mahal","Temple streets","Vaigai River zone"], coordinates:{lat:9.9252,lon:78.1198} },
  Tirupati: { emoji:"🙏", region:"Andhra Pradesh · Spiritual pilgrimage", country:"Tirupati, India", bestSeason:"September to February", budgetRange:"₹1,200 - ₹4,000 / day", tags:["temple","spiritual","popular"], summary:"Tirupati is recommended when the user wants a pilgrimage-focused spiritual journey.", attractions:["Tirumala Temple","Akasa Ganga","Sri Venkateswara Museum","Kapila Theertham"], coordinates:{lat:13.6288,lon:79.4192} },
  Konark: { emoji:"☀️", region:"Odisha coast · Temple architecture", country:"Konark, India", bestSeason:"October to February", budgetRange:"₹1,500 - ₹4,500 / day", tags:["temple","historical","culture"], summary:"Konark is a visually rich temple destination with strong historical appeal.", attractions:["Sun Temple","Konark Museum","Chandrabhaga Beach","Temple complex"], coordinates:{lat:19.8876,lon:86.0945} },
  Dwaraka: { emoji:"🌼", region:"Gujarat coast · Spiritual heritage", country:"Dwaraka, India", bestSeason:"October to March", budgetRange:"₹1,800 - ₹5,000 / day", tags:["temple","spiritual","coastal"], summary:"Dwaraka combines sea-edge temple visits with spiritual significance.", attractions:["Dwarkadhish Temple","Bet Dwarka","Gomti Ghat","Rukmini Temple"], coordinates:{lat:22.2442,lon:68.9685} },
  Tiruvananthapuram: { emoji:"🌴", region:"Kerala capital · Temples and coast", country:"Thiruvananthapuram, India", bestSeason:"October to February", budgetRange:"₹1,800 - ₹5,500 / day", tags:["temple","city","culture"], summary:"Tiruvananthapuram gives a balanced mix of temple visits, city comfort, and nearby coastal experiences.", attractions:["Padmanabhaswamy Temple","Napier Museum","Kovalam day trip","Shangumugham Beach"], coordinates:{lat:8.5241,lon:76.9366} },
  Jaipur:          { emoji:"🏰", region:"Rajasthan · Pink City", country:"Jaipur, India", bestSeason:"October to March", budgetRange:"₹1,800 - ₹6,000 / day", tags:["historical","culture","popular"], summary:"Jaipur dazzles with amber forts, ornate palaces, and vibrant bazaars.", attractions:["Amber Fort","Hawa Mahal","City Palace","Jantar Mantar"], coordinates:{lat:26.9124,lon:75.7873} },
  Udaipur:         { emoji:"🏯", region:"Rajasthan · City of Lakes", country:"Udaipur, India", bestSeason:"September to March", budgetRange:"₹2,000 - ₹7,000 / day", tags:["historical","romantic","culture"], summary:"Udaipur's lake-palaces and sunset views make it India's most romantic destination.", attractions:["City Palace","Lake Pichola","Jag Mandir","Sajjangarh"], coordinates:{lat:24.5854,lon:73.7125} },
  Jodhpur:         { emoji:"🔵", region:"Rajasthan · Blue City", country:"Jodhpur, India", bestSeason:"October to March", budgetRange:"₹1,500 - ₹5,500 / day", tags:["historical","culture","adventure"], summary:"Jodhpur's blue-washed old city and towering Mehrangarh Fort create an otherworldly skyline.", attractions:["Mehrangarh Fort","Jaswant Thada","Umaid Bhawan","Clock Tower Market"], coordinates:{lat:26.2389,lon:73.0243} },
  Jaisalmer:       { emoji:"🏜️", region:"Rajasthan · Golden City", country:"Jaisalmer, India", bestSeason:"October to February", budgetRange:"₹1,500 - ₹5,000 / day", tags:["historical","adventure","culture"], summary:"Jaisalmer's golden fort rises from the Thar Desert like a mirage.", attractions:["Jaisalmer Fort","Patwon ki Haveli","Sam Sand Dunes","Gadisar Lake"], coordinates:{lat:26.9157,lon:70.9083} },
  Varanasi:        { emoji:"🕯️", region:"Uttar Pradesh · Spiritual capital", country:"Varanasi, India", bestSeason:"October to March", budgetRange:"₹1,200 - ₹4,500 / day", tags:["spiritual","historical","culture"], summary:"Varanasi's Ganga ghats and evening Aarti offer India's most profound travel experience.", attractions:["Dashashwamedh Ghat","Kashi Vishwanath Temple","Sarnath","Manikarnika Ghat"], coordinates:{lat:25.3176,lon:82.9739} },
  Amritsar:        { emoji:"✨", region:"Punjab · Golden Temple city", country:"Amritsar, India", bestSeason:"October to March", budgetRange:"₹1,200 - ₹4,000 / day", tags:["spiritual","historical","culture"], summary:"The Golden Temple and Wagah Border ceremony make Amritsar deeply moving.", attractions:["Golden Temple","Jallianwala Bagh","Wagah Border","Partition Museum"], coordinates:{lat:31.6340,lon:74.8723} },
  Manali:          { emoji:"🏔️", region:"Himachal Pradesh · Alpine valley", country:"Manali, India", bestSeason:"October to June", budgetRange:"₹1,500 - ₹5,500 / day", tags:["mountain","adventure","nature"], summary:"Manali offers snow-capped peaks, river rapids, and mountain roads.", attractions:["Rohtang Pass","Solang Valley","Hadimba Temple","Beas River"], coordinates:{lat:32.2432,lon:77.1892} },
  Shimla:          { emoji:"🚞", region:"Himachal Pradesh · Queen of Hills", country:"Shimla, India", bestSeason:"September to June", budgetRange:"₹1,500 - ₹5,000 / day", tags:["mountain","nature","culture"], summary:"Shimla's colonial charm and toy train rides make it a perennial favourite.", attractions:["The Ridge","Christ Church","Jakhu Temple","Toy Train"], coordinates:{lat:31.1048,lon:77.1734} },
  "Spiti Valley":  { emoji:"🏔️", region:"Himachal Pradesh · Cold desert", country:"Spiti Valley, India", bestSeason:"June to September", budgetRange:"₹1,500 - ₹5,000 / day", tags:["mountain","adventure","nature"], summary:"Spiti's stark high-altitude desert and ancient monasteries draw intrepid explorers.", attractions:["Key Monastery","Chandratal Lake","Pin Valley","Kaza"], coordinates:{lat:32.2461,lon:78.0339} },
  Nainital:        { emoji:"🌊", region:"Uttarakhand · Lake hill station", country:"Nainital, India", bestSeason:"March to June", budgetRange:"₹1,500 - ₹5,000 / day", tags:["nature","mountain","romantic"], summary:"Nainital's emerald lake surrounded by pine hills is North India's most beloved retreat.", attractions:["Naini Lake","Snow View Point","Tiffin Top","Nainital Zoo"], coordinates:{lat:29.3919,lon:79.4542} },
  Kedarnath:       { emoji:"⛰️", region:"Uttarakhand · Himalayan pilgrimage", country:"Kedarnath, India", bestSeason:"May to June", budgetRange:"₹2,000 - ₹6,000 / day", tags:["spiritual","mountain","adventure"], summary:"At 3,583m, Kedarnath's ancient Shiva temple amid glaciers is India's ultimate pilgrimage trek.", attractions:["Kedarnath Temple","Vasuki Tal","Gaurikund","Helicopter views"], coordinates:{lat:30.7352,lon:79.0669} },
  "Valley of Flowers": { emoji:"🌸", region:"Uttarakhand · Alpine meadow", country:"Valley of Flowers, India", bestSeason:"July to September", budgetRange:"₹1,800 - ₹5,000 / day", tags:["nature","mountain","adventure"], summary:"A UNESCO site blooming with 500+ wildflower species — India's most spectacular natural sight.", attractions:["Flower meadows","Hemkund Sahib","Ghangaria","Pushpawati River"], coordinates:{lat:30.7283,lon:79.6057} },
  Mumbai:          { emoji:"🌆", region:"Maharashtra · Maximum city", country:"Mumbai, India", bestSeason:"November to February", budgetRange:"₹3,000 - ₹12,000 / day", tags:["city","food","culture"], summary:"Mumbai's Gateway of India, street food, and coastline glitter at night.", attractions:["Gateway of India","Marine Drive","Dharavi","Elephanta Caves"], coordinates:{lat:19.0760,lon:72.8777} },
  Kolkata:         { emoji:"🎨", region:"West Bengal · City of Joy", country:"Kolkata, India", bestSeason:"October to February", budgetRange:"₹2,000 - ₹6,000 / day", tags:["city","culture","historical"], summary:"Kolkata's colonial architecture and festival culture make it India's most culturally layered city.", attractions:["Victoria Memorial","Howrah Bridge","Dakshineswar Temple","Park Street"], coordinates:{lat:22.5726,lon:88.3639} },
  Hampi:           { emoji:"🪨", region:"Karnataka · Vijayanagara ruins", country:"Hampi, India", bestSeason:"October to February", budgetRange:"₹1,000 - ₹3,500 / day", tags:["historical","nature","culture"], summary:"Hampi's boulder-strewn landscape and 14th-century ruins are unlike anywhere else on Earth.", attractions:["Virupaksha Temple","Vittala Temple","Matanga Hill","Lotus Mahal"], coordinates:{lat:15.3350,lon:76.4600} },
  Mysore:          { emoji:"🏯", region:"Karnataka · Royal heritage city", country:"Mysore, India", bestSeason:"October to February", budgetRange:"₹1,500 - ₹4,500 / day", tags:["historical","culture","popular"], summary:"Mysore Palace lit during Dasara is one of India's most breathtaking spectacles.", attractions:["Mysore Palace","Chamundi Hills","Brindavan Gardens","Devaraja Market"], coordinates:{lat:12.2958,lon:76.6394} },
  Coorg:           { emoji:"☕", region:"Karnataka · Coffee highlands", country:"Coorg, India", bestSeason:"October to March", budgetRange:"₹2,000 - ₹6,500 / day", tags:["nature","mountain","romantic"], summary:"Coorg's misty coffee estates, waterfalls, and Kodava culture offer a refreshing escape.", attractions:["Abbey Falls","Talacauvery","Raja's Seat","Dubare Elephant Camp"], coordinates:{lat:12.3375,lon:75.8069} },
  Alleppey:        { emoji:"🛶", region:"Kerala · Backwater capital", country:"Alleppey, India", bestSeason:"October to February", budgetRange:"₹2,000 - ₹7,000 / day", tags:["nature","romantic","culture"], summary:"Alleppey's houseboat cruises through palm-lined waterways are the quintessential Kerala experience.", attractions:["Vembanad Lake","Alappuzha Beach","Kuttanad Paddy Fields","Nehru Trophy Race"], coordinates:{lat:9.4981,lon:76.3388} },
  Kovalam:         { emoji:"🏖️", region:"Kerala · Lighthouse beach", country:"Kovalam, India", bestSeason:"September to March", budgetRange:"₹1,500 - ₹5,000 / day", tags:["beach","nature","spiritual"], summary:"Kovalam's crescent beaches and Ayurvedic resorts make it Kerala's premier beach retreat.", attractions:["Lighthouse Beach","Hawa Beach","Samudra Beach","Vizhinjam Mosque"], coordinates:{lat:8.4005,lon:76.9787} },
  Chennai:         { emoji:"🌊", region:"Tamil Nadu · Gateway to the South", country:"Chennai, India", bestSeason:"October to February", budgetRange:"₹2,000 - ₹7,000 / day", tags:["city","culture","beach"], summary:"Chennai blends Marina Beach, Carnatic music, temple gopurams, and excellent filter coffee.", attractions:["Marina Beach","Kapaleeshwarar Temple","Fort St. George","Government Museum"], coordinates:{lat:13.0827,lon:80.2707} },
  Thanjavur:       { emoji:"🛕", region:"Tamil Nadu · Temple city", country:"Thanjavur, India", bestSeason:"October to February", budgetRange:"₹1,200 - ₹4,000 / day", tags:["temple","historical","culture"], summary:"Thanjavur's Brihadeeswarar Temple is a UNESCO wonder of Chola architecture.", attractions:["Brihadeeswarar Temple","Thanjavur Palace","Saraswathi Mahal","Art Gallery"], coordinates:{lat:10.7870,lon:79.1378} },
  Ellora:          { emoji:"🪨", region:"Maharashtra · Rock-cut temples", country:"Ellora, India", bestSeason:"October to March", budgetRange:"₹1,500 - ₹4,000 / day", tags:["historical","culture","nature"], summary:"Ellora's 34 rock-cut caves spanning Buddhist, Hindu, and Jain traditions are humanity's greatest achievement.", attractions:["Kailasa Temple","Buddhist Caves","Jain Caves","Aurangabad nearby"], coordinates:{lat:20.0258,lon:75.1780} },
  Chittorgarh:     { emoji:"🏰", region:"Rajasthan · Fort of legends", country:"Chittorgarh, India", bestSeason:"October to March", budgetRange:"₹1,200 - ₹4,000 / day", tags:["historical","culture","adventure"], summary:"Chittorgarh Fort, India's largest, carries tales of Rajput valour and legendary Rani Padmini.", attractions:["Chittorgarh Fort","Vijay Stambha","Padmini Palace","Kumbha Palace"], coordinates:{lat:24.8887,lon:74.6269} },
  Ranthambore:     { emoji:"🐯", region:"Rajasthan · Tiger country", country:"Ranthambore, India", bestSeason:"October to June", budgetRange:"₹3,000 - ₹10,000 / day", tags:["nature","adventure","popular"], summary:"Ranthambore is India's most photogenic tiger reserve — ancient ruins meet dense jungle.", attractions:["Tiger safari","Ranthambore Fort","Padam Lake","Trinetra Ganesh Temple"], coordinates:{lat:26.0173,lon:76.5026} },
  Sundarbans:      { emoji:"🌿", region:"West Bengal · Mangrove delta", country:"Sundarbans, India", bestSeason:"October to March", budgetRange:"₹2,500 - ₹8,000 / day", tags:["nature","adventure","culture"], summary:"The Sundarbans' mangrove channels hide Bengal tigers and rare Irrawaddy dolphins.", attractions:["Sajnekhali Tiger Reserve","Sudhanyakhali Watch Tower","Boat safaris","Gosaba Village"], coordinates:{lat:21.9497,lon:88.9120} },
  Tawang:          { emoji:"☸️", region:"Arunachal Pradesh · Himalayan monastery", country:"Tawang, India", bestSeason:"March to June", budgetRange:"₹2,500 - ₹7,000 / day", tags:["spiritual","mountain","nature"], summary:"Tawang Monastery, Asia's largest, perches at 10,000ft amid dramatic Himalayan scenery.", attractions:["Tawang Monastery","Sela Pass","Bumla Pass","Madhuri Lake"], coordinates:{lat:27.5860,lon:91.8674} },
  "Dzukou Valley": { emoji:"🌸", region:"Nagaland · Valley of flowers NE", country:"Dzukou Valley, India", bestSeason:"June to September", budgetRange:"₹1,500 - ₹4,000 / day", tags:["nature","adventure","mountain"], summary:"Dzukou Valley's seasonal flower blooms make it Northeast India's most spectacular trek.", attractions:["Dzukou lily blooms","Japfu Peak","Rhododendron forest","Pfutsero viewpoint"], coordinates:{lat:25.5333,lon:94.1000} },
  Cherrapunji:     { emoji:"🌧️", region:"Meghalaya · Wettest place on Earth", country:"Cherrapunji, India", bestSeason:"October to February", budgetRange:"₹1,500 - ₹4,500 / day", tags:["nature","adventure","culture"], summary:"Cherrapunji's living root bridges, waterfalls, and mist-draped canyons make Meghalaya magical.", attractions:["Living Root Bridges","Nohkalikai Falls","Mawsmai Cave","Seven Sisters Falls"], coordinates:{lat:25.2836,lon:91.7232} },
};

const featuredNames = ["Goa","Kashmir","Pondicherry","Hyderabad"];

const blogPosts = [
  { 
    title: "5 Beach Getaways in India for First-Time Travelers", 
    slug: "5-beach-getaways-india", 
    excerpt: "Planning your first beach trip? Here are five coastal gems that deliver sun, sand, incredible local seafood, and unforgettable vibes.", 
    content: "# 5 Beach Getaways in India for First-Time Travelers\n\nIndia's spectacular coastline stretches for over 7,500 kilometers, offering a breathtaking variety of coastal experiences. Whether you are looking for pulsating nightlife, serene cliffside retreats, or untouched coral reefs, there is a beach destination perfectly tailored for you. Here are five coastal getaways you simply cannot miss.\n\n## 1. Goa: The Classic Coastal Escape\nGoa remains the undisputed king of Indian beach destinations. While North Goa pulsates with vibrant nightlife and bustling flea markets, South Goa offers pristine, white-sand beaches like Palolem and Agonda. \n\n**What to eat:** You haven't truly experienced Goa until you've tried authentic Goan Fish Curry with rice, paired perfectly with local Feni or a chilled Kings beer. Don't miss out on Bebinca, a traditional multi-layered sweet.\n\n## 2. Varkala: The Cliffside Wonder\nLocated in Kerala, Varkala is completely unique thanks to its dramatic red laterite cliffs that plunge directly into the Arabian Sea. It’s quieter than Goa, deeply spiritual, and boasts natural springs.\n\n**What to eat:** The cliff-top cafes offer incredible Tibetan food, freshly caught seer fish grilled in Kerala spices, and the most amazing banana pancakes you'll ever taste.\n\n## 3. Pondicherry: The French Connection\nWhere the French Quarter meets the Bay of Bengal. Pondicherry (or Puducherry) offers a delightful mix of yellow colonial villas, serene ashrams, and rocky promenades.\n\n**What to eat:** Start your morning at a local bakery with buttery, authentic French croissants and filter coffee. For dinner, indulge in a unique blend of Creole-Tamil cuisine, such as the famous Mutton Rolls or seafood bouillabaisse.\n\n## 4. Gokarna: The Peaceful Alternative\nOnce a quiet temple town, Gokarna is now famous for its pristine, crescent-shaped beaches like Om Beach and Half Moon Beach. It offers the laid-back vibe that Goa had decades ago.\n\n**What to eat:** Gokarna’s beach shacks serve incredible Israeli and continental food. Grab a fresh fruit bowl, a classic Nutella crepe, and locally brewed kombucha while watching the sunset.\n\n## 5. Lakshadweep: The Coral Paradise\nIf you want absolute luxury and untouched beauty, Lakshadweep is the answer. These islands offer turquoise lagoons, spectacular coral reefs, and world-class scuba diving.\n\n**What to eat:** The local cuisine is heavily influenced by Kerala, featuring dishes like Mus Kavaab (spiced tuna) and Maas Podichathu (dried tuna with coconut), best enjoyed with soft, warm Malabar parottas.", 
    coverImage: "/images/goa.jpg", 
    tags: ["Beach", "Travel", "Food"], 
    category: "Beach", 
    readTime: "6 min read" 
  },
  { 
    title: "How to Pick a Trip by Season, Not Just Trend", 
    slug: "pick-trip-by-season", 
    excerpt: "The best time to visit makes or breaks a holiday. Learn how to match your travel window to the perfect destination and seasonal delicacies.", 
    content: "# How to Pick a Trip by Season, Not Just Trend\n\nIt’s tempting to book a flight the moment you see a beautiful destination on your social media feed. But the smart traveler's secret is different: they plan based on the *season*. Matching your travel dates with the right climate ensures better experiences, better photos, and, most importantly, better food!\n\n## The Glory of Winter (November – February)\nWinter is the golden window for traveling in India. \n- **Where to go:** The deserts of Rajasthan (Jaipur, Jaisalmer) become bearable and beautiful. Coastal areas like Goa and Kerala are perfectly balmy. \n- **What to eat:** Winter is the season for rich foods. In the north, indulge in Sarson ka Saag with Makki ki Roti, piping hot Gajar ka Halwa, and roadside Kulhad Chai. \n\n## The Escape of Summer (March – May)\nWhen the plains bake, it’s time to head to the hills.\n- **Where to go:** Hill stations like Darjeeling, Shimla, Manali, and Munnar offer cool, misty escapes. \n- **What to eat:** Freshly plucked strawberries in Mahabaleshwar, hot momos steaming in the cool Darjeeling breeze, and refreshing Aam Panna (raw mango drink) to beat the transit heat.\n\n## The Magic of Monsoon (June – September)\nMany avoid the rains, but the monsoon brings the landscape to life with vibrant, impossibly bright greens.\n- **Where to go:** The Valley of Flowers in Uttarakhand blooms only now. Kerala's backwaters become lush and romantic. Cherrapunji's waterfalls are at their most thunderous.\n- **What to eat:** There is no greater joy than watching the rain pour while eating crispy, hot Onion Pakodas (fritters) and sipping on Masala Chai flavored with fresh ginger and cardamom.", 
    coverImage: "/images/kashmir.jpg", 
    tags: ["Planning", "Tips"], 
    category: "Planning", 
    readTime: "5 min read" 
  },
  { 
    title: "Temple and Heritage Routes Worth Doing Once in a Lifetime", 
    slug: "temple-heritage-routes", 
    excerpt: "India's ancient temples aren't just pilgrimage spots — they're architectural masterpieces with stories spanning millennia.", 
    content: "# Temple and Heritage Routes Worth Doing Once\n\nIndia's heritage circuit is unmatched globally. Beyond their spiritual significance, these ancient structures are masterpieces of engineering, art, and history. Here are the routes you must add to your bucket list.\n\n## 1. The Classic Golden Triangle\nFor first-time visitors, the Delhi → Agra → Jaipur route is non-negotiable. \n- **The Sights:** From the imposing Red Fort to the eternal romance of the Taj Mahal, and the royal grandeur of the Amber Fort.\n- **The Food:** Feast on Mughlai curries in Old Delhi, sweet Petha in Agra, and royal Laal Maas (spicy mutton curry) in Jaipur.\n\n## 2. The South India Temple Circuit\nThis route takes you deep into the heart of Dravidian architecture.\n- **The Sights:** Start at the towering, colorful gopurams of Madurai's Meenakshi Temple. Move to Thanjavur to witness the massive Brihadeeswarar Temple (a Chola dynasty marvel), and finish at the spiritually electrifying Tirupati.\n- **The Food:** Traditional South Indian meals served on a banana leaf. Experience the tang of authentic Tamarind Rice (Puliyogare), crispy Medu Vadas, and the world-famous filter coffee.\n\n## 3. The Cave Architecture of Maharashtra\nCarved directly into living rock, these caves span centuries of devotion.\n- **The Sights:** The Ajanta and Ellora caves near Chhatrapati Sambhajinagar offer an incredible fusion of Buddhist, Hindu, and Jain art. The Kailasa temple at Ellora, carved from a single rock top-down, defies belief.\n- **The Food:** Local Maharashtrian fare is a must. Try the spicy Misal Pav or the comforting Pithla Bhakri after a long day of exploring the caves.", 
    coverImage: "/images/agra.jpg", 
    tags: ["Historical", "Temple", "Culture"], 
    category: "Historical", 
    readTime: "8 min read" 
  },
  { 
    title: "Low-Budget Nature Trips That Still Feel Special", 
    slug: "low-budget-nature-trips", 
    excerpt: "You don't need a big budget to experience India's breathtaking natural landscapes. Here's proof.", 
    content: "# Low-Budget Nature Trips That Still Feel Special\n\nThe best thing about nature? It doesn't charge a hefty entry fee. If you're traveling on a shoestring budget but still want to be awed by majestic landscapes, these destinations prove you can have a spectacular trip for under ₹2,000 a day.\n\n## 1. Araku Valley, Andhra Pradesh\nOne of the Eastern Ghats' best-kept secrets. Ride the scenic Vistadome train through lush green mountains and misty tunnels.\n- **What to do:** Explore the massive Borra Caves and hike through tribal villages.\n- **What to eat:** Araku is famous for its organic coffee plantations. Sip freshly brewed local coffee and try the famous Bongu Chicken (chicken cooked inside a bamboo shoot over coals).\n\n## 2. Gokarna, Karnataka\nWant the beach life without the Goa price tag? Gokarna is your answer.\n- **What to do:** Take the five-beach trek. You can pitch a tent on Half Moon Beach or Paradise Beach for next to nothing.\n- **What to eat:** Budget-friendly beach shacks serve massive, affordable English breakfasts, cheap seafood sizzlers, and refreshing local buttermilk.\n\n## 3. Ooty, Tamil Nadu\nThe Queen of the Nilgiris is highly accessible for budget backpackers.\n- **What to do:** Take the historic Nilgiri Mountain Railway toy train for just ₹50. Hike the tea estates and visit the botanical gardens.\n- **What to eat:** Ooty is famous for its homemade chocolates, warm varkey (a local flaky biscuit), and hot, locally grown tea.\n\n## 4. Cherrapunji (Sohra), Meghalaya\nOne of the wettest and most beautiful places on Earth.\n- **What to do:** Hike down to the incredible Double Decker Living Root Bridge. It's a challenging trek, but completely free and mind-blowing.\n- **What to eat:** Keep your energy up with Jadoh (a savory rice and meat dish) and hot steaming momos sold by local vendors.", 
    coverImage: "/images/darjeeling.jpg", 
    tags: ["Nature", "Budget"], 
    category: "Nature", 
    readTime: "7 min read" 
  },
  { 
    title: "The Ultimate Guide to India's Best Food Cities", 
    slug: "city-trips-food-history", 
    excerpt: "Some cities earn their place on every travel list simply because of what's on the plate. These metros deliver culture, history, and legendary street food.", 
    content: "# The Ultimate Guide to India's Best Food Cities\n\nThe best city trips balance intense sightseeing with the joy of eating incredibly well. If you are a traveler who plans itineraries around meal times, these four Indian culinary capitals are absolutely essential.\n\n## 1. Hyderabad: The City of Nizams\nHyderabad is a city where history and food are permanently intertwined.\n- **The Sights:** Wander around the iconic Charminar, explore the massive Golconda Fort, and shop in the bustling pearl bazaars.\n- **The Food:** You cannot leave without having authentic Hyderabadi Dum Biryani. Pair it with Mirchi ka Salan. For dessert, try Double ka Meetha or the apricot-based Qubani ka Meetha. During Ramzan, the slow-cooked Haleem is a legendary delicacy.\n\n## 2. Delhi: The Capital of Street Food\nDelhi's history spans empires, and its food is just as diverse.\n- **The Sights:** The Red Fort, Humayun's Tomb, and the labyrinthine lanes of Chandni Chowk.\n- **The Food:** Old Delhi is a culinary pilgrimage. Eat crispy Jalebis, spicy Chole Bhature, and the creamiest Butter Chicken. Don't forget to grab a plate of Golgappas and Aloo Tikki from the local chaat stalls.\n\n## 3. Kolkata: The City of Joy\nKolkata holds onto its colonial charm and offers arguably the best street food culture in India.\n- **The Sights:** The majestic Victoria Memorial, the iconic Howrah Bridge, and the culturally rich College Street.\n- **The Food:** Start with Kati Rolls from Nizam's. Feast on Kosha Mangsho (slow-cooked mutton) with Luchi. Finish with world-class sweets: spongy Rosogollas, baked Sandesh, and Mishti Doi served in earthen pots.\n\n## 4. Mumbai: The Fast-Paced Flavor\nMumbai is the city that never stops moving, and its food reflects that rapid, flavorful energy.\n- **The Sights:** Watch the sunset at Marine Drive, take a boat from the Gateway of India, or explore the art district of Kala Ghoda.\n- **The Food:** The iconic Vada Pav is the lifeline of the city. Follow it up with buttery Pav Bhaji at Juhu Beach, spicy Sev Puri, and an Irani cafe breakfast of Bun Maska and sweet cutting chai.", 
    coverImage: "/images/hyderabad.jpg", 
    tags: ["City", "Food", "History"], 
    category: "City", 
    readTime: "9 min read" 
  },
];

const toSlug = (name) => name.toLowerCase().replace(/\s+/g, "-");

// ── models (inline imports) ──────────────────────────────────────────────────
import User from "../models/User.js";
import Destination from "../models/Destination.js";
import Blog from "../models/Blog.js";
import Review from "../models/Review.js";

async function seed() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("❌  MONGODB_URI not set in .env — aborting seed");
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log("✅ Connected to MongoDB");

  // ── Clear existing data ────────────────────────────────────────────────────
  await Promise.all([
    User.deleteMany({}),
    Destination.deleteMany({}),
    Blog.deleteMany({}),
    Review.deleteMany({}),
  ]);
  console.log("🗑️  Cleared existing data");

  // ── Seed destinations ──────────────────────────────────────────────────────
  const destDocs = Object.entries(placeDetails).map(([name, d]) => {
    const slug = toSlug(name);
    const [minStr, maxStr] = (d.budgetRange || "").match(/[\d,]+/g) || ["0", "99999"];
    return {
      name,
      slug,
      emoji: d.emoji,
      region: d.region,
      country: d.country,
      bestSeason: d.bestSeason,
      budgetRange: d.budgetRange,
      budgetMin: parseInt(minStr.replace(/,/g, ""), 10) || 0,
      budgetMax: parseInt(maxStr.replace(/,/g, ""), 10) || 99999,
      tags: d.tags,
      summary: d.summary,
      attractions: d.attractions,
      coordinates: d.coordinates,
      coverImage: `/images/${slug}.jpg`,
      isFeatured: featuredNames.includes(name),
      isTrending: ["Goa","Kashmir","Darjeeling","Agra"].includes(name),
      isPublished: true,
    };
  });

  const destinations = await Destination.insertMany(destDocs);
  console.log(`✅ Seeded ${destinations.length} destinations`);

  // ── Seed users ─────────────────────────────────────────────────────────────
  const adminUser = await User.create({
    name: "Admin",
    email: "admin@wander.com",
    password: "Admin@1234",
    role: "admin",
    isVerified: true,
  });
  const demoUser = await User.create({
    name: "Demo Explorer",
    email: "demo@wander.com",
    password: "Demo@1234",
    role: "user",
    isVerified: true,
  });
  console.log("✅ Seeded admin & demo users");

  // ── Seed blogs ─────────────────────────────────────────────────────────────
  const blogDocs = blogPosts.map((b) => ({
    ...b,
    author: adminUser._id,
    isPublished: true,
  }));
  await Blog.insertMany(blogDocs);
  console.log(`✅ Seeded ${blogDocs.length} blogs`);

  // ── Seed sample reviews ────────────────────────────────────────────────────
  const topDests = destinations.filter((d) =>
    ["goa","kashmir","darjeeling","hyderabad","agra"].includes(d.slug)
  );

  const sampleReviews = [];
  const travelTypes = ["Solo","Couple","Family","Friends"];
  for (const dest of topDests) {
    sampleReviews.push({
      destination: dest._id,
      user: demoUser._id,
      rating: 5,
      title: `Amazing trip to ${dest.name}!`,
      comment: `We had an absolutely wonderful time visiting ${dest.name}. The sights were breathtaking and the food was delicious. Highly recommend to anyone planning a trip to ${dest.country}.`,
      visitedMonth: "January",
      travelType: travelTypes[Math.floor(Math.random() * travelTypes.length)],
      isApproved: true,
    });
    sampleReviews.push({
      destination: dest._id,
      user: adminUser._id,
      rating: 4,
      title: `Great experience at ${dest.name}`,
      comment: `${dest.name} exceeded our expectations. The best season to visit is ${dest.bestSeason}. Budget travelers can manage well within ${dest.budgetRange}. Would visit again.`,
      visitedMonth: "December",
      travelType: "Family",
      isApproved: true,
    });
  }
  await Review.insertMany(sampleReviews);

  // Recalculate ratings
  for (const dest of topDests) {
    const reviews = await Review.find({ destination: dest._id });
    const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
    await Destination.findByIdAndUpdate(dest._id, {
      averageRating: Math.round(avg * 10) / 10,
      totalReviews: reviews.length,
    });
  }
  console.log(`✅ Seeded ${sampleReviews.length} reviews`);

  console.log("\n🎉 Seed complete!");
  console.log("   Admin:  admin@wander.com / Admin@1234");
  console.log("   Demo:   demo@wander.com  / Demo@1234");
  process.exit(0);
}

seed().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
