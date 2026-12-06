import { parseDocument } from "../services/documentParser.js";

const sample = `
@type: mcq
@title: Arrays MCQ Set
@module: Module 1: Arrays
@difficulty: Easy

Q1. What is the time complexity of accessing an element by index?
A) O(1)
B) O(n)
C) O(log n)
D) O(n^2)
Answer: A

Q2. Which of these is NOT a linear data structure?
A) Stack
B) Queue
C) Tree
D) Array
Answer: C

---
@type: resource
@module: Module 1: Arrays
https://www.geeksforgeeks.org/array-data-structure/ | Array tutorial
https://www.youtube.com/watch?v=abc123 - Arrays explained

---
@type: note
@title: Introduction to Arrays
@module: Module 1: Arrays
@subtopic: Array Basics

An array stores elements in contiguous memory locations.

---
Q: What is a stack?
A: A LIFO data structure.
`;

const { items, warnings } = parseDocument(sample);
console.log(JSON.stringify(items, null, 2));
console.log("WARNINGS:", warnings);