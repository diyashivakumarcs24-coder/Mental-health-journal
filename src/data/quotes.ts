// Daily positivity quotes — one per day (cycles by day-of-year)
export const quotes = [
  { text: "You are stronger than you think, braver than you feel, and more loved than you know.", author: "Unknown" },
  { text: "Every day is a new beginning. Take a deep breath and start again.", author: "Unknown" },
  { text: "You don't have to be positive all the time. It's perfectly okay to feel sad, angry, annoyed, frustrated, scared, or anxious.", author: "Lori Deschene" },
  { text: "Healing is not linear. Be patient with yourself.", author: "Unknown" },
  { text: "Small steps every day lead to big changes over time.", author: "Unknown" },
  { text: "Your mental health is a priority. Your happiness is essential. Your self-care is a necessity.", author: "Unknown" },
  { text: "Be gentle with yourself. You are a child of the universe, no less than the trees and the stars.", author: "Max Ehrmann" },
  { text: "It's okay to not be okay — as long as you don't give up.", author: "Unknown" },
  { text: "You are enough, just as you are.", author: "Meghan Markle" },
  { text: "The darkest nights produce the brightest stars.", author: "Unknown" },
  { text: "Breathe. You're going to be okay. Breathe and remember that you've been in this place before.", author: "Daniell Koepke" },
  { text: "Progress, not perfection.", author: "Unknown" },
  { text: "You survived 100% of your worst days so far.", author: "Unknown" },
  { text: "Rest is not a reward. It is a right.", author: "Unknown" },
  { text: "Asking for help is a sign of strength, not weakness.", author: "Unknown" },
  { text: "Your feelings are valid. Your struggles are real. And you deserve support.", author: "Unknown" },
  { text: "One day at a time. One breath at a time.", author: "Unknown" },
  { text: "You matter more than you know.", author: "Unknown" },
  { text: "Difficult roads often lead to beautiful destinations.", author: "Unknown" },
  { text: "Be the energy you want to attract.", author: "Unknown" },
  { text: "Growth is uncomfortable. That's how you know it's working.", author: "Unknown" },
  { text: "You are not your thoughts. You are the one who notices them.", author: "Unknown" },
  { text: "Today I choose joy.", author: "Unknown" },
  { text: "Kindness to yourself is the foundation of kindness to others.", author: "Unknown" },
  { text: "Your story isn't over yet.", author: "Unknown" },
  { text: "Even the smallest step forward is still progress.", author: "Unknown" },
  { text: "You are worthy of love and belonging.", author: "Brené Brown" },
  { text: "The present moment is where life lives.", author: "Unknown" },
  { text: "Courage doesn't always roar. Sometimes it's the quiet voice saying 'I'll try again tomorrow.'", author: "Mary Anne Radmacher" },
  { text: "You are doing better than you think.", author: "Unknown" },
  { text: "Bloom where you are planted. 🌿", author: "Unknown" },
];

export function getDailyQuote() {
  const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);
  return quotes[dayOfYear % quotes.length];
}
