// Original practice briefs. These are available before a learner connects Gemini.
const briefs = [
  [1, 'Two Sum', 'Easy', 'two-sum',
    'Given a list of integers and a target, return the indices of two distinct elements whose values add up to the target. Exactly one pair works. You may return the indices in either order.',
    'nums = [3, 8, 5, 7], target = 11', '[0, 1]', 'The values at indices 0 and 1 are 3 and 8. Together they make 11.'],
  [2, 'Add Two Numbers', 'Medium', 'add-two-numbers',
    'Two linked lists represent nonnegative integers. Each node holds one digit, starting with the units digit. Return their sum as a new list in the same order. Each input has at least one node and no leading zero unless it represents zero.',
    'l1 = [7, 1], l2 = [5, 2]', '[2, 4]', 'The lists represent 17 and 25. Their sum is 42, so the units digit 2 comes first.'],
  [3, 'Longest Substring Without Repeating Characters', 'Medium', 'longest-substring-without-repeating-characters',
    'Find the longest contiguous part of a string in which every character is different. Return its length. The input may be empty.',
    's = "abcaef"', '5', 'The substring "bcaef" has five distinct characters.'],
  [20, 'Valid Parentheses', 'Easy', 'valid-parentheses',
    'Decide whether a string of round, square and curly brackets is balanced. Each closing bracket must match the most recent opening bracket that is still open.',
    's = "([]){}"', 'True', 'The square brackets close inside the round pair. The final curly pair also closes.'],
  [121, 'Best Time to Buy and Sell Stock', 'Easy', 'best-time-to-buy-and-sell-stock',
    'Given one stock price per day, find the largest profit possible with a single purchase followed by a sale on a later day. Return zero if no profitable trade exists.',
    'prices = [8, 3, 6, 2, 7]', '5', 'Buying at 2 and selling later at 7 earns 5.']
]

export const practiceProblems = Object.fromEntries(briefs.map(([number, title, difficulty, slug, statement, input, output, explanation]) =>
  [number, { number: String(number), title, difficulty, slug, statement, input, output, explanation, source: 'Practice brief' }]))

export function problemContext(problem) {
  return [`LeetCode #${problem.number} · ${problem.title}`, problem.statement,
    problem.input && `Example input: ${problem.input}\nExpected output: ${problem.output}\n${problem.explanation}`].filter(Boolean).join('\n\n')
}
