// Company slugs are organizational labels; these are general practice prompts, not company reports.
const companySlugs = [
  'google',
  'amazon',
  'microsoft',
  'tcs',
  'infosys',
  'accenture',
];

const questionGroups = [];

const addQuestions = (category, questions) => {
  for (const question of questions) {
    questionGroups.push({ category, ...question });
  }
};

addQuestions('data_structures_algorithms', [
  {
    title: 'Find a target in a rotated sorted array',
    description:
      'Given a sorted array of distinct values rotated at an unknown pivot and a target value, return its index or -1 in logarithmic time.',
    answer:
      'Use binary search. At each midpoint, determine which half is sorted. If the target lies within that half, continue there; otherwise search the other half. Return the midpoint on a match, or -1 when the range is empty.',
    explanation:
      'At least one half remains sorted after rotation, so its endpoints identify whether the target can be in it. Each step discards about half the remaining values, giving O(log n) time and O(1) extra space when values are distinct.',
    jobRole: 'Software Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['binary search', 'sorted arrays'],
  },
  {
    title: 'Detect a cycle in a linked list',
    description:
      'Describe how to determine whether a singly linked list contains a cycle without modifying the list.',
    answer:
      'Initialize slow and fast pointers at the head. Move slow by one node and fast by two nodes while both can advance. If they meet, a cycle exists; if fast reaches null, the list is acyclic.',
    explanation:
      'Inside a cycle, the faster pointer gains one node on the slower pointer per iteration, so they eventually meet. The algorithm takes O(n) time and O(1) extra space.',
    jobRole: 'Software Developer',
    interviewRound: 'phone_screen',
    difficulty: 'easy',
    concepts: ['linked lists', 'two pointers'],
  },
  {
    title: 'Merge overlapping intervals',
    description:
      'Given intervals with start and end values, return a set with all overlapping intervals merged.',
    answer:
      'Sort intervals by start. Add the first interval to the result. For each next interval, merge it into the last result interval when its start is no greater than that interval’s end; otherwise append it as a new interval.',
    explanation:
      'Sorting makes all possible overlaps adjacent. Each interval is processed once after sorting, so the total time is O(n log n), dominated by sorting, and the result uses O(n) space.',
    jobRole: 'Software Developer',
    interviewRound: 'online_assessment',
    difficulty: 'medium',
    concepts: ['sorting', 'intervals'],
  },
  {
    title: 'Find the first non-repeating character',
    description:
      'Given a string, return the index of its first character that occurs exactly once, or -1 if none exists.',
    answer:
      'Count each character in a first pass, then scan the string from left to right and return the first index whose character count is one. Return -1 if the scan finds none.',
    explanation:
      'The frequency map captures global counts, while the second pass preserves original order. This takes O(n) expected time and O(k) space for k distinct characters.',
    jobRole: 'Frontend Developer',
    interviewRound: 'phone_screen',
    difficulty: 'easy',
    concepts: ['hash maps', 'string traversal'],
  },
  {
    title: 'Implement a queue using two stacks',
    description:
      'Design a first-in-first-out queue supporting enqueue, dequeue, and peek using two last-in-first-out stacks.',
    answer:
      'Push enqueued values onto an input stack. For dequeue or peek, if the output stack is empty, move every item from input to output; then read or remove the top of output. If both stacks are empty, the queue is empty.',
    explanation:
      'Transferring reverses insertion order, putting the oldest item on top. Each item moves between stacks at most once, so operations are amortized O(1), though an individual transfer can take O(n).',
    jobRole: 'Software Developer',
    interviewRound: 'technical',
    difficulty: 'easy',
    concepts: ['queues', 'stacks', 'amortized analysis'],
  },
  {
    title: 'Find the kth largest element',
    description:
      'Given an unsorted array and a valid k, find the kth largest value without fully sorting the array.',
    answer:
      'Maintain a min-heap of at most k elements. Insert each value; whenever the heap grows beyond k, remove its minimum. The heap minimum at the end is the kth largest value.',
    explanation:
      'The heap retains the k largest values seen so far, and its root is the smallest among them. This uses O(k) space and O(n log k) time.',
    jobRole: 'Software Developer',
    interviewRound: 'online_assessment',
    difficulty: 'medium',
    concepts: ['heaps', 'selection'],
  },
  {
    title: 'Compute the maximum depth of a binary tree',
    description:
      'Return the number of nodes on the longest root-to-leaf path in a binary tree.',
    answer:
      'Use recursion: an empty node has depth zero; any non-empty node has depth one plus the larger depth of its left and right subtrees. Alternatively, use breadth-first traversal and count levels.',
    explanation:
      'Every node must be visited once, so time is O(n). Recursive space is O(h), where h is tree height, due to the call stack; breadth-first space is O(w), where w is maximum width.',
    jobRole: 'Software Developer',
    interviewRound: 'technical',
    difficulty: 'easy',
    concepts: ['binary trees', 'recursion'],
  },
  {
    title: 'Find the lowest common ancestor in a binary search tree',
    description:
      'Given a binary search tree and two existing node values, find their lowest common ancestor.',
    answer:
      'Starting at the root, move left if both values are smaller than the current value, and right if both are larger. The first node where the values lie on different sides, or one equals the current value, is the lowest common ancestor.',
    explanation:
      'The BST ordering ensures both nodes are in the same child subtree until their paths diverge. The traversal takes O(h) time and O(1) extra space iteratively, where h is tree height.',
    jobRole: 'Software Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['binary search trees', 'tree traversal'],
  },
  {
    title: 'Count islands in a grid',
    description:
      'Count connected groups of land cells in a two-dimensional grid, where horizontal and vertical neighbors define connectivity.',
    answer:
      'Scan every cell. When an unvisited land cell is found, increment the count and run DFS or BFS to mark all land cells reachable from it as visited. Continue until the grid is exhausted.',
    explanation:
      'Each cell is visited at most once and each of its four neighbor relationships is checked a constant number of times, so time is O(rows × columns). A visited matrix or in-place marking uses O(rows × columns) space in the worst case.',
    jobRole: 'Software Developer',
    interviewRound: 'onsite',
    difficulty: 'medium',
    concepts: ['graphs', 'depth-first search', 'grids'],
  },
  {
    title: 'Find the shortest path in an unweighted graph',
    description:
      'Given an unweighted graph and a source vertex, find the minimum number of edges from the source to every reachable vertex.',
    answer:
      'Run breadth-first search from the source. Set its distance to zero, then visit each undiscovered neighbor and assign distance equal to the current vertex distance plus one. Queue each newly discovered vertex.',
    explanation:
      'BFS explores vertices in nondecreasing distance order, so the first discovery of a vertex uses the fewest edges. Its time is O(V + E) with adjacency lists and its auxiliary space is O(V).',
    jobRole: 'Software Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['graphs', 'breadth-first search'],
  },
  {
    title: 'Detect a cycle in a directed graph',
    description:
      'Explain how to test whether a directed graph contains a cycle using depth-first search.',
    answer:
      'Track each vertex as unvisited, active, or complete. During DFS, mark a vertex active; an edge to an active vertex proves a cycle. After processing its outgoing edges, mark it complete. Start DFS from every unvisited vertex.',
    explanation:
      'An active vertex is on the current DFS path, so a back edge to it closes a directed cycle. Every vertex and edge is examined once, giving O(V + E) time and O(V) state.',
    jobRole: 'Software Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['graphs', 'depth-first search', 'cycle detection'],
  },
  {
    title: 'Produce a topological ordering',
    description:
      'Return an ordering of vertices in a directed acyclic graph such that every directed edge goes from an earlier vertex to a later one.',
    answer:
      'Use Kahn’s algorithm: compute each vertex’s indegree, enqueue all zero-indegree vertices, repeatedly remove one and append it to the result, decrement its neighbors’ indegrees, and enqueue any that reach zero. If fewer than V vertices are emitted, the graph has a cycle.',
    explanation:
      'A zero-indegree vertex has no remaining prerequisite, so it is safe to emit. Adjacency-list processing takes O(V + E) time and O(V) extra space.',
    jobRole: 'Backend Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['directed acyclic graphs', 'topological sort'],
  },
  {
    title: 'Find a missing number from zero through n',
    description:
      'An array contains n distinct values drawn from 0 through n with one value missing. Find the missing value.',
    answer:
      'Compute the expected sum n(n + 1)/2 and subtract the sum of the array. The difference is the missing value. An XOR reduction over 0 through n and all array values is an alternative that avoids sum overflow.',
    explanation:
      'Every present value cancels from the expected total, leaving only the absent value. Both approaches take O(n) time and O(1) extra space.',
    jobRole: 'Software Developer',
    interviewRound: 'online_assessment',
    difficulty: 'easy',
    concepts: ['arrays', 'arithmetic'],
  },
  {
    title: 'Find the longest substring without repeated characters',
    description:
      'Return the length of the longest substring containing no repeated characters.',
    answer:
      'Use a sliding window and a map from character to its most recent index. When a repeated character lies in the current window, move the left boundary to one past its prior index. Update the best length at each step.',
    explanation:
      'The window invariant guarantees all its characters are unique. Each index is processed a constant number of times, giving O(n) expected time and O(k) space for the character set.',
    jobRole: 'Software Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['sliding window', 'hash maps', 'strings'],
  },
  {
    title: 'Determine whether two strings are anagrams',
    description:
      'Given two strings, decide whether one can be rearranged to form the other, using an explicitly stated character and case policy.',
    answer:
      'For exact, case-sensitive character matching, first compare lengths. Count characters in the first string and decrement counts while scanning the second; any missing count means they are not anagrams. They are anagrams if all counts balance to zero.',
    explanation:
      'Anagrams have the same frequency for every character, not merely the same length. The count method takes O(n) time and O(k) space, where k is the number of distinct characters.',
    jobRole: 'Software Developer',
    interviewRound: 'phone_screen',
    difficulty: 'easy',
    concepts: ['hash maps', 'strings'],
  },
  {
    title: 'Return the product of all other array elements',
    description:
      'For each position in an integer array, return the product of all values except the value at that position, without division.',
    answer:
      'Build prefix products in the output: output[i] is the product before i. Then scan from right to left with a running suffix product and multiply it into output[i]. Update the suffix after each position.',
    explanation:
      'The prefix and suffix exclude the current element and naturally handle zeros. The method is O(n) time and O(1) auxiliary space beyond the required output array.',
    jobRole: 'Software Developer',
    interviewRound: 'online_assessment',
    difficulty: 'medium',
    concepts: ['arrays', 'prefix products'],
  },
  {
    title: 'Validate balanced brackets',
    description:
      'Determine whether a string containing parentheses, square brackets, and braces is correctly nested and matched.',
    answer:
      'Push each opening bracket onto a stack. For each closing bracket, reject if the stack is empty or its top is not the matching opener; otherwise pop. Accept only if the stack is empty at the end.',
    explanation:
      'The most recently opened bracket must close first, which is exactly last-in-first-out behavior. The scan is O(n) time and O(n) worst-case space.',
    jobRole: 'Frontend Developer',
    interviewRound: 'online_assessment',
    difficulty: 'easy',
    concepts: ['stacks', 'string parsing'],
  },
  {
    title: 'Find the majority element',
    description:
      'Find the value occurring more than half the time in an array, assuming such a value is guaranteed to exist.',
    answer:
      'Use the Boyer–Moore voting algorithm: keep a candidate and balance. Set the candidate when balance is zero; increment balance for a matching value and decrement otherwise. The remaining candidate is the majority under the guarantee.',
    explanation:
      'Pairing each majority occurrence with a different value cannot eliminate all majority occurrences because it appears more than all other values combined. The algorithm is O(n) time and O(1) space.',
    jobRole: 'Software Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['arrays', 'Boyer-Moore voting'],
  },
  {
    title: 'Find the longest increasing subsequence length',
    description:
      'Compute the length of a strictly increasing subsequence; its elements need not be adjacent.',
    answer:
      'Maintain a list of the smallest possible tail value for an increasing subsequence of each length. For each number, binary-search the first tail greater than or equal to it and replace that tail; append if none exists. The list length is the answer.',
    explanation:
      'Smaller tails leave more room for future values. Binary search per element gives O(n log n) time and O(n) space. The tails list yields the length, not necessarily the actual subsequence.',
    jobRole: 'Software Developer',
    interviewRound: 'onsite',
    difficulty: 'hard',
    concepts: ['dynamic programming', 'binary search', 'subsequences'],
  },
  {
    title: 'Solve the minimum-coin change problem',
    description:
      'Given positive coin denominations and a nonnegative amount, find the fewest coins needed to make the amount, or report that it is impossible.',
    answer:
      'Set dp[0] = 0 and all other amounts to infinity. For each amount x from 1 through the target, consider every coin c no larger than x and set dp[x] to the minimum of dp[x] and dp[x - c] + 1. An infinite target state means no solution.',
    explanation:
      'The recurrence tries every possible final coin and builds on a smaller amount. For m denominations and target A, time is O(mA) and space is O(A).',
    jobRole: 'Software Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['dynamic programming', 'unbounded choices'],
  },
  {
    title: 'Find the edit distance between two strings',
    description:
      'Compute the minimum insertions, deletions, and substitutions needed to transform one string into another.',
    answer:
      'Let dp[i][j] be the distance between the first i characters of one string and the first j of the other. Initialize dp[i][0] = i and dp[0][j] = j. Equal final characters use dp[i-1][j-1]; otherwise use one plus the minimum of deletion, insertion, and substitution states.',
    explanation:
      'The recurrence considers the last operation of an optimal transformation. It takes O(mn) time and O(mn) space; rolling rows reduce space to O(min(m,n)) when only the distance is needed.',
    jobRole: 'Software Developer',
    interviewRound: 'onsite',
    difficulty: 'hard',
    concepts: ['dynamic programming', 'strings'],
  },
  {
    title: 'Find the median of two sorted arrays',
    description:
      'Given two sorted arrays with total length greater than zero, find their combined median in O(log(min(m,n))) time.',
    answer:
      'Binary-search a partition in the shorter array and choose the corresponding partition in the other array so the left side has half the total elements. Adjust the first partition until left-max values are no greater than opposite right-min values. For odd total length, return the larger left maximum; for even length, average it with the smaller right minimum.',
    explanation:
      'A valid partition places every left value before every right value, so only four boundary values need checking. Searching the shorter array gives O(log(min(m,n))) time and O(1) extra space.',
    jobRole: 'Software Developer',
    interviewRound: 'onsite',
    difficulty: 'hard',
    concepts: ['binary search', 'arrays', 'partitioning'],
  },
  {
    title: 'Find the minimum in a rotated sorted array',
    description:
      'Find the minimum value in a rotated ascending array of distinct values in logarithmic time.',
    answer:
      'Binary-search the range. If the midpoint value is greater than the rightmost value, the minimum lies to its right; otherwise it lies at the midpoint or to its left. Continue until the pointers meet.',
    explanation:
      'Comparing with the right boundary identifies which side contains the rotation boundary. The search halves the range each step, using O(log n) time and O(1) space.',
    jobRole: 'Software Developer',
    interviewRound: 'online_assessment',
    difficulty: 'medium',
    concepts: ['binary search', 'rotated arrays'],
  },
  {
    title: 'Reverse a singly linked list',
    description:
      'Reverse a singly linked list in place and return the new head.',
    answer:
      'Set previous to null and current to the head. Repeatedly save current.next, point current.next to previous, then advance previous to current and current to the saved next node. Return previous.',
    explanation:
      'Saving the next pointer before reversing the link prevents losing the remaining list. Every node is processed once, giving O(n) time and O(1) extra space.',
    jobRole: 'Software Developer',
    interviewRound: 'phone_screen',
    difficulty: 'easy',
    concepts: ['linked lists', 'pointer manipulation'],
  },
  {
    title: 'Find the intersection of two linked lists',
    description:
      'Given heads of two singly linked lists, return the node where they first intersect by identity, or null.',
    answer:
      'Use two pointers starting at the respective heads. Advance each by one node; when one reaches null, redirect it to the other list’s head. If the lists intersect, the pointers meet at that node; otherwise both reach null together.',
    explanation:
      'Each pointer traverses the combined lengths in opposite order, canceling any length difference. This takes O(m + n) time and O(1) extra space.',
    jobRole: 'Software Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['linked lists', 'two pointers'],
  },
  {
    title: 'Implement an LRU cache',
    description:
      'Design a least-recently-used cache with fixed positive capacity and O(1) average get and put operations.',
    answer:
      'Combine a hash map from keys to nodes with a doubly linked list ordered from least to most recently used. On access, move the node to the most-recent end. On insertion, update or add there; if over capacity, remove the least-recent node and its map entry.',
    explanation:
      'The map locates nodes in expected O(1) time, while the doubly linked list supports O(1) removal and repositioning. Together they provide O(1) average operations and O(capacity) storage.',
    jobRole: 'Backend Developer',
    interviewRound: 'system_design',
    difficulty: 'medium',
    concepts: ['hash maps', 'doubly linked lists', 'caching'],
  },
  {
    title: 'Find the number of connected components',
    description:
      'Given an undirected graph, count its connected components.',
    answer:
      'Initialize every vertex as unvisited. For each unvisited vertex, increment the component count and run DFS or BFS to mark every vertex reachable from it. Return the count after all vertices are considered.',
    explanation:
      'Each traversal covers exactly one component and cannot reach another. With adjacency lists, all vertices and edges are processed in O(V + E) time and O(V) auxiliary space.',
    jobRole: 'Software Developer',
    interviewRound: 'technical',
    difficulty: 'easy',
    concepts: ['graphs', 'depth-first search'],
  },
  {
    title: 'Serialize and deserialize a binary tree',
    description:
      'Design a representation that can encode a binary tree and reconstruct the same tree, including its shape and values.',
    answer:
      'Use preorder traversal and include an explicit null marker for every absent child. To decode, read tokens in order: a null marker yields no node; otherwise create a node and recursively decode its left and right children.',
    explanation:
      'Null markers preserve structural information, so trees with the same values but different shapes remain distinguishable. Encoding and decoding each take O(n) time and O(n) representation space.',
    jobRole: 'Software Developer',
    interviewRound: 'onsite',
    difficulty: 'hard',
    concepts: ['binary trees', 'tree traversal', 'serialization'],
  },
  {
    title: 'Find the maximum sum of a contiguous subarray',
    description:
      'Return the largest sum among all non-empty contiguous subarrays of an integer array.',
    answer:
      'Use Kadane’s algorithm. Initialize the best ending sum and overall maximum to the first value. For each later value x, set the ending sum to max(x, ending sum + x), then update the overall maximum.',
    explanation:
      'A best subarray ending at the current position either starts here or extends the previous best ending there. This is O(n) time and O(1) space and correctly handles all-negative input.',
    jobRole: 'Software Developer',
    interviewRound: 'online_assessment',
    difficulty: 'easy',
    concepts: ['arrays', 'dynamic programming'],
  },
  {
    title: 'Compute a graph’s shortest paths with nonnegative weights',
    description:
      'Explain how to find shortest distances from one source in a weighted graph whose edge weights are nonnegative.',
    answer:
      'Use Dijkstra’s algorithm with a min-priority queue. Initialize the source distance to zero; repeatedly extract the vertex with the smallest tentative distance and relax each outgoing edge. Ignore stale queue entries, and update a neighbor when the new path is shorter.',
    explanation:
      'Nonnegative weights ensure an extracted minimum-distance vertex cannot later be improved. With an adjacency list and binary heap, the standard implementation is O((V + E) log V) time and O(V + E) storage.',
    jobRole: 'Backend Developer',
    interviewRound: 'technical',
    difficulty: 'hard',
    concepts: ['graphs', 'Dijkstra algorithm', 'priority queues'],
  },
]);

addQuestions('programming_coding', [
  {
    title: 'Write a function to test whether an integer is prime',
    description:
      'Implement a primality test for an integer n, handling values less than two correctly.',
    answer:
      'Return false for n < 2. Test divisors d from 2 while d × d <= n; if n is divisible by any d, return false. If no divisor is found, return true. Use a sufficiently wide integer type for the multiplication or compare d <= n / d.',
    explanation:
      'A composite number has a factor no larger than its square root, so larger divisors need not be checked. The time is O(√n) and the extra space is O(1).',
    jobRole: 'Software Developer',
    interviewRound: 'online_assessment',
    difficulty: 'easy',
    concepts: ['loops', 'number theory'],
  },
  {
    title: 'Generate the first n Fibonacci numbers iteratively',
    description:
      'Write an iterative routine that returns the first n Fibonacci numbers, beginning with 0 and 1.',
    answer:
      'Return an empty sequence when n is zero. Otherwise start with 0; append 1 if n is at least two. Repeatedly append the sum of the last two values until the sequence has n entries. Choose a numeric type that can hold the requested values.',
    explanation:
      'Each term depends only on the two preceding terms. Producing the sequence takes O(n) time and O(n) output space; a routine returning only the nth value can use O(1) auxiliary space.',
    jobRole: 'Python Developer',
    interviewRound: 'phone_screen',
    difficulty: 'easy',
    concepts: ['iteration', 'sequences'],
  },
  {
    title: 'Check whether a string is a palindrome',
    description:
      'Implement a palindrome check under an explicitly chosen policy for case and punctuation.',
    answer:
      'For a case-insensitive alphanumeric policy, place pointers at both ends, skip non-alphanumeric characters, compare lowercased characters, and move inward. Return false on a mismatch and true when the pointers meet or cross.',
    explanation:
      'The two-pointer scan compares only the characters included by the policy and uses O(n) time with O(1) extra space. The policy should be made explicit because a literal character-by-character check has different behavior.',
    jobRole: 'Software Developer',
    interviewRound: 'phone_screen',
    difficulty: 'easy',
    concepts: ['strings', 'two pointers'],
  },
  {
    title: 'Implement binary search over a sorted list',
    description:
      'Write a function that returns the index of a target in a sorted ascending array, or -1 if absent.',
    answer:
      'Set low = 0 and high = length - 1. While low <= high, compute mid = low + floor((high - low) / 2). Return mid on equality; if the middle value is smaller, set low = mid + 1, otherwise set high = mid - 1. Return -1 when the range is empty.',
    explanation:
      'Each comparison discards half the remaining range. The runtime is O(log n), with O(1) extra space for the iterative implementation.',
    jobRole: 'Frontend Developer',
    interviewRound: 'online_assessment',
    difficulty: 'easy',
    concepts: ['binary search', 'arrays'],
  },
  {
    title: 'Remove duplicates from a sorted array in place',
    description:
      'Given a sorted array, compact its distinct values into the beginning of the same array and return the new logical length.',
    answer:
      'Keep a write index for the next distinct value. Scan from left to right; when the current value differs from the last written value, copy it at the write index and increment that index. Return the final write index; elements after it are outside the logical result.',
    explanation:
      'Sorting places equal values together, so one comparison with the last distinct value is sufficient. The scan takes O(n) time and O(1) extra space.',
    jobRole: 'Software Developer',
    interviewRound: 'online_assessment',
    difficulty: 'easy',
    concepts: ['arrays', 'in-place algorithms'],
  },
  {
    title: 'Implement a stable merge of two sorted arrays',
    description:
      'Describe a merge routine that combines two sorted sequences into one sorted sequence while preserving the relative order of equal values.',
    answer:
      'Compare the first unconsumed values and append the smaller one. On equality, take from the left sequence first to preserve stability. Advance the chosen sequence, repeat, then append the remaining suffix.',
    explanation:
      'Taking from the left on ties preserves the original order of equal-key items across the inputs when their original ordering is defined as left before right. Each value is processed once, so time is O(m + n) and output space is O(m + n).',
    jobRole: 'Software Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['merging', 'sorting', 'stability'],
  },
  {
    title: 'Count word frequencies in a text',
    description:
      'Design a function that counts words in text, defining how case and punctuation are treated.',
    answer:
      'Normalize text according to the agreed policy, tokenize it into words, and increment a hash-map count for each token. For example, case-folding and treating punctuation as separators makes “Code,” and “code” one token.',
    explanation:
      'The hash map provides expected constant-time updates per token, yielding O(n) expected time in text length and O(u) space for u distinct words. Tokenization rules must be defined to make results reproducible.',
    jobRole: 'Data Analyst',
    interviewRound: 'technical',
    difficulty: 'easy',
    concepts: ['hash maps', 'text processing'],
  },
  {
    title: 'Parse a comma-separated record with quoted fields',
    description:
      'Explain how to parse one CSV record when fields may be quoted and quoted fields can contain commas.',
    answer:
      'Use a CSV parser that follows the chosen CSV dialect rather than splitting on commas. A correct parser tracks whether it is inside a quoted field, handles escaped quote characters, and treats a comma as a separator only outside quotes.',
    explanation:
      'A simple split fails for records such as `a,\"b,c\",d`. CSV has escaping and newline rules, so a tested standards-compatible parser is safer than ad hoc string splitting.',
    jobRole: 'Data Analyst',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['parsing', 'CSV', 'edge cases'],
  },
  {
    title: 'Design a function to retry a transient operation',
    description:
      'Write a safe retry strategy for an operation that can fail temporarily, without retrying indefinitely.',
    answer:
      'Set a finite attempt limit and retry only errors classified as transient. Use exponential backoff with a maximum delay and jitter. Stop immediately for permanent errors, and surface the final failure when attempts are exhausted.',
    explanation:
      'Bounded retries avoid infinite work, while backoff and jitter reduce synchronized load on a recovering dependency. The operation should be idempotent or protected with an idempotency key before retrying side effects.',
    jobRole: 'Backend Developer',
    interviewRound: 'system_design',
    difficulty: 'medium',
    concepts: ['error handling', 'backoff', 'idempotency'],
  },
  {
    title: 'Return the first duplicate value in a sequence',
    description:
      'Scan a sequence and return the first value whose second occurrence appears earliest; return no value if all elements are unique.',
    answer:
      'Maintain a set of values already seen. Scan from left to right; if the current value is in the set, return it. Otherwise add it and continue. If the scan ends, report no duplicate.',
    explanation:
      'The first repeated value encountered is exactly the one with the earliest second occurrence. Expected time is O(n), with O(n) worst-case extra space.',
    jobRole: 'Software Developer',
    interviewRound: 'online_assessment',
    difficulty: 'easy',
    concepts: ['sets', 'sequence traversal'],
  },
  {
    title: 'Format an integer as a fixed number of decimal places',
    description:
      'Explain how to format a monetary amount stored as integer minor units with exactly two decimal places.',
    answer:
      'Separate the sign, whole-unit portion, and remainder using division and remainder by 100. Format the remainder as two digits and reapply the sign. For example, -507 minor units becomes -5.07. Avoid converting through binary floating point.',
    explanation:
      'Integer minor units represent decimal currency exactly, whereas many decimal fractions cannot be represented exactly in binary floating point. Formatting should use the currency’s specified minor-unit convention.',
    jobRole: 'Java Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['integer arithmetic', 'precision', 'formatting'],
  },
  {
    title: 'Write a function that safely handles an empty input list',
    description:
      'Describe how to compute the average of a numeric list while making the empty-list behavior explicit.',
    answer:
      'If the list is empty, return an explicit absence or a documented error rather than dividing by zero. Otherwise sum the values using a suitable numeric type and divide by the count.',
    explanation:
      'The average is undefined for zero observations. Making that case explicit prevents accidental division-by-zero and lets callers distinguish missing data from a numeric average.',
    jobRole: 'Data Analyst',
    interviewRound: 'phone_screen',
    difficulty: 'easy',
    concepts: ['input validation', 'numeric computation'],
  },
  {
    title: 'Implement an iterative depth-first traversal',
    description:
      'Describe an iterative depth-first traversal of a graph that visits every vertex reachable from a start vertex.',
    answer:
      'Push the start vertex onto a stack. While the stack is nonempty, pop a vertex; if not yet visited, mark it and push its unvisited neighbors. Marking when popped may allow duplicate stack entries, while marking when pushed avoids them.',
    explanation:
      'The explicit stack simulates recursive DFS and avoids call-stack limits on deep graphs. With adjacency lists, traversal takes O(V + E) time and O(V) space.',
    jobRole: 'Backend Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['graphs', 'stacks', 'depth-first search'],
  },
  {
    title: 'Validate a date string without relying on string shape alone',
    description:
      'Explain how to validate a date such as a year-month-day value, including leap-year behavior.',
    answer:
      'Parse the components strictly, validate month is 1–12, and check day against that month’s length. February has 29 days in a leap year; a Gregorian year is leap when divisible by 400, or divisible by 4 but not by 100.',
    explanation:
      'A regular expression can validate a format but does not by itself validate calendar ranges. Component checks plus the century-aware leap-year rule reject impossible dates such as February 30.',
    jobRole: 'Software Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['validation', 'calendar rules'],
  },
  {
    title: 'Explain how to avoid integer overflow in a midpoint calculation',
    description:
      'When implementing binary search with signed fixed-width integers, give a safe midpoint expression.',
    answer:
      'Use `mid = low + (high - low) / 2` when low and high are nonnegative and high - low is representable. In more general ranges, use a language-provided overflow-safe midpoint operation or widen the arithmetic type.',
    explanation:
      'The naive `(low + high) / 2` can overflow even when the true midpoint is in range. The difference-based form avoids adding two large endpoints under its stated range assumptions.',
    jobRole: 'Java Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['integer overflow', 'binary search'],
  },
  {
    title: 'Implement a function to rotate an array right by k positions',
    description:
      'Rotate an array of length n right by k positions in place, including when k exceeds n.',
    answer:
      'For n > 0, reduce k modulo n. Reverse the entire array, reverse the first k elements, then reverse the remaining elements. An empty array requires no operation.',
    explanation:
      'The three reversals place each element at its destination while preserving within-part order. The algorithm takes O(n) time and O(1) extra space.',
    jobRole: 'Frontend Developer',
    interviewRound: 'online_assessment',
    difficulty: 'medium',
    concepts: ['arrays', 'reversal'],
  },
  {
    title: 'Explain how to make a recursive routine safe for deep input',
    description:
      'A recursive tree walk may overflow the call stack on a very deep tree. Describe a behavior-preserving alternative.',
    answer:
      'Replace recursive calls with an explicit stack or queue that stores pending nodes and any state needed after returning from a child. For postorder processing, store a visited/expanded flag or use a two-stack approach.',
    explanation:
      'An explicit collection moves traversal state from the bounded language call stack to managed data structures. The traversal still visits each node once and uses O(h) or O(n) auxiliary space depending on shape and method.',
    jobRole: 'Software Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['recursion', 'stacks', 'tree traversal'],
  },
  {
    title: 'Write a function to group records by a key',
    description:
      'Given a sequence of records and a key extractor, return groups of records sharing each extracted key while preserving order within each group.',
    answer:
      'Create a map from key to list. Scan records in input order, extract each key, create its list if absent, and append the record. Return or expose the map of groups.',
    explanation:
      'Appending in scan order preserves within-group order. Expected time is O(n) for n records with a hash map and space is O(n) for the grouped output.',
    jobRole: 'Data Analyst',
    interviewRound: 'technical',
    difficulty: 'easy',
    concepts: ['hash maps', 'grouping'],
  },
  {
    title: 'Design a producer-consumer buffer with a fixed capacity',
    description:
      'Describe the synchronization needed for multiple producers and consumers sharing a bounded buffer.',
    answer:
      'Protect buffer state with a mutex. Producers wait on a not-full condition while the buffer is full, insert under the lock, then signal not-empty. Consumers wait while empty, remove under the lock, then signal not-full. Always recheck conditions in a loop.',
    explanation:
      'Condition variables can wake spuriously or after another thread changes the state, so predicates must be checked again while holding the mutex. Separate conditions and signaling avoid busy-waiting and preserve the capacity invariant.',
    jobRole: 'Backend Developer',
    interviewRound: 'technical',
    difficulty: 'hard',
    concepts: ['concurrency', 'mutexes', 'condition variables'],
  },
  {
    title: 'Convert a nonnegative integer to binary digits',
    description:
      'Write a routine that returns the base-two representation of a nonnegative integer without using a built-in formatting function.',
    answer:
      'Return "0" for input zero. Otherwise repeatedly divide the value by 2, collecting each remainder, then reverse the collected remainders. Use integer division and ensure the result type can represent every intermediate value.',
    explanation:
      'Repeated division yields binary digits from least significant to most significant, so reversing them produces the usual representation. The algorithm takes O(log n) time and space proportional to the output length.',
    jobRole: 'Software Developer',
    interviewRound: 'online_assessment',
    difficulty: 'easy',
    concepts: ['integer arithmetic', 'number representation'],
  },
]);

addQuestions('dbms', [
  {
    title: 'Explain the purpose of database normalization',
    description:
      'What problems does normalization address, and how should a schema designer approach it?',
    answer:
      'Normalization organizes related facts into tables according to dependencies to reduce duplicated data and insertion, update, and deletion anomalies. Identify entities and keys, then decompose relations while preserving required dependencies and ensuring lossless joins.',
    explanation:
      'For example, storing a customer address redundantly on every order makes updates inconsistent. Normalization reduces that duplication, though practical systems may deliberately denormalize measured, read-heavy paths.',
    jobRole: 'Backend Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['normalization', 'data anomalies'],
  },
  {
    title: 'Distinguish a primary key from a unique constraint',
    description:
      'Compare a table’s primary key and a unique constraint, including nullability and purpose.',
    answer:
      'A primary key uniquely identifies each row and is non-null; a table has one primary-key constraint, potentially composed of multiple columns. A table may have multiple unique constraints, and their treatment of nulls depends on the database system.',
    explanation:
      'Both enforce uniqueness, but the primary key expresses the chosen row identity. SQL implementations differ in unique-null semantics, so portability requires checking the target DBMS.',
    jobRole: 'Backend Developer',
    interviewRound: 'technical',
    difficulty: 'easy',
    concepts: ['keys', 'constraints'],
  },
  {
    title: 'Describe the ACID properties of a transaction',
    description:
      'Define atomicity, consistency, isolation, and durability in the context of database transactions.',
    answer:
      'Atomicity means all-or-nothing; consistency means a committed transaction preserves defined constraints; isolation controls how concurrent transactions observe one another; durability means committed changes survive failures according to the system’s guarantees.',
    explanation:
      'ACID describes transaction guarantees, not a single implementation technique. Isolation levels vary in which anomalies they prevent, while durability commonly relies on logging and stable storage.',
    jobRole: 'Backend Developer',
    interviewRound: 'technical',
    difficulty: 'easy',
    concepts: ['transactions', 'ACID'],
  },
  {
    title: 'Compare clustered and nonclustered indexes',
    description:
      'Explain the general distinction between a clustered index and a secondary or nonclustered index.',
    answer:
      'A clustered index determines or closely corresponds to the physical or primary storage order of table rows, depending on the DBMS. A nonclustered index stores a separate search structure with references to rows. A table typically has only one clustered ordering but can have multiple secondary indexes.',
    explanation:
      'Clustered storage can make range access efficient but may add cost to inserts that disturb key order. Exact definitions and limits vary among database engines.',
    jobRole: 'Backend Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['indexes', 'storage layout'],
  },
  {
    title: 'Explain how a database index speeds up a lookup',
    description:
      'How can an index on a column reduce lookup work, and what costs does it introduce?',
    answer:
      'An index maintains an ordered or otherwise searchable structure mapping key values to row locations, allowing the engine to find matching rows without scanning every row. It consumes storage and adds work to inserts, updates, and deletes that affect indexed columns.',
    explanation:
      'An index is useful when its access cost is lower than a table scan for the query’s selectivity and shape. Too many or poorly chosen indexes can slow writes and increase maintenance overhead.',
    jobRole: 'Data Analyst',
    interviewRound: 'technical',
    difficulty: 'easy',
    concepts: ['indexes', 'query performance'],
  },
  {
    title: 'Explain a database deadlock and a prevention strategy',
    description:
      'What is a deadlock between transactions, and name a practical way to reduce its likelihood.',
    answer:
      'A deadlock occurs when transactions hold resources while waiting in a cycle for resources held by one another. Reduce risk by acquiring locks in a consistent order, keeping transactions short, and retrying transactions aborted by deadlock detection.',
    explanation:
      'Consistent lock ordering prevents circular wait when all participants follow the same order. Deadlock detection and victim rollback are still common safeguards because not all access patterns can be controlled.',
    jobRole: 'Backend Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['transactions', 'locking', 'deadlocks'],
  },
  {
    title: 'Compare optimistic and pessimistic concurrency control',
    description:
      'When might optimistic concurrency control be preferable to locking in advance?',
    answer:
      'Pessimistic control locks data before or during access to prevent conflicting changes. Optimistic control allows work to proceed and checks for conflicts at commit, often with a version column or timestamp. Optimistic control suits workloads where conflicts are uncommon and retries are affordable.',
    explanation:
      'Optimistic methods avoid lock waiting in low-conflict workloads but can waste work and cause retries under contention. Pessimistic locking can be more suitable when conflicts are frequent or expensive to resolve.',
    jobRole: 'Backend Developer',
    interviewRound: 'system_design',
    difficulty: 'medium',
    concepts: ['concurrency control', 'locking', 'versioning'],
  },
  {
    title: 'Explain a database transaction isolation anomaly',
    description:
      'Define a non-repeatable read and distinguish it from a dirty read.',
    answer:
      'A non-repeatable read occurs when a transaction reads the same row twice and sees a different committed value because another transaction updated it between reads. A dirty read observes data written by another transaction before that transaction commits.',
    explanation:
      'The anomalies describe different visibility problems. Whether they are possible depends on the DBMS and selected isolation level; stronger isolation generally imposes additional coordination or versioning costs.',
    jobRole: 'Backend Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['isolation levels', 'transaction anomalies'],
  },
  {
    title: 'Explain the difference between a view and a materialized view',
    description:
      'Compare a standard database view with a materialized view in terms of storage and freshness.',
    answer:
      'A standard view stores a query definition and generally computes results when queried. A materialized view stores query results and must be refreshed or incrementally maintained, so it can serve reads faster but may be stale between updates.',
    explanation:
      'The choice trades query-time computation for storage and refresh work. Refresh guarantees and incremental-update support vary by database.',
    jobRole: 'Data Analyst',
    interviewRound: 'technical',
    difficulty: 'easy',
    concepts: ['views', 'materialization'],
  },
  {
    title: 'What is a foreign key and what does it enforce?',
    description:
      'Explain the role of a foreign-key constraint between two relational tables.',
    answer:
      'A foreign key requires each non-null referencing value, or key tuple, to match a candidate key in the referenced table, subject to the constraint’s rules. It enforces referential integrity; actions such as cascade or restrict specify behavior on referenced-row changes.',
    explanation:
      'For example, an order’s customer identifier can reference an existing customer. Foreign keys prevent dangling references, while cascade behavior should be chosen carefully to avoid unintended deletions.',
    jobRole: 'Backend Developer',
    interviewRound: 'technical',
    difficulty: 'easy',
    concepts: ['foreign keys', 'referential integrity'],
  },
  {
    title: 'Explain why write-ahead logging is used',
    description:
      'What is the key ordering rule of write-ahead logging, and how does it support recovery?',
    answer:
      'Before a changed data page is written to its final location, the log records needed to redo or undo that change must be made durable. After a crash, recovery uses the log to reconstruct committed work and roll back incomplete work according to the database’s recovery design.',
    explanation:
      'Persisting log records first ensures the database has enough information to recover if a data-page write is interrupted. Exact redo, undo, and checkpoint behavior is engine-specific.',
    jobRole: 'Backend Developer',
    interviewRound: 'technical',
    difficulty: 'hard',
    concepts: ['write-ahead logging', 'recovery'],
  },
  {
    title: 'Compare horizontal and vertical partitioning',
    description:
      'How do horizontal and vertical partitioning divide a relation, and what workload can benefit?',
    answer:
      'Horizontal partitioning splits rows into subsets, often by range, list, or hash of a partition key. Vertical partitioning splits columns into groups, typically keeping the key in each group so they can be rejoined. Both can help targeted access and administration when queries align with the partitioning.',
    explanation:
      'A query that touches many partitions may gain little or incur extra coordination. Partitioning does not automatically improve performance; pruning, distribution, and workload patterns matter.',
    jobRole: 'Backend Developer',
    interviewRound: 'system_design',
    difficulty: 'medium',
    concepts: ['partitioning', 'schema design'],
  },
  {
    title: 'Explain the purpose of a database connection pool',
    description:
      'Why do application servers reuse a bounded pool of database connections instead of opening a new connection for every request?',
    answer:
      'A pool reuses established connections, limits concurrent database sessions, and avoids repeated setup and authentication costs. Applications should acquire connections for bounded work, return them reliably, and size the pool with database capacity in mind.',
    explanation:
      'Unbounded connection creation can exhaust database resources, while an oversized pool can increase contention. Pool limits and timeouts provide backpressure and expose overload instead of silently amplifying it.',
    jobRole: 'Backend Developer',
    interviewRound: 'system_design',
    difficulty: 'medium',
    concepts: ['connection pooling', 'resource management'],
  },
  {
    title: 'Explain a composite index and the leftmost-prefix principle',
    description:
      'For an index on columns (A, B, C), explain which common predicates can use its leading order efficiently.',
    answer:
      'The index is ordered first by A, then by B within each A value, then by C within each A-B pair. Predicates constraining A, or A and B, can generally use a leading prefix; a predicate only on C often cannot efficiently seek through this index by itself.',
    explanation:
      'Composite-index usability depends on the engine and query, but leading columns determine contiguous index ranges in a conventional B-tree. Column order should reflect filters, joins, ordering, and selectivity.',
    jobRole: 'Data Analyst',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['composite indexes', 'B-trees'],
  },
  {
    title: 'Explain a database checkpoint',
    description:
      'What is the purpose of a checkpoint in a database that uses recovery logging?',
    answer:
      'A checkpoint records a recovery boundary and coordinates persistence of relevant state, allowing crash recovery to focus on log records since an appropriate point rather than replaying the entire history.',
    explanation:
      'Checkpoints reduce recovery work but do not necessarily flush every page or make the log before the checkpoint immediately disposable. Details depend on the database recovery algorithm.',
    jobRole: 'Backend Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['recovery', 'logging', 'checkpoints'],
  },
]);

addQuestions('operating_systems', [
  {
    title: 'Compare a process and a thread',
    description:
      'Explain how a process differs from a thread in an operating system.',
    answer:
      'A process is an executing program with its own address space and resources. Threads are execution paths within a process; they share that process’s address space and many resources but have separate stacks, registers, and scheduling state.',
    explanation:
      'Threads can communicate efficiently through shared memory but require synchronization. Processes provide stronger isolation, while context-switch and communication costs depend on the operating system.',
    jobRole: 'Software Developer',
    interviewRound: 'technical',
    difficulty: 'easy',
    concepts: ['processes', 'threads'],
  },
  {
    title: 'Explain virtual memory and address translation',
    description:
      'How does virtual memory allow a process to use addresses independently of physical RAM locations?',
    answer:
      'The memory-management unit translates virtual addresses through page tables into physical frames, with a translation lookaside buffer caching recent mappings. The operating system manages mappings and can keep inactive pages on secondary storage.',
    explanation:
      'Per-process address spaces provide isolation and flexible mapping. A page fault occurs when a needed mapping is unavailable or access violates permissions; it is not always a disk read.',
    jobRole: 'Software Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['virtual memory', 'paging', 'MMU'],
  },
  {
    title: 'What is a page fault?',
    description:
      'Define a page fault and distinguish a valid demand-page fault from an invalid memory access.',
    answer:
      'A page fault occurs when an access cannot be completed using the current page-table state. If the address is valid but its page is not resident, the OS may load or map it and resume execution. If the address or access permission is invalid, the OS reports an error to the process.',
    explanation:
      'Faults are part of normal demand paging, but not every fault requires disk I/O. Permission violations and unmapped addresses are different from recoverable residency misses.',
    jobRole: 'Software Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['paging', 'memory protection'],
  },
  {
    title: 'Describe the four necessary conditions for deadlock',
    description:
      'List the conditions that must all hold for a resource deadlock to be possible.',
    answer:
      'The Coffman conditions are mutual exclusion, hold and wait, no preemption, and circular wait. Breaking at least one of these conditions prevents deadlock under the modeled resource system.',
    explanation:
      'Mutual exclusion means a resource is not shareable; hold and wait means a process retains resources while requesting more; no preemption means resources cannot be forcibly taken; circular wait forms a dependency cycle.',
    jobRole: 'Software Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['deadlocks', 'resource allocation'],
  },
  {
    title: 'Compare mutexes and semaphores',
    description:
      'Explain the difference between a mutex and a counting semaphore, and give a typical use for each.',
    answer:
      'A mutex provides mutual exclusion and generally has ownership: the thread that locks it must unlock it. A counting semaphore tracks a number of available permits and can coordinate access to a limited number of resources or signal events.',
    explanation:
      'A mutex protects a critical section; a semaphore can allow up to its permit count to proceed and may be signaled by a different thread. Specific API ownership rules vary.',
    jobRole: 'Backend Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['synchronization', 'mutexes', 'semaphores'],
  },
  {
    title: 'What is a race condition?',
    description:
      'Define a race condition and describe a way to prevent one when threads update shared state.',
    answer:
      'A race condition occurs when a result depends on the timing or interleaving of concurrent operations in an unintended way. Protect compound updates with a suitable mutex or use an appropriate atomic operation; alternatively, avoid shared mutable state.',
    explanation:
      'A statement such as incrementing a counter is typically a read-modify-write sequence and can lose updates when interleaved. Synchronization must protect the entire invariant, not just individual machine instructions.',
    jobRole: 'Backend Developer',
    interviewRound: 'technical',
    difficulty: 'easy',
    concepts: ['concurrency', 'shared state', 'synchronization'],
  },
  {
    title: 'Explain context switching and its cost',
    description:
      'What does an operating system do during a context switch, and why is switching not free?',
    answer:
      'The OS saves the current execution context, such as registers and scheduling state, and restores another task’s context. Switching consumes CPU time and can disrupt caches and translation lookaside buffers, so excessive switching reduces useful work.',
    explanation:
      'The precise saved state depends on hardware and scheduler design. Context switching enables multitasking, but the associated direct and indirect overhead matters under high concurrency.',
    jobRole: 'Software Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['scheduling', 'context switching'],
  },
  {
    title: 'Compare preemptive and cooperative scheduling',
    description:
      'How does preemptive scheduling differ from cooperative scheduling?',
    answer:
      'In preemptive scheduling, the OS can interrupt a running task and schedule another, often using timer interrupts. In cooperative scheduling, a task generally runs until it yields, blocks, or completes.',
    explanation:
      'Preemption improves responsiveness and prevents a well-behaved task from monopolizing the CPU, but requires safe synchronization. Cooperative systems are simpler in some contexts but depend on tasks yielding appropriately.',
    jobRole: 'Software Developer',
    interviewRound: 'technical',
    difficulty: 'easy',
    concepts: ['CPU scheduling', 'preemption'],
  },
  {
    title: 'Explain the producer-consumer problem',
    description:
      'State the key correctness requirements for a bounded producer-consumer buffer.',
    answer:
      'Producers must not insert when the buffer is full, consumers must not remove when it is empty, and concurrent access to buffer state must be synchronized. A mutex protects the buffer and condition variables or semaphores coordinate not-full and not-empty conditions.',
    explanation:
      'The protocol must preserve buffer bounds and avoid lost wakeups; condition predicates are checked in loops under the lock. Separate producer and consumer signaling can reduce unnecessary wakeups.',
    jobRole: 'Backend Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['synchronization', 'bounded buffers'],
  },
  {
    title: 'Compare paging and segmentation',
    description:
      'Compare paging and segmentation as memory-management schemes.',
    answer:
      'Paging divides virtual and physical memory into fixed-size pages and frames, avoiding external fragmentation but potentially causing internal fragmentation. Segmentation divides memory into variable-sized logical regions, which can reflect program structure but can suffer external fragmentation.',
    explanation:
      'Modern systems commonly use paging, while segmentation may appear in hardware or logical protection models. The terms describe different ways of dividing and mapping address spaces.',
    jobRole: 'Software Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['memory management', 'paging', 'segmentation'],
  },
  {
    title: 'What is thrashing in a virtual-memory system?',
    description:
      'Describe thrashing and one system-level response to it.',
    answer:
      'Thrashing occurs when processes spend a disproportionate amount of time servicing page faults rather than executing, often because their active working sets do not fit in available memory. The OS can reduce the degree of multiprogramming or allocate more frames to the affected working sets.',
    explanation:
      'When pages are repeatedly evicted and immediately needed again, paging activity can dominate CPU and I/O. Adding more concurrent processes can worsen the pressure rather than improve throughput.',
    jobRole: 'Software Developer',
    interviewRound: 'technical',
    difficulty: 'hard',
    concepts: ['virtual memory', 'working sets', 'page replacement'],
  },
  {
    title: 'Explain why a system call switches execution mode',
    description:
      'What is a system call, and how does it let a user program request a privileged operation safely?',
    answer:
      'A system call is a controlled interface through which a user process requests a kernel service. A trap or equivalent mechanism transfers execution to the kernel, which validates arguments and permissions before performing the operation and returning a result.',
    explanation:
      'User mode restricts direct access to privileged resources; the kernel mediates such access. A system call is not necessarily a full process context switch, though it does involve a controlled privilege transition.',
    jobRole: 'Software Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['system calls', 'privilege modes'],
  },
  {
    title: 'Compare round-robin and shortest-job-first scheduling',
    description:
      'How do round-robin and shortest-job-first scheduling differ, and what tradeoff does each make?',
    answer:
      'Round-robin gives each ready task a time quantum and rotates it to the back of the queue if it remains runnable, favoring responsiveness. Shortest-job-first selects the task with the least estimated CPU burst, which can reduce average waiting time when estimates are accurate but may starve long jobs.',
    explanation:
      'Round-robin depends on quantum choice: too small raises switching overhead, too large harms responsiveness. Shortest-job-first needs burst estimates and fairness safeguards in practical schedulers.',
    jobRole: 'Software Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['CPU scheduling', 'fairness'],
  },
  {
    title: 'Explain copy-on-write memory',
    description:
      'How does copy-on-write reduce the cost of duplicating a process address space?',
    answer:
      'The parent and child initially share read-only mappings of the same physical pages. When either attempts to write a shared page, a protection fault causes the OS to create a private copy for that process and update its mapping.',
    explanation:
      'Pages that are never modified need not be copied, which can make process creation more efficient. The memory remains logically private after a write even though physical pages were initially shared.',
    jobRole: 'Backend Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['virtual memory', 'process creation', 'copy-on-write'],
  },
  {
    title: 'Explain the role of a file system inode',
    description:
      'In a Unix-like file system, what information is generally associated with an inode, and what does a directory store?',
    answer:
      'An inode generally stores file metadata and references to file contents, but not the filename itself. A directory maps names to inode numbers or equivalent identifiers.',
    explanation:
      'Separating names from inode metadata allows multiple directory entries, such as hard links, to reference the same underlying file object. Exact metadata and allocation details vary by file system.',
    jobRole: 'Backend Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['file systems', 'inodes', 'directories'],
  },
]);

addQuestions('computer_networks', [
  {
    title: 'Compare TCP and UDP',
    description:
      'Describe the core service differences between TCP and UDP and one appropriate use for each.',
    answer:
      'TCP provides a reliable, ordered byte stream with connection management and congestion control. UDP sends independent datagrams without built-in delivery, ordering, or retransmission guarantees. TCP suits reliable streams; UDP suits applications that implement their own policy or prioritize message timing.',
    explanation:
      'Neither protocol is universally faster or better; requirements determine the choice. UDP applications must handle loss, ordering, and congestion responsibly when those properties matter.',
    jobRole: 'Backend Developer',
    interviewRound: 'technical',
    difficulty: 'easy',
    concepts: ['TCP', 'UDP', 'transport layer'],
  },
  {
    title: 'Explain the purpose of DNS',
    description:
      'What does the Domain Name System do when an application needs to connect to a hostname?',
    answer:
      'DNS resolves domain names to records such as IP addresses. A resolver checks applicable caches and, if necessary, queries DNS servers through the hierarchy to obtain a response that can be cached according to its time to live.',
    explanation:
      'DNS is a distributed naming system, not a guarantee that a returned address is reachable or that a hostname maps to only one address. Caching improves performance but means changes may take time to propagate.',
    jobRole: 'Backend Developer',
    interviewRound: 'phone_screen',
    difficulty: 'easy',
    concepts: ['DNS', 'name resolution'],
  },
  {
    title: 'Describe the TCP connection handshake',
    description:
      'Summarize the three-way handshake used to establish a TCP connection.',
    answer:
      'The initiator sends SYN with its initial sequence number; the responder replies with SYN-ACK acknowledging that number and providing its own; the initiator sends ACK acknowledging the responder’s sequence number.',
    explanation:
      'The exchange synchronizes sequence-number state in both directions and confirms reachability for the initial connection setup. It does not by itself encrypt traffic or authenticate the peer.',
    jobRole: 'Backend Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['TCP', 'handshake', 'sequence numbers'],
  },
  {
    title: 'What does a subnet mask represent?',
    description:
      'Explain how an IPv4 subnet mask separates the network prefix from the host portion of an address.',
    answer:
      'A subnet mask has contiguous one bits for the network prefix and zero bits for the host portion. Applying a bitwise AND between an address and its mask yields the network address; CIDR notation states the prefix length, such as /24.',
    explanation:
      'The prefix length determines how many leading bits define the network. A subnet’s usable-address rules vary by context, so one should not infer host counts without considering the addressing convention.',
    jobRole: 'Backend Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['IPv4', 'subnetting', 'CIDR'],
  },
  {
    title: 'Explain the purpose of ARP in IPv4 local networks',
    description:
      'When a host knows a neighbor’s IPv4 address on its local link, how does it discover the corresponding link-layer address?',
    answer:
      'It uses Address Resolution Protocol to broadcast a request for the IPv4 address on the local link. The owner responds with its link-layer address, which the sender can cache for a limited time.',
    explanation:
      'ARP resolves local-link IPv4 neighbors; a host sends packets for remote networks to its configured router instead of resolving the remote host directly. IPv6 uses Neighbor Discovery rather than ARP.',
    jobRole: 'Backend Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['ARP', 'IPv4', 'link layer'],
  },
  {
    title: 'Compare a router and a layer-two switch',
    description:
      'Distinguish the typical forwarding decisions of a layer-two Ethernet switch and an IP router.',
    answer:
      'A layer-two switch forwards Ethernet frames using MAC-address information within a broadcast domain or VLAN. A router forwards IP packets between networks using IP prefixes and a routing table.',
    explanation:
      'Modern devices may combine both functions, but the distinction is based on the forwarding information and network layer. Routers also commonly separate broadcast domains.',
    jobRole: 'Backend Developer',
    interviewRound: 'technical',
    difficulty: 'easy',
    concepts: ['switching', 'routing', 'network layers'],
  },
  {
    title: 'Explain HTTP status code classes',
    description:
      'What do the first digits of HTTP status codes 2xx, 3xx, 4xx, and 5xx indicate?',
    answer:
      '2xx indicates success, 3xx redirection or further action, 4xx a client-side request problem, and 5xx a server-side failure while handling an apparently valid request.',
    explanation:
      'The class communicates broad outcome, while the full code provides more detail. A 4xx response does not always mean the user alone caused the issue, and a 5xx response does not specify the underlying cause.',
    jobRole: 'Backend Developer',
    interviewRound: 'phone_screen',
    difficulty: 'easy',
    concepts: ['HTTP', 'status codes'],
  },
  {
    title: 'Explain TLS certificate validation',
    description:
      'At a high level, how does a client validate a server certificate during a TLS connection?',
    answer:
      'The client checks that the certificate is valid for the requested hostname, is within its validity period, chains to a trusted authority, and satisfies applicable key-usage and policy checks. TLS then uses the handshake to establish authenticated key material.',
    explanation:
      'Encryption without correct certificate validation can still permit impersonation. Trust-store configuration, revocation handling, and modern TLS details depend on client policy and protocol version.',
    jobRole: 'Backend Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['TLS', 'certificates', 'authentication'],
  },
  {
    title: 'Explain why HTTP is described as stateless',
    description:
      'What does stateless mean for HTTP, and how can an application maintain user sessions?',
    answer:
      'HTTP request semantics do not require the server to remember earlier requests to interpret each new request. Applications can associate requests using mechanisms such as cookies containing a session identifier, with session state stored server-side or in a protected token.',
    explanation:
      'Statelessness is a protocol property, not a claim that web servers never store state. Session mechanisms add application-level continuity and require careful expiry, security, and scaling choices.',
    jobRole: 'Full Stack Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['HTTP', 'sessions', 'cookies'],
  },
  {
    title: 'What is a content delivery network?',
    description:
      'Explain how a CDN can reduce latency for users fetching static content.',
    answer:
      'A content delivery network distributes cached content across geographically or topologically closer edge servers. Requests can be served from a nearby cache instead of repeatedly reaching the origin, subject to cache policy and freshness rules.',
    explanation:
      'A CDN can reduce round-trip distance and origin load, but cache invalidation, private content, and cache-key correctness must be managed. It does not guarantee every request is served from an edge cache.',
    jobRole: 'Full Stack Developer',
    interviewRound: 'system_design',
    difficulty: 'medium',
    concepts: ['CDN', 'caching', 'latency'],
  },
]);

addQuestions('object_oriented_programming', [
  {
    title: 'Explain encapsulation with a practical example',
    description:
      'What does encapsulation mean in object-oriented design, and how can a class apply it?',
    answer:
      'Encapsulation combines state and behavior behind a controlled interface. For example, a bank-account class can keep its balance private and expose deposit and withdrawal methods that validate amounts and preserve invariants.',
    explanation:
      'Clients use the public contract rather than changing internal fields arbitrarily. This protects invariants and lets implementation change without requiring callers to know its representation.',
    jobRole: 'Java Developer',
    interviewRound: 'technical',
    difficulty: 'easy',
    concepts: ['encapsulation', 'invariants'],
  },
  {
    title: 'Compare abstraction and encapsulation',
    description:
      'How are abstraction and encapsulation related, and how are they different?',
    answer:
      'Abstraction presents essential operations while hiding irrelevant detail. Encapsulation bundles state and behavior and controls access to the internal representation. Encapsulation is a common way to implement abstraction, but the terms describe different design concerns.',
    explanation:
      'An interface can express an abstraction without revealing implementation, while access control and private state provide encapsulation. A well-designed API communicates what callers can do, not how it is done.',
    jobRole: 'Java Developer',
    interviewRound: 'technical',
    difficulty: 'easy',
    concepts: ['abstraction', 'encapsulation'],
  },
  {
    title: 'Explain polymorphism through an interface',
    description:
      'How does interface-based polymorphism allow code to work with multiple implementations?',
    answer:
      'Code depends on an interface or abstract contract and invokes its operations through a reference to that contract. Different implementations can supply different behavior while remaining usable by the same caller.',
    explanation:
      'The caller is decoupled from concrete classes, enabling substitution and easier extension. Implementations must honor the interface’s behavioral expectations, not merely match its method signatures.',
    jobRole: 'Java Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['polymorphism', 'interfaces'],
  },
  {
    title: 'Compare method overloading and method overriding',
    description:
      'Distinguish method overloading from method overriding in a typical object-oriented language.',
    answer:
      'Overloading defines multiple methods with the same name but different parameter signatures, and the selected overload is generally determined at compile time. Overriding replaces an inherited virtual or overridable method implementation, with dispatch commonly determined by the runtime object.',
    explanation:
      'The exact rules depend on the language, particularly return types, visibility, and static methods. Overloading is compile-time signature selection; overriding supports runtime polymorphism.',
    jobRole: 'Java Developer',
    interviewRound: 'technical',
    difficulty: 'easy',
    concepts: ['overloading', 'overriding', 'polymorphism'],
  },
  {
    title: 'Explain composition over inheritance',
    description:
      'What does “favor composition over inheritance” recommend, and when might inheritance still be appropriate?',
    answer:
      'The guideline favors assembling behavior by holding and delegating to collaborator objects rather than using inheritance solely for code reuse. Inheritance is appropriate when a subtype genuinely satisfies the parent type’s contract and can be substituted wherever that type is expected.',
    explanation:
      'Composition often reduces coupling to a base-class hierarchy and permits behavior combinations. Inheritance can express a real subtype relationship, but violating substitutability makes callers fragile.',
    jobRole: 'Software Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['composition', 'inheritance', 'substitutability'],
  },
  {
    title: 'Describe the single-responsibility principle',
    description:
      'What does the single-responsibility principle suggest when designing a class?',
    answer:
      'A class should have one cohesive responsibility, often phrased as one reason to change. Separate responsibilities that evolve for unrelated reasons, while avoiding a mechanical rule that every method requires its own class.',
    explanation:
      'A class combining persistence, business rules, and presentation formatting can change for several independent reasons. Cohesion makes behavior easier to understand, test, and modify.',
    jobRole: 'Software Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['SOLID', 'cohesion'],
  },
  {
    title: 'Explain the Liskov substitution principle',
    description:
      'What should hold true for a subtype to be safely substitutable for its base type?',
    answer:
      'A subtype should preserve the behavioral contract expected of the base type. It should not strengthen preconditions, weaken postconditions, or violate invariants in ways that break valid base-type clients.',
    explanation:
      'Matching signatures is insufficient if behavior changes incompatibly. For example, a subtype that rejects inputs accepted by its base type can surprise callers that rely on the base contract.',
    jobRole: 'Software Developer',
    interviewRound: 'technical',
    difficulty: 'hard',
    concepts: ['SOLID', 'substitutability', 'contracts'],
  },
  {
    title: 'Compare an abstract class and an interface',
    description:
      'Give a general distinction between an abstract class and an interface, noting that language rules vary.',
    answer:
      'An abstract class can commonly provide shared state and implementation as well as abstract operations, and a class may inherit from it under the language’s inheritance rules. An interface primarily specifies a contract that types implement; some languages also allow default methods or static members.',
    explanation:
      'Interfaces support multiple independent contracts in many languages, while a base class can share implementation and state. Exact capabilities depend on the language and version.',
    jobRole: 'Java Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['abstract classes', 'interfaces'],
  },
  {
    title: 'Explain dependency inversion',
    description:
      'How does dependency inversion reduce coupling between high-level business logic and infrastructure?',
    answer:
      'Define abstractions around the policies needed by high-level logic, and make both high- and low-level modules depend on those abstractions. Infrastructure implementations can then be supplied through construction or another dependency-injection mechanism.',
    explanation:
      'Business rules no longer need to import or construct a concrete database or service client directly. This supports substitutable implementations and focused tests without requiring a specific framework.',
    jobRole: 'Backend Developer',
    interviewRound: 'system_design',
    difficulty: 'medium',
    concepts: ['SOLID', 'abstractions', 'dependency injection'],
  },
  {
    title: 'Describe the open-closed principle',
    description:
      'What does the open-closed principle mean for extending a software component?',
    answer:
      'A component should be open to new behavior through extension while stable existing code is closed to unnecessary modification. Interfaces, composition, or carefully designed extension points can enable this without requiring every change to alter a central conditional.',
    explanation:
      'The principle is a design goal, not a mandate to predict every future feature. Over-generalized extension mechanisms can add more complexity than a small, clear modification.',
    jobRole: 'Software Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['SOLID', 'extensibility'],
  },
  {
    title: 'Explain why immutable objects can simplify concurrent code',
    description:
      'What is an immutable object, and why can immutability help when objects are shared across threads?',
    answer:
      'An immutable object cannot change its observable state after construction. Shared readers need no synchronization to protect that state from mutation, provided construction safely publishes the object and referenced members are also handled appropriately.',
    explanation:
      'Immutability removes many write races and makes behavior easier to reason about. A final reference alone does not make the referenced object deeply immutable.',
    jobRole: 'Backend Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['immutability', 'concurrency'],
  },
  {
    title: 'Explain the purpose of a constructor',
    description:
      'What responsibilities should a constructor generally handle when creating an object?',
    answer:
      'A constructor establishes an object in a valid initial state, initializes required fields, and may validate constructor arguments. It should avoid exposing a partially initialized object or performing surprising long-running external work.',
    explanation:
      'Maintaining invariants from the moment an object is available reduces defensive checks throughout the rest of the code. Resource acquisition and complex setup may be clearer through explicit factories or lifecycle methods.',
    jobRole: 'Java Developer',
    interviewRound: 'technical',
    difficulty: 'easy',
    concepts: ['constructors', 'object invariants'],
  },
  {
    title: 'Explain the purpose of a factory method',
    description:
      'When can a factory method be preferable to calling a constructor directly?',
    answer:
      'A factory method centralizes object creation when it needs to choose an implementation, validate or normalize inputs, reuse instances, or give creation a descriptive name. It returns an abstraction when callers need not depend on a concrete class.',
    explanation:
      'Factories separate creation policy from use. They are useful when creation is nontrivial, but a factory is unnecessary ceremony when a direct constructor is clear and stable.',
    jobRole: 'Software Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['factory method', 'object creation'],
  },
  {
    title: 'Explain the observer pattern',
    description:
      'Describe the observer pattern and one concern in its implementation.',
    answer:
      'An observable subject maintains subscribers and notifies them when relevant state changes or events occur. Observers register and unregister; the design should define notification ordering, failure handling, and whether callbacks run synchronously.',
    explanation:
      'The pattern decouples event producers from interested consumers, but careless subscriptions can leak memory or create reentrant behavior. Event payloads should provide enough context without exposing mutable internals.',
    jobRole: 'Frontend Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['observer pattern', 'events'],
  },
  {
    title: 'Compare shallow and deep copying of an object',
    description:
      'What is the difference between a shallow copy and a deep copy when an object contains references to nested objects?',
    answer:
      'A shallow copy duplicates the outer object but typically retains references to the same nested objects. A deep copy recursively duplicates nested mutable state according to defined rules, so changes to copied nested objects do not affect the original.',
    explanation:
      'Deep copying can be expensive or incorrect for resources such as file handles, shared identities, and cyclic graphs. The copy semantics should match the object’s intended ownership model.',
    jobRole: 'Software Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['object copying', 'references', 'ownership'],
  },
]);

addQuestions('sql', [
  {
    title: 'Select employees earning above their department average',
    description:
      'Write SQL to return each employee whose salary is greater than the average salary of employees in that employee’s department. Assume table Employees(id, name, department_id, salary).',
    answer:
      '```sql\nSELECT e.id, e.name, e.department_id, e.salary\nFROM Employees AS e\nWHERE e.salary > (\n  SELECT AVG(e2.salary)\n  FROM Employees AS e2\n  WHERE e2.department_id = e.department_id\n);\n```',
    explanation:
      'The correlated subquery computes the average for the current employee’s department. AVG ignores null salary values; if null department identifiers should match one another, handle that case explicitly because equality with NULL is unknown.',
    jobRole: 'Data Analyst',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['correlated subqueries', 'aggregate functions'],
  },
  {
    title: 'Count orders for every customer including those with none',
    description:
      'Write a query to list every customer and their order count. Assume Customers(id, name) and Orders(id, customer_id).',
    answer:
      '```sql\nSELECT c.id, c.name, COUNT(o.id) AS order_count\nFROM Customers AS c\nLEFT JOIN Orders AS o ON o.customer_id = c.id\nGROUP BY c.id, c.name;\n```',
    explanation:
      'A left join preserves customers without matching orders. Counting a non-nullable order key yields zero for unmatched rows; COUNT(*) would count the preserved joined row and incorrectly yield one.',
    jobRole: 'Data Analyst',
    interviewRound: 'technical',
    difficulty: 'easy',
    concepts: ['LEFT JOIN', 'GROUP BY', 'COUNT'],
  },
  {
    title: 'Find duplicate email addresses',
    description:
      'Write SQL to return email values occurring more than once in a Users table.',
    answer:
      '```sql\nSELECT email\nFROM Users\nGROUP BY email\nHAVING COUNT(*) > 1;\n```',
    explanation:
      'GROUP BY forms one group per email value and HAVING filters groups after aggregation. Null grouping and collation behavior can affect what counts as a duplicate under a particular schema.',
    jobRole: 'Data Analyst',
    interviewRound: 'online_assessment',
    difficulty: 'easy',
    concepts: ['GROUP BY', 'HAVING', 'duplicates'],
  },
  {
    title: 'Return the third-highest distinct salary',
    description:
      'Write a portable-style query pattern to return the third-highest distinct salary from Employees, or no row if fewer than three distinct salaries exist.',
    answer:
      '```sql\nSELECT salary\nFROM (\n  SELECT DISTINCT salary\n  FROM Employees\n  WHERE salary IS NOT NULL\n  ORDER BY salary DESC\n  FETCH FIRST 3 ROWS ONLY\n) AS ranked\nORDER BY salary\nFETCH FIRST 1 ROW ONLY;\n```',
    explanation:
      'The inner query retains distinct non-null salaries in descending order; the outer query selects the smallest value among the top three, which is the third-highest. FETCH FIRST support and syntax vary; use the DBMS’s equivalent LIMIT or TOP form where needed.',
    jobRole: 'Data Analyst',
    interviewRound: 'online_assessment',
    difficulty: 'medium',
    concepts: ['DISTINCT', 'ordering', 'row limiting'],
  },
  {
    title: 'Find products that have never been ordered',
    description:
      'Write SQL to list products with no matching row in OrderItems. Assume Products(id, name) and OrderItems(product_id).',
    answer:
      '```sql\nSELECT p.id, p.name\nFROM Products AS p\nWHERE NOT EXISTS (\n  SELECT 1\n  FROM OrderItems AS oi\n  WHERE oi.product_id = p.id\n);\n```',
    explanation:
      'NOT EXISTS tests for absence of a matching row and is not affected by null values in unrelated selected columns. It expresses an anti-join without the NULL trap possible with NOT IN.',
    jobRole: 'Data Analyst',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['NOT EXISTS', 'anti-join', 'subqueries'],
  },
  {
    title: 'Compute a running total by account',
    description:
      'Write SQL to show each transaction and its cumulative amount per account ordered by transaction time and a unique transaction id. Assume Transactions(id, account_id, occurred_at, amount).',
    answer:
      '```sql\nSELECT id, account_id, occurred_at, amount,\n       SUM(amount) OVER (\n         PARTITION BY account_id\n         ORDER BY occurred_at, id\n         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW\n       ) AS running_total\nFROM Transactions;\n```',
    explanation:
      'The window partition resets the total per account, and the explicit row frame accumulates through the current ordered row. Including a unique tie-breaker makes the order deterministic when timestamps match.',
    jobRole: 'Data Analyst',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['window functions', 'running totals'],
  },
  {
    title: 'Return departments with at least five employees',
    description:
      'Write SQL to return department identifiers whose employee count is at least five.',
    answer:
      '```sql\nSELECT department_id\nFROM Employees\nGROUP BY department_id\nHAVING COUNT(*) >= 5;\n```',
    explanation:
      'WHERE filters individual rows before grouping; HAVING filters the grouped result using its aggregate count. If unassigned employees should be excluded, add `WHERE department_id IS NOT NULL`.',
    jobRole: 'Data Analyst',
    interviewRound: 'online_assessment',
    difficulty: 'easy',
    concepts: ['GROUP BY', 'HAVING', 'aggregation'],
  },
  {
    title: 'Update a row only when its current version matches',
    description:
      'Show an optimistic-concurrency SQL update for a document row with id, version, and content, incrementing the version only if the caller read the expected version.',
    answer:
      '```sql\nUPDATE Documents\nSET content = :new_content,\n    version = version + 1\nWHERE id = :id\n  AND version = :expected_version;\n```\nThe application checks the affected-row count: one means the update succeeded; zero means the row was missing or changed.',
    explanation:
      'The version predicate makes checking and updating atomic in one statement. A zero-row result signals a conflict that the application can report or resolve; placeholder syntax varies by driver.',
    jobRole: 'Backend Developer',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['UPDATE', 'optimistic concurrency', 'transactions'],
  },
  {
    title: 'Find each customer’s most recent order',
    description:
      'Write SQL to return at most one latest order per customer, breaking equal timestamps by the greatest order id. Assume Orders(id, customer_id, created_at).',
    answer:
      '```sql\nSELECT id, customer_id, created_at\nFROM (\n  SELECT o.*,\n         ROW_NUMBER() OVER (\n           PARTITION BY customer_id\n           ORDER BY created_at DESC, id DESC\n         ) AS row_num\n  FROM Orders AS o\n) AS ranked\nWHERE row_num = 1;\n```',
    explanation:
      'ROW_NUMBER assigns one deterministic rank per customer using timestamp and a unique tie-breaker. Customers with no orders do not appear; use a left join from Customers if they must be included.',
    jobRole: 'Data Analyst',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['window functions', 'ROW_NUMBER'],
  },
  {
    title: 'Explain WHERE versus HAVING with a grouped query',
    description:
      'In a query that filters source rows and then filters aggregate groups, when should WHERE and HAVING be used?',
    answer:
      'Use WHERE to filter individual input rows before grouping. Use HAVING to filter groups after GROUP BY, often using aggregate expressions such as COUNT(*) or SUM(amount).',
    explanation:
      'Filtering early can reduce rows that need aggregation, but a condition on an aggregate belongs in HAVING. SQL’s logical processing order explains why an aggregate result is not generally available to WHERE.',
    jobRole: 'Data Analyst',
    interviewRound: 'phone_screen',
    difficulty: 'easy',
    concepts: ['WHERE', 'HAVING', 'query processing'],
  },
  {
    title: 'Calculate monthly revenue from dated orders',
    description:
      'Write a query pattern to sum paid order amounts by calendar month. Assume Orders(paid_at, amount, status); syntax for extracting a month may vary by DBMS.',
    answer: `\`\`\`sql
SELECT EXTRACT(YEAR FROM paid_at) AS order_year,
       EXTRACT(MONTH FROM paid_at) AS order_month,
       SUM(amount) AS revenue
FROM Orders
WHERE status = 'paid'
  AND paid_at IS NOT NULL
GROUP BY EXTRACT(YEAR FROM paid_at),
         EXTRACT(MONTH FROM paid_at)
ORDER BY order_year, order_month;
\`\`\``,
    explanation:
      'Grouping by both year and month keeps, for example, January in different years separate. Date extraction functions vary; using the database’s date-truncation function is another common approach.',
    jobRole: 'Data Analyst',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['GROUP BY', 'date functions', 'SUM'],
  },
  {
    title: 'Find managers with direct reports using a self-join',
    description:
      'Write SQL to return employee names and the number of direct reports for employees with at least one report. Assume Employees(id, name, manager_id).',
    answer:
      '```sql\nSELECT m.id, m.name, COUNT(e.id) AS report_count\nFROM Employees AS m\nJOIN Employees AS e ON e.manager_id = m.id\nGROUP BY m.id, m.name;\n```',
    explanation:
      'This self-join matches each employee to their manager, and grouping aggregates reports per manager. An inner join naturally excludes employees with no direct reports.',
    jobRole: 'Data Analyst',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['self-join', 'GROUP BY'],
  },
  {
    title: 'Explain why parameterized SQL prevents injection',
    description:
      'How should an application safely use user-provided values in a SQL query?',
    answer:
      'Use parameterized statements or prepared statements, passing user values as parameters rather than concatenating them into SQL text. For dynamic identifiers that cannot be bound as values, select from a strict allowlist and quote according to the database rules.',
    explanation:
      'Parameters keep data separate from SQL syntax, preventing input from changing the query structure. Escaping by hand is error-prone, and parameters do not generally substitute table or column identifiers.',
    jobRole: 'Backend Developer',
    interviewRound: 'technical',
    difficulty: 'easy',
    concepts: ['parameterized queries', 'SQL injection prevention'],
  },
  {
    title: 'Explain the difference between UNION and UNION ALL',
    description:
      'Compare SQL UNION and UNION ALL when combining compatible result sets.',
    answer:
      'UNION combines the rows and removes duplicate result rows; UNION ALL combines rows while retaining duplicates. Both require compatible column counts and types in corresponding positions.',
    explanation:
      'Duplicate elimination can require extra sorting or hashing, so UNION ALL is often cheaper when duplicates are meaningful or already excluded. Use UNION only when set semantics are intended.',
    jobRole: 'Data Analyst',
    interviewRound: 'phone_screen',
    difficulty: 'easy',
    concepts: ['set operations', 'duplicate handling'],
  },
  {
    title: 'Select rows in a date range without excluding the final day',
    description:
      'For a timestamp column, show a reliable pattern to select all records on a given calendar day.',
    answer:
      'Use a half-open interval: `WHERE occurred_at >= :day_start AND occurred_at < :next_day_start`. Compute the next boundary in the relevant time zone, then bind both values.',
    explanation:
      'A half-open range includes every representable timestamp on the day without guessing a final fractional-second value. It can also allow an index on the timestamp column to be used more effectively than wrapping the column in a date function.',
    jobRole: 'Data Analyst',
    interviewRound: 'technical',
    difficulty: 'medium',
    concepts: ['date ranges', 'index-friendly predicates'],
  },
]);

addQuestions('aptitude_logical_reasoning', [
  {
    title: 'Determine the next number in a doubling sequence',
    description:
      'Find the next term in the sequence 3, 6, 12, 24, ... and explain the rule.',
    answer:
      'The next term is 48; each term is twice the preceding term.',
    explanation:
      'Check the ratio between consecutive terms: 6/3, 12/6, and 24/12 are all 2. A finite sequence can fit many rules, so this answer uses the simplest consistent pattern.',
    jobRole: 'Software Developer',
    interviewRound: 'online_assessment',
    difficulty: 'easy',
    concepts: ['number patterns', 'multiplication'],
  },
  {
    title: 'Calculate the average speed for an equal-distance journey',
    description:
      'A vehicle travels one equal-length leg at 60 km/h and the return leg at 40 km/h. What is its average speed for the whole trip?',
    answer:
      'The average speed is 48 km/h. If each leg has distance d, total distance is 2d and total time is d/60 + d/40 = d/24 hours, so average speed is 2d ÷ (d/24) = 48 km/h.',
    explanation:
      'Average speed is total distance divided by total time, not the arithmetic mean of the speeds when distances are equal. The harmonic mean applies in this equal-distance case.',
    jobRole: 'Software Developer',
    interviewRound: 'online_assessment',
    difficulty: 'medium',
    concepts: ['rates', 'weighted averages'],
  },
  {
    title: 'Find the probability of drawing an ace',
    description:
      'One card is drawn uniformly from a standard 52-card deck. What is the probability that it is an ace?',
    answer:
      'There are four aces among 52 equally likely cards, so the probability is 4/52 = 1/13.',
    explanation:
      'For equally likely outcomes, probability is favorable outcomes divided by total outcomes. This assumes a complete standard deck and a uniformly random draw.',
    jobRole: 'Data Analyst',
    interviewRound: 'online_assessment',
    difficulty: 'easy',
    concepts: ['probability', 'fractions'],
  },
  {
    title: 'Solve a work-rate problem with two workers',
    description:
      'Worker A completes a job alone in 6 hours and worker B in 3 hours. Assuming constant independent rates, how long do they take working together?',
    answer:
      'Their combined rate is 1/6 + 1/3 = 1/2 job per hour, so they complete one job in 2 hours.',
    explanation:
      'Work rates add when workers can work independently on the same task without interference. Time is the reciprocal of the combined rate.',
    jobRole: 'Software Developer',
    interviewRound: 'online_assessment',
    difficulty: 'easy',
    concepts: ['work rates', 'fractions'],
  },
  {
    title: 'Determine the angle between clock hands at 3:30',
    description:
      'What is the smaller angle between the hour and minute hands at 3:30?',
    answer:
      'The smaller angle is 75 degrees. The minute hand is at 180 degrees from 12; the hour hand has moved halfway from 3 to 4, to 105 degrees. Their difference is 75 degrees.',
    explanation:
      'The hour hand moves continuously, advancing 0.5 degrees per minute, so at 3:30 it is not exactly on 3. The difference between the two positions gives the smaller angle.',
    jobRole: 'Software Developer',
    interviewRound: 'online_assessment',
    difficulty: 'medium',
    concepts: ['angles', 'clock arithmetic'],
  },
  {
    title: 'Use a truth-table condition to infer a conclusion',
    description:
      'If every member of group A is in group B, and some members of group A are in group C, what must be true about groups B and C?',
    answer:
      'At least one member belongs to both B and C, because the stated members of A that are in C are also in B.',
    explanation:
      'The premise A ⊆ B and the existence of an element in A ∩ C imply that this element is in B ∩ C. This does not imply that every member of C is in B.',
    jobRole: 'Software Developer',
    interviewRound: 'online_assessment',
    difficulty: 'medium',
    concepts: ['set logic', 'logical deduction'],
  },
  {
    title: 'Find the remainder when a power is divided by a small modulus',
    description:
      'Find the remainder when 2^10 is divided by 7, and show a useful pattern.',
    answer:
      'The remainder is 2. Since 2^3 = 8 leaves remainder 1 modulo 7, 2^10 = 2^9 × 2 = (2^3)^3 × 2 leaves remainder 1 × 2 = 2.',
    explanation:
      'Powers modulo a fixed integer repeat because there are only finitely many remainders. Identifying a short cycle reduces large exponent calculations.',
    jobRole: 'Software Developer',
    interviewRound: 'online_assessment',
    difficulty: 'medium',
    concepts: ['modular arithmetic', 'remainders'],
  },
  {
    title: 'Calculate a percentage increase followed by a decrease',
    description:
      'A price increases by 20% and then decreases by 20%. Is it back to its starting value?',
    answer:
      'No. If the starting price is P, the result is 1.2P × 0.8 = 0.96P, which is 4% below the starting value.',
    explanation:
      'The decrease is applied to the increased amount, not the original base. Percentage changes multiply, so equal percentage increases and decreases do not generally cancel.',
    jobRole: 'Data Analyst',
    interviewRound: 'online_assessment',
    difficulty: 'easy',
    concepts: ['percentages', 'multiplicative change'],
  },
  {
    title: 'Determine the number of handshakes in a group',
    description:
      'If every pair among 8 people shakes hands exactly once, how many handshakes occur?',
    answer:
      'There are 8 × 7 / 2 = 28 handshakes.',
    explanation:
      'Each person can pair with seven others, yielding 8 × 7 ordered counts, but every handshake is counted twice. Dividing by two gives the number of unordered pairs.',
    jobRole: 'Software Developer',
    interviewRound: 'online_assessment',
    difficulty: 'easy',
    concepts: ['combinations', 'counting'],
  },
  {
    title: 'Find the missing value in an arithmetic progression',
    description:
      'Find the missing value in 5, 9, 13, __, 21, where terms follow a constant difference.',
    answer:
      'The missing value is 17. Consecutive terms differ by 4.',
    explanation:
      'An arithmetic progression adds the same difference each time: 5 + 4 = 9, 9 + 4 = 13, 13 + 4 = 17, and 17 + 4 = 21.',
    jobRole: 'Software Developer',
    interviewRound: 'online_assessment',
    difficulty: 'easy',
    concepts: ['sequences', 'arithmetic progressions'],
  },
  {
    title: 'Compare two ratios',
    description:
      'A team has 12 developers and 8 analysts. What is the simplified developer-to-analyst ratio, and what fraction of the team are developers?',
    answer:
      'The ratio is 12:8 = 3:2. There are 20 people total, so developers are 12/20 = 3/5 of the team.',
    explanation:
      'Simplify a ratio by dividing both terms by their greatest common divisor. A proportion of the whole uses the relevant count over the total, not just the two-part ratio’s first term.',
    jobRole: 'Data Analyst',
    interviewRound: 'online_assessment',
    difficulty: 'easy',
    concepts: ['ratios', 'fractions'],
  },
  {
    title: 'Reason about a two-step probability',
    description:
      'A fair coin is flipped twice. What is the probability of getting exactly one head?',
    answer:
      'The probability is 1/2. The equally likely outcomes are HH, HT, TH, and TT; HT and TH each contain exactly one head.',
    explanation:
      'There are two favorable outcomes out of four equally likely outcomes. The two orders are distinct because the flips are separate events.',
    jobRole: 'Software Developer',
    interviewRound: 'online_assessment',
    difficulty: 'easy',
    concepts: ['probability', 'sample spaces'],
  },
  {
    title: 'Solve a simple age relationship',
    description:
      'A parent is three times as old as a child. In 12 years, the parent will be twice the child’s age. Find their current ages.',
    answer:
      'The child is 12 and the parent is 36. If the child’s age is x, then 3x + 12 = 2(x + 12), giving x = 12.',
    explanation:
      'Represent both present ages with one variable and translate the future relationship carefully. Substitution verifies that in 12 years the ages are 48 and 24.',
    jobRole: 'Software Developer',
    interviewRound: 'online_assessment',
    difficulty: 'medium',
    concepts: ['linear equations', 'word problems'],
  },
  {
    title: 'Find the number of ways to arrange distinct items',
    description:
      'How many different linear arrangements can be made from five distinct books?',
    answer:
      'There are 5! = 5 × 4 × 3 × 2 × 1 = 120 arrangements.',
    explanation:
      'There are five choices for the first position, then four for the next, continuing to one. The multiplication rule gives the factorial.',
    jobRole: 'Software Developer',
    interviewRound: 'online_assessment',
    difficulty: 'easy',
    concepts: ['permutations', 'factorials'],
  },
  {
    title: 'Evaluate a conditional statement carefully',
    description:
      'A rule says, “If a request is valid, it is processed.” A request was not processed. Under classical logic, what can be inferred?',
    answer:
      'By modus tollens, the request was not valid, assuming the rule and observation are both true and “processed” has the same meaning in each statement.',
    explanation:
      'The implication P → Q and not Q imply not P. The converse error would be to infer validity from processing; that does not follow from the rule alone.',
    jobRole: 'Software Developer',
    interviewRound: 'online_assessment',
    difficulty: 'medium',
    concepts: ['propositional logic', 'modus tollens'],
  },
]);

addQuestions('hr_behavioral', [
  {
    title: 'Describe a time you resolved a disagreement on a team',
    description:
      'How would you answer a behavioral question about a disagreement with a teammate while showing collaboration rather than blame?',
    answer:
      'Use a specific example: explain the shared goal, the different viewpoints, how you listened and compared evidence or constraints, the decision or experiment agreed upon, and the outcome. State what you learned and give credit fairly.',
    explanation:
      'A concise situation-action-result structure keeps the answer concrete. Focus on your own actions, respectful communication, and measurable impact rather than portraying disagreement as a personal conflict.',
    jobRole: 'Software Developer',
    interviewRound: 'behavioral',
    difficulty: 'medium',
    concepts: ['conflict resolution', 'communication'],
  },
  {
    title: 'Explain how you prioritize competing deadlines',
    description:
      'A behavioral interviewer asks how you handle multiple urgent tasks. What should a strong answer demonstrate?',
    answer:
      'Give an example of clarifying deadlines and impact, identifying dependencies and risks, estimating effort, agreeing priorities with stakeholders, and communicating tradeoffs. Describe how you tracked progress and what you did when assumptions changed.',
    explanation:
      'The answer should show transparent decision-making rather than silently working longer or choosing by preference. A concrete outcome and a lesson make the process credible and reusable.',
    jobRole: 'Software Developer',
    interviewRound: 'behavioral',
    difficulty: 'medium',
    concepts: ['prioritization', 'stakeholder communication'],
  },
  {
    title: 'Describe a mistake you made and how you responded',
    description:
      'How can you discuss a professional mistake in a way that demonstrates accountability and learning?',
    answer:
      'Choose a genuine, bounded example. State your responsibility plainly, explain how you contained the impact and informed affected people, then describe the corrective action and the process change that reduced recurrence.',
    explanation:
      'Avoid blaming others or presenting a disguised strength as a failure. Interviewers learn more from timely ownership, impact mitigation, and specific follow-through than from claims of never making mistakes.',
    jobRole: 'Software Developer',
    interviewRound: 'behavioral',
    difficulty: 'medium',
    concepts: ['accountability', 'learning', 'incident response'],
  },
  {
    title: 'Explain how you respond to constructive feedback',
    description:
      'Give an approach for answering a question about receiving difficult feedback.',
    answer:
      'Describe the feedback and context without defensiveness, how you clarified expectations, what specific behavior you changed, and how you checked whether the change helped. If you disagreed, explain how you discussed evidence respectfully.',
    explanation:
      'A strong response demonstrates listening and action, not automatic agreement with every comment. Concrete follow-up shows that feedback became an observable improvement.',
    jobRole: 'Software Developer',
    interviewRound: 'behavioral',
    difficulty: 'easy',
    concepts: ['feedback', 'self-improvement'],
  },
  {
    title: 'Describe a project where you took initiative',
    description:
      'How should you explain taking initiative without overstating your role or dismissing teammates?',
    answer:
      'Describe a real need you noticed, how you verified it mattered, the scope you proposed, and the steps you personally took to move it forward. Explain the outcome and acknowledge collaborators who contributed.',
    explanation:
      'Initiative is strongest when tied to an understood problem and responsible action. Distinguishing your contribution from the team’s work keeps the account accurate and demonstrates collaboration.',
    jobRole: 'Software Developer',
    interviewRound: 'behavioral',
    difficulty: 'medium',
    concepts: ['initiative', 'ownership', 'teamwork'],
  },
  {
    title: 'Explain how you handle an unclear requirement',
    description:
      'A stakeholder gives an ambiguous feature request. What steps would you take before committing to an implementation?',
    answer:
      'Ask targeted questions about users, desired outcomes, constraints, edge cases, and success measures. Summarize assumptions in writing, propose examples or a small prototype, and confirm acceptance criteria before implementation.',
    explanation:
      'Clarifying the problem early prevents building to an unstated assumption. When uncertainty cannot be removed, document it, choose a reversible next step, and communicate the remaining risk.',
    jobRole: 'Full Stack Developer',
    interviewRound: 'behavioral',
    difficulty: 'medium',
    concepts: ['requirements gathering', 'communication'],
  },
  {
    title: 'Describe how you learn an unfamiliar technology',
    description:
      'What process can you describe when asked how you approach a technology you have not used before?',
    answer:
      'Start from the task and constraints, consult authoritative documentation, build a small focused experiment, and test assumptions. Apply the result incrementally, seek review on risky choices, and record what the team needs to maintain it.',
    explanation:
      'This approach balances learning with delivery and avoids adopting a tool based only on novelty. Mentioning limitations and maintainability shows sound engineering judgment.',
    jobRole: 'Software Developer',
    interviewRound: 'behavioral',
    difficulty: 'easy',
    concepts: ['learning agility', 'technical judgment'],
  },
  {
    title: 'Explain how you would raise a project risk',
    description:
      'You discover a credible risk that could delay a project. How do you communicate it constructively?',
    answer:
      'Share the risk early with the people who can act, describe evidence and likely impact, distinguish facts from uncertainty, and propose mitigation options with tradeoffs. Agree on an owner and revisit the risk as new information arrives.',
    explanation:
      'Early, actionable communication gives the team more choices than a late surprise. Avoid presenting a possibility as certainty; update estimates transparently as the risk changes.',
    jobRole: 'Backend Developer',
    interviewRound: 'behavioral',
    difficulty: 'medium',
    concepts: ['risk management', 'communication'],
  },
  {
    title: 'Describe a time you improved a process',
    description:
      'How can you answer a question about improving a team process with evidence rather than vague claims?',
    answer:
      'Explain the recurring problem, how you measured or observed its impact, the small change you proposed, how the team evaluated it, and the result. Include whether the improvement lasted and what you would adjust next time.',
    explanation:
      'A before-and-after measure or specific example makes the claimed benefit concrete. Acknowledge costs and team input instead of implying that every process change was solely your decision.',
    jobRole: 'Software Developer',
    interviewRound: 'behavioral',
    difficulty: 'medium',
    concepts: ['process improvement', 'measurement'],
  },
  {
    title: 'Explain how you ensure quality under time pressure',
    description:
      'A deadline is close. How would you balance delivery speed with software quality?',
    answer:
      'Clarify the minimum user outcome and non-negotiable safety or correctness requirements. Reduce scope rather than hide risk, use focused tests and review for changed behavior, communicate known limitations, and schedule follow-up work explicitly.',
    explanation:
      'Quality is not all-or-nothing: a smaller, reliable delivery is often safer than an untested broad change. The answer should show deliberate tradeoffs and transparent risk ownership.',
    jobRole: 'Software Developer',
    interviewRound: 'behavioral',
    difficulty: 'medium',
    concepts: ['quality', 'scope management', 'testing'],
  },
  {
    title: 'Describe how you supported a teammate',
    description:
      'How can you give a concrete example of helping a teammate while maintaining shared ownership?',
    answer:
      'Describe what obstacle the teammate faced, how you asked what support would help, the specific assistance you provided, and how you kept responsibilities clear. Explain the shared outcome and what you learned about working together.',
    explanation:
      'Useful support strengthens the team without taking over or obscuring ownership. A specific result and respectful framing make the example more informative than a general claim of being helpful.',
    jobRole: 'Software Developer',
    interviewRound: 'behavioral',
    difficulty: 'easy',
    concepts: ['teamwork', 'mentoring', 'collaboration'],
  },
  {
    title: 'Explain how you approach an unexpected production issue',
    description:
      'A behavioral interviewer asks about responding to a production incident. What elements should your example cover?',
    answer:
      'Describe how you assessed impact, communicated with the incident lead and affected stakeholders, used evidence to mitigate or roll back safely, and verified recovery. Then explain the blameless follow-up that addressed root causes and prevention.',
    explanation:
      'Incident response prioritizes user impact and safe restoration over individual blame. Distinguish immediate mitigation from later root-cause work, and avoid revealing confidential details.',
    jobRole: 'Backend Developer',
    interviewRound: 'behavioral',
    difficulty: 'hard',
    concepts: ['incident response', 'ownership', 'reliability'],
  },
  {
    title: 'Explain how you communicate technical ideas to nontechnical partners',
    description:
      'How would you explain a technical tradeoff to a stakeholder who does not work in software?',
    answer:
      'Begin with the stakeholder’s goal, explain options in terms of user or business impact, time, risk, and reversibility, and avoid unexplained jargon. Confirm understanding and invite questions before recommending a path.',
    explanation:
      'Clear communication translates technical details without hiding uncertainty. A recommendation should make tradeoffs visible so the decision-maker can weigh them against priorities.',
    jobRole: 'Full Stack Developer',
    interviewRound: 'behavioral',
    difficulty: 'medium',
    concepts: ['communication', 'stakeholder management'],
  },
  {
    title: 'Describe a time you changed your mind based on evidence',
    description:
      'How should you answer a question about revising a technical opinion?',
    answer:
      'Describe your original hypothesis, the new evidence or test result, how you evaluated it, and the decision you changed. Explain how you communicated the change and what the result taught you.',
    explanation:
      'Changing a view in response to evidence demonstrates learning rather than inconsistency. Be specific about what evidence mattered and avoid presenting the final choice as inevitable in hindsight.',
    jobRole: 'Software Developer',
    interviewRound: 'behavioral',
    difficulty: 'medium',
    concepts: ['critical thinking', 'adaptability'],
  },
  {
    title: 'Explain how you define success for a technical task',
    description:
      'Before starting a task, how do you determine what successful completion means?',
    answer:
      'Translate the request into observable outcomes, acceptance criteria, constraints, and relevant quality measures such as correctness, performance, accessibility, or reliability. Confirm the criteria with stakeholders and note what is out of scope.',
    explanation:
      'Explicit success criteria align implementation and review, making completion verifiable. The appropriate measures depend on the task; listing every possible metric is less useful than selecting relevant ones.',
    jobRole: 'Software Developer',
    interviewRound: 'behavioral',
    difficulty: 'easy',
    concepts: ['goal setting', 'acceptance criteria'],
  },
]);

export const COMPANY_QUESTION_DATA = questionGroups.map((question, index) => {
  const {
    category,
    title,
    description,
    answer,
    explanation,
    jobRole,
    interviewRound,
    difficulty,
    concepts,
  } = question;

  return {
    companySlug: companySlugs[index % companySlugs.length],
    title,
    description,
    answer,
    explanation,
    jobRole,
    interviewRound,
    difficulty,
    category,
    concepts,
  };
});
