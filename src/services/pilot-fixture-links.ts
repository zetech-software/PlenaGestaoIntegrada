/** Bridge only the remaining demo modules to the explicitly seeded Pilot students. */
export function pilotFixtureStudentId(id: string) {
  return /^[1-8]$/.test(id) ? `00000000-0000-4000-8000-1${id.padStart(11, "0")}` : id;
}
