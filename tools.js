// Everything you edit to change the site is in this file.

const SITE = {
  name: 'BuiltBench',
  email: '',                   // add an address and the contact button emails it instead of opening GitHub
};

// A category appears on the site once a tool uses it.
const CATEGORIES = [
  { id: 'learning', name: 'Learning and careers', text: 'Structured practice for the next role or skill.' },
  { id: 'business', name: 'Business and work', text: 'Sites and tools that help a business run.' },
  { id: 'money', name: 'Money and markets', text: 'Follow prices and practice your decisions.' },
  { id: 'creative', name: 'Creative', text: 'Tools for making and publishing things.' },
  { id: 'everyday', name: 'Everyday', text: 'Small helpers for daily life.' },
];

// To add a tool, copy one block and change it.
// status: 'live' or 'soon'. image is optional: 3:2, saved in img/.
const TOOLS = [
  {
    name: 'Loop Ready',
    category: 'learning',
    status: 'live',
    url: 'https://loop-ready.onrender.com',
    text: 'An interview prep course for AI and software roles. Work through lessons, answer practice questions and sit timed mock rounds, then see how ready you are for each one.',
    facts: ['16 units', '8, 16 or 24 weeks', '7 mock interview rounds'],
    image: 'img/loop-ready-mocks.webp',
    alt: 'Loop Ready mock interview screen with a choice of seven rounds',
  },
  {
    name: 'Regalline Solutions',
    category: 'business',
    status: 'live',
    url: 'https://regalline.online',
    text: 'The website of a renovation contractor. Homeowners can get an instant ballpark estimate, book a consultation and check on their requests.',
    facts: ['Instant estimates', 'Online booking', 'Client and contractor logins'],
    image: 'img/regalline-quote.webp',
    alt: 'Regalline Solutions quote page with project types and an estimated price range',
  },
  {
    name: 'KJC Jobsite',
    category: 'business',
    status: 'live',
    url: 'https://kjc-jobsite-app.onrender.com',
    text: 'Job management for renovation and moving contractors. Quote a job, put it on the schedule, make the invoice and record the payment.',
    facts: ['Estimates and invoices', 'Schedule and price book', 'Data stays on your device'],
    image: 'img/kjc-jobsite.webp',
    alt: 'KJC Jobsite dashboard filled with sample jobs and invoices',
  },
  {
    name: 'Ewell',
    category: 'money',
    status: 'live',
    url: 'https://builtbench-ewell.onrender.com',
    text: 'A meme-style BTC and ETH tracker, where a sheep in a well rides the live price up and down. Practice buying and selling with $10,000 of paper money.',
    facts: ['Live Coinbase prices', 'Paper wallet', 'No sign-up'],
    image: 'img/ewell.webp',
    alt: 'Ewell price chart with a sheep in a bucket beside the paper trading form',
  },
];
