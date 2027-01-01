/* The server keeps the same list, in save_about. */
export const interests: [id: string, label: string][] = [
  ['coffee', 'Coffee'], ['cooking', 'Cooking'], ['baking', 'Baking'], ['hiking', 'Hiking'], ['camping', 'Camping'], ['fishing', 'Fishing'], ['hunting', 'Hunting'], ['gardening', 'Gardening'], ['farming', 'Farming'], ['horses', 'Horses'],
  ['dogs', 'Dogs'], ['hockey', 'Hockey'], ['curling', 'Curling'], ['golf', 'Golf'], ['swimming', 'Swimming'], ['cycling', 'Cycling'], ['skating', 'Skating'], ['running', 'Running'], ['fitness', 'Fitness'], ['music', 'Music'],
  ['movies', 'Movies'], ['books', 'Books'], ['art', 'Art'], ['crafts', 'Crafts'], ['photography', 'Photography'], ['history', 'History'], ['games', 'Games'], ['cars', 'Cars'], ['volunteering', 'Volunteering'], ['travel', 'Travel'],
]
export const interestName = (id: string) => interests.find(([i]) => i === id)?.[1] ?? id
