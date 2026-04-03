
// ============================================================
// INDIA TOURISM SEED DATA — Top 300+ Sightseeing & Transfers
// For admin/sightseeing and admin/transfers seeding
// All entries: description + image, costAdult=0 (catalog mode)
// ============================================================

export interface SeedSightseeing {
  city: string;
  activityName: string;
  activityType: string;
  duration: string;
  season: string;
  description: string;
  imageUrl: string;
  highlights: string[];
}

export interface SeedTransfer {
  city: string;
  transferName: string;
  transferType: 'PVT' | 'SIC';
  vehicleType: string;
  maxPassengers: number;
  luggageCapacity: number;
  description: string;
  imageUrl: string;
  meetingPoint: string;
}

// ============================================================
// INDIA TOP CITIES SIGHTSEEING CATALOG
// ============================================================
export const INDIA_SIGHTSEEING_CATALOG: SeedSightseeing[] = [

  // ─── DELHI ───────────────────────────────────────────────
  {
    city: 'Delhi', activityName: 'Red Fort (Lal Qila)', activityType: 'Heritage',
    duration: '3 Hours', season: 'All Year',
    description: `<p>The iconic <strong>Red Fort</strong> is a UNESCO World Heritage Site and one of India's most important historical monuments. Built by Mughal Emperor Shah Jahan in 1639, this magnificent red sandstone fortress served as the main residence of Mughal emperors for nearly 200 years. Inside, explore the Diwan-i-Aam (Hall of Public Audience), Diwan-i-Khas (Hall of Private Audience), the stunning Rang Mahal, and beautiful Mughal gardens. Every Independence Day, India's Prime Minister hoists the national flag here. The son et lumière (Sound & Light) show in evenings brings Mughal history to life.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1585136917228-f1a06b0a1eba?w=800',
    highlights: ['UNESCO World Heritage Site', 'Mughal Architecture', 'Sound & Light Show', 'Independence Day significance'],
  },
  {
    city: 'Delhi', activityName: 'Qutub Minar', activityType: 'Heritage',
    duration: '2 Hours', season: 'All Year',
    description: `<p>The <strong>Qutub Minar</strong>, a UNESCO World Heritage Site, is the tallest brick minaret in the world at 72.5 metres. Built in 1193 by Qutb-ud-din Aibak after the defeat of Delhi's last Hindu kingdom, it is made of red sandstone and marble. The minaret has five distinct storeys, each marked by a projecting balcony. Explore the surrounding Qutb complex featuring the Alai Darwaza, Iron Pillar (1600 years old, rust-free!), Alai Minar, and the Quwwat-ul-Islam Mosque — India's first mosque.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1564507592333-c60657eea523?w=800',
    highlights: ['UNESCO Heritage', 'World\'s tallest brick minaret', 'Iron Pillar mystery', 'India\'s first mosque'],
  },
  {
    city: 'Delhi', activityName: 'India Gate & Rajpath', activityType: 'City Tour',
    duration: '1.5 Hours', season: 'All Year',
    description: `<p><strong>India Gate</strong> is a war memorial standing 42 metres tall, dedicated to the 82,000 Indian soldiers who died during World War I. Designed by Sir Edwin Lutyens and completed in 1931, it stands at the eastern end of the Kartavya Path (formerly Rajpath). The Amar Jawan Jyoti (Eternal Flame) burns beneath its arch. Surrounded by beautiful lawns, it's a favourite spot for evening strolls, ice cream, and family picnics. Nearby is the newly built National War Memorial (2019).</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?w=800',
    highlights: ['War Memorial', 'Amar Jawan Jyoti', 'National War Memorial', 'Evening illumination'],
  },
  {
    city: 'Delhi', activityName: 'Humayun\'s Tomb', activityType: 'Heritage',
    duration: '2 Hours', season: 'All Year',
    description: `<p><strong>Humayun's Tomb</strong> is a UNESCO World Heritage Site and the first garden-tomb on the Indian subcontinent. Built in 1570, it was commissioned by Humayun's wife Hamida Banu Begum and is the precursor to the Taj Mahal. The Tomb is set amid formal Char Bagh (four-part) gardens and showcases Persian architectural influences. The complex includes the Barber's Tomb, Isa Khan's Tomb (1547), and the Arab Serai gate. The main tomb is built of red sandstone with white and black marble inlays.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1548013146-72479768bada?w=800',
    highlights: ['UNESCO Heritage', 'Precursor to Taj Mahal', 'Char Bagh Gardens', 'Mughal Architecture'],
  },
  {
    city: 'Delhi', activityName: 'Lotus Temple', activityType: 'City Tour',
    duration: '1.5 Hours', season: 'All Year',
    description: `<p>The <strong>Lotus Temple</strong> (Bahá'í House of Worship) is an architectural marvel shaped like a partially open lotus flower, built in 1986. Made of white Pentelic marble from Greece, the temple has 27 free-standing petals arranged in groups of three to form nine sides. It has won numerous architectural awards and is one of the most visited buildings in the world. Open to people of all faiths, no prayers, sermons, or rituals are conducted here — it is a place of silent meditation and prayer. The surrounding gardens add to its serene beauty.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1627894483216-2138af692e32?w=800',
    highlights: ['Architectural masterpiece', 'Open to all faiths', 'Award-winning design', 'Marble lotus structure'],
  },
  {
    city: 'Delhi', activityName: 'Old Delhi Heritage Walk (Chandni Chowk)', activityType: 'City Tour',
    duration: '3 Hours', season: 'All Year',
    description: `<p>Explore the vibrant lanes of <strong>Old Delhi (Shahjahanabad)</strong> on a guided heritage walk through Chandni Chowk, one of India's oldest and busiest markets. Visit Jama Masjid (India's largest mosque), the bustling spice market (Khari Baoli), Paratha Wali Gali (famous street food), the silver street, and the narrow galis dating to Mughal times. Experience the sensory overload of sounds, smells, and colours. Pass by havelis, old temples, gurudwaras, and churches that reveal Delhi's layered history. A food lover's paradise!</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1596422846543-75c6fc197f07?w=800',
    highlights: ['Jama Masjid', 'Street Food experience', 'Spice Market', 'Mughal architecture', 'UNESCO World Heritage Zone'],
  },

  // ─── AGRA ───────────────────────────────────────────────
  {
    city: 'Agra', activityName: 'Taj Mahal Sunrise Visit', activityType: 'Heritage',
    duration: '3 Hours', season: 'All Year',
    description: `<p>The <strong>Taj Mahal</strong> is one of the Seven Wonders of the World and the ultimate symbol of love. Built by Mughal Emperor Shah Jahan between 1631–1648 as a mausoleum for his beloved wife Mumtaz Mahal, this UNESCO World Heritage Site took 22 years and 20,000 artisans to complete. The sunrise visit offers the most magical view as the white marble changes colours from pink to golden to brilliant white. Walk through the grand gateway (Darwaza-i-Rauza), marvel at the perfectly symmetrical garden (Char Bagh), and approach the main mausoleum with its glittering pietra dura (inlaid precious stones) work.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1548013146-72479768bada?w=800',
    highlights: ['7 Wonders of the World', 'UNESCO Heritage', 'Sunrise magic', 'Pietra dura marble inlay', '20,000 artisans'],
  },
  {
    city: 'Agra', activityName: 'Agra Fort', activityType: 'Heritage',
    duration: '2.5 Hours', season: 'All Year',
    description: `<p><strong>Agra Fort</strong>, a UNESCO World Heritage Site, is a massive red sandstone fort that served as the main residence of the Mughal emperors until 1638. Built predominantly by Akbar from 1565 onwards, the fort contains the Jehangir Palace, Khas Mahal, Sheesh Mahal (Mirror Palace), Diwan-e-Khas, and the Musamman Burj — where Shah Jahan spent his last years imprisoned by his son Aurangzeb, gazing at the Taj Mahal. The fort walls stretch for 2.5 km enclosing this city within a city. Get stunning views of the Taj Mahal from the fort.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=800',
    highlights: ['UNESCO Heritage', 'Mughal residence', 'Views of Taj Mahal', 'Sheesh Mahal (Mirror Palace)'],
  },
  {
    city: 'Agra', activityName: 'Fatehpur Sikri', activityType: 'Heritage',
    duration: '3 Hours', season: 'All Year',
    description: `<p><strong>Fatehpur Sikri</strong> is a UNESCO World Heritage Site — a ghost city of extraordinary beauty built by Emperor Akbar in 1569 and abandoned just 17 years later (reportedly due to water shortage). The complex includes the Panch Mahal (5-storey palace), Buland Darwaza (Gate of Magnificence — 54m high), Tomb of Salim Chishti, Diwan-i-Khas, Birbal's House, and Jodha Bai's Palace. A blend of Hindu and Islamic architecture, it showcases Akbar's syncretic philosophy (Din-i-Ilahi). Located 40 km from Agra, it's a half-day excursion.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=800',
    highlights: ['UNESCO Heritage', 'Ghost city', 'Buland Darwaza', 'Akbar\'s architecture', 'Jodha Bai Palace'],
  },
  {
    city: 'Agra', activityName: 'Mehtab Bagh & Moonlight Taj View', activityType: 'City Tour',
    duration: '1.5 Hours', season: 'All Year',
    description: `<p><strong>Mehtab Bagh</strong> (Moonlit Garden) is a Mughal-era garden complex directly across the Yamuna River from the Taj Mahal. Built by Babur and later restored by Shah Jahan, this garden offers the most dramatic view of the Taj Mahal reflected in the Yamuna during sunset and full moon nights. It is believed Shah Jahan planned to build a Black Taj Mahal here as his own tomb, though this remains debated by historians. At dusk, the sight of the Taj turning golden is breathtaking and far less crowded than the main Taj complex.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1598091383021-15ddea10925d?w=800',
    highlights: ['Taj Mahal reflection view', 'Sunset viewpoint', 'Mughal Garden', 'Black Taj Mahal legend'],
  },

  // ─── JAIPUR ────────────────────────────────────────────
  {
    city: 'Jaipur', activityName: 'Amber Fort (Amer Fort)', activityType: 'Heritage',
    duration: '3 Hours', season: 'All Year',
    description: `<p><strong>Amber Fort</strong> (UNESCO World Heritage Site) is a magnificent hilltop fortress located 11 km from Jaipur. Built by Maharaja Man Singh I in 1592 and expanded by successive rulers, it's a stunning example of Rajput architecture blending Hindu and Mughal elements. Highlights include the Diwan-i-Khas (Hall of Private Audience), the stunning Sheesh Mahal (Hall of Mirrors) with thousands of tiny mirrors creating a galaxy effect, Ganesh Pol gate, and the Sukh Niwas (Hall of Pleasure) with its natural air conditioning. Arrive by elephant ride (seasonal) or jeep up the steep hill.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?w=800',
    highlights: ['UNESCO Heritage', 'Sheesh Mahal', 'Elephant ride', 'Rajput-Mughal architecture', 'Sound & Light show'],
  },
  {
    city: 'Jaipur', activityName: 'City Palace & Museum', activityType: 'Heritage',
    duration: '2.5 Hours', season: 'All Year',
    description: `<p>The <strong>City Palace</strong> of Jaipur, built by Maharaja Sawai Jai Singh II in 1727, is a stunning blend of Rajput, Mughal, and European architectural styles. The complex covers about one-seventh of the old walled city and includes the Chandra Mahal (still residence of the royal family), Mubarak Mahal, Diwan-i-Khas, Diwan-i-Aam, Sabha Niwas, and the palace museum. The museum houses royal costumes, weapons, paintings, royal palanquins, and decorative arts. The two massive silver urns (world's largest sterling silver objects) which Maharaja Madho Singh II carried Ganga water in during his London visit are legendary.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1616152962483-d25d2d1b26bd?w=800',
    highlights: ['Royal residence', 'Museum collections', 'World\'s largest silver urns', 'Royal costumes & weapons'],
  },
  {
    city: 'Jaipur', activityName: 'Hawa Mahal (Palace of Winds)', activityType: 'Heritage',
    duration: '1.5 Hours', season: 'All Year',
    description: `<p>The <strong>Hawa Mahal</strong> (Palace of Winds) is Jaipur's most iconic landmark — a stunning pink sandstone palace with 953 small windows (jharokhas) fitted with lattice screens. Built in 1799 by Maharaja Sawai Pratap Singh, this five-storey structure was designed to allow royal ladies to observe street festivals without being seen (in keeping with purdah). The honeycombed façade creates a wind-channeling effect that keeps the interior cool. The shape resembles the crown of Krishna. Visit the small museum inside and climb to the top for great views of the city. Best photographed at sunrise when the warm light turns the palace golden.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?w=800',
    highlights: ['953 latticed windows', 'Pink sandstone palace', 'Sunrise photography', 'Royal purdah system', 'Crown of Krishna shape'],
  },
  {
    city: 'Jaipur', activityName: 'Jantar Mantar (UNESCO Astronomical Observatory)', activityType: 'Heritage',
    duration: '1.5 Hours', season: 'All Year',
    description: `<p><strong>Jantar Mantar</strong> in Jaipur is a UNESCO World Heritage Site — the largest and best preserved of five astronomical observatories built by Maharaja Sawai Jai Singh II in the early 18th century. It contains 19 major geometric instruments for measuring time, predicting eclipses, tracking stars, and determining celestial altitudes. The Samrat Yantra (the world's largest stone sundial) can tell time accurate to 2 seconds. This is a rare example of an observatory that can still make astronomical observations. A knowledgeable guide is essential to understand the scientific instruments.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1516939884455-1445c8652f83?w=800',
    highlights: ['UNESCO Heritage', 'World\'s largest stone sundial', '19 astronomical instruments', '18th century science'],
  },
  {
    city: 'Jaipur', activityName: 'Nahargarh Fort & Sunset View', activityType: 'Adventure',
    duration: '2 Hours', season: 'All Year',
    description: `<p><strong>Nahargarh Fort</strong> (Tiger Fort) sits dramatically atop the Aravalli Hills, offering panoramic views of Jaipur and the Mansagar Lake with Jal Mahal. Built in 1734 by Maharaja Sawai Jai Singh II as a retreat, the fort has never been conquered. Explore the Madhavendra Bhawan with 12 identical suites for the Maharaja's wives, the Art District (India's first public sculpture park), and a wax museum. The sunset view from the fort battlements is spectacular — the Pink City bathed in golden light with Amber Fort visible in the distance. A café and restaurant on-site serve refreshments.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1547451273-d1a84ba7e3c3?w=800',
    highlights: ['Panoramic city views', 'Sunset photography', 'Sculpture park', 'Wax museum', 'Jal Mahal view'],
  },

  // ─── MUMBAI ────────────────────────────────────────────
  {
    city: 'Mumbai', activityName: 'Gateway of India & Harbour Cruise', activityType: 'City Tour',
    duration: '2 Hours', season: 'All Year',
    description: `<p>The <strong>Gateway of India</strong> is Mumbai's most iconic landmark — a magnificent archway built in 1924 in Indo-Saracenic style to commemorate the visit of King George V and Queen Mary. Standing 26 metres tall on the Apollo Bunder waterfront, it was the last structure the British colonial army marched through when leaving India in 1948. Take a ferry from here to Elephanta Island or the Malabar Hill. The area buzzes with street food vendors, photographers, and boat operators. Evening illuminations make this a must-visit after dark. Nearby is the magnificent Taj Mahal Palace Hotel (1903).</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1567157577867-05ccb1388e66?w=800',
    highlights: ['Colonial architecture', 'Harbour views', 'Ferry to Elephanta', 'Taj Hotel backdrop', 'Sunset views'],
  },
  {
    city: 'Mumbai', activityName: 'Elephanta Caves', activityType: 'Heritage',
    duration: '3.5 Hours', season: 'All Year',
    description: `<p>The <strong>Elephanta Caves</strong> (UNESCO World Heritage Site) are a collection of rock-cut cave temples located on Elephanta Island in Mumbai Harbour, a 1-hour ferry ride from Gateway of India. Dedicated primarily to Shiva, the main cave houses the awe-inspiring 6-metre Trimurti sculpture — depicting Shiva's three aspects of Creator, Preserver and Destroyer. The caves date to the 5th–8th century CE and contain numerous sculpted panels depicting Hindu mythology including the marriage of Shiva and Parvati, Shiva as Nataraja (cosmic dancer), and Ardhanarishvara (half-man, half-woman). The island also has a colonial-era toy train to the caves.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1563492065599-3520f775eeed?w=800',
    highlights: ['UNESCO Heritage', 'Trimurti sculpture', 'Ferry experience', '5th century rock-cut temples', 'Island atmosphere'],
  },
  {
    city: 'Mumbai', activityName: 'Marine Drive & Sunset at Bandra-Worli Sea Link', activityType: 'City Tour',
    duration: '2 Hours', season: 'All Year',
    description: `<p><strong>Marine Drive</strong> (Queen's Necklace) is a 3.6 km long C-shaped boulevard along the coast of Mumbai, lit up at night to resemble a string of pearls — hence the nickname. Stroll along this beautiful Art Deco promenade built in the 1920s, enjoy the Arabian Sea breezes, and watch the sunset. Visit the iconic Chowpatty Beach for Mumbai's famous bhel puri and pav bhaji street food. The <strong>Bandra-Worli Sea Link</strong>, a 5.6 km cable-stayed bridge, is particularly stunning at dusk when it's illuminated. Combine both for the quintessential Mumbai evening experience.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1595658658481-d53d3f999875?w=800',
    highlights: ['Queen\'s Necklace', 'Arabian Sea views', 'Sea Link bridge', 'Chowpatty street food', 'Art Deco architecture'],
  },
  {
    city: 'Mumbai', activityName: 'Dharavi Slum & Social Enterprise Tour', activityType: 'City Tour',
    duration: '2.5 Hours', season: 'All Year',
    description: `<p>Dharavi is one of Asia's largest urban settlements — a thriving community of over 1 million people in just 2.1 sq km. This responsible <strong>walking tour</strong> led by local guides (residents of Dharavi) takes you through its incredible cottage industries: recycling plants processing thousands of tonnes of waste, leather workshops, pottery kilns, garment factories, and bakeries. See how Dharavi generates an estimated $600 million annual economy. Proceeds from these tours go back to community development. A humbling experience that challenges stereotypes and showcases remarkable human resilience and entrepreneurship.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?w=800',
    highlights: ['Community-led tour', 'Cottage industries', '$600M economy', 'Social enterprise', 'Responsible tourism'],
  },

  // ─── GOA ───────────────────────────────────────────────
  {
    city: 'Goa', activityName: 'Old Goa Churches & Heritage Walk', activityType: 'Heritage',
    duration: '3 Hours', season: 'All Year',
    description: `<p><strong>Old Goa</strong> is a UNESCO World Heritage Site filled with magnificent Portuguese colonial churches dating to the 16th century. The highlight is the <strong>Basilica of Bom Jesus</strong> (1605) containing the mortal remains of St. Francis Xavier — the patron saint of Goa. The embalmed body has been preserved for over 400 years and is displayed every 10 years (next in 2024). Visit the Se Cathedral (Asia's largest cathedral), Church of St. Francis of Assisi, the Archaeological Museum, and the Chapel of St. Catherine. The atmospheric streets, whitewashed buildings, and ornate baroque interiors make this an unforgettable walk through Goa's colonial past.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=800',
    highlights: ['UNESCO Heritage', 'St. Francis Xavier relics', 'Se Cathedral', 'Portuguese Baroque architecture', 'Archaeological Museum'],
  },
  {
    city: 'Goa', activityName: 'Dudhsagar Falls Jeep Safari', activityType: 'Adventure',
    duration: '6 Hours', season: 'All Year',
    description: `<p><strong>Dudhsagar Falls</strong> (Sea of Milk) is one of India's tallest waterfalls at 310 metres and the 5th highest in India. Located in Bhagwan Mahavir Wildlife Sanctuary, the milky white waters thundering down the mountain face are spectacular especially during and after monsoons (Oct-Feb is best). The journey involves a thrilling jeep safari through the forest, a short trek, and possibly a refreshing dip in the natural pool at the base. The railway viaduct crossing above the falls is one of the most photographed railway bridges in India — perfect for Instagram! A full-day adventure from Goa.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1518002054494-3a6f94352e9d?w=800',
    highlights: ['310 metre waterfall', 'Jeep safari', 'Forest trekking', 'Natural pool swim', 'Railway viaduct', 'Wildlife sanctuary'],
  },
  {
    city: 'Goa', activityName: 'Spice Plantation Tour & Lunch', activityType: 'City Tour',
    duration: '4 Hours', season: 'All Year',
    description: `<p>Experience the sights, smells, and tastes of <strong>Goa's spice plantations</strong> on a guided walking tour of organic farms tucked in the Western Ghats hinterland. Learn about over 25 spice varieties including cardamom, pepper, vanilla, cinnamon, turmeric, ginger, and nutmeg — all growing in their natural habitat. Ride an elephant (at select farms), watch traditional spice demonstrations, and understand Goa's role in the spice trade that brought Portuguese explorers to India. The tour typically ends with a sumptuous traditional Goan meal cooked using fresh-picked spices. A refreshing contrast to Goa's beach scene.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=800',
    highlights: ['25+ spice varieties', 'Elephant ride', 'Traditional Goan lunch', 'Western Ghats landscape', 'Organic farming'],
  },
  {
    city: 'Goa', activityName: 'Sunset Cruise on Mandovi River', activityType: 'Cruise',
    duration: '2 Hours', season: 'All Year',
    description: `<p>The <strong>Mandovi River Sunset Cruise</strong> is one of Goa's most popular leisure experiences. Glide along the Mandovi River as the sun sets over the Arabian Sea, turning the sky a brilliant orange-pink. Enjoy live Goan folk music (mando songs and guitar), traditional Goan dances performed by local artists, and sip on local feni cocktails or soft drinks. The 1-hour cruise passes by the casino ships, Old Goa churches, Panaji waterfront, and the Reis Magos Fort. An evening dinner cruise option is also available with fresh Goan seafood and dancing. A perfect way to soak up Goa's laid-back vibe.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=800',
    highlights: ['Sunset views', 'Live folk music', 'Goan dance performances', 'Casino ships', 'Feni cocktails'],
  },

  // ─── VARANASI ──────────────────────────────────────────
  {
    city: 'Varanasi', activityName: 'Ganga Aarti at Dashashwamedh Ghat', activityType: 'City Tour',
    duration: '2 Hours', season: 'All Year',
    description: `<p>The <strong>Ganga Aarti</strong> at Dashashwamedh Ghat is one of the most spectacular religious ceremonies in the world. Every evening at sunset, Hindu priests perform this elaborate fire ritual in honour of the Ganga (Ganges River), Lord Shiva, and Agni (fire god). Seven priests simultaneously perform synchronised rituals with large flaming lamps, incense, flowers, and conch shells to the sounds of bells, hymns, and chanting — creating a mesmerising sensory experience. The ghats (stone steps) leading down to the river fill with thousands of devotees, pilgrims, and tourists. Witnessing this ceremony illuminated by hundreds of oil lamps is a profoundly moving experience unlike anything else in the world.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1561361058-c24cecae35ca?w=800',
    highlights: ['Ancient Vedic ritual', 'Fire ceremony at sunset', 'Hundreds of oil lamps', 'Spiritual experience', 'UNESCO Intangible Heritage'],
  },
  {
    city: 'Varanasi', activityName: 'Dawn Boat Ride on the Ganges', activityType: 'Cruise',
    duration: '2 Hours', season: 'All Year',
    description: `<p>A <strong>dawn boat ride on the Ganges</strong> at Varanasi is one of India's most transcendent experiences. As the sun rises over the river, witness the daily life of this 5,000-year-old city: pilgrims bathing to cleanse sins, yogis meditating on stone steps, priests performing puja, flower vendors selling marigold offerings, and the ancient ghats slowly coming to life. Float past the 84 ghats including Manikarnika Ghat (the main cremation ghat burning 24/7) and Harishchandra Ghat. The golden light on the old temple-lined ghats makes for extraordinary photography. An experience that captures the eternal cycle of life and death in Hinduism.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1562979314-bee7453e911c?w=800',
    highlights: ['Sunrise magic', 'Ancient rituals', 'Sacred ghats', 'Manikarnika Ghat', 'Spiritual photography'],
  },
  {
    city: 'Varanasi', activityName: 'Sarnath Buddhist Pilgrimage', activityType: 'Heritage',
    duration: '3 Hours', season: 'All Year',
    description: `<p><strong>Sarnath</strong>, located 10 km from Varanasi, is one of the four most sacred sites in Buddhism — the place where Gautama Buddha delivered his first sermon (Dhammachakkappavattana Sutta) after attaining enlightenment, setting the Wheel of Dharma in motion. Visit the iconic Dhamek Stupa (5th century CE), the Mulagandha Kuti Vihar temple with Japanese frescoes, the Sarnath Museum (housing the famous Ashoka Lion Capital — India's national emblem), and the Archaeological Park. Multiple monasteries built by Sri Lanka, Japan, Tibet, Thailand, and China dot the peaceful grounds. A deeply moving pilgrimage site for Buddhists worldwide.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1571536802807-30451e3955d8?w=800',
    highlights: ['Buddha\'s first sermon', 'Dhamek Stupa', 'Ashoka Lion Capital', 'International monasteries', 'Archaeological Museum'],
  },

  // ─── AMRITSAR ──────────────────────────────────────────
  {
    city: 'Amritsar', activityName: 'Golden Temple (Harmandir Sahib)', activityType: 'City Tour',
    duration: '3 Hours', season: 'All Year',
    description: `<p>The <strong>Golden Temple</strong> (Harmandir Sahib) is the holiest shrine in Sikhism and one of the most visited places in the world — receiving more visitors daily than the Taj Mahal. Built in 1604 by Guru Arjan Dev Ji, the temple's lower half is made of white marble inlaid with floral patterns and the upper half is covered with 750 kg of pure gold donated by Maharaja Ranjit Singh. It sits serenely in the middle of the Amrit Sarovar (Pool of Nectar). The free langar (community kitchen) serves meals to over 100,000 people daily regardless of religion, caste, or status — the world's largest free meal service. The night view with the temple reflected in the sacred pool is transcendently beautiful.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1545126516-a13569c27c16?w=800',
    highlights: ['Holiest Sikh shrine', '750 kg gold covering', 'Free langar for 100,000+ daily', 'Night illumination', 'Amrit Sarovar'],
  },
  {
    city: 'Amritsar', activityName: 'Wagah Border Ceremony', activityType: 'City Tour',
    duration: '3 Hours', season: 'All Year',
    description: `<p>The <strong>Wagah Border Ceremony</strong> (officially the Beating Retreat and Lowering of Flags) is a military ceremony that takes place every evening at the Wagah-Attari border crossing between India and Pakistan, just 30 km from Amritsar. The BSF (Border Security Force) soldiers perform an elaborate flag-lowering ceremony with high-stepping marches, stiff movements, and intense stares at Pakistani soldiers who perform a mirrored ceremony on the other side. Tens of thousands of spectators fill the grandstands on both sides, waving flags and chanting patriotic slogans. An emotionally charged, unique experience that you won't find anywhere else in the world.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1524429656589-6633a470097c?w=800',
    highlights: ['India-Pakistan border', 'Flag-lowering ceremony', 'BSF parade', 'Patriotic atmosphere', 'Unique world experience'],
  },
  {
    city: 'Amritsar', activityName: 'Jallianwala Bagh Memorial', activityType: 'Heritage',
    duration: '1.5 Hours', season: 'All Year',
    description: `<p><strong>Jallianwala Bagh</strong> is a public garden and national memorial commemorating the tragic massacre of April 13, 1919, when British Brigadier-General Reginald Dyer ordered troops to open fire on thousands of unarmed civilians who had gathered for a peaceful Baisakhi festival meeting. Over 1,000 people were killed (official British figures said 379) and 1,500+ wounded. The bullet marks are still visible on the walls. The Flame of Liberty, the Well of Martyrs (where people jumped to escape bullets), and the haunting Martyrs Gallery tell the story of this turning point in India's independence movement. Located adjacent to the Golden Temple.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1597930578694-35b87f9a1f97?w=800',
    highlights: ['1919 massacre memorial', 'Bullet marks on walls', 'Well of Martyrs', 'Independence movement history', 'National memorial'],
  },

  // ─── KOLKATA ──────────────────────────────────────────
  {
    city: 'Kolkata', activityName: 'Victoria Memorial', activityType: 'Heritage',
    duration: '2.5 Hours', season: 'All Year',
    description: `<p>The <strong>Victoria Memorial</strong> is Kolkata's most beloved landmark — a stunning white marble building built between 1906 and 1921 as a memorial to Queen Victoria. Designed by William Emerson in Indo-Saracenic Revival style using white Makrana marble (same as Taj Mahal), it stands majestically amid 64 acres of beautiful gardens. Today it houses a museum with 28 galleries containing 28,394 works including royal portraits, Mughal miniatures, landscapes, sculptures, weapons, manuscripts, and rare coins. The Sound & Light show in the evenings brings Kolkata's history to life. The bronze Angel of Victory atop the central dome is iconic.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800',
    highlights: ['White Makrana marble', 'Colonial masterpiece', '28 gallery museum', 'Sound & Light show', 'Mughal miniatures'],
  },
  {
    city: 'Kolkata', activityName: 'Howrah Bridge & Flower Market', activityType: 'City Tour',
    duration: '2 Hours', season: 'All Year',
    description: `<p>The <strong>Howrah Bridge</strong> is a cantilever bridge over the Hooghly River — the third busiest bridge in the world with 100,000+ vehicles and pedestrians crossing daily. Built in 1943, it's 705 metres long and weighs 26,500 tonnes — entirely riveted with no bolts or nuts. Before dawn, visit the magnificent <strong>Mullik Ghat Flower Market</strong> beneath the bridge — Asia's largest wholesale flower market, which has operated since 1855. Over 2,000 flower vendors sell marigolds, roses, tuberose, and lotuses as far as the eye can see. The pre-dawn atmosphere with flowers and ferry boats is magically atmospheric for photography.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800',
    highlights: ['Cantilever bridge', 'No bolts construction', 'Asia\'s largest flower market', 'Dawn photography', 'Hooghly River views'],
  },

  // ─── HYDERABAD ─────────────────────────────────────────
  {
    city: 'Hyderabad', activityName: 'Charminar & Laad Bazaar', activityType: 'Heritage',
    duration: '2.5 Hours', season: 'All Year',
    description: `<p>The <strong>Charminar</strong> (Four Minarets) is the iconic monument of Hyderabad and symbol of Telangana — a magnificent mosque and archway built in 1591 by Sultan Muhammad Quli Qutb Shah to commemorate the end of a deadly plague. The four minarets rise 48.7 metres each, with a mosque on the top floor and four grand arches facing the cardinal directions. Climb to the top for panoramic views of the Old City. The surrounding area is a shopper's paradise: <strong>Laad Bazaar</strong> (famous for bangles, pearls, and bridal jewellery), the Gulzar Houz fountain, and dozens of irani chai stalls and biryani restaurants. Don't leave without trying authentic Hyderabadi biryani!</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1572445271230-a78b5944a659?w=800',
    highlights: ['1591 monument', 'Climb to top for views', 'Pearl shopping', 'Bangle bazaar', 'Hyderabadi biryani'],
  },
  {
    city: 'Hyderabad', activityName: 'Golconda Fort Sound & Light Show', activityType: 'Heritage',
    duration: '3 Hours', season: 'All Year',
    description: `<p><strong>Golconda Fort</strong>, meaning "Shepherd's Hill", is a magnificent fortress 11 km from Hyderabad and one of the most remarkable examples of military architecture in India. The fort housed the legendary Kohinoor diamond and Hope Diamond before they were plundered. The complex includes four distinct forts, eight gates, multiple palaces, and halls built over 400 years by Kakatiya, Bahmani, and Qutb Shahi dynasties. The acoustic system is extraordinary — a hand clap at the Grand Portico at the base can be heard at the topmost pavilion 1 km away! The evening Sound & Light Show narrates the fort's history dramatically. The climb to the top (400 steps) rewards with spectacular city views.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1590080875514-b4d0b2e3f8e5?w=800',
    highlights: ['Kohinoor diamond origin', 'Unique acoustic system', 'Sound & Light show', 'Qutb Shahi architecture', 'Panoramic city views'],
  },
  {
    city: 'Hyderabad', activityName: 'Ramoji Film City Tour', activityType: 'City Tour',
    duration: 'Full Day', season: 'All Year',
    description: `<p><strong>Ramoji Film City</strong> is the world's largest integrated film studio complex (Guinness World Record) spread over 1,666 acres. Over 4,000 Indian and international films have been shot here. The fully guided studio tour takes you through massive outdoor sets recreating different eras, live film shoots (watch Bollywood actors at work!), action sequences, stunt shows, ghost house experiences, Japanese gardens, fairy-tale gardens, and fantasy lands. Enjoy amusement rides, themed restaurants, and cultural shows. The film sets are so realistic you'll feel transported to different worlds. An immersive, entertaining experience for families, Bollywood fans, and architecture lovers alike.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800',
    highlights: ['Guinness World Record size', '4000+ films shot here', 'Live film shoots', 'Bollywood experience', 'Family entertainment'],
  },

  // ─── KOCHI ─────────────────────────────────────────────
  {
    city: 'Kochi', activityName: 'Fort Kochi Heritage Walk', activityType: 'Heritage',
    duration: '3 Hours', season: 'All Year',
    description: `<p><strong>Fort Kochi</strong> is a fascinating living museum of colonial history — a small peninsula that was successively occupied by the Portuguese, Dutch, and British and retains their unique architectural and cultural imprints. Walk through streets lined with Portuguese-era warehouses, Dutch mansions, British bungalows, Chinese fishing nets (Cheena vala), and old synagogues. Visit St. Francis Church (India's oldest European church, 1503, where Vasco da Gama was originally buried), Dutch Cemetery, Paradesi Synagogue (1568, the oldest active synagogue in the Commonwealth), Princess Street galleries, and the Chinese fishing nets at sunset. The area is also famous for Kathakali dance performances and Kerala cuisine restaurants.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800',
    highlights: ['Colonial architecture', 'Chinese fishing nets', 'India\'s oldest church', 'Jewish synagogue (1568)', 'Kathakali performances'],
  },
  {
    city: 'Kochi', activityName: 'Kerala Backwaters Houseboat Cruise', activityType: 'Cruise',
    duration: 'Full Day', season: 'All Year',
    description: `<p>The <strong>Kerala Backwaters</strong> are a network of interconnected canals, rivers, lakes, and inlets running 900 km parallel to the Arabian Sea coast — often called "God's Own Country" in its most serene form. A traditional <strong>kettuvallam houseboat</strong> (made of bamboo, coir, and palm leaves without a single nail) cruise through Vembanad Lake and the Alleppey canals is the ultimate Kerala experience. Watch village life unfold from the water: toddy tappers, coir workers, fishermen, duck farms, and temple elephants bathing. Onboard meals of Kerala rice, fish curry, appam, and coconut dishes are cooked fresh by the onboard chef.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=800',
    highlights: ['Traditional kettuvallam houseboat', 'Vembanad Lake', 'Village life views', 'Kerala cuisine onboard', 'Overnight option available'],
  },

  // ─── MUNNAR ────────────────────────────────────────────
  {
    city: 'Munnar', activityName: 'Tea Gardens & Tea Museum', activityType: 'City Tour',
    duration: '3 Hours', season: 'All Year',
    description: `<p><strong>Munnar's tea gardens</strong>, stretching across 80,000 acres of lush rolling hills at 1,600 metres altitude, are one of Kerala's most photographed landscapes — endless carpets of bright green tea bushes broken by giant trees and white mist. Visit the <strong>KDHP Tea Museum</strong> to learn about the history of tea cultivation (British planters arrived in 1880), the mechanical tea-making process from plucking to packaging, and taste some of the finest Nilgiri tea varieties. Walk through the gardens yourself — the high-altitude air is intoxicatingly fresh. Most plantations have tea shops selling flavoured teas (cardamom, ginger, lemongrass) direct from the factory at unbeatable prices.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=800',
    highlights: ['80,000 acres of tea gardens', 'Tea Museum', 'Factory tour', 'High-altitude air', 'Direct tea purchase'],
  },
  {
    city: 'Munnar', activityName: 'Eravikulam National Park (Nilgiri Tahr)', activityType: 'Adventure',
    duration: '3 Hours', season: 'All Year',
    description: `<p><strong>Eravikulam National Park</strong>, perched at 2,000 metres in the Western Ghats, is home to the largest population of the critically endangered <strong>Nilgiri Tahr</strong> (mountain ibex) — so friendly they approach visitors! The park covers 97 sq km of rolling grasslands (shola forests), crystal-clear streams, and the highest peak in South India, Anamudi (2,695 m). From February to April, the park bursts into colour with the stunning <strong>Neelakurinji bloom</strong> — a rare flowering event that occurs only once every 12 years! UNESCO-recognised biodiversity hotspot with over 130 bird species, butterflies, and rare orchids.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1522748906645-95d8adfd52c7?w=800',
    highlights: ['Nilgiri Tahr (endangered)', 'Anamudi Peak', 'Neelakurinji bloom (12-yearly)', 'UNESCO biodiversity hotspot', 'Shola forest ecosystem'],
  },

  // ─── MANALI ────────────────────────────────────────────
  {
    city: 'Manali', activityName: 'Rohtang Pass Snow Adventure', activityType: 'Adventure',
    duration: 'Full Day', season: 'Peak',
    description: `<p><strong>Rohtang Pass</strong> at 3,978 metres is one of the most visited high-altitude passes in the Himalayas, connecting Manali to Lahaul & Spiti. Snow is present even in summer (June-September) when the pass is accessible. Activities include snowmobiling, skiing, snowboarding, snow scooter rides, snowball fights, and stunning 360-degree Himalayan panoramas. The dramatic drive through hairpin bends offers views of glaciers, alpine meadows, and the roaring Beas River. Stop for steaming Maggi noodles and tea at dhabas. Note: Entry requires a prior permit from NGT (Green Tax). In winter, the road is closed and Rohtang sees 15+ feet of snow.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800',
    highlights: ['3978m altitude', 'Year-round snow activities', 'Glacier views', 'Snowmobiling & skiing', 'Himalayan panoramas'],
  },
  {
    city: 'Manali', activityName: 'Solang Valley Zip-line & Paragliding', activityType: 'Adventure',
    duration: '4 Hours', season: 'All Year',
    description: `<p><strong>Solang Valley</strong>, located 14 km from Manali, is the adventure capital of Himachal Pradesh. The valley offers a spectacular range of activities: <strong>paragliding</strong> from the ridge for bird's-eye views of the snow peaks, zorbing (rolling downhill in a giant transparent ball), zip-line across the valley, skiing in winter, and trekking in summer. In winter (Jan-Feb), 3-5 feet of snow transforms the valley into a skiing destination. The backdrop of Friendship Peak (5289m) and the Beas Kund glacier makes every activity feel dramatic. Solang Valley also serves as the base for popular treks to Beas Kund and Shitidhar.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1551632811-561732d1e306?w=800',
    highlights: ['Paragliding', 'Zip-line', 'Zorbing', 'Himalayan backdrop', 'Winter skiing destination'],
  },
  {
    city: 'Manali', activityName: 'Hadimba Devi Temple & Old Manali', activityType: 'Heritage',
    duration: '2.5 Hours', season: 'All Year',
    description: `<p>The <strong>Hadimba Devi Temple</strong> (Dhungri Temple, 1553 CE) is Manali's most iconic landmark — a unique four-tiered pagoda-style wooden temple set amid a dense cedar forest (Dhungri Van Vihar), dedicated to Hadimba, wife of the Pandava prince Bhima. The intricate wood carvings covering every surface of the temple are extraordinary examples of Himachali craftsmanship. After visiting the temple, stroll through <strong>Old Manali</strong> (Manu Village) — a charming old quarter with guesthouses, cafes serving Israeli and Tibetan food, hash shops, Tibetan markets, and the ancient Manu Maharshi Temple. The area has a laid-back, hippie atmosphere loved by backpackers.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800',
    highlights: ['1553 CE pagoda temple', 'Cedar forest setting', 'Intricate wood carvings', 'Old Manali cafes', 'Tibetan market'],
  },

  // ─── SHIMLA ────────────────────────────────────────────
  {
    city: 'Shimla', activityName: 'Mall Road & Ridge Promenade', activityType: 'City Tour',
    duration: '2 Hours', season: 'All Year',
    description: `<p><strong>Mall Road</strong> is Shimla's most vibrant thoroughfare — a pedestrianised colonial-era street lined with Victorian-era buildings housing shops, bakeries, restaurants, and cafes. One of the few Indian hill stations where no motorised vehicles are allowed on the main road, creating a relaxed atmosphere for strolling. Adjacent is <strong>The Ridge</strong> — a large open space giving panoramic views of the surrounding mountains and the distant Himalayan ranges. The Scandal Point (Shimla's Trafalgar Square), Gaiety Theatre (1887, still operational), the Christ Church (1844), and the Gorton Castle government building are architectural highlights. The Mall is Shimla's social heart — ice cream, woollen shawls, and mountain views guaranteed!</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1566552881560-0be862a7c445?w=800',
    highlights: ['Pedestrianised colonial road', 'Himalayan panoramas', 'Victorian architecture', 'Gaiety Theatre (1887)', 'Christ Church (1844)'],
  },
  {
    city: 'Shimla', activityName: 'Kalka-Shimla Toy Train (UNESCO Heritage)', activityType: 'City Tour',
    duration: '5 Hours', season: 'All Year',
    description: `<p>The <strong>Kalka-Shimla Railway</strong> is a UNESCO World Heritage Site and one of the greatest engineering achievements of the colonial era. Built between 1898–1903, this narrow-gauge railway climbs from Kalka at 656m to Shimla at 2,076m — a climb of 1,420 metres in just 96 km — through 102 tunnels (including the 1,144m Barog Tunnel), 864 bridges, and 919 curves. The journey takes 5-6 hours at an average speed of 25 km/h, but the mountain scenery and engineering achievement make every minute worthwhile. The glass-roof "Heritage" class coaches offer the best views. One of the most scenic train journeys in the world and a must for train enthusiasts.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=800',
    highlights: ['UNESCO Heritage Railway', '102 tunnels', '864 bridges', '1420m altitude gain', 'Most scenic train journey'],
  },

  // ─── LEH LADAKH ────────────────────────────────────────
  {
    city: 'Leh', activityName: 'Pangong Tso Lake (Changsang)', activityType: 'Adventure',
    duration: 'Full Day', season: 'Peak',
    description: `<p><strong>Pangong Tso Lake</strong> is one of the world's most extraordinary high-altitude lakes at 4,350 metres, stretching 134 km (only 45 km in India, the rest in Tibet/China). The lake famously changes colour multiple times a day — from deep blue to turquoise to emerald green to violet — as sunlight angles shift. Made globally famous by the film "3 Idiots" (2009), it remains just as stunning in real life. The journey from Leh (5 hours each way via Chang La Pass at 5,360m) is a high-altitude adventure through stark lunar landscapes and Tibetan villages. Permit required for Indian citizens. Night camping here under a sky blazing with stars is magical.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1573856546108-c5a7b6960edd?w=800',
    highlights: ['4350m altitude', 'Colour-changing lake', '3 Idiots film location', 'Chang La Pass', 'Stargazing camping'],
  },
  {
    city: 'Leh', activityName: 'Nubra Valley & Bactrian Camel Safari', activityType: 'Adventure',
    duration: 'Full Day', season: 'Peak',
    description: `<p><strong>Nubra Valley</strong> is a dramatic high-altitude cold desert accessed via the world's highest motorable road, <strong>Khardung La Pass</strong> at 5,359 metres (disputed but claimed). The valley is home to Hunder Village with its famous double-humped <strong>Bactrian camels</strong> against towering sand dunes — a surreal juxtaposition of desert and mountain. Visit the ancient Diskit Monastery with its 32-metre Maitreya Buddha statue, Samstanling Monastery, and the village of Panamik with its hot springs. The valley was once part of the ancient Silk Road connecting Central Asia. The drive over Khardung La is an adrenaline experience unlike any other.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1586957601565-12e6e80d5748?w=800',
    highlights: ['Khardung La Pass (5359m)', 'Bactrian camel safari', 'Sand dunes at altitude', 'Diskit Monastery', 'Silk Road history'],
  },

  // ─── SRINAGAR ──────────────────────────────────────────
  {
    city: 'Srinagar', activityName: 'Dal Lake Shikara Ride', activityType: 'Cruise',
    duration: '2.5 Hours', season: 'Peak',
    description: `<p>A <strong>shikara ride on Dal Lake</strong> is quintessential Kashmir — gliding across the 18 sq km mirror-calm lake in a traditional wooden flat-bottomed boat past floating gardens (Rad), lotus flowers in bloom, houseboats, vegetable markets, and the Hazratbal Mosque. At dawn, witness the spectacular "floating vegetable market" where Kashmiri farmers in shikaras trade fresh vegetables. Visit the famous floating shops that come to your houseboat! The lake is surrounded by the Zabarwan Mountains and Mughal gardens in a setting of dramatic beauty. Sunset on Dal Lake with snow-capped mountains reflected in the water is one of India's greatest views.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=800',
    highlights: ['Floating vegetable market', 'Floating gardens (Rad)', 'Lotus bloom (July)', 'Houseboat culture', 'Mountain reflections'],
  },
  {
    city: 'Srinagar', activityName: 'Mughal Gardens (Shalimar, Nishat, Chashme Shahi)', activityType: 'Heritage',
    duration: '3 Hours', season: 'Peak',
    description: `<p>Srinagar's <strong>Mughal Gardens</strong> are among the finest Persian-style gardens in the world, built by Mughal emperors on the banks of Dal Lake with the Zabarwan mountains as backdrop. <strong>Shalimar Bagh</strong> (1619, Emperor Jehangir) features four terraced levels with channels, pavilions, and fountains. <strong>Nishat Bagh</strong> (Garden of Joy, 1633) is the largest Mughal garden in the subcontinent with 12 terraces. <strong>Chashme Shahi</strong> (Royal Spring, 1632) has the sweetest spring water in Kashmir. In spring (April-May), the gardens blaze with tulips and irises. All three gardens offer spectacular views of Dal Lake and the mountains.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=800',
    highlights: ['Persian-style terraced gardens', 'Dal Lake views', 'Tulip bloom (April)', 'Mughal architecture', 'Mountain backdrop'],
  },

  // ─── RISHIKESH ─────────────────────────────────────────
  {
    city: 'Rishikesh', activityName: 'White Water River Rafting (Ganga)', activityType: 'Adventure',
    duration: '3 Hours', season: 'All Year',
    description: `<p><strong>River Rafting in Rishikesh</strong> on the sacred Ganges is India's premier white water rafting experience, attracting adventure seekers from around the world. The Ganges descends from the Himalayan foothills through Grade III-IV rapids including the legendary "Rolling Thunders", "Three Blind Mice", "Crossfire", and "The Wall". Routes range from 9 km (beginner) to 36 km (advanced). Season runs September to June (avoid July-August monsoons). All equipment is provided, no experience needed. Combine with camping on river beaches, cliff jumping, and the peaceful kayaking on calmer stretches. Rafting down a sacred river with Himalayan scenery all around is an extraordinary experience.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1533130061792-64b345e4a833?w=800',
    highlights: ['Grade III-IV rapids', 'Sacred Ganges', 'Beach camping', 'Cliff jumping', 'No experience needed'],
  },
  {
    city: 'Rishikesh', activityName: 'Triveni Ghat Aarti & Yoga Class', activityType: 'City Tour',
    duration: '3 Hours', season: 'All Year',
    description: `<p><strong>Rishikesh</strong> is the "Yoga Capital of the World" and spiritual heart of India. Attend the <strong>Triveni Ghat Aarti</strong> — a mesmerising Ganga aarti ceremony held at sunrise and sunset where priests perform fire rituals with giant lamps on the banks of the Ganges, and devotees release flower-petal diyas (oil lamps) onto the sacred river. Then join a yoga/meditation class at one of hundreds of authentic ashrams — from the Beatles Ashram (Maharishi Mahesh Yogi's ashram where The Beatles stayed in 1968, now a heritage site) to traditional Vedic ashrams. Walk the Ram Jhula and Laxman Jhula suspension bridges for iconic Rishikesh views.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1612540139150-4ca5b69d56d0?w=800',
    highlights: ['Ganga Aarti ceremony', 'Yoga Capital of India', 'Beatles Ashram', 'Ram & Laxman Jhula', 'Ashram meditation'],
  },

  // ─── JODHPUR ────────────────────────────────────────────
  {
    city: 'Jodhpur', activityName: 'Mehrangarh Fort', activityType: 'Heritage',
    duration: '3 Hours', season: 'All Year',
    description: `<p><strong>Mehrangarh Fort</strong> looms 120 metres above the city of Jodhpur on a rocky outcrop — one of the largest and most magnificent forts in India, built in 1459 by Rao Jodha. The sheer size and the elaborate ornamentation of its palaces is staggering: the Moti Mahal (Pearl Palace), Phool Mahal (Flower Palace), Sheesh Mahal (Mirror Palace), Sileh Khana (armoury with 6,000 weapons), and the museum with royal palanquins, elephant howdahs, and miniature paintings. The fort's seven gates each commemorate a different victory, and some still bear cannonball marks. The view from the ramparts of the blue-painted city of Jodhpur below is legendary.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?w=800',
    highlights: ['120m above city', 'One of India\'s largest forts', 'Phool Mahal', 'Blue City panorama', 'Royal museum collections'],
  },
  {
    city: 'Jodhpur', activityName: 'Blue City Heritage Walk & Sunset View', activityType: 'City Tour',
    duration: '2.5 Hours', season: 'All Year',
    description: `<p><strong>Jodhpur's Blue City</strong> is a mesmerising sea of indigo-blue painted houses spreading beneath the towering Mehrangarh Fort — a sight that has to be seen to be believed, best viewed at sunrise or sunset when the light turns the fort golden and the blue city below glows. The blue colour (traditionally associated with Brahmin caste homes) has now spread across all communities, and is said to reflect heat and deter insects. Walk through the winding narrow lanes of the <strong>Clock Tower area (Sadar Bazaar)</strong> to experience authentic Rajasthani street life: spice vendors, Rajasthani mirchi bada shops, snack stalls, and colourful textile shops. End at Toorji Ka Jhalra stepwell (1740).</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?w=800',
    highlights: ['Blue painted city', 'Sadar Bazaar', 'Toorji stepwell', 'Sunset photography', 'Rajasthani street food'],
  },

  // ─── UDAIPUR ────────────────────────────────────────────
  {
    city: 'Udaipur', activityName: 'City Palace & Crystal Gallery', activityType: 'Heritage',
    duration: '3 Hours', season: 'All Year',
    description: `<p><strong>Udaipur City Palace</strong> is a massive complex of palaces built over nearly 400 years by the Mewar dynasty, perched on a ridge overlooking Lake Pichola. The palace museum contains armour, miniature paintings, crystal furniture (the world's largest collection of decorated crystal commissioned from Birmingham in 1877), royal costumes, and dioramas recreating Mewar history. The balconies and terraces offer stunning views of Lake Pichola, the Lake Palace Hotel (floating on an island), Jag Mandir island, and the Aravalli Hills. The palace is still partly occupied by the royal family. The Crystal Gallery alone is worth the visit — royal furniture, decanter sets, and beds all made of solid crystal.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?w=800',
    highlights: ['Crystal Gallery', 'Lake Pichola views', 'Mewar royal history', 'Lake Palace view', 'Miniature painting collection'],
  },
  {
    city: 'Udaipur', activityName: 'Lake Pichola Sunset Boat Ride', activityType: 'Cruise',
    duration: '1.5 Hours', season: 'All Year',
    description: `<p>A sunset boat ride on <strong>Lake Pichola</strong> is one of Rajasthan's most romantic experiences. Glide across the 4 sq km man-made lake (built in 1362 CE) surrounded by palaces, temples, and ghats reflecting in the water. Stop at <strong>Jag Mandir Island</strong> with its exquisite pleasure palace (where Mughal prince Shah Jahan took refuge in 1623) and beautiful gardens. The Lake Palace Hotel (now Taj Lake Palace) appears to float on water in a vision of white marble. As the sun sets behind the Aravalli Hills, the sky turns orange-pink and the palaces are bathed in golden light — one of the most photographed scenes in India. This is the "City of Lakes" at its most magical.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1596876977985-37fc26f48671?w=800',
    highlights: ['Lake Palace view', 'Jag Mandir Island', 'Sunset golden hour', 'Man-made lake (1362 CE)', 'City of Lakes'],
  },

  // ─── JAISALMER ─────────────────────────────────────────
  {
    city: 'Jaisalmer', activityName: 'Jaisalmer Fort (Sonar Quila)', activityType: 'Heritage',
    duration: '3 Hours', season: 'All Year',
    description: `<p>The <strong>Golden Fort of Jaisalmer</strong> (Sonar Quila) is one of the largest fully preserved and inhabited forts in the world — a UNESCO World Heritage Site rising from the Thar Desert like a golden mirage. Built in 1156 CE by Rawal Jaisal on Trikuta Hill, the fort is made of yellow sandstone that glows golden at sunset. Remarkably, about 3,000 people still live inside the fort, maintaining its medieval character. Within the fort walls: Raj Mahal palace, Jain temples (12th century, with exquisite marble carvings), Laxminath Temple, and the narrow galis filled with shops and homes. The havelis (mansions) are masterpieces of carved sandstone latticework.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?w=800',
    highlights: ['UNESCO Heritage', 'Living fort (3000 residents)', 'Jain temples', 'Golden sandstone', 'Desert mirage appearance'],
  },
  {
    city: 'Jaisalmer', activityName: 'Sam Sand Dunes Camel Safari & Desert Camp', activityType: 'Adventure',
    duration: 'Full Day', season: 'All Year',
    description: `<p>The <strong>Sam Sand Dunes</strong>, 42 km from Jaisalmer, are the most accessible section of the Great Thar Desert — where massive golden sand dunes ripple to the horizon in every direction. A classic <strong>camel safari</strong> through the dunes at sunrise or sunset offers the quintessential Rajasthani desert experience. Watch the sun set over the dunes — the shifting shadows on the rippled sand are extraordinarily beautiful. Spend the night in a luxury desert camp under a blazing sky of stars (no light pollution for miles), with Rajasthani folk music, fire performances, local cuisine, and morning sunrise. The silence and scale of the desert is profoundly humbling.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?w=800',
    highlights: ['Thar Desert', 'Sunset camel safari', 'Desert camping', 'Stargazing', 'Rajasthani folk music'],
  },

  // ─── PORT BLAIR / ANDAMAN ───────────────────────────────
  {
    city: 'Port Blair', activityName: 'Cellular Jail National Memorial', activityType: 'Heritage',
    duration: '2.5 Hours', season: 'All Year',
    description: `<p>The <strong>Cellular Jail</strong> (Kaala Paani) in Port Blair is India's most historically significant colonial prison — a haunting reminder of the brutality of British colonial rule. Built between 1896–1906, this seven-wing, 696-cell panopticon prison was used to exile Indian freedom fighters to the Andaman Islands. Thousands of revolutionaries including Veer Savarkar were incarcerated here in solitary confinement under appalling conditions. Walk through the original cells, solitary confinement wings, gallows, and the jail hospital. The evening <strong>Sound and Light Show</strong> dramatically narrates the stories of the freedom fighters who suffered and died here — a deeply moving patriotic experience.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1614543949555-c9de556e71a1?w=800',
    highlights: ['Colonial prison', 'Veer Savarkar', 'Sound & Light show', 'Indian freedom struggle', 'Historical monument'],
  },
  {
    city: 'Port Blair', activityName: 'Havelock Island Beach & Snorkelling', activityType: 'Adventure',
    duration: 'Full Day', season: 'All Year',
    description: `<p><strong>Havelock Island</strong> (now Swaraj Dweep) is consistently ranked among Asia's best islands, home to <strong>Radhanagar Beach</strong> — rated "Best Beach in Asia" by Time Magazine. The island offers pristine white sand beaches, crystalline emerald waters, and some of India's finest snorkelling and scuba diving in coral reefs teeming with sea turtles, clownfish, eagle rays, and reef sharks. <strong>Elephant Beach</strong> has the best snorkelling (waist-deep coral gardens). Take a glass-bottom boat tour, try sea walking (walking on the seabed in a helmet), or go on a night snorkelling adventure. The journey from Port Blair is a 1.5-hour ferry ride through the spectacular Andaman Sea.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800',
    highlights: ['Best Beach in Asia (Time)', 'Coral reef snorkelling', 'Sea turtles & reef sharks', 'Sea walking', 'Glass-bottom boat'],
  },

  // ─── MYSORE ────────────────────────────────────────────
  {
    city: 'Mysore', activityName: 'Mysore Palace (Illuminated on Sunday)', activityType: 'Heritage',
    duration: '2.5 Hours', season: 'All Year',
    description: `<p>The <strong>Mysore Palace</strong> (Amba Vilas Palace) is India's most visited monument after the Taj Mahal — a breathtaking royal palace that is the residence of the Wadiyar dynasty of Mysore. The current palace (rebuilt 1912) is a magnificent blend of Hindu, Islamic, Gothic, and Rajput architectural styles designed by Henry Irwin. The interior dazzles with carved teak doors, stained glass ceilings, jewel-encrusted throne (used for Dasara), golden howdah (elephant seat), and murals depicting the 1910 Dasara procession. Every Sunday evening and on festivals, the entire palace is illuminated with 96,000 light bulbs — a spectacle of breathtaking beauty visible from kilometres away.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=800',
    highlights: ['India\'s 2nd most visited monument', '96,000 lights on Sunday', 'Jewelled royal throne', 'Dasara procession murals', 'Blend of 4 architectural styles'],
  },

  // ─── HAMPI ──────────────────────────────────────────────
  {
    city: 'Hampi', activityName: 'Hampi UNESCO Heritage Ruins', activityType: 'Heritage',
    duration: 'Full Day', season: 'All Year',
    description: `<p><strong>Hampi</strong> is a UNESCO World Heritage Site — the surreal ruins of Vijayanagara Empire's royal capital (14th-16th century), now spread across 4,100 hectares of giant boulder-strewn landscape on the banks of the Tungabhadra River. At its peak, Vijayanagara was one of the world's largest cities with 500,000 inhabitants. Explore the incredible <strong>Virupaksha Temple</strong> (still active, 7th century), the <strong>Vittala Temple</strong> with its famous Stone Chariot and Musical Pillars (which produce different musical notes when struck), the Royal Enclosure with Lotus Mahal, Queen's Bath, elephant stables, and the market street. The landscape of temples among giant boulders at sunset is other-worldly.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1605106702842-01a887a31122?w=800',
    highlights: ['UNESCO Heritage', 'Stone Chariot', 'Musical Pillars', 'Vijayanagara Empire ruins', 'Boulder landscape'],
  },

  // ─── OOTY ───────────────────────────────────────────────
  {
    city: 'Ooty', activityName: 'Nilgiri Mountain Railway Toy Train', activityType: 'City Tour',
    duration: '4 Hours', season: 'All Year',
    description: `<p>The <strong>Nilgiri Mountain Railway</strong> (UNESCO World Heritage Site) is India's only rack-and-pinion railway — a unique engineering achievement dating to 1908 that uses a central rack rail and matching cog wheel on the locomotive to haul trains up gradients of 8.33% (1 in 12), impossible for conventional trains. The journey from Mettupalayam to Ooty climbs from 326m to 2,203m — a 46 km journey taking 5 hours through 208 curves, 16 tunnels, and 250 bridges, passing through Nilgiri tea gardens, eucalyptus forests, and misty hillsides. Steam locomotives still operate on this line (a rare survival). Declared India's "Mountain Railway" UNESCO heritage site.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1567157577867-05ccb1388e66?w=800',
    highlights: ['UNESCO Heritage Railway', 'Steam locomotive', 'Rack & pinion system', 'Tea garden scenery', '1908 engineering marvel'],
  },

  // ─── COORG ──────────────────────────────────────────────
  {
    city: 'Coorg', activityName: 'Abbey Falls & Coffee Estate Walk', activityType: 'Adventure',
    duration: '4 Hours', season: 'All Year',
    description: `<p><strong>Coorg</strong> (Kodagu) is Karnataka's most scenic hill district — India's "Scotland of the East" known for mist-shrouded mountains, lush coffee and spice estates, and the warrior Kodava culture. <strong>Abbey Falls</strong>, a beautiful 70-foot waterfall set amid coffee and spice plantations with a suspension bridge above it, is a short trek through the jungle. Follow the falls with a <strong>coffee estate walk</strong> through Coorg's aromatic coffee, cardamom, and pepper plantations — understanding how India's finest Arabica coffee is grown and processed. Breathe in the pure mountain air scented with coffee blossoms. End at a Kodava homestay for traditional pork curry and rice wine (kachambuli).</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1601893027878-2af8d20c35db?w=800',
    highlights: ['Scotland of the East', 'Abbey Falls', 'Coffee estate experience', 'Organic spice farms', 'Kodava culture & cuisine'],
  },

  // ─── RANTHAMBORE ────────────────────────────────────────
  {
    city: 'Ranthambore', activityName: 'Tiger Safari (Zone 1-10)', activityType: 'Adventure',
    duration: '3.5 Hours', season: 'All Year',
    description: `<p><strong>Ranthambore National Park</strong> is India's most famous tiger reserve and the best place in the world to see wild Bengal tigers — the chance of a sighting is higher here than anywhere else. The park has 80+ tigers (the largest density in India) and tigers here are unusually bold, often coming close to jeeps in the open. Explore 10 different zones on a 6-seater gyspy or 20-seater canter; zones 1-5 near the lake are the best for sightings. The landscape of the park — ancient ruins of the 10th century <strong>Ranthambore Fort</strong>, lakes, rocky ridges, and jungle — is spectacular. Besides tigers, spot leopards, sloth bears, crocodiles, sambar, nilgai, and 272 bird species.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1557096997-06a78e5f86c1?w=800',
    highlights: ['80+ Bengal tigers', 'Highest tiger density in India', 'Ranthambore Fort ruins', 'Leopard & sloth bear', 'Best tiger sighting chance'],
  },

  // ─── PUSHKAR ────────────────────────────────────────────
  {
    city: 'Pushkar', activityName: 'Pushkar Lake & Brahma Temple', activityType: 'City Tour',
    duration: '2.5 Hours', season: 'All Year',
    description: `<p><strong>Pushkar</strong> is one of India's five sacred dhams (pilgrimage sites) — a holy town built around the sacred <strong>Pushkar Lake</strong> with 52 ghats (bathing steps) where Hindus take ritual dips for purification. It's one of the few places in the world with a temple dedicated to Lord Brahma (the Creator) — the Brahma Temple (14th century) with its distinctive red spire, built at the spot where the lotus flower dropped from Brahma's hand. Receive a "Pushkar Passport" (sacred thread on your wrist) from a temple priest. The town is a wonderful hippie-traveller hub with rooftop cafes overlooking the lake, and the famous <strong>Pushkar Camel Fair</strong> (November) is Asia's largest camel fair with 50,000+ camels.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1480440927571-60406f94e780?w=800',
    highlights: ['World\'s only Brahma Temple', 'Sacred Pushkar Lake', '52 ritual ghats', 'Pushkar Camel Fair', 'Pilgrim town atmosphere'],
  },

  // ─── AJMER ──────────────────────────────────────────────
  {
    city: 'Ajmer', activityName: 'Ajmer Sharif Dargah (Sufi Shrine)', activityType: 'City Tour',
    duration: '2 Hours', season: 'All Year',
    description: `<p>The <strong>Dargah of Hazrat Khwaja Moinuddin Hasan Chishti</strong> (Ajmer Sharif) is the holiest Muslim pilgrimage site in India and one of the most sacred Sufi shrines in South Asia. The 13th-century dargah (shrine) of the revered Sufi saint attracts people of all faiths — 500,000+ visitors annually, including emperors, politicians, film stars, and simple devotees. The shrine is renowned for its spirit of communal harmony — Hindus, Muslims, Christians, Sikhs come seeking blessings. The Thursday evening Qawwali (Sufi devotional music) is especially atmospheric. The enormous cauldrons (degs) that cook communal food are legendary — the large deg feeds 5,000 people at once.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=800',
    highlights: ['Holiest Muslim site in India', 'All faiths welcome', 'Thursday Qawwali music', 'Sufi tradition', '500,000+ annual visitors'],
  },

  // ─── PUNE ───────────────────────────────────────────────
  {
    city: 'Pune', activityName: 'Shaniwar Wada Fort & Kasba Ganesh', activityType: 'Heritage',
    duration: '2.5 Hours', season: 'All Year',
    description: `<p><strong>Shaniwar Wada</strong> is the 18th-century fortified palace that was once the seat of the Peshwas (prime ministers) of the Maratha Empire, whose rule extended from the Himalayas to the Kaveri River at its peak. Built in 1732, the palace complex covers 6.25 acres and has 5 massive gates, each named after a different direction. The architecture shows a blend of Maratha and Mughal styles. The palace was destroyed by a mysterious fire in 1828, leaving only the walls and towers standing — giving it an atmospheric, haunting quality. An evening Sound & Light show narrates the Peshwa era. Nearby, visit <strong>Kasba Ganesh</strong> — Pune's Gramadevata (city's patron deity) temple.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1567157577867-05ccb1388e66?w=800',
    highlights: ['Maratha Empire seat', 'Sound & Light show', 'Five ancient gates', 'Mystery fire (1828)', 'Peshwa dynasty history'],
  },

  // ─── AURANGABAD ─────────────────────────────────────────
  {
    city: 'Aurangabad', activityName: 'Ajanta Caves', activityType: 'Heritage',
    duration: '4 Hours', season: 'All Year',
    description: `<p>The <strong>Ajanta Caves</strong> (UNESCO World Heritage Site) are 30 rock-cut Buddhist cave monuments dating from the 2nd century BCE to 480 CE — containing some of the greatest surviving ancient paintings and sculptures in the world. Carved from a horseshoe-shaped cliff above the Waghora River, the caves house extraordinary murals depicting the Jataka tales (stories of Buddha's previous lives), court scenes, celestial maidens (Apsaras), animals, and flowers — all executed with extraordinary naturalism and psychological depth after 1,500+ years. The paintings use mineral pigments that have largely survived. Cave 17 has the finest paintings including the "Flying Apsara" — considered the pinnacle of ancient Indian art.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1533130061792-64b345e4a833?w=800',
    highlights: ['UNESCO Heritage', '2nd century BCE caves', 'Ancient Buddhist paintings', 'Jataka tale murals', 'UNESCO painting preservation'],
  },
  {
    city: 'Aurangabad', activityName: 'Ellora Caves (Buddhist, Hindu & Jain)', activityType: 'Heritage',
    duration: '4 Hours', season: 'All Year',
    description: `<p><strong>Ellora Caves</strong> (UNESCO World Heritage Site) are 34 monasteries and temples carved into a 2 km stretch of the Charanandri Hills, representing three faiths — Buddhism (600-800 CE), Hinduism (600-900 CE), and Jainism (800-1000 CE) — peacefully coexisting. The masterpiece is the <strong>Kailash Temple (Cave 16)</strong> — the world's largest monolithic rock-cut structure, carved top-to-bottom from a single boulder, depicting Mount Kailash (Shiva's abode). An estimated 400,000 tons of rock were removed to create it. The sheer scale defies imagination. Buddhist caves (1-12) feature multi-storey monasteries; the Jain caves (30-34) have exceptionally detailed carvings.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1533130061792-64b345e4a833?w=800',
    highlights: ['UNESCO Heritage', 'Kailash Temple (world\'s largest monolith)', '3 faiths in one site', '400,000 tons of rock carved', '7th-12th century CE'],
  },

  // ─── KHAJURAHO ──────────────────────────────────────────
  {
    city: 'Khajuraho', activityName: 'Khajuraho Temples & Erotic Sculptures', activityType: 'Heritage',
    duration: '3 Hours', season: 'All Year',
    description: `<p>The <strong>Khajuraho Group of Monuments</strong> (UNESCO World Heritage Site) are a group of Hindu and Jain temples built by the Chandela dynasty between 950-1050 CE, famous for their elaborate erotic sculptures covering about 10% of the temple exterior walls. But these temples are far more than their famous erotic content — they are masterpieces of Nagara (Northern Indian) temple architecture with soaring shikhara (spires), intricate decorations of gods, apsaras, celestial beings, and everyday life scenes covering every inch of the exterior. The Kandariya Mahadeva Temple is the largest and most perfectly proportioned. The light-and-sound show brings these temples to life after dark with the spectacular backdrop of floodlit spires.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=800',
    highlights: ['UNESCO Heritage', 'Medieval Chandela temples', 'Kandariya Mahadeva Temple', 'Nagara architecture', 'Sound & Light show'],
  },
];

// ============================================================
// INDIA STANDARD TRANSFERS CATALOG — Arrival & Departure
// ============================================================
export const INDIA_TRANSFERS_CATALOG: SeedTransfer[] = [
  // ─── DELHI ───────────────────────────────────────────────
  {
    city: 'Delhi', transferName: 'Delhi Airport Arrival - Sedan (1-3 Pax)',
    transferType: 'PVT', vehicleType: 'Sedan', maxPassengers: 3, luggageCapacity: 2,
    meetingPoint: 'IGI Airport T3 Arrival Hall - Name Board Pick-up',
    description: `<p>Comfortable private arrival transfer from <strong>Indira Gandhi International Airport (DEL)</strong> Terminal 1/2/3 to your hotel anywhere in Delhi. Our driver will be waiting at the Arrival Hall with a name board. Air-conditioned sedan, bottled water provided, flight tracking (no extra charge for delays). Covers entire Delhi NCR including Gurgaon, Noida, Faridabad.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=800',
  },
  {
    city: 'Delhi', transferName: 'Delhi Airport Arrival - SUV/Innova (4-6 Pax)',
    transferType: 'PVT', vehicleType: 'Innova', maxPassengers: 6, luggageCapacity: 4,
    meetingPoint: 'IGI Airport T3 Arrival Hall - Name Board Pick-up',
    description: `<p>Spacious private arrival transfer from <strong>Delhi IGI Airport</strong> in a Toyota Innova Crysta or equivalent SUV for groups up to 6 passengers with ample luggage space. Driver waiting at Arrival Hall with name board. Air-conditioned, bottled water, flight tracking. Ideal for families or groups arriving together. Covers all Delhi NCR destinations.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800',
  },
  {
    city: 'Delhi', transferName: 'Delhi Airport Departure - Sedan (1-3 Pax)',
    transferType: 'PVT', vehicleType: 'Sedan', maxPassengers: 3, luggageCapacity: 2,
    meetingPoint: 'Hotel Lobby - as per confirmed time',
    description: `<p>Reliable private departure transfer from your Delhi hotel to <strong>Indira Gandhi International Airport (DEL)</strong>. Driver arrives 5 minutes early at hotel lobby. Air-conditioned sedan, bottled water, and sufficient time to terminal recommended. Please confirm terminal (T1-SpiceJet/IndiGo T2; T3-International & remaining domestic). Covers all Delhi NCR pickup locations.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=800',
  },
  {
    city: 'Delhi', transferName: 'Delhi Airport Departure - Tempo Traveller (7-12 Pax)',
    transferType: 'PVT', vehicleType: 'Tempo Traveller', maxPassengers: 12, luggageCapacity: 8,
    meetingPoint: 'Hotel Lobby - as per confirmed time',
    description: `<p>Group departure transfer in a <strong>Tempo Traveller (12-seater)</strong> from your hotel to Delhi Airport. Ideal for large groups, corporate travel, or families travelling together. Air-conditioned, comfortable push-back seats, ample luggage space underneath. Crew cut-off time guidance provided. Covers all Delhi NCR pickup locations including Gurgaon, Noida.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=800',
  },

  // ─── MUMBAI ───────────────────────────────────────────────
  {
    city: 'Mumbai', transferName: 'Mumbai Airport Arrival - Sedan (1-3 Pax)',
    transferType: 'PVT', vehicleType: 'Sedan', maxPassengers: 3, luggageCapacity: 2,
    meetingPoint: 'CSIA T1/T2 Arrival Hall - Name Board Pick-up',
    description: `<p>Private arrival transfer from <strong>Chhatrapati Shivaji Maharaj International Airport (BOM)</strong> Terminal 1 (domestic) or Terminal 2 (international + select domestic) to your Mumbai hotel. Driver with name board at exit gates. Air-conditioned, toll included, flight tracking. Note: Mumbai traffic can be significant; expect 45-90 min journey depending on destination.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1595658658481-d53d3f999875?w=800',
  },
  {
    city: 'Mumbai', transferName: 'Mumbai Airport Arrival - SUV/Innova (4-6 Pax)',
    transferType: 'PVT', vehicleType: 'Innova', maxPassengers: 6, luggageCapacity: 4,
    meetingPoint: 'CSIA T2 Arrival Hall Gate 2 - Name Board Pick-up',
    description: `<p>Spacious group arrival transfer from <strong>Mumbai Airport</strong> in a Toyota Innova Crysta. Comfortable for families travelling with children and luggage. Driver with name board. Air-conditioned, tolls and parking included. Covers all Mumbai zones: Juhu, Colaba, BKC, Powai, Andheri, Bandra, Worli, Nariman Point.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1567157577867-05ccb1388e66?w=800',
  },
  {
    city: 'Mumbai', transferName: 'Mumbai Airport Departure - Sedan (1-3 Pax)',
    transferType: 'PVT', vehicleType: 'Sedan', maxPassengers: 3, luggageCapacity: 2,
    meetingPoint: 'Hotel Lobby - as per confirmed time',
    description: `<p>Timely and reliable departure transfer from your Mumbai hotel to <strong>CSIA Airport</strong>. Driver at hotel 5 min before scheduled time. Tolls and parking included. Mumbai traffic can be unpredictable — we recommend departing at least 3 hours before international flights. Driver will advise best route. Air-conditioned, bottled water.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1595658658481-d53d3f999875?w=800',
  },

  // ─── GOA ─────────────────────────────────────────────────
  {
    city: 'Goa', transferName: 'Goa Airport Arrival - Sedan (1-3 Pax)',
    transferType: 'PVT', vehicleType: 'Sedan', maxPassengers: 3, luggageCapacity: 2,
    meetingPoint: 'GOA Dabolim Airport Arrival - Name Board',
    description: `<p>Private arrival transfer from <strong>Goa International Airport (GOI)</strong> or Mopa North Goa Airport to your beach hotel in North Goa (Calangute, Baga, Anjuna, Vagator, Morjim) or South Goa (Colva, Palolem, Cavelossim, Benaulim). Driver with name board at arrival gate. Air-conditioned sedan. Beach resort access roads navigated expertly.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=800',
  },
  {
    city: 'Goa', transferName: 'Goa Airport Departure - SUV/Innova (4-6 Pax)',
    transferType: 'PVT', vehicleType: 'Innova', maxPassengers: 6, luggageCapacity: 4,
    meetingPoint: 'Hotel/Resort Lobby - as per confirmed time',
    description: `<p>Group departure transfer from your Goa beach resort to <strong>Dabolim Airport (GOI)</strong> or North Goa Mopa Airport. Comfortable Innova Crysta with ample boot space for beach bags and surfboards (folded). Air-conditioned, driver arrives early. Covers all Goa beach areas including Calangute, Baga, Anjuna, Vagator, Candolim, Palolem, Benaulim.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=800',
  },

  // ─── JAIPUR ─────────────────────────────────────────────
  {
    city: 'Jaipur', transferName: 'Jaipur Airport Arrival - Sedan (1-3 Pax)',
    transferType: 'PVT', vehicleType: 'Sedan', maxPassengers: 3, luggageCapacity: 2,
    meetingPoint: 'JAI Airport Arrival Hall - Name Board Pick-up',
    description: `<p>Private arrival transfer from <strong>Jaipur International Airport (JAI)</strong> to your hotel in the Pink City. Driver with name board waiting at the Arrival Hall. Air-conditioned, bottled water, flight tracking for delays. Covers all Jaipur hotels including Civil Lines, MI Road, C-Scheme, Malviya Nagar, Tonk Road, and heritage havelis.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?w=800',
  },
  {
    city: 'Jaipur', transferName: 'Jaipur Railway Station Arrival - Sedan',
    transferType: 'PVT', vehicleType: 'Sedan', maxPassengers: 3, luggageCapacity: 2,
    meetingPoint: 'Jaipur Junction Main Gate Exit',
    description: `<p>Private transfer from <strong>Jaipur Junction Railway Station</strong> to your hotel. Driver with name board at the Main Gate exit. Air-conditioned, punctual. Popular for Delhi-Jaipur Shatabdi Express / Gatiman Express passengers. Covers all Jaipur hotel zones. Please share train PNR for tracking arrival time.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?w=800',
  },

  // ─── AGRA ─────────────────────────────────────────────────
  {
    city: 'Agra', transferName: 'Agra to Taj Mahal & City Sightseeing - Full Day Car',
    transferType: 'PVT', vehicleType: 'Sedan', maxPassengers: 3, luggageCapacity: 2,
    meetingPoint: 'Hotel Lobby - 07:00 AM',
    description: `<p>Full-day private car hire for <strong>Agra city sightseeing</strong> starting with Taj Mahal at sunrise, followed by Agra Fort, Mehtab Bagh (sunset Taj view), Itimad-ud-Daulah (Baby Taj), and Itmad-ud-Daulah Mosque. Air-conditioned, driver familiar with all Taj Mahal entry restrictions (vehicles cannot approach within 500m, access by electric vehicle/walking). Marble shopping at trusted stores. Pick-up from your hotel/railway station/bus stand.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1548013146-72479768bada?w=800',
  },

  // ─── VARANASI ─────────────────────────────────────────────
  {
    city: 'Varanasi', transferName: 'Varanasi Airport Arrival - Sedan',
    transferType: 'PVT', vehicleType: 'Sedan', maxPassengers: 3, luggageCapacity: 2,
    meetingPoint: 'VNS Lal Bahadur Shastri Airport - Arrival Hall',
    description: `<p>Private arrival transfer from <strong>Varanasi Airport (VNS)</strong> to your hotel/guesthouse in the ghats area. Driver with name board at arrival gate. Note: The ghats area has restricted vehicle access; driver will guide to the closest point and help with luggage to your property. Air-conditioned, flight tracking, local expertise navigating narrow old-city lanes.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1561361058-c24cecae35ca?w=800',
  },

  // ─── AMRITSAR ─────────────────────────────────────────────
  {
    city: 'Amritsar', transferName: 'Amritsar Airport Arrival - Golden Temple Transfer',
    transferType: 'PVT', vehicleType: 'Sedan', maxPassengers: 3, luggageCapacity: 2,
    meetingPoint: 'ATQ Sri Guru Ram Dass Jee Airport - Arrival Gate',
    description: `<p>Private arrival transfer from <strong>Amritsar Airport (ATQ)</strong> to your hotel near Golden Temple. Driver waiting at Arrival Gate with name board. Air-conditioned. Popular add-on: include a stop at the Golden Temple on the way (if daytime arrival). Can also include Wagah Border evening ceremony pick-up/drop. Local Punjabi hospitality guaranteed!</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1545126516-a13569c27c16?w=800',
  },

  // ─── KOCHI ────────────────────────────────────────────────
  {
    city: 'Kochi', transferName: 'Kochi Airport Arrival - Sedan (1-3 Pax)',
    transferType: 'PVT', vehicleType: 'Sedan', maxPassengers: 3, luggageCapacity: 2,
    meetingPoint: 'COK Cochin International Airport - Arrival Hall Exit',
    description: `<p>Private arrival transfer from <strong>Cochin International Airport (COK)</strong> to your hotel in Fort Kochi, Marine Drive, Ernakulam, or Cherai Beach. Driver with name board at Arrival Exit. Air-conditioned, bottled water, Kerala hospitality. Covers all Kochi hotel zones. Toll charges included. If proceeding to Munnar or Alleppey, upgrade to half-day/full-day car hire option.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800',
  },
  {
    city: 'Kochi', transferName: 'Kochi to Munnar Private Transfer (Innova)',
    transferType: 'PVT', vehicleType: 'Innova', maxPassengers: 6, luggageCapacity: 4,
    meetingPoint: 'Hotel Lobby / Airport',
    description: `<p>Point-to-point private transfer from <strong>Kochi to Munnar</strong> (140 km, 4-5 hours via NH85). Experience the dramatic drive up the Ghats through rubber and tea plantations, waterfalls, and mountain scenery. Comfortable Innova Crysta or equivalent with experienced hill driver. En-route photo stops at Cheeyappara and Valara Waterfalls, Karadippara viewpoint. Mattupetty/Eravikulam diversions available.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=800',
  },

  // ─── LEH ──────────────────────────────────────────────────
  {
    city: 'Leh', transferName: 'Leh Airport Arrival - Innova (1-6 Pax)',
    transferType: 'PVT', vehicleType: 'Innova', maxPassengers: 6, luggageCapacity: 4,
    meetingPoint: 'LEH Kushok Bakula Rimpochee Airport - Arrival Exit',
    description: `<p>Private arrival transfer from <strong>Leh Airport (IXL)</strong> to your hotel. IMPORTANT: Leh is at 3,524 metres altitude — complete rest on Day 1 is medically recommended to acclimatise. Driver will brief you on altitude precautions. Innova is used as it handles Ladakh's altitude and rough terrain better. Driver will take you directly to hotel; no sightseeing on Day 1 is strongly advised. Oxygen cylinder available on request.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1573856546108-c5a7b6960edd?w=800',
  },

  // ─── MANALI ────────────────────────────────────────────
  {
    city: 'Manali', transferName: 'Volvo Bus from Delhi to Manali (Overnight)',
    transferType: 'SIC', vehicleType: 'Volvo Bus', maxPassengers: 40, luggageCapacity: 20,
    meetingPoint: 'Delhi ISBT Kashmere Gate Bus Stand - Gate 3',
    description: `<p>Shared overnight <strong>Volvo AC bus from Delhi to Manali</strong> — the most popular and economical way to travel this route (570 km, 12-14 hours). Depart from ISBT Kashmere Gate at 5:00-7:00 PM, arrive Manali early morning. Semi-sleeper or sleeper seats available. Stops at Murthal Dhaba for dinner (self-pay) and roadside facilities. En route through Chandigarh, Bilaspur, Sundernagar, Mandi, and the spectacular Kullu Valley. Window seat views of Beas River gorge are stunning at sunrise. Note: No refund for cancellations within 24 hours.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=800',
  },
  {
    city: 'Manali', transferName: 'Manali Local Sightseeing - Full Day Innova',
    transferType: 'PVT', vehicleType: 'Innova', maxPassengers: 6, luggageCapacity: 3,
    meetingPoint: 'Hotel Lobby - 08:00 AM',
    description: `<p>Full-day private Innova hire for <strong>Manali local sightseeing</strong>: Hidimba Devi Temple, Vashisht Village & Hot Springs, Club House, Van Vihar National Park, Manu Temple, Tibetan Monastery, and Old Manali. Option to include Solang Valley (+45 min). Driver familiar with all Manali sights and adventure booking counters. Air-conditioned, hill-experienced driver. Rohtang Pass requires a separate permit (arranging assistance available).</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800',
  },

  // ─── SHIMLA ───────────────────────────────────────────────
  {
    city: 'Shimla', transferName: 'Delhi to Shimla Private Car (Sedan/Innova)',
    transferType: 'PVT', vehicleType: 'Innova', maxPassengers: 6, luggageCapacity: 4,
    meetingPoint: 'Delhi Hotel / Airport as per schedule',
    description: `<p>Private point-to-point transfer from <strong>Delhi to Shimla</strong> (360 km, 7-8 hours) via the scenic NH5 through Chandigarh, Kalka, and the beautiful Shivalik hills. Option to stop at Pinjore Gardens (Chandigarh), Barog for breakfast, and Kufri en route. Experienced Shimla-experienced driver navigating the steep mountain roads. Evening arrival at Shimla hotels. Reverse route (Shimla to Delhi) also available.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1566552881560-0be862a7c445?w=800',
  },

  // ─── SRINAGAR ─────────────────────────────────────────────
  {
    city: 'Srinagar', transferName: 'Srinagar Airport Arrival to Houseboat/Hotel',
    transferType: 'PVT', vehicleType: 'Sedan', maxPassengers: 3, luggageCapacity: 2,
    meetingPoint: 'SXR Sheikh ul-Alam Airport - Arrival Hall',
    description: `<p>Private arrival transfer from <strong>Srinagar Airport (SXR)</strong> to your houseboat on Dal Lake, Nagin Lake, or hotel in the city. Our Kashmiri driver with name board. For Dal Lake houseboats: drop to the main ghat, boat transfer to houseboat by shikara. Air-conditioned, safe and reliable drivers with security clearance. Real-time communication provided for safety in Kashmir.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=800',
  },

  // ─── UDAIPUR ──────────────────────────────────────────────
  {
    city: 'Udaipur', transferName: 'Udaipur Airport Arrival - Sedan',
    transferType: 'PVT', vehicleType: 'Sedan', maxPassengers: 3, luggageCapacity: 2,
    meetingPoint: 'UDR Maharana Pratap Airport - Arrival Gate',
    description: `<p>Private arrival transfer from <strong>Udaipur Airport (UDR)</strong> to your heritage hotel or lake-view property. Driver with name board at arrival gate. Air-conditioned. Covers City Palace area, Fateh Sagar, Pichola Lake hotels, resorts on outskirts. The City of Lakes is 22 km from the airport. Most hotels are around the scenic lakes — driver knows all access routes.</p>`,
    imageUrl: 'https://images.unsplash.com/photo-1596876977985-37fc26f48671?w=800',
  },
];

// Helper: get unique cities from sightseeing catalog
export const INDIA_SIGHTSEEING_CITIES = [...new Set(INDIA_SIGHTSEEING_CATALOG.map(s => s.city))];
export const INDIA_TRANSFER_CITIES = [...new Set(INDIA_TRANSFERS_CATALOG.map(t => t.city))];
