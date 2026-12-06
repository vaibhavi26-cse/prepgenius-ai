import { q } from "./helpers.js";

export default {
  subject: "os",
  modules: [
    { name: "Module 1: Processes and Scheduling", order: 1 },
    { name: "Module 2: Deadlocks and Memory", order: 2 },
  ],
  notes: [
    { module: 0, subtopic: "Processes and threads", title: "Process vs Thread", body: `## Process
A **program in execution**. It has its own memory space (code, data, heap, stack) and a Process Control Block (PCB).

## Thread
A **lightweight unit of execution inside a process**. Threads of the same process **share** code, data and heap, but each has its own stack and registers.

| | Process | Thread |
|---|---|---|
| Memory | Separate | Shared within the process |
| Creation cost | High | Low |
| Communication | IPC (pipes, sockets) | Shared memory (needs locking) |
| If one crashes | Others are safe | The whole process can crash |

## Process states
New → Ready → Running → Waiting (blocked) → Terminated.

## Context switch
Saving the state of one process and loading another. It is pure overhead, so too many switches slow the system.` },
    { module: 0, subtopic: "CPU scheduling", title: "CPU Scheduling Algorithms", body: `The scheduler decides which ready process gets the CPU.

| Algorithm | Idea | Note |
|---|---|---|
| **FCFS** | First come, first served | Simple; long jobs cause the convoy effect |
| **SJF** | Shortest job first | Minimum average waiting time; can **starve** long jobs |
| **Round Robin** | Each process gets a fixed time quantum | Good for time sharing; quantum size matters |
| **Priority** | Highest priority first | Can starve low priority; fixed by **aging** |

## Formulas
- Turnaround time = completion time − arrival time
- Waiting time = turnaround time − burst time

## Preemptive vs non-preemptive
Preemptive: the OS can take the CPU away (Round Robin). Non-preemptive: the process keeps the CPU until it finishes or blocks (FCFS).` },
    { module: 1, subtopic: "Deadlock", title: "Deadlock", body: `A **deadlock** is a situation where a set of processes are each waiting for a resource held by another, so none can continue.

## Four necessary conditions (all must hold)
1. **Mutual exclusion:** a resource is used by one process at a time.
2. **Hold and wait:** a process holds one resource while waiting for another.
3. **No preemption:** resources cannot be forcibly taken away.
4. **Circular wait:** processes form a cycle, each waiting for the next.

## Handling
- **Prevention:** break one of the four conditions.
- **Avoidance:** Banker's algorithm checks that the system stays in a *safe state*.
- **Detection and recovery:** find the cycle, then terminate a process or preempt resources.
- **Ignore it** (ostrich algorithm): used by most general-purpose OSes.` },
    { module: 1, subtopic: "Memory management", title: "Paging and Virtual Memory", body: `## Paging
Memory is divided into fixed-size **pages** (logical) and **frames** (physical). A page table maps pages to frames. Paging avoids external fragmentation.

## Virtual memory
Lets a program use more memory than physically exists by keeping unused pages on disk. A **page fault** happens when a needed page is not in RAM; the OS loads it from disk.

## Page replacement
When RAM is full, a page must be evicted:
- **FIFO:** remove the oldest page (can show Belady's anomaly).
- **LRU:** remove the least recently used page.
- **Optimal:** remove the page not needed for the longest time (theoretical best).

## Thrashing
When the system spends more time swapping pages than executing, performance collapses. It happens when too many processes compete for too little RAM.` },
  ],
  quizzes: [
    { module: 0, title: "Processes and Scheduling Quiz", difficulty: "Easy", time: "5 min", qs: [
      q("Threads of the same process share…", ["Stack", "Heap and code", "Registers", "Nothing"], 1),
      q("Which scheduling algorithm can cause starvation of long jobs?", ["Round Robin", "SJF", "FCFS with aging", "None"], 1),
      q("Waiting time equals…", ["Completion − arrival", "Turnaround − burst", "Burst − arrival", "Arrival − burst"], 1),
      q("A context switch is…", ["Useful work", "Saving one process state and loading another", "A type of deadlock", "A memory type"], 1),
      q("Which algorithm gives each process a fixed time slice?", ["FCFS", "SJF", "Round Robin", "Priority"], 2),
    ] },
    { module: 1, title: "Deadlock and Memory Quiz", difficulty: "Easy", time: "5 min", qs: [
      q("How many necessary conditions are there for deadlock?", ["2", "3", "4", "5"], 2),
      q("Banker's algorithm is used for…", ["Deadlock avoidance", "Paging", "Disk scheduling", "Process creation"], 0),
      q("A page fault occurs when…", ["A page is not in RAM", "RAM is full of free frames", "The CPU is idle", "A file is closed"], 0),
      q("Which page replacement removes the least recently used page?", ["FIFO", "LRU", "Optimal", "Random"], 1),
      q("Thrashing means…", ["Too much swapping, little useful work", "Disk is empty", "CPU is overclocked", "No page tables"], 0),
    ] },
  ],
  mcqs: [
    { module: 0, title: "OS Concepts MCQ Set", difficulty: "Medium", time: "6 min", qs: [
      q("Which is NOT a state of a process?", ["Ready", "Running", "Waiting", "Compiling"], 3),
      q("The convoy effect is associated with…", ["FCFS", "Round Robin", "LRU", "Banker's algorithm"], 0),
      q("Which of these solves starvation in priority scheduling?", ["Aging", "Paging", "Spooling", "Swapping"], 0),
      q("A semaphore is used for…", ["Process synchronization", "Memory allocation", "File naming", "Compilation"], 0),
      q("Which memory problem does paging avoid?", ["External fragmentation", "Internal fragmentation entirely", "Page faults", "Deadlock"], 0),
    ] },
  ],
  mock: { title: "OS Full Mock Test 1", duration: 15, qs: [
    q("Which of these is a necessary condition for deadlock?", ["Preemption", "Circular wait", "Unlimited resources", "Single process"], 1),
    q("The part of the OS that loads a process into memory and runs it is the…", ["Dispatcher/loader", "Compiler", "Linker only", "Assembler"], 0),
    q("Belady's anomaly is seen in…", ["FIFO page replacement", "LRU", "Optimal", "Clock only"], 0),
    q("Which scheduling gives minimum average waiting time (non-preemptive)?", ["FCFS", "SJF", "Round Robin", "Priority"], 1),
    q("A critical section is…", ["Code accessing shared resources that must run by one process at a time", "Code that is never run", "The kernel only", "A type of interrupt"], 0),
    q("Which synchronization tool can have a count greater than 1?", ["Binary semaphore", "Counting semaphore", "Mutex", "Spinlock"], 1),
    q("In paging, the logical address is split into…", ["Page number and offset", "Frame and segment", "Tag and index only", "Base and limit"], 0),
    q("Which is a type of IPC?", ["Pipes", "Compilers", "Paging", "Caching"], 0),
    q("Starvation is…", ["A process waiting indefinitely", "A process finishing early", "A crashed process", "A memory leak"], 0),
    q("What does the kernel do?", ["Core OS functions: memory, process, device management", "Only draws the UI", "Only runs browsers", "Compiles code"], 0),
  ] },
  interview: [
    { module: 0, difficulty: "Easy", question: "What is the difference between a process and a thread?", answer: "A process is a program in execution with its own memory. A thread is a lightweight execution unit inside a process; threads share the process's code, data and heap but have their own stack. Threads are cheaper to create and switch, but a bug in one thread can affect the whole process." },
    { module: 0, difficulty: "Medium", question: "Explain Round Robin scheduling and how the time quantum affects it.", answer: "Each process runs for a fixed quantum and then goes to the back of the ready queue. If the quantum is too large it behaves like FCFS; if too small, context-switch overhead dominates. A good quantum is slightly larger than a typical interaction." },
    { module: 1, difficulty: "Medium", question: "What is a deadlock and how can it be prevented?", answer: "A deadlock is when processes wait on each other forever. It needs mutual exclusion, hold and wait, no preemption and circular wait. Prevent it by breaking one condition, e.g. request all resources at once or impose a global order on resource requests." },
    { module: 1, difficulty: "Medium", question: "What is virtual memory?", answer: "Virtual memory gives each process the illusion of a large private address space by mapping virtual pages to physical frames and keeping unused pages on disk. It allows programs larger than RAM to run and isolates processes from each other." },
    { module: 1, difficulty: "Medium", question: "What is thrashing and how do you stop it?", answer: "Thrashing is when the system spends most of its time swapping pages in and out because processes do not have enough frames. Reduce the degree of multiprogramming, add RAM, or use the working-set model to give each process the frames it needs." },
  ],
};
