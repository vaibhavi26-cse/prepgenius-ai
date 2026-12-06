import { q } from "./helpers.js";

export default {
  subject: "aptitude",
  modules: [
    { name: "Module 1: Quantitative Aptitude", order: 1 },
    { name: "Module 2: Logical Reasoning", order: 2 },
  ],
  notes: [
    { module: 0, subtopic: "Percentages and profit-loss", title: "Percentages, Profit and Loss", body: `## Percentage basics
- x% of y = (x / 100) × y
- Percentage change = (change / original) × 100
- Successive changes of a% and b%: net change = a + b + (ab / 100)

## Profit and loss
- Profit = SP − CP; Loss = CP − SP
- Profit % = (Profit / CP) × 100
- SP = CP × (100 + profit%) / 100
- With discount: SP = marked price × (100 − discount%) / 100

## Example
A shirt marked ₹1000 is sold at 20% discount, gaining 10%. CP = 800 / 1.10 ≈ ₹727.27.

## Shortcut
A fraction-to-percentage table helps: 1/2 = 50%, 1/3 = 33.33%, 1/4 = 25%, 1/5 = 20%, 1/8 = 12.5%.` },
    { module: 0, subtopic: "Time, speed and work", title: "Time-Speed-Distance and Time-Work", body: `## Speed, time, distance
- Distance = Speed × Time
- km/h to m/s: multiply by 5/18. m/s to km/h: multiply by 18/5.
- Average speed for equal distances at speeds a and b = 2ab / (a + b)
- Relative speed: add speeds when moving towards each other, subtract when moving in the same direction.
- Train crossing a pole: time = length / speed. Crossing a platform: time = (train + platform length) / speed.

## Time and work
- If A finishes in a days, A's one-day work = 1/a.
- Together: 1/a + 1/b per day, so days = ab / (a + b).
- Work = Efficiency × Time. Higher efficiency means fewer days.

## Example
A takes 10 days, B takes 15 days. Together: 10 × 15 / 25 = 6 days.` },
    { module: 1, subtopic: "Series and coding", title: "Number Series and Coding-Decoding", body: `## Number series
Look for the pattern:
- **Constant difference:** 5, 9, 13, 17 (+4)
- **Growing difference:** 2, 6, 12, 20, 30 (+4, +6, +8, +10)
- **Multiply:** 3, 6, 12, 24 (×2)
- **Squares / cubes:** 1, 4, 9, 16, 25
- **Alternating:** two series mixed together

## Coding-decoding
- **Letter shift:** CODE → DPEF (+1 each letter).
- **Reverse:** CODE → EDOC.
- Use the alphabet positions: A=1, B=2 … Z=26. Position of a letter from the end = 27 − position from the start.

## Tip
Write the alphabet with numbers once on your rough sheet. It saves time.` },
    { module: 1, subtopic: "Reasoning", title: "Blood Relations, Directions and Syllogisms", body: `## Blood relations
Draw a small family tree. Use symbols: male □, female ○, = for marriage. Read the statements one by one and place each person.

Key terms: father's brother = paternal uncle; mother's brother = maternal uncle; mother's mother = maternal grandmother; brother's wife = sister-in-law.

## Directions
Draw a compass (N, E, S, W). For distance, use Pythagoras: a 3 km east and 4 km north walk ends 5 km from the start in a straight line.

## Syllogisms
Use Venn diagrams.
- "All A are B" → circle A inside circle B.
- "Some A are B" → the circles overlap.
- "No A is B" → separate circles.
A conclusion is valid only if it is true in **every** possible diagram.` },
  ],
  quizzes: [
    { module: 0, title: "Quantitative Quiz", difficulty: "Easy", time: "6 min", qs: [
      q("What is 20% of 450?", ["80", "90", "100", "120"], 1),
      q("A trader buys at ₹200 and sells at ₹250. Profit %?", ["20%", "25%", "30%", "50%"], 1),
      q("Convert 72 km/h to m/s.", ["10", "15", "20", "25"], 2),
      q("A and B can do a job in 12 and 6 days. Together they take…", ["3 days", "4 days", "6 days", "9 days"], 1),
      q("The average of 10, 20, 30, 40, 50 is…", ["25", "30", "35", "40"], 1),
    ] },
    { module: 1, title: "Reasoning Quiz", difficulty: "Easy", time: "6 min", qs: [
      q("Find the next term: 3, 6, 12, 24, ?", ["30", "36", "48", "60"], 2),
      q("If CAT is coded as DBU (each letter +1), DOG is coded as…", ["EPH", "ENH", "EPG", "DPH"], 0),
      q("Pointing to a man, Riya says 'He is the son of my mother's only brother.' How is he related to Riya?", ["Cousin", "Brother", "Uncle", "Nephew"], 0),
      q("A walks 3 km east and then 4 km north. Straight-line distance from start?", ["5 km", "6 km", "7 km", "12 km"], 0),
      q("All cats are animals. All animals are living. Conclusion: All cats are living. This is…", ["Valid", "Invalid", "Cannot say", "Partly valid"], 0),
    ] },
  ],
  mcqs: [
    { module: 0, title: "Aptitude Practice MCQ Set", difficulty: "Medium", time: "8 min", qs: [
      q("Find the simple interest on ₹5000 at 8% per annum for 2 years.", ["₹600", "₹800", "₹900", "₹1000"], 1),
      q("The ratio of two numbers is 4:7 and their sum is 110. The smaller number is…", ["40", "44", "50", "66"], 0),
      q("A train 150 m long passes a pole in 15 s. Its speed in km/h is…", ["30", "36", "40", "54"], 1),
      q("The compound interest on ₹1000 at 10% for 2 years (yearly) is…", ["₹200", "₹210", "₹220", "₹121"], 1),
      q("The LCM of 8, 12 and 18 is…", ["36", "48", "72", "144"], 2),
    ] },
  ],
  mock: { title: "Aptitude Full Mock Test 1", duration: 20, qs: [
    q("What is 35% of 600?", ["180", "200", "210", "240"], 2),
    q("A product costing ₹400 is sold at a 25% profit. Selling price?", ["₹450", "₹475", "₹500", "₹525"], 2),
    q("Two trains 100 m and 150 m long run in opposite directions at 36 km/h and 54 km/h. Time to cross each other?", ["8 s", "10 s", "12 s", "15 s"], 1),
    q("A can do a work in 20 days, B in 30 days. Both work together for 6 days. Fraction of work left?", ["1/2", "1/3", "2/5", "3/5"], 0),
    q("Find the missing number: 5, 11, 23, 47, ?", ["71", "89", "95", "99"], 2),
    q("The average age of 5 people is 24. A 6th person aged 30 joins. New average?", ["25", "26", "27", "28"], 0),
    q("If x + y = 12 and xy = 35, then x² + y² = ?", ["64", "74", "84", "94"], 1),
    q("A boat goes 12 km downstream in 1 hour and returns upstream in 2 hours. Speed in still water?", ["3 km/h", "6 km/h", "9 km/h", "12 km/h"], 2),
    q("How many ways can 4 different books be arranged on a shelf?", ["12", "16", "24", "64"], 2),
    q("A card is drawn from a standard deck. Probability that it is a king?", ["1/13", "1/26", "1/52", "4/13"], 0),
  ] },
  interview: [
    { module: 0, difficulty: "Easy", question: "How do you solve percentage questions quickly?", answer: "Convert the percentage to a fraction (25% = 1/4, 12.5% = 1/8, 20% = 1/5) and use mental maths. For successive changes use a + b + ab/100. Practise the fraction-to-percentage table until it is automatic." },
    { module: 0, difficulty: "Medium", question: "What is the shortcut for time and work problems with two workers?", answer: "If A takes a days and B takes b days, together they take ab / (a + b) days. Alternatively take the LCM of the days as the total work units and compare daily units." },
    { module: 1, difficulty: "Easy", question: "How do you approach number series questions?", answer: "Check the differences first (constant, increasing, alternating). If that fails, check ratios, squares and cubes, or two alternating series. Test your pattern on every term before answering." },
    { module: 1, difficulty: "Medium", question: "How do you handle a blood-relation puzzle?", answer: "Draw a family tree with symbols for gender and marriage. Add one statement at a time, starting from the person given most information, and read the relation off the tree at the end." },
    { module: 1, difficulty: "Medium", question: "What is your strategy for a timed aptitude test with negative marking?", answer: "Do a first pass solving the questions you are sure about, skip the long ones, then return to the skipped ones. Guess only when you can eliminate at least two options. Keep an eye on the section time limits." },
  ],
};
