const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Event = require('../models/Event');

// [title, category, location, city, daysFromNow, hour, capacity, interested, description]
const DATA = [
  ['Carthage Nights Festival', 'Music', 'Roman Amphitheatre of Carthage', 'Tunis', 12, 21, 1200, 12400, 'A magical summer-style night under the stars with top Tunisian and Arab artists.'],
  ['Hammamet Summer Beats', 'Music', 'Yasmine Hammamet Open Stage', 'Hammamet', 25, 21, 800, 8200, 'Electro and pop live sets by the sea. Dance until sunrise.'],
  ['Sfax Live Concert', 'Music', 'Municipal Theatre of Sfax', 'Sfax', 9, 20, 600, 5300, 'The best of Tunisian malouf and modern fusion, live in Sfax.'],
  ['Jazz Under the Stars', 'Music', 'Tabarka Genoese Fort', 'Tabarka', 40, 21, 400, 4100, 'An intimate jazz evening by the sea in a historic fort.'],
  ['Sahara Oasis Festival', 'Music', 'Douz Dunes Arena', 'Douz', 60, 19, 500, 6800, 'Desert rhythms, camel parade and live music at the gates of the Sahara.'],
  ['Tunis Tech Summit', 'Tech', 'Cite de la Culture', 'Tunis', 15, 9, 900, 7600, 'Talks and workshops on cloud, AI and startups from Tunisian and global speakers.'],
  ['DevFest Sfax', 'Tech', 'Sfax Technopole', 'Sfax', 21, 9, 350, 3900, 'A developer community day: web, mobile, cloud and hands-on labs.'],
  ['AI & Cloud Day Sousse', 'Tech', 'Sousse Business Center', 'Sousse', 30, 10, 300, 3200, 'Containers, Kubernetes, AWS and AI demos for students and professionals.'],
  ['Tunisia Gaming Expo', 'Tech', 'Parc des Expositions du Kram', 'Tunis', 45, 10, 1000, 9100, 'Esports tournaments, indie games and VR zones.'],
  ['Tunis City Marathon', 'Sports', 'Lac de Tunis', 'Tunis', 18, 7, 2000, 6100, '5K, 10K and half-marathon around the lake. All levels welcome.'],
  ['Rades Derby Fan Day', 'Sports', 'Stade Olympique de Rades', 'Tunis', 6, 15, 1500, 11300, 'Fan zone, live screens and football legends meet-up.'],
  ['Djerba Beach Volley Cup', 'Sports', 'Houmt Souk Beach', 'Djerba', 50, 11, 300, 2700, 'International beach volleyball teams on the golden sands of Djerba.'],
  ['Monastir Padel Open', 'Sports', 'Monastir Sports Club', 'Monastir', 33, 14, 200, 1800, 'Amateur and pro padel tournament with live coaching clinics.'],
  ['Medina Street Art Night', 'Art', 'Medina of Tunis', 'Tunis', 8, 18, 250, 4800, 'Live graffiti, calligraphy and light installations in the old medina.'],
  ['Sidi Bou Said Gallery Walk', 'Art', 'Sidi Bou Said Galleries', 'Tunis', 14, 17, 150, 3400, 'A guided walk through blue-and-white galleries and artist studios.'],
  ['Djerba Mural Festival', 'Art', 'Erriadh Village', 'Djerba', 70, 10, 300, 3600, 'Artists from around the world painting giant murals in a village-gallery.'],
  ['Carthage Film Days', 'Cinema', 'Cite de la Culture Cinema Hall', 'Tunis', 20, 19, 700, 8800, 'African and Arab cinema premieres, shorts and director meet-ups.'],
  ['Bizerte Open-Air Cinema', 'Cinema', 'Old Port of Bizerte', 'Bizerte', 28, 20, 400, 2500, 'Classic and new films on a giant screen by the harbour.'],
  ['Tunisian Street Food Fest', 'Food', 'La Marsa Corniche', 'Tunis', 11, 12, 600, 5900, 'Brik, lablabi, makroudh and chefs from every region of Tunisia.'],
  ['Sfax Olive & Dates Fair', 'Food', 'Sfax Exhibition Park', 'Sfax', 35, 10, 400, 2100, 'Tastings of olive oil, dates and local products with producers.'],
];

module.exports = async function seedEvents() {
  if (process.env.SEED_EVENTS === 'false') return;
  if ((await Event.countDocuments()) > 0) return;

  let org = await User.findOne({ email: 'organizer@eventhub.tn' });
  if (!org) {
    const pwd = process.env.SEED_ORGANIZER_PASSWORD || crypto.randomBytes(9).toString('base64url') + '1a';
    org = await User.create({
      name: 'EventHub Tunisia', email: 'organizer@eventhub.tn',
      password: await bcrypt.hash(pwd, 10), role: 'organizer', approved: true,
    });
    console.log(`Demo organizer created: organizer@eventhub.tn / ${pwd}`);
  }
  const docs = DATA.map(([title, category, location, city, days, hour, capacity, interested, description]) => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    date.setHours(hour, 0, 0, 0);
    return { title, category, location, city, date, capacity, interested, description, organizer: org._id };
  });
  await Event.insertMany(docs);
  console.log(`Seeded ${docs.length} Tunisian demo events`);
};
