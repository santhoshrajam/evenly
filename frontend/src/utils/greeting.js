/** Greeting for the phone's own time: 5 am morning, 12 noon afternoon, 5 pm evening, 9 pm night. */
export function greetingFor(hour) {
  if (hour < 5 || hour >= 21) return { text: 'Good night', emoji: '🌙' };
  if (hour < 12) return { text: 'Good morning', emoji: '☀️' };
  if (hour < 17) return { text: 'Good afternoon', emoji: '🌤️' };
  return { text: 'Good evening', emoji: '🌇' };
}
export const greeting = () => greetingFor(new Date().getHours());
