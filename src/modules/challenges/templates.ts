//CR-02: premade challenges a Guild Master starts from. Every field can be edited before publishing.
export type Metric = "REVIEWS" | "PRAISE" | "DEEP_REVIEWS" | "FAST_RESOLVES" | "HELPFUL" | "COINS";
export type Kind = "GOAL" | "CODING" | "REVIEW" | "BOSS";
export type Bug = { lines: number[]; label: string };
export type Template = {
  key: string;
  kind: Kind;
  scope: "PERSONAL" | "GUILD";
  title: string;
  description: string;
  metric?: Metric;
  target?: number;
  xpReward: number;
  days: number;
  language?: "c" | "cpp";
  code?: string;
  context?: string;
  bugs?: Bug[];
};

//What each goal counts, in words a student understands
export const METRICS: Record<Metric, { label: string; unit: string }> = {
  REVIEWS: { label: "Reviews completed", unit: "reviews" },
  PRAISE: { label: "Praise comments written", unit: "praise comments" },
  DEEP_REVIEWS: { label: "Reviews of 50+ words", unit: "detailed reviews" },
  FAST_RESOLVES: { label: "Quests resolved within 48 hours of review", unit: "fast resolves" },
  HELPFUL: { label: "Reviews rated helpful", unit: "helpful ratings" },
  COINS: { label: "Thank-you coins received", unit: "coins" },
};

export const KIND_LABEL: Record<Kind, string> = { GOAL: "Goal", CODING: "Coding challenge", REVIEW: "Review challenge", BOSS: "Boss battle" };

//Limits that keep XP sane whatever a Guild Master types
export const CHALLENGE_LIMITS = { maxXp: 100, maxDays: 28, maxTarget: 50, maxBugs: 10 };

//Boss battles: wrong guesses allowed per student, and how much a strike must explain
export const BOSS = { missesAllowed: 3, minWords: 6 };

export const TEMPLATES: Template[] = [
  { key: "review-sprint", kind: "GOAL", scope: "PERSONAL", title: "Review Sprint", description: "Finish 3 peer reviews this week. Every review you finish helps a classmate move forward.", metric: "REVIEWS", target: 3, xpReward: 30, days: 7 },
  { key: "kind-words", kind: "GOAL", scope: "PERSONAL", title: "Kind Words", description: "Write 5 praise comments. Pointing out what works is as useful as pointing out what doesn't.", metric: "PRAISE", target: 5, xpReward: 20, days: 7 },
  { key: "deep-dive", kind: "GOAL", scope: "PERSONAL", title: "Deep Dive", description: "Write 2 reviews of 50 words or more. Explain why something matters and how to fix it.", metric: "DEEP_REVIEWS", target: 2, xpReward: 25, days: 7 },
  { key: "fast-fixer", kind: "GOAL", scope: "PERSONAL", title: "Fast Fixer", description: "Resolve 2 of your quests within 48 hours of getting their review.", metric: "FAST_RESOLVES", target: 2, xpReward: 25, days: 14 },
  { key: "helpful-hand", kind: "GOAL", scope: "PERSONAL", title: "Helpful Hand", description: "Get 2 of your reviews rated helpful by the classmates you reviewed.", metric: "HELPFUL", target: 2, xpReward: 30, days: 14 },
  { key: "coin-collector", kind: "GOAL", scope: "PERSONAL", title: "Golden Comments", description: "Receive 3 thank-you coins for comments that helped someone.", metric: "COINS", target: 3, xpReward: 25, days: 14 },
  { key: "guild-effort", kind: "GOAL", scope: "GUILD", title: "Guild Effort", description: "Together, the Guild finishes 15 reviews this week. Everyone who helps gets the reward.", metric: "REVIEWS", target: 15, xpReward: 20, days: 7 },
  { key: "praise-parade", kind: "GOAL", scope: "GUILD", title: "Praise Parade", description: "Together, the Guild writes 20 praise comments this week. Everyone who writes one gets the reward.", metric: "PRAISE", target: 20, xpReward: 15, days: 7 },
  {
    key: "reverse-list", kind: "CODING", scope: "PERSONAL", title: "Reverse a Linked List", language: "c", xpReward: 30, days: 7,
    description: "Write Node *reverse(Node *head) that reverses a singly linked list in place and returns the new head. Add a short main() that builds a list of 5 numbers, reverses it, and prints it.",
  },
  {
    key: "palindrome", kind: "CODING", scope: "PERSONAL", title: "Palindrome Checker", language: "c", xpReward: 25, days: 7,
    description: "Write int is_palindrome(const char *s) that returns 1 if s reads the same both ways, ignoring upper and lower case. Show three test calls in main().",
  },
  {
    key: "int-stack", kind: "CODING", scope: "PERSONAL", title: "Stack Class", language: "cpp", xpReward: 35, days: 10,
    description: "Write a class IntStack backed by a fixed-size array with push, pop, peek, and isEmpty. Overflow and underflow must not crash the program.",
  },
  {
    key: "grade-report", kind: "CODING", scope: "PERSONAL", title: "Grade Report with Structs", language: "c", xpReward: 25, days: 7,
    description: "Define struct Student { char name[32]; int grades[5]; }, fill in 3 students, then print each student's average and whether they pass (75 and up).",
  },
  {
    key: "leaky-buffer", kind: "REVIEW", scope: "PERSONAL", title: "The Leaky Buffer", language: "c", xpReward: 20, days: 7,
    description: "Review this function like a real quest. Score it and comment on every problem you find.",
    context: "Builds a greeting for any name and prints it three times.",
    code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

char *greet(const char *name) {
    char *msg = malloc(16);
    strcpy(msg, "Hello, ");
    strcat(msg, name);
    return msg;
}

int main(void) {
    for (int i = 0; i < 3; i++) {
        printf("%s\\n", greet("Guildmate"));
    }
    return 0;
}`,
  },
  {
    key: "shadow-counter", kind: "REVIEW", scope: "PERSONAL", title: "The Shadow Counter", language: "cpp", xpReward: 20, days: 7,
    description: "Review this C++ function. It compiles, but does it work? Score it and comment on what you find.",
    context: "Counts how many scores are above the limit.",
    code: `#include <iostream>
#include <vector>

int countAbove(const std::vector<int>& v, int limit) {
    int count = 0;
    for (int i = 0; i < v.size(); i++) {
        int count = 0;
        if (v[i] > limit) count++;
    }
    return count;
}

int main() {
    std::vector<int> scores = {80, 95, 60, 100};
    std::cout << countAbove(scores, 75) << std::endl;
}`,
  },
  {
    key: "segfault-dragon", kind: "BOSS", scope: "GUILD", title: "The Segfault Dragon", language: "c", xpReward: 40, days: 7,
    description: "Five bugs are hiding in this program. Find a bug, name its line, and explain it to strike the dragon. When the Guild finds all five, everyone who landed a hit shares the loot.",
    context: "Builds a list of scores and copies a name, then prints them.",
    code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int *make_scores(int n) {
    int scores[n];
    for (int i = 0; i <= n; i++) {
        scores[i] = i * 10;
    }
    return scores;
}

char *copy_name(const char *name) {
    char *buf = malloc(strlen(name));
    strcpy(buf, name);
    return buf;
}

int main(void) {
    int *s = make_scores(5);
    char *who = copy_name("Guildmate");
    printf("%s scored %d\\n", who, s[2]);
    if (s[0] = 0) {
        printf("First score is zero\\n");
    }
    return 0;
}`,
    bugs: [
      { lines: [7, 8], label: "The loop runs while i <= n, so it writes one element past the end of the array." },
      { lines: [6, 10], label: "It returns a pointer to a local array, which no longer exists once the function returns." },
      { lines: [14], label: "malloc(strlen(name)) leaves no room for the '\\0' that strcpy writes." },
      { lines: [23], label: "s[0] = 0 assigns instead of comparing; it should be ==." },
      { lines: [21, 26], label: "who is never freed, so the copied name leaks." },
    ],
  },
  {
    key: "average-ogre", kind: "BOSS", scope: "GUILD", title: "The Average Ogre", language: "cpp", xpReward: 35, days: 7,
    description: "Four bugs guard this grade calculator. Name the line and explain the bug to land a hit. Defeat the ogre together and everyone who hit it shares the loot.",
    context: "Averages a list of scores and turns an average into a letter grade.",
    code: `#include <iostream>
#include <vector>
#include <string>

double average(const std::vector<int>& v) {
    int sum = 0;
    for (size_t i = 1; i < v.size(); i++) {
        sum += v[i];
    }
    return sum / v.size();
}

std::string grade(double avg) {
    if (avg > 90) return "A";
    if (avg > 80) return "B";
    if (avg > 75) return "C";
}

int main() {
    std::vector<int> scores;
    std::cout << average(scores) << std::endl;
    std::cout << grade(75) << std::endl;
}`,
    bugs: [
      { lines: [7], label: "The loop starts at 1, so the first score is never added." },
      { lines: [10], label: "sum / v.size() is integer division, so the decimals are lost before it becomes a double." },
      { lines: [20, 21], label: "average() is called on an empty vector, which divides by zero." },
      { lines: [16, 17], label: "grade() can reach the end without returning anything, which is undefined behaviour." },
    ],
  },
];

//"7, 8: the loop runs one past the end" -> { lines: [7, 8], label }. One bug per line of text.
export function parseBugs(text: string, codeLines: number): Bug[] | string {
  const out: Bug[] = [];
  for (const raw of text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)) {
    const m = raw.match(/^([\d\s,]+)[:|-]\s*(.{5,300})$/);
    if (!m) return `Write each bug as "line numbers: what is wrong", e.g. "7, 8: the loop runs one past the end". This line doesn't fit: ${raw.slice(0, 60)}`;
    const lines = [...new Set(m[1].split(/[\s,]+/).filter(Boolean).map(Number))];
    if (lines.some((n) => !Number.isInteger(n) || n < 1 || n > codeLines)) return `Line numbers must be between 1 and ${codeLines}, the length of the code. Check: ${raw.slice(0, 60)}`;
    out.push({ lines, label: m[2].trim() });
  }
  if (out.length === 0) return "List at least one planted bug.";
  if (out.length > CHALLENGE_LIMITS.maxBugs) return `A boss can hide ${CHALLENGE_LIMITS.maxBugs} bugs at most.`;
  return out;
}

export const bugsToText = (bugs: Bug[] = []) => bugs.map((b) => `${b.lines.join(", ")}: ${b.label}`).join("\n");

export const templateFor = (key: string) => TEMPLATES.find((t) => t.key === key);
