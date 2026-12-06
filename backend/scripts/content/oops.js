import { q } from "./helpers.js";

export default {
  subject: "oops",
  modules: [
    { name: "Module 1: The Four Pillars", order: 1 },
    { name: "Module 2: Classes, Objects and Design", order: 2 },
  ],
  notes: [
    { module: 0, subtopic: "Encapsulation and abstraction", title: "Encapsulation and Abstraction", body: `## Encapsulation
Bundling **data and the methods that work on it** inside one class, and restricting direct access to the data (using private fields with getters and setters).

**Why:** it protects data from invalid changes and lets you change the inside without breaking other code.

## Abstraction
Showing **only what is necessary** and hiding the complex details. A user of a \`Car\` class calls \`start()\` and does not care how the engine works.

In Java and C++, abstraction is done with **abstract classes** and **interfaces**.

## Difference in one line
- Encapsulation: *how* you protect and bundle the data.
- Abstraction: *what* you choose to show to the outside world.` },
    { module: 0, subtopic: "Inheritance and polymorphism", title: "Inheritance and Polymorphism", body: `## Inheritance
A child class **reuses and extends** a parent class. \`Dog\` extends \`Animal\` and gets its fields and methods.

Types: single, multilevel, hierarchical. Java does not allow multiple inheritance of classes (to avoid the diamond problem) but allows multiple interfaces.

## Polymorphism
"One name, many forms."

| Type | Also called | Resolved | Example |
|---|---|---|---|
| Method overloading | Compile-time | By the compiler | Same method name, different parameters |
| Method overriding | Runtime | At run time | Child class replaces a parent method |

## Example idea
\`Shape.area()\` is overridden by \`Circle\` and \`Rectangle\`. A \`Shape\` reference calls the right version at run time.` },
    { module: 1, subtopic: "Classes and objects", title: "Classes, Objects and Constructors", body: `## Class and object
A **class** is a blueprint. An **object** is a real instance made from that blueprint.

## Constructor
A special method that runs when an object is created and sets its initial state. It has the same name as the class (Java, C++) and no return type.

- **Default constructor**: takes no arguments.
- **Parameterised constructor**: takes values to initialise fields.
- **Copy constructor** (C++): creates an object from another object.

## this keyword
\`this\` refers to the current object. It is used to tell fields from parameters with the same name.

## static
A static member belongs to the **class**, not to any object, so all objects share it.` },
    { module: 1, subtopic: "SOLID", title: "SOLID Principles in Simple Words", body: `Five rules that make object-oriented code easier to change.

1. **S - Single Responsibility:** a class should have only one reason to change.
2. **O - Open/Closed:** open for extension, closed for modification. Add new behaviour by adding code, not by editing old code.
3. **L - Liskov Substitution:** a child object should work anywhere its parent is expected.
4. **I - Interface Segregation:** many small interfaces are better than one big one.
5. **D - Dependency Inversion:** depend on abstractions (interfaces), not on concrete classes.

## Interview tip
Give one small example for each letter. For S: a class that both saves to a database and sends email should be split in two.` },
  ],
  quizzes: [
    { module: 0, title: "Four Pillars Quiz", difficulty: "Easy", time: "5 min", qs: [
      q("Bundling data and methods and restricting access to the data is called…", ["Inheritance", "Encapsulation", "Polymorphism", "Recursion"], 1),
      q("Method overloading is resolved at…", ["Compile time", "Run time", "Load time", "Never"], 0),
      q("Which keyword is used in Java for a child class to extend a parent?", ["implements", "extends", "inherits", "super"], 1),
      q("An abstract class…", ["Can be instantiated", "Cannot be instantiated directly", "Has no methods", "Must be final"], 1),
      q("Method overriding needs…", ["Same name in the same class", "A parent-child relationship", "Different return types only", "Static methods only"], 1),
    ] },
    { module: 1, title: "Classes and Design Quiz", difficulty: "Easy", time: "5 min", qs: [
      q("An object is…", ["A blueprint", "An instance of a class", "A function", "A package"], 1),
      q("A constructor…", ["Has a return type", "Runs when an object is created", "Must be static", "Is called manually always"], 1),
      q("What does the S in SOLID stand for?", ["Simple", "Single Responsibility", "Static", "Segregation"], 1),
      q("A static variable is shared by…", ["One object", "All objects of the class", "Only the child class", "Nobody"], 1),
      q("In Java, one class can implement…", ["Only one interface", "Multiple interfaces", "No interfaces", "Only abstract classes"], 1),
    ] },
  ],
  mcqs: [
    { module: 0, title: "OOPS Concepts MCQ Set", difficulty: "Medium", time: "6 min", qs: [
      q("Which concept lets one interface have many implementations?", ["Polymorphism", "Encapsulation", "Compilation", "Iteration"], 0),
      q("The diamond problem is related to…", ["Multiple inheritance", "Encapsulation", "Overloading", "Constructors"], 0),
      q("Which access modifier makes a member visible only inside its own class?", ["public", "protected", "private", "default"], 2),
      q("Which of these is NOT a pillar of OOP?", ["Abstraction", "Inheritance", "Compilation", "Polymorphism"], 2),
      q("super keyword in Java is used to…", ["Call the parent class members", "Create an object", "Declare a constant", "Stop inheritance"], 0),
    ] },
  ],
  mock: { title: "OOPS Full Mock Test 1", duration: 15, qs: [
    q("Which of these supports runtime polymorphism?", ["Method overloading", "Method overriding", "Constructor overloading", "Static methods"], 1),
    q("A class that cannot be inherited in Java is marked…", ["abstract", "final", "static", "private"], 1),
    q("An interface in Java can contain…", ["Only abstract method declarations (plus default/static methods)", "Only private fields", "Constructors", "Instance variables only"], 0),
    q("Which principle says depend on abstractions, not concretions?", ["Single Responsibility", "Dependency Inversion", "Open/Closed", "Liskov Substitution"], 1),
    q("What is the default access level of members when no modifier is written in a Java class?", ["private", "package-private (default)", "public", "protected"], 1),
    q("Which of these can have a constructor?", ["Class", "Interface", "Enum constant only", "Method"], 0),
    q("What happens if a child overrides a method of the parent?", ["Parent method is deleted", "The child version runs for child objects", "Compile error always", "Both run together"], 1),
    q("Hiding the internal details and showing only essential features is…", ["Abstraction", "Inheritance", "Overloading", "Aggregation"], 0),
    q("Which relationship is 'has-a'?", ["Inheritance", "Composition/Aggregation", "Polymorphism", "Overriding"], 1),
    q("An abstract method…", ["Has a body", "Has no body and must be implemented by a child", "Is always static", "Is always private"], 1),
  ] },
  interview: [
    { module: 0, difficulty: "Easy", question: "What are the four pillars of OOP?", answer: "Encapsulation (bundle data and methods and protect the data), Abstraction (show only essentials), Inheritance (reuse a parent class) and Polymorphism (one name, many behaviours). Give a short example for each." },
    { module: 0, difficulty: "Medium", question: "What is the difference between method overloading and overriding?", answer: "Overloading: same method name with different parameters in the same class, resolved at compile time. Overriding: a child class gives a new body to a parent method with the same signature, resolved at run time." },
    { module: 1, difficulty: "Medium", question: "What is the difference between an abstract class and an interface?", answer: "An abstract class can have state (fields), constructors and both implemented and abstract methods, and a class can extend only one. An interface defines a contract (mostly method declarations); a class can implement many interfaces. Use an abstract class for shared code in a family, an interface for a capability." },
    { module: 1, difficulty: "Easy", question: "What is a constructor and can it be overloaded?", answer: "A constructor initialises a new object and runs automatically on creation. Yes, you can have several constructors with different parameter lists (constructor overloading)." },
    { module: 1, difficulty: "Medium", question: "Explain composition versus inheritance. Which do you prefer?", answer: "Inheritance models an 'is-a' relationship and tightly couples child to parent. Composition models 'has-a': an object holds other objects. Composition is usually preferred because it is more flexible and avoids deep, fragile hierarchies." },
  ],
};
