import { q } from "./helpers.js";

export default {
  subject: "cn",
  modules: [
    { name: "Module 1: Network Models and Layers", order: 1 },
    { name: "Module 2: IP, TCP and the Web", order: 2 },
  ],
  notes: [
    { module: 0, subtopic: "OSI model", title: "The OSI Model", body: `The OSI model splits networking into **7 layers**. Each layer talks to the layer above and below it.

| # | Layer | Job | Example |
|---|---|---|---|
| 7 | Application | Services for the user | HTTP, FTP, SMTP, DNS |
| 6 | Presentation | Format, encryption, compression | SSL/TLS, JPEG |
| 5 | Session | Start, keep and end sessions | NetBIOS |
| 4 | Transport | End-to-end delivery | TCP, UDP |
| 3 | Network | Logical addressing and routing | IP, routers |
| 2 | Data link | Frames and MAC addresses | Ethernet, switches |
| 1 | Physical | Bits on the wire | Cables, hubs |

**Memory trick (top to bottom):** All People Seem To Need Data Processing.

## Data units
Application data → **segment** (transport) → **packet** (network) → **frame** (data link) → **bits** (physical).` },
    { module: 0, subtopic: "TCP/IP model", title: "TCP/IP Model and Network Devices", body: `## TCP/IP model (4 layers)
1. **Application** (OSI layers 5-7): HTTP, DNS, SMTP.
2. **Transport:** TCP or UDP.
3. **Internet:** IP, ICMP, ARP.
4. **Network access** (OSI layers 1-2): Ethernet, Wi-Fi.

The Internet actually runs on TCP/IP; OSI is mostly a teaching model.

## Devices and the layer they work at
- **Hub:** layer 1, repeats bits to every port.
- **Switch:** layer 2, forwards frames using MAC addresses.
- **Router:** layer 3, forwards packets between networks using IP addresses.

## LAN, MAN, WAN
A LAN covers a building or campus, a MAN a city, a WAN a country or the world (the Internet is the largest WAN).` },
    { module: 1, subtopic: "IP addressing", title: "IP Addressing and Subnetting", body: `## IPv4
A 32-bit address written as four numbers, e.g. \`192.168.1.10\`. IPv6 uses 128 bits.

## Classes (classful addressing)
| Class | First octet | Default mask |
|---|---|---|
| A | 1-126 | 255.0.0.0 (/8) |
| B | 128-191 | 255.255.0.0 (/16) |
| C | 192-223 | 255.255.255.0 (/24) |

## Private ranges
10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16. These are not routable on the public Internet; NAT translates them.

## CIDR and subnetting
\`/24\` means the first 24 bits are the network part. Number of hosts = 2^(host bits) − 2 (minus the network and broadcast addresses). For /24: 2^8 − 2 = **254** usable hosts.` },
    { module: 1, subtopic: "TCP and HTTP", title: "TCP, UDP, DNS and HTTP", body: `## TCP vs UDP
| | TCP | UDP |
|---|---|---|
| Connection | Connection-oriented (3-way handshake) | Connectionless |
| Reliability | Reliable, ordered, retransmits | No guarantee |
| Speed | Slower | Faster |
| Used for | Web, email, file transfer | Streaming, gaming, DNS |

## TCP 3-way handshake
SYN → SYN-ACK → ACK, and then data flows.

## DNS
Turns names like \`example.com\` into IP addresses. Steps: browser cache → OS → recursive resolver → root → TLD → authoritative server.

## HTTP
Request/response protocol. Methods: GET (read), POST (create), PUT/PATCH (update), DELETE. Status codes: 2xx success, 3xx redirect, 4xx client error (404), 5xx server error (500). **HTTPS** = HTTP over TLS, port 443.` },
  ],
  quizzes: [
    { module: 0, title: "Network Models Quiz", difficulty: "Easy", time: "5 min", qs: [
      q("How many layers are there in the OSI model?", ["4", "5", "7", "9"], 2),
      q("Which layer does routing?", ["Data link", "Network", "Transport", "Session"], 1),
      q("A switch works mainly at which layer?", ["Layer 1", "Layer 2", "Layer 3", "Layer 7"], 1),
      q("The data unit at the transport layer is called a…", ["Frame", "Packet", "Segment", "Bit"], 2),
      q("Which device connects different networks?", ["Hub", "Switch", "Router", "Repeater"], 2),
    ] },
    { module: 1, title: "IP, TCP and Web Quiz", difficulty: "Easy", time: "5 min", qs: [
      q("Which protocol uses a 3-way handshake?", ["UDP", "TCP", "ICMP", "ARP"], 1),
      q("An IPv4 address has how many bits?", ["16", "32", "64", "128"], 1),
      q("What does DNS do?", ["Encrypts traffic", "Maps names to IP addresses", "Assigns MAC addresses", "Routes packets"], 1),
      q("Which HTTP status code means 'Not Found'?", ["200", "301", "404", "500"], 2),
      q("Default port of HTTPS?", ["80", "443", "21", "25"], 1),
    ] },
  ],
  mcqs: [
    { module: 1, title: "Networking Concepts MCQ Set", difficulty: "Medium", time: "6 min", qs: [
      q("How many usable hosts are in a /24 network?", ["256", "254", "255", "252"], 1),
      q("Which protocol maps an IP address to a MAC address?", ["DNS", "ARP", "DHCP", "ICMP"], 1),
      q("Which protocol automatically gives IP addresses to devices?", ["DHCP", "FTP", "SMTP", "SNMP"], 0),
      q("ping uses which protocol?", ["ICMP", "TCP", "FTP", "HTTP"], 0),
      q("Which of these is a private IP address?", ["8.8.8.8", "192.168.1.5", "172.217.0.1", "13.107.4.50"], 1),
    ] },
  ],
  mock: { title: "CN Full Mock Test 1", duration: 15, qs: [
    q("The transport layer is responsible for…", ["Routing", "End-to-end delivery", "Bit transmission", "Encryption of files only"], 1),
    q("Which protocol sends email?", ["IMAP", "POP3", "SMTP", "FTP"], 2),
    q("Which is connectionless?", ["TCP", "UDP", "HTTP over TCP", "FTP"], 1),
    q("MAC address length is…", ["32 bits", "48 bits", "64 bits", "128 bits"], 1),
    q("NAT is used to…", ["Translate private addresses to a public one", "Encrypt data", "Assign MAC addresses", "Compress data"], 0),
    q("Default port of FTP control connection is…", ["21", "22", "23", "25"], 0),
    q("Which topology has a single central device connecting all nodes?", ["Bus", "Ring", "Star", "Mesh"], 2),
    q("The subnet mask for a /16 network is…", ["255.0.0.0", "255.255.0.0", "255.255.255.0", "255.255.255.255"], 1),
    q("Which layer adds the MAC address?", ["Network", "Data link", "Transport", "Application"], 1),
    q("HTTP status 500 means…", ["Success", "Redirect", "Client error", "Server error"], 3),
  ] },
  interview: [
    { module: 0, difficulty: "Easy", question: "Explain the OSI model layers.", answer: "Seven layers from top: Application, Presentation, Session, Transport, Network, Data link, Physical. Application gives services, Presentation formats and encrypts, Session manages sessions, Transport delivers end to end (TCP/UDP), Network routes with IP, Data link handles frames and MAC, Physical sends bits." },
    { module: 1, difficulty: "Easy", question: "What is the difference between TCP and UDP?", answer: "TCP is connection-oriented, reliable and ordered with retransmission and flow control. UDP is connectionless and fast with no guarantee of delivery. Use TCP for web and email, UDP for live video, gaming and DNS." },
    { module: 1, difficulty: "Medium", question: "What happens when you type a URL in the browser and press Enter?", answer: "The browser checks its cache, resolves the domain to an IP using DNS, opens a TCP connection (3-way handshake) and a TLS handshake for HTTPS, sends an HTTP request, the server replies with HTML, and the browser parses it and loads the CSS, JS and images to render the page." },
    { module: 1, difficulty: "Medium", question: "What is the difference between a hub, a switch and a router?", answer: "A hub repeats data to all ports (layer 1). A switch learns MAC addresses and forwards frames only to the right port (layer 2). A router connects different networks and forwards packets using IP addresses (layer 3)." },
    { module: 1, difficulty: "Medium", question: "What is the TCP three-way handshake?", answer: "The client sends SYN, the server replies SYN-ACK, and the client sends ACK. After that the connection is established and data transfer starts. It makes sure both sides are ready and agree on sequence numbers." },
  ],
};
