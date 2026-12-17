// Pure quiz rules: no DOM. In each question the FIRST answer is the right one; they are shuffled for play.
const TOPICS = { cats: '🐱 Cats', animals: '🐼 Animals', space: '🚀 Space', science: '🔬 Science', math: '🔢 Numbers and shapes', food: '🍓 Boba and food' };
const QUESTIONS = {
  cats: [
    ['How many toes does a cat usually have altogether?', '18', '16', '20', '22'],
    ['What is a female cat that can have kittens called?', 'A queen', 'A duchess', 'A doe', 'A vixen'],
    ['What is a group of adult cats sometimes called?', 'A clowder', 'A parliament', 'A pod', 'A gaggle'],
    ['Which breed of cat is famous for having almost no fur?', 'Sphynx', 'Persian', 'Maine Coon', 'Siamese'],
    ['Which breed is known for often having no tail?', 'Manx', 'Bengal', 'Ragdoll', 'Birman'],
    ['What is the shiny layer that helps a cat’s eyes see in dim light?', 'Tapetum', 'Retina', 'Cornea', 'Iris'],
    ['Which of these big cats can purr but cannot roar?', 'Cheetah', 'Lion', 'Tiger', 'Jaguar'],
    ['What are a cat’s whiskers also called?', 'Vibrissae', 'Antennae', 'Bristlets', 'Follicles'],
    ['Where does a cat mostly sweat from?', 'Its paws', 'Its ears', 'Its tail', 'Its back'],
    ['Which wild cat is the largest in South America?', 'Jaguar', 'Puma', 'Ocelot', 'Leopard'],
  ],
  animals: [
    ['What is a group of crows called?', 'A murder', 'A pride', 'A pack', 'A colony'],
    ['Which is the only mammal that can truly fly?', 'Bat', 'Flying squirrel', 'Sugar glider', 'Colugo'],
    ['What colour is a polar bear’s skin?', 'Black', 'White', 'Pink', 'Grey'],
    ['Which of these mammals lays eggs?', 'Platypus', 'Koala', 'Otter', 'Hedgehog'],
    ['What is an axolotl?', 'A salamander', 'A fish', 'A lizard', 'A worm'],
    ['Which animal has fingerprints very like a human’s?', 'Koala', 'Horse', 'Rabbit', 'Dolphin'],
    ['How many stomach compartments does a cow have?', '4', '1', '2', '6'],
    ['In seahorses, who carries the babies?', 'The father', 'The mother', 'Both take turns', 'Neither'],
    ['Which bird lays the largest egg?', 'Ostrich', 'Emu', 'Eagle', 'Swan'],
    ['What do you call an animal that is awake mostly at night?', 'Nocturnal', 'Diurnal', 'Herbivorous', 'Amphibious'],
  ],
  space: [
    ['Which planet is the hottest?', 'Venus', 'Mercury', 'Mars', 'Jupiter'],
    ['What is the name of the galaxy we live in?', 'The Milky Way', 'Andromeda', 'Triangulum', 'The Whirlpool'],
    ['Which planet spins tipped over on its side?', 'Uranus', 'Saturn', 'Neptune', 'Mars'],
    ['About how long does sunlight take to reach Earth?', '8 minutes', '8 seconds', '8 hours', '8 days'],
    ['Who was the first person to walk on the Moon?', 'Neil Armstrong', 'Yuri Gagarin', 'Buzz Aldrin', 'Sally Ride'],
    ['What is Saturn’s largest moon?', 'Titan', 'Europa', 'Io', 'Phobos'],
    ['Which planet is farthest from the Sun?', 'Neptune', 'Uranus', 'Saturn', 'Jupiter'],
    ['What is the Sun mostly made of?', 'Hydrogen', 'Oxygen', 'Iron', 'Carbon'],
    ['Where is the asteroid belt mostly found?', 'Between Mars and Jupiter', 'Between Earth and Mars', 'Between Venus and Earth', 'Past Neptune'],
  ],
  science: [
    ['What is the chemical symbol for gold?', 'Au', 'Go', 'Gd', 'Ag'],
    ['At what temperature does pure water boil at sea level?', '100°C', '50°C', '90°C', '212°C'],
    ['Which gas do plants take in to make food?', 'Carbon dioxide', 'Oxygen', 'Nitrogen', 'Helium'],
    ['How do plants make their own food?', 'Photosynthesis', 'Digestion', 'Evaporation', 'Pollination'],
    ['What is the hardest natural material here?', 'Diamond', 'Iron', 'Gold', 'Quartz'],
    ['Which is the largest organ of the human body?', 'Skin', 'Liver', 'Brain', 'Lungs'],
    ['What is it called when a liquid turns into a gas?', 'Evaporation', 'Condensation', 'Freezing', 'Melting'],
    ['How many bones does a grown-up usually have?', '206', '106', '306', '52'],
    ['Which travels fastest?', 'Light', 'Sound', 'A jet plane', 'A rocket'],
  ],
  math: [
    ['What is 7 × 8?', '56', '54', '49', '64'],
    ['What is 12 × 12?', '144', '124', '132', '154'],
    ['How many sides does a hexagon have?', '6', '5', '7', '8'],
    ['How many sides does an octagon have?', '8', '6', '9', '10'],
    ['How many degrees are in a right angle?', '90', '45', '180', '360'],
    ['What is 100 − 37?', '63', '73', '67', '57'],
    ['How many minutes are in 2 hours?', '120', '100', '90', '200'],
    ['Which of these is a prime number?', '13', '9', '15', '21'],
    ['How many corners does a cube have?', '8', '6', '12', '4'],
    ['What is half of 150?', '75', '70', '65', '80'],
  ],
  food: [
    ['Which plant do tapioca pearls come from?', 'Cassava', 'Taro', 'Potato', 'Sago palm'],
    ['Which vitamin do oranges have lots of?', 'Vitamin C', 'Vitamin A', 'Vitamin D', 'Vitamin K'],
    ['About when was boba tea invented?', 'The 1980s', 'The 1880s', 'The 1940s', 'The 2010s'],
    ['What is matcha?', 'Powdered green tea', 'A kind of bean', 'A sweet syrup', 'A tropical fruit'],
    ['What part of the taro plant goes into taro milk tea?', 'The corm, like a root', 'The flower', 'The seeds', 'The bark'],
    ['What is chocolate made from?', 'Cacao beans', 'Carob leaves', 'Coffee beans', 'Vanilla pods'],
    ['Black tea and green tea usually come from…', 'The same kind of plant', 'Two unrelated trees', 'A plant and a root', 'A flower and a seed'],
    ['Which spice comes from inside a flower?', 'Saffron', 'Cinnamon', 'Ginger', 'Pepper'],
    ['To a botanist, which of these is a berry?', 'Banana', 'Strawberry', 'Raspberry', 'Blackberry'],
  ],
};
const ROUND = 8;

function shuffle(list, random = Math.random) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// A round of questions from one topic, or a mix of everything.
function makeRound(topic, random = Math.random) {
  const pool = topic === 'mix' ? Object.keys(QUESTIONS).reduce((all, t) => all.concat(QUESTIONS[t]), []) : QUESTIONS[topic];
  return shuffle(pool, random).slice(0, ROUND).map(([ask, right, ...wrong]) =>
    ({ ask, right, options: shuffle([right].concat(wrong), random) }));
}

const starsFor = score => (score >= ROUND ? 3 : score >= ROUND - 2 ? 2 : score >= ROUND / 2 ? 1 : 0);
