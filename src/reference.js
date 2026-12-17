import { CIVS } from './data.js'
export const versions = ['16.2.10604', '17.0.12260', '17.1.12388']
export const dataVersion = versions.at(-1)
export const link = 'https://github.com/aoe4world/data/tree/4152ba70724e8561c919032e6f0d3c5fbbd26c59'
export const codes = Object.fromEntries(
  CIVS.map(({ name }, i) => [
    name,
    'en fr hr ru ab ch de mo ot ma by ja ay je od zx hl kt gol mac sen tug jin sco vik'.split(' ')[i],
  ]),
)
export const ages = [
  'Hero choice',
  'I · Dark Age',
  'II · Feudal Age',
  'III · Castle Age',
  'IV · Imperial Age',
]
export const titleCase = (t) =>
  t
    .replaceAll('-', ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^./, (c) => c.toUpperCase())
export const notes = 'https://www.ageofempires.com/news/age-of-empires-iv-17-1-12388/'
export const previous = 'https://www.ageofempires.com/news/age-of-empires-iv-update-17-0/'
export const tips = [
  [
    '17.1',
    'en',
    'Council Hall',
    'Unit discount 5% → 10% across the roster. Recalculate your first longbow batch using the Council Hall production option.',
  ],
  ['17.1', 'en', 'Campfire', 'Hunt bonus 10% → 15%. Check safe deer before committing to extra farms.'],
  [
    '17.1',
    'fr',
    'Traders',
    'Set your desired resource mix at the market or dock. Confirm the split before queueing a large trade route.',
  ],
  [
    '17.1',
    'ch',
    'Imperial Academy',
    'Smaller official discounts and lower drop-off tax bonuses change the payback. Compare your next tax collection with your old opening.',
  ],
  [
    '17.1',
    'de',
    'Compound of the Defender',
    'Stone construction discount 25% → 35%. Review stone allocation before fortifying.',
  ],
  ['17.1', 'ma', 'Pit Mine', 'HP 1600 → 1750. Test the delay this gives your defenders against a raid.'],
  [
    '17.1',
    'mo',
    'Steppe Lancers',
    'Feudal access changes the cavalry timing. Scout spear production before investing.',
  ],
  [
    '17.1',
    'ot',
    'Mehter',
    'Training now takes 25 seconds and 60 gold. Check whether it can join the first push.',
  ],
  [
    '17.1',
    'jin',
    'Mounted Villager',
    'Food cost 65 → 70. Check your food buffer before adding another queue.',
  ],
  [
    '17.1',
    'sco',
    'Highland Cattle',
    'Cattle need less food and the pasture bonus increased. Revisit the point at which you add a second herd.',
  ],
  [
    '17.1',
    'tug',
    'Raider Elephant',
    'Lower health and damage make long dives riskier. Choose a retreat point before engaging.',
  ],
  [
    '17.1',
    'vik',
    'Opening food',
    'Starting sheep 5 → 3. Scout nearby food sooner and prepare a backup supply.',
  ],
  ['17.1', 'vik', 'Bondi', 'Each unit now trades 10 wood for 10 more food. Check your queue demand.'],
  [
    '17.1',
    '*',
    'Hunting',
    'Carried deer lose food more slowly. Compare travel time to bringing villagers forward.',
  ],
  [
    '17.0',
    'hr',
    'Prelate',
    'Inspiration now grants 40% gathering speed. Model the share of your workforce covered.',
  ],
  [
    '17.0',
    'ma',
    'Fulani Corral',
    'Food income per animal fell to 16 per minute. Check passive income in the economy lab.',
  ],
  [
    '17.0',
    'od',
    'Gilded Landsknecht',
    'The food cost fell by 20. Retest your infantry production balance.',
  ],
  [
    '17.0',
    '*',
    'Town Center',
    'Check second Town Center construction time before reusing older expansion timings.',
  ],
]
