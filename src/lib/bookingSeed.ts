export type SeedRequest = { id: number; name: string; handle: string; kind: string; duration: string; price: string; when: string; urgency: string; history: string; avatar: string; status: "pending" | "accepted" | "declined" };
export const seedRequests: SeedRequest[] = [
  { id: 1, name: "Priya Sharma", handle: "@priya.wellness", kind: "Video", duration: "30 min", price: "\u20b91,500", when: "Thu, Oct 8 \u00b7 4:00 \u2013 4:30 PM", urgency: "Respond in 22h", history: "First-time booking", avatar: "P", status: "pending" },
  { id: 2, name: "Rohan Mehta", handle: "@rohan.lifts", kind: "Voice", duration: "15 min", price: "\u20b9800", when: "Fri, Oct 9 \u00b7 11:00 \u2013 11:15 AM", urgency: "Respond in 40h", history: "Booked 2 calls before", avatar: "R", status: "pending" },
];
export function withSeedRequests<T extends { id: number }>(requests: T[]): (T | SeedRequest)[] {
  return [...requests, ...seedRequests.filter(seed => !requests.some(item => item.id === seed.id))];
}
