// Each row ends with the expected return value and the reason for testing it.
function exercise(number, title, signature, statement, clue, rows, difficulty = 'Easy') {
  const cases = rows.map(row => ({ args: row.slice(0, -2), expected: row.at(-2), why: row.at(-1) }))
  const name = signature.split('(')[0]
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  return { number: String(number), title, signature, name, slug, difficulty, statement, clue, cases,
    starter: 'def ' + signature + ':\n    pass\n', source: 'Practice brief' }
}

export const patterns = [
  {
    name: 'Hash maps & sets', cue: 'Remember what you’ve seen',
    lesson: 'When a question keeps asking whether a value appeared earlier, store exactly what you need about it. A set remembers membership. A map can remember an index or a count.',
    quiz: 'A stream contains millions of event IDs in arbitrary order. Flag each repeated ID as it arrives, with constant average work per event.',
    reason: 'You only need to know if each ID has appeared. Keep a set and check membership before inserting.',
    problems: [
      exercise(217, 'Contains Duplicate', 'containsDuplicate(nums)', 'Return True if any integer in nums occurs more than once. Otherwise return False.',
        'A repeated value is one you have already seen. A set lets you check that before adding each number.', [
        [[1,2,3,1],true,'A repeat can be far from its first occurrence.'],
        [[1],false,'One item has no partner.'],
        [[2,2],true,'The shortest possible duplicate.'],
        [[1,2],false,'Distinct neighbors must stay distinct.'],
        [[0,1,0],true,'Zero is a value, even though it is falsy.'],
        [[-2,-1,-2],true,'Negative keys can repeat.'],
        [[-1,1],false,'Opposite signs are different values.'],
        [[5,5,5],true,'More than two copies still count.'],
        [[9,3,2,1],false,'Unique input need not be sorted.'],
        [[1000000000,-1000000000,1000000000],true,'Sparse values can be very large.']
      ]),
      exercise(242, 'Valid Anagram', 'isAnagram(s, t)', 'Two lowercase English strings are anagrams if they contain the same letters with the same frequencies. Return whether s and t are anagrams.',
        'Order can change, but each letter must appear equally often in both strings. Compare counts keyed by letter.', [
        ['listen','silent',true,'Order can change completely.'],
        ['a','a',true,'Identical single letters qualify.'],
        ['a','b',false,'One differing letter is enough.'],
        ['ab','a',false,'Lengths must agree.'],
        ['a','aa',false,'Extra letters can occur in either string.'],
        ['aab','abb',false,'The same set can have different counts.'],
        ['aab','aba',true,'Repeated letters may move.'],
        ['zzz','zzz',true,'All letters may be identical.'],
        ['abcz','zcba',true,'Check both ends of the alphabet.'],
        ['abc','abd',false,'Only the final letter differs.']
      ]),
      exercise(1, 'Two Sum', 'twoSum(nums, target)', 'Return the zero-based indices of two distinct elements whose values add up to target. Exactly one pair works. Either index order is valid.',
        'For each number, look up the missing partner in a map of earlier values to indices. Checking before inserting keeps the two indices distinct.', [
        [[3,8,5,7],11,[0,1],'The first pair works. Return indices, not values.'],
        [[3,3],6,[0,1],'Equal values require two distinct positions.'],
        [[3,2,4],6,[1,2],'A solitary 3 cannot pair with itself.'],
        [[0,4,3,0],0,[0,3],'Both zeros matter.'],
        [[-3,4,3,90],0,[0,2],'Opposite signs can cancel.'],
        [[-8,-2,-5],-7,[1,2],'Both addends can be negative.'],
        [[1,5,1,7],12,[1,3],'Ignore unrelated duplicates.'],
        [[2,1,3,10],12,[0,3],'The answer can span the array.'],
        [[10,4,0],4,[1,2],'Zero can be the complement.'],
        [[1000000000,1,-999999999],1,[0,2],'Large values can have a small sum.']
      ])
    ]
  },
  {
    name: 'Two pointers', cue: 'Move two positions toward a match',
    lesson: 'Use order or symmetry to rule out candidates. Decide which pointer can move without skipping an answer, then repeat until the pointers meet.',
    quiz: 'Two sorted lists of timestamps must be merged into one sorted list in linear time. Each step should consume exactly one timestamp.',
    reason: 'Keep one position in each list. The smaller current value is safe to emit, so only its pointer advances.',
    problems: [
      exercise(125, 'Valid Palindrome', 'isPalindrome(s)', 'Ignore punctuation, spaces and case. Return whether the remaining letters and digits read the same in both directions.',
        'Symmetry gives you two starting points. Skip punctuation at either end and compare the remaining characters as you move inward.', [
        ['Race a car',false,'The inner pair disagrees after cleanup.'],
        ['A man, a plan, a canal: Panama',true,'Ignore case and punctuation together.'],
        [' ',true,'No letters or digits remain.'],
        ['x',true,'A single character is symmetric.'],
        ['Aa',true,'Case must be normalized.'],
        ['0P',false,'Digits must be compared too.'],
        ['1a1',true,'The center has no matching partner.'],
        ['ab-ba!',true,'Skip punctuation on either side.'],
        ['.,a',true,'Only one alphanumeric character survives.'],
        ['abca',false,'Matching endpoints alone are insufficient.']
      ]),
      exercise(167, 'Two Sum II - Input Array Is Sorted', 'twoSum(numbers, target)', 'Find the unique pair in a sorted array that sums to target. Return the two one-based indices in increasing order. Use constant extra space.',
        'The numbers are sorted. If the sum is too small, move the left end up. If it is too large, move the right end down.', [
        [[2,7,11,15],9,[1,2],'Start counting at one.'],
        [[1,2],3,[1,2],'The minimum length is two.'],
        [[2,3,4],6,[1,3],'The outermost pair can work.'],
        [[-4,-1,3,7],2,[2,3],'Both ends must move.'],
        [[-9,-6,-3],-9,[2,3],'All values can be negative.'],
        [[0,0],0,[1,2],'Two equal values occupy separate positions.'],
        [[1,1,3,5],8,[3,4],'Skip irrelevant duplicates.'],
        [[-3,0,1],-3,[1,2],'Zero can be part of the answer.'],
        [[1,2,3,6,7],5,[2,3],'Discard several large candidates.'],
        [[-1000,1,1000],0,[1,3],'Extreme values cancel.']
      ], 'Medium'),
      exercise(11, 'Container With Most Water', 'maxArea(height)', 'Each height is a vertical line at its array index. Choose two lines. Return the largest horizontal distance times the shorter height.',
        'The shorter wall limits the water level. Moving the taller wall inward would lose width without improving that limit.', [
        [[1,8,6,2,5,4,8,3,7],49,'A wide pair can beat the two tallest lines.'],
        [[1,1],1,'Only one pair is possible.'],
        [[0,0],0,'Zero-height walls hold nothing.'],
        [[3,3,3],6,'The widest equal pair wins.'],
        [[1,2,3,4],4,'Increasing heights trade width for height.'],
        [[4,3,2,1],4,'The mirror image has the same answer.'],
        [[5,0,5],10,'A low interior line does not matter.'],
        [[0,9,0],0,'A single tall line cannot form a container.'],
        [[1,10,10,1],10,'Adjacent inner lines can win.'],
        [[10000,1,1,10000],30000,'Large heights amplify width errors.']
      ], 'Medium')
    ]
  },
  {
    name: 'Sliding window', cue: 'Track a contiguous range',
    lesson: 'Look for consecutive items. Add the new right edge to a running count or sum. Move the left edge to keep a fixed size or restore a condition.',
    quiz: 'Find the longest uninterrupted stretch of days with at most two rainy days. Extend the stretch one day at a time.',
    reason: 'Track rain inside a contiguous range. When a third rainy day enters, drop days from the left until the range is valid.',
    problems: [
      exercise(643, 'Maximum Average Subarray I', 'findMaxAverage(nums, k)', 'Return the greatest average of any contiguous group of exactly k numbers. The input contains at least k elements.',
        'Consecutive groups of size k share k − 1 items. Subtract the outgoing value and add the incoming one to reuse the sum.', [
        [[1,12,-5,-6,50,3],4,12.75,'The best window starts in the middle.'],
        [[5],1,5,'One item is a whole window.'],
        [[-5,-2,-3],2,-2.5,'The answer can be negative.'],
        [[1,2,3],3,2,'Only one window fits.'],
        [[1,7,2],1,7,'A size of one finds the maximum.'],
        [[3,3,3],2,3,'Multiple windows can tie.'],
        [[9,8,1],2,8.5,'Count the initial window.'],
        [[1,8,9],2,8.5,'Count the final window.'],
        [[0,0,0],2,0,'Zero sum is valid.'],
        [[1,0,0],3,1/3,'Keep fractional precision.']
      ]),
      exercise(3, 'Longest Substring Without Repeating Characters', 'lengthOfLongestSubstring(s)', 'Return the length of the longest contiguous substring with no repeated character. Spaces count as characters.',
        'Track the current substring. When a repeated character enters on the right, move the left edge past its earlier occurrence.', [
        ['abcaef',5,'After the second a, the range bcaef is valid.'],
        ['',0,'Empty input has length zero.'],
        ['x',1,'One character is unique.'],
        ['aaaa',1,'A repeated character limits every range.'],
        ['abba',2,'An old duplicate must not move the left boundary backward.'],
        ['dvdf',3,'A useful suffix survives a duplicate.'],
        ['a b',3,'Spaces count.'],
        ['aA',2,'Case matters.'],
        ['pwwkew',3,'A subsequence with gaps is invalid.'],
        ['abcabcbb',3,'Several ranges can tie.']
      ], 'Medium'),
      exercise(209, 'Minimum Size Subarray Sum', 'minSubArrayLen(target, nums)', 'Given positive integers, return the shortest contiguous length whose sum reaches or exceeds target. Return 0 if none does.',
        'All numbers are positive, so extending a range increases its sum. Once it reaches the target, shrink it until it falls short.', [
        [7,[2,3,1,2,4,3],2,'The last two items suffice.'],
        [4,[4],1,'Equality qualifies.'],
        [5,[4],0,'A single value may fall short.'],
        [4,[1,8,2],1,'One large value can exceed the target.'],
        [6,[1,2,3],3,'The entire list may be required.'],
        [20,[1,2,3],0,'Return zero for an impossible target.'],
        [3,[1,1,1,1],3,'Tied windows give the same length.'],
        [7,[5,2,1,1],2,'Consider the first window.'],
        [8,[1,1,1,4,4],2,'Shrink several times after reaching the target.'],
        [10,[5,1,1,1,5],5,'Distant fives cannot be combined across a gap.']
      ], 'Medium')
    ]
  },
  {
    name: 'Binary search', cue: 'Discard half the candidates',
    lesson: 'Find a sorted order or a condition that switches once from false to true. Compare the middle candidate, keep the half that can contain the answer and make sure the range shrinks.',
    quiz: 'A build starts failing at an unknown version and fails forever after. Each version check is expensive. Find the first bad release in logarithmically many checks.',
    reason: 'A passing build rules out everything before it. A failing build keeps the midpoint in play and rules out every later release.',
    problems: [
      exercise(704, 'Binary Search', 'search(nums, target)', 'In a strictly increasing integer array, return the zero-based position of target, or -1 if missing. Aim for logarithmic time.',
        'Sorted values let one comparison with the middle element eliminate half the list.', [
        [[-1,0,3,5,9,12],9,4,'The answer is to the right of center.'],
        [[1],1,0,'A single item can match.'],
        [[1],0,-1,'One item can also miss.'],
        [[2,4],4,1,'A two-item search must terminate.'],
        [[2,4],2,0,'Include the left boundary.'],
        [[-3,-2,-1],-2,1,'Negative targets are valid.'],
        [[1,3,5],2,-1,'An internal gap is a miss.'],
        [[1,2,3],5,-1,'Target exceeds the maximum.'],
        [[1,2,3],0,-1,'Target precedes the minimum.'],
        [[-4,0,8,20],0,1,'Zero is a real target.']
      ]),
      exercise(35, 'Search Insert Position', 'searchInsert(nums, target)', 'Return the index of target in a strictly increasing list, or the index where it would be inserted to keep the list sorted. Use logarithmic time.',
        'The insertion point is the first index where the value is at least the target. Each midpoint test tells you which half contains that boundary.', [
        [[1,3,5,6],2,1,'Insert between two values.'],
        [[1],1,0,'A match keeps its position.'],
        [[1],2,1,'Insertion can follow the only item.'],
        [[1],0,0,'Insertion can precede the only item.'],
        [[1,3,5],7,3,'The end index is the length.'],
        [[1,3,5],1,0,'Include the first item.'],
        [[1,3,5],5,2,'Include the final item.'],
        [[-5,-3,-1],-2,2,'Locate a negative gap.'],
        [[-1,1],0,1,'Insert zero between signs.'],
        [[1,2,4,8,16],8,3,'A match can occur after several splits.']
      ]),
      exercise(153, 'Find Minimum in Rotated Sorted Array', 'findMin(nums)', 'A strictly increasing list was rotated by an unknown number of places, possibly zero. Return the minimum value in logarithmic time.',
        'Compare the midpoint with the rightmost value. If it is larger, the rotation break lies to its right. Otherwise keep the midpoint and search left.', [
        [[3,4,5,1,2],1,'The pivot is inside the right half.'],
        [[1],1,'One element is already minimal.'],
        [[2,1],1,'The second element can be smaller.'],
        [[1,2],1,'The list can be unrotated.'],
        [[4,5,6,7,0,1,2],0,'Zero can be the pivot.'],
        [[5,1,2,3,4],1,'Pivot just after the first item.'],
        [[2,3,4,5,1],1,'Pivot at the last item.'],
        [[-2,-1,-5,-4],-5,'Negative order still matters.'],
        [[0,2,-3,-1],-3,'The midpoint itself may be the minimum.'],
        [[7,8,9,10],7,'Return the value, not its position.']
      ], 'Medium')
    ]
  },
  {
    name: 'Stacks', cue: 'Resolve the latest unfinished item',
    lesson: 'When the most recent unfinished item must be handled first, push it onto a stack. For next-greater questions, keep unresolved indices in order until a larger value arrives.',
    quiz: 'An editor records changes and supports undo. Each undo must restore the most recent change that is still applied.',
    reason: 'Changes come off in reverse order. Push each edit and pop the last one when the user undoes it.',
    problems: [
      exercise(20, 'Valid Parentheses', 'isValid(s)', 'Given a nonempty string of round, square and curly brackets, return whether every pair closes in the correct nesting order.',
        'The next closing bracket must match the most recent unmatched opener. This is last in, first out.', [
        ['([]){}',true,'Nested and adjacent pairs can coexist.'],
        ['(',false,'A lone opener remains unmatched.'],
        [']',false,'A closer needs an opener.'],
        ['(]',false,'Types must match.'],
        ['([)]',false,'Balanced counts can still cross.'],
        ['{}[]()',true,'Independent pairs are valid.'],
        ['((()))',true,'Multiple levels can share a type.'],
        ['(()',false,'A leftover opener invalidates the result.'],
        ['())',false,'Extra closing brackets are invalid.'],
        ['{[()]}',true,'Each pair closes in reverse order.']
      ]),
      exercise(150, 'Evaluate Reverse Polish Notation', 'evalRPN(tokens)', 'Evaluate a valid postfix expression. Each operator acts on the two preceding results. Support +, -, * and / with integer division truncated toward zero.',
        'Every operator consumes the two most recent results. Pop the right operand first and push the new result back.', [
        [['2','1','+','3','*'],9,'Use a prior result as an operand.'],
        [['42'],42,'An expression can be one number.'],
        [['3','8','-'],-5,'The operand order matters.'],
        [['7','2','/'],3,'Drop the fractional part.'],
        [['-7','2','/'],-3,'Truncate toward zero for negative numbers.'],
        [['7','-2','/'],-3,'A negative divisor is valid.'],
        [['-4','-2','*'],8,'Negative tokens are operands.'],
        [['0','8','*'],0,'Zero is a valid result.'],
        [['4','13','5','/','+'],6,'Hold the outer operand until division finishes.'],
        [['5','2','3','+','-'],0,'Subtract the entire inner result.']
      ], 'Medium'),
      exercise(739, 'Daily Temperatures', 'dailyTemperatures(temperatures)', 'For each day return how many days you must wait for a strictly warmer temperature. Use 0 if no later day is warmer.',
        'Keep indices of days still waiting for warmth. A warmer day resolves cooler days from the top of this stack.', [
        [[73,74,75,71,69,72,76,73],[1,1,4,2,1,1,0,0],'Some days wait across a cold spell.'],
        [[60],[0],'The last day has no future.'],
        [[50,50],[0,0],'Equal is not warmer.'],
        [[30,40,50],[1,1,0],'Every next day is warmer.'],
        [[90,80,70],[0,0,0],'All days can stay unresolved.'],
        [[70,70,71],[2,1,0],'Equal days can have different waits.'],
        [[80,50,60],[0,1,0],'A local rise may miss the earlier peak.'],
        [[75,70,75,76],[3,1,1,0],'A repeated peak does not settle the first day.'],
        [[30,100,30],[1,0,0],'Use the allowed temperature limits.'],
        [[50,40,30,60],[3,2,1,0],'One day can resolve several earlier days.']
      ], 'Medium')
    ]
  },
  {
    name: 'Graph traversal', cue: 'Follow connections and mark visits',
    lesson: 'Treat cells or objects as nodes and allowed moves as edges. Explore one connected region at a time with a queue or a stack. Mark each visit before adding more neighbors.',
    quiz: 'A message spreads through direct contacts once per minute. Given a starting person and a list of connections, find the earliest minute each person receives it.',
    reason: 'Breadth-first traversal visits contacts in layers. The first visit gives the shortest number of connections from the sender.',
    problems: [
      exercise(733, 'Flood Fill', 'floodFill(image, sr, sc, color)', 'Recolor the starting pixel at row sr and column sc and all pixels connected to it by up, down, left or right moves through the original color. Return the new grid.',
        'A pixel connects to neighbors with its original color. Visit the reachable pixels from the start and mark each as you go.', [
        [[[1,1],[1,0]],0,0,2,[[2,2],[2,0]],'Follow both horizontal and vertical connections.'],
        [[[0]],0,0,1,[[1]],'The starting pixel counts.'],
        [[[1,1]],0,0,1,[[1,1]],'Reusing the same color must terminate.'],
        [[[1,0],[0,1]],0,0,3,[[3,0],[0,1]],'Diagonals are disconnected.'],
        [[[0,1,0]],0,2,2,[[0,1,2]],'A barrier separates equal colors.'],
        [[[1],[1],[1]],1,0,0,[[0],[0],[0]],'Travel both ways in one column.'],
        [[[2,2,2]],0,1,5,[[5,5,5]],'Travel both ways in one row.'],
        [[[2,1],[1,1]],1,1,2,[[2,2],[2,2]],'The new color can already exist.'],
        [[[0,0],[0,0]],0,1,3,[[3,3],[3,3]],'Cycles must terminate.'],
        [[[1,1,1],[1,0,1],[1,1,1]],1,1,9,[[1,1,1],[1,9,1],[1,1,1]],'An isolated center has no matching neighbors.']
      ]),
      exercise(200, 'Number of Islands', 'numIslands(grid)', 'Count separate groups of land in a grid of string digits. Land is "1" and water is "0". Only horizontal and vertical neighbors connect.',
        'Each unvisited land cell starts a new island. Visit its connected neighbors before counting another island.', [
        [['110','001'],2,'A diagonal gap separates two islands.'],
        [['0'],0,'Water alone has no island.'],
        [['1'],1,'One cell can be an island.'],
        [['111','111'],1,'Connected land counts once.'],
        [['10101'],3,'A row can contain several islands.'],
        [['1','0','1'],2,'Vertical gaps also separate land.'],
        [['111','101','111'],1,'A lake does not split a surrounding island.'],
        [['101','010','101'],5,'Diagonal neighbors never connect.'],
        [['101','111'],1,'A later row can bridge two groups.'],
        [['000','000'],0,'Scan an all-water rectangle.']
      ].map(([rows, count, why]) => [rows.map(row => [...row]), count, why]), 'Medium'),
      exercise(695, 'Max Area of Island', 'maxAreaOfIsland(grid)', 'In a grid of integers, return the number of cells in the largest connected group of ones. Moves are horizontal or vertical. Return 0 for all water.',
        'Visit each connected region once. Count the cells reached during each traversal and keep the largest count.', [
        [[[1,1,0],[0,0,1]],2,'Choose the larger of two islands.'],
        [[[0]],0,'No land gives zero.'],
        [[[1]],1,'Count the starting cell.'],
        [[[1,0],[0,1]],1,'Diagonal land is separate.'],
        [[[1,1],[1,1]],4,'Avoid counting cycles twice.'],
        [[[1,0,1,1]],2,'The largest group can appear last.'],
        [[[1],[1],[0]],2,'Non-square grids can be vertical.'],
        [[[1,1,1],[1,0,1],[1,1,1]],8,'A hole is not part of the area.'],
        [[[1,1,0,1,1]],2,'Tied groups do not add together.'],
        [[[1,0,1],[1,1,1]],5,'An indirect path joins both upper corners.']
      ], 'Medium')
    ]
  },
  {
    name: 'Dynamic programming', cue: 'Reuse answers to smaller problems',
    lesson: 'Define what one smaller answer means. Write the base cases and decide which earlier answers determine the next one. Save those answers so overlapping work happens once.',
    quiz: 'A robot can move only down or right in an open grid. Count how many routes reach the opposite corner without enumerating every route.',
    reason: 'The count at a cell is the sum of the counts above and to the left. Save those smaller answers and reuse them.',
    problems: [
      exercise(70, 'Climbing Stairs', 'climbStairs(n)', 'You can climb one or two steps at a time. Return how many distinct sequences take you exactly n steps, for n from 1 to 45.',
        'The last move is one step or two. Reuse the counts from those two earlier steps to count all routes.', [
        [3,3,'One plus two differs from two plus one.'],
        [1,1,'One step has exactly one route.'],
        [2,2,'Two singles or one double.'],
        [4,5,'Two double steps are possible.'],
        [5,8,'Account for both possible final moves.'],
        [6,13,'Subproblems overlap.'],
        [10,89,'Count all orderings.'],
        [15,987,'A longer sequence exposes indexing mistakes.'],
        [30,1346269,'Avoid repeating the same recursive calls.'],
        [45,1836311903,'The upper bound checks efficiency.']
      ]),
      exercise(198, 'House Robber', 'rob(nums)', 'Each nonnegative integer is the cash in a house along a street. Return the largest sum you can collect without selecting adjacent houses.',
        'At each house, compare skipping it with taking its value plus the best total from two houses back.', [
        [[2,7,9,3,1],12,'Skipping the second house makes room for more value.'],
        [[0],0,'There may be nothing to collect.'],
        [[9],9,'One house has no conflict.'],
        [[1,4],4,'Choose the better neighbor.'],
        [[4,4],4,'Tied neighbors cannot both count.'],
        [[2,1,1,2],4,'The best pair can switch parity.'],
        [[5,10,5],10,'Taking or skipping the middle may tie.'],
        [[1,9,1],9,'One large middle value can win.'],
        [[0,2,0,3],5,'Zero-value gaps separate useful houses.'],
        [[4,1,2,7,5,3,1],14,'Locally attractive choices may conflict later.']
      ], 'Medium'),
      exercise(322, 'Coin Change', 'coinChange(coins, amount)', 'Return the minimum number of coins needed to form amount exactly. You can reuse any positive denomination. Return -1 if no combination works.',
        'For each possible last coin, reuse the fewest coins needed for the remaining amount. Choose the smallest reachable total.', [
        [[1,2,5],11,3,'Reuse the five twice and add one.'],
        [[2],3,-1,'A positive amount can be unreachable.'],
        [[1],0,0,'Zero requires no coins.'],
        [[3,4],2,-1,'All coins exceed the target.'],
        [[1,3,4],6,2,'Picking the biggest coin first can fail.'],
        [[7],21,3,'Reuse the same denomination.'],
        [[9,2,5],9,1,'An exact denomination takes one coin.'],
        [[5,2],11,4,'Unsorted denominations can combine.'],
        [[4,6],7,-1,'Even denominations cannot reach an odd amount.'],
        [[1,7,10],14,2,'An intermediate denomination can be optimal.']
      ], 'Medium')
    ]
  }
]

export const exercises = patterns.flatMap(pattern => pattern.problems)
export const byNumber = Object.fromEntries(exercises.map(problem => [problem.number, problem]))
