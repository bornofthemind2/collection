// Everything you edit to change the site is in this file.

const SITE = {
  name: 'Collection',          // guess: taken from the repository name
  email: '',                   // add an address to show the contact section
};

// A category appears on the site once a tool uses it.
const CATEGORIES = [
  { id: 'learning', name: 'Learning and careers', text: 'Structured practice for the next role or skill.' },
  { id: 'business', name: 'Business and work', text: 'Tools that take routine work off your desk.' },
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
];
