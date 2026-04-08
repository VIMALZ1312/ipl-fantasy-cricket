# IPL Fantasy Cricket — Squad Names vs CricAPI Names Comparison

**Generated:** 2026-04-08
**Matches captured in production DB:** 15 of 66
**Source file:** `artifacts/fantasy-cricket/src/FantasyCricket.jsx` — `const SQUADS={...}`
**CricAPI data source:** `ipl_store` table, keys matching `raw_scorecard:*` (production DB)

---

## Context for Claude

This file is used to fix player name mismatches between our squad lists (in `FantasyCricket.jsx`)
and the names CricAPI returns in match scorecards.

**Why it matters:** When a user picks a player, the app looks up `seasonPlayerPts[player.n]` and
`pStats[player.n]` using the player's name as the key. If our name differs from CricAPI's name
by even one character, the player gets 0 points credited — even if they performed well.

**What to fix:** Only the "Confirmed Name Mismatches" section below requires code changes.
The other sections are for reference only.

---

## Summary

| Category | Count |
|---|---|
| ✅ Exact match (our name = CricAPI name) | 126 |
| ⚠️ Confirmed name mismatches (scoring breaks) | 6 |
| 🔵 Appeared in CricAPI but not in our squads | 2 |
| ⏳ In our squads, not yet appeared in any match | 117 |

---

## ⚠️ Confirmed Name Mismatches — ACTION REQUIRED

These players have **played in a real match** but our spelling differs from CricAPI's.
Their fantasy points will not be credited until fixed.

| Our Name in SQUADS | CricAPI Name | Issue |
|---|---|---|
| `Phil Salt` | `Philip Salt` | Abbreviated vs full first name |
| `Mohammad Shami` | `Mohammed Shami` | Mohammad vs Mohammed |
| `M Siddharth` | `Manimaran Siddharth` | Initial vs full first name |
| `Digvesh Singh` | `Digvesh Singh Rathi` | Missing surname Rathi |
| `Vaibhav Suryavanshi` | `Vaibhav Sooryavanshi` | Surya vs Soorya spelling |
| `Varun Chakravarthy` | `Varun Chakaravarthy` | Chakra vs Chaka spelling |

### Exact fixes to apply in FantasyCricket.jsx SQUADS

Find and replace these strings **inside the `const SQUADS={...}` block only**:

```
"Phil Salt"           →  "Philip Salt"           (KKR squad)
"Mohammad Shami"      →  "Mohammed Shami"         (LSG squad)
"M Siddharth"         →  "Manimaran Siddharth"    (CSK squad)
"Digvesh Singh"       →  "Digvesh Singh Rathi"    (LSG squad)
"Vaibhav Suryavanshi" →  "Vaibhav Sooryavanshi"  (RR squad)
"Varun Chakravarthy"  →  "Varun Chakaravarthy"   (KKR squad)
```

Also update any `nameMap` / alias tables in the API server if they reference these names.

---

## 🔵 In CricAPI but NOT in Our Squads

These players appeared in a real IPL 2026 match scorecard but are not in any of our 10 squad arrays.
If they are legitimate squad members (not just replacements), they should be added.

| CricAPI Name | Note |
|---|---|
| `AM Ghazanfar` | Mohammad Ghazanfar — Afghanistan spinner, likely GT squad |
| `David Payne` | England pacer — likely a replacement/uncapped appearance |

---

## ✅ Exact Matches (126 players)

These players have appeared in at least one match with exactly matching names. No changes needed.

- `Abdul Samad`
- `Abhinandan Singh`
- `Abhishek Sharma`
- `Aiden Markram`
- `Ajinkya Rahane`
- `Angkrish Raghuvanshi`
- `Aniket Verma`
- `Anrich Nortje`
- `Anshul Kamboj`
- `Anukul Roy`
- `Arshdeep Singh`
- `Ashok Sharma`
- `Avesh Khan`
- `Axar Patel`
- `Ayush Badoni`
- `Ayush Mhatre`
- `Bhuvneshwar Kumar`
- `Blessing Muzarabani`
- `Brijesh Sharma`
- `Cameron Green`
- `Cooper Connolly`
- `Corbin Bosch`
- `David Miller`
- `Deepak Chahar`
- `Devdutt Padikkal`
- `Dhruv Jurel`
- `Donovan Ferreira`
- `Eshan Malinga`
- `Finn Allen`
- `Glenn Phillips`
- `Hardik Pandya`
- `Harsh Dubey`
- `Harshal Patel`
- `Heinrich Klaasen`
- `Ishan Kishan`
- `Jacob Bethell`
- `Jacob Duffy`
- `Jamie Overton`
- `Jasprit Bumrah`
- `Jaydev Unadkat`
- `Jitesh Sharma`
- `Jofra Archer`
- `Jos Buttler`
- `KL Rahul`
- `Kagiso Rabada`
- `Kartik Sharma`
- `Kartik Tyagi`
- `Khaleel Ahmed`
- `Krunal Pandya`
- `Kuldeep Yadav`
- `Kumar Kushagra`
- `Liam Livingstone`
- `Lungi Ngidi`
- `Manish Pandey`
- `Marco Jansen`
- `Marcus Stoinis`
- `Matt Henry`
- `Matthew Short`
- `Mayank Markande`
- `Mitchell Marsh`
- `Mitchell Santner`
- `Mohammed Siraj`
- `Mohsin Khan`
- `Mukesh Kumar`
- `Mukul Choudhary`
- `Naman Dhir`
- `Nandre Burger`
- `Nehal Wadhera`
- `Nicholas Pooran`
- `Nitish Kumar Reddy`
- `Nitish Rana`
- `Noor Ahmad`
- `Pathum Nissanka`
- `Prabhsimran Singh`
- `Prashant Veer`
- `Prasidh Krishna`
- `Prince Yadav`
- `Priyansh Arya`
- `Rahul Chahar`
- `Rahul Tewatia`
- `Rajat Patidar`
- `Ramandeep Singh`
- `Rashid Khan`
- `Ravi Bishnoi`
- `Ravindra Jadeja`
- `Rinku Singh`
- `Rishabh Pant`
- `Riyan Parag`
- `Rohit Sharma`
- `Romario Shepherd`
- `Ruturaj Gaikwad`
- `Ryan Rickelton`
- `Sai Sudharsan`
- `Salil Arora`
- `Sameer Rizvi`
- `Sandeep Sharma`
- `Sanju Samson`
- `Sarfaraz Khan`
- `Shahbaz Ahmed`
- `Shahrukh Khan`
- `Shardul Thakur`
- `Shashank Singh`
- `Sherfane Rutherford`
- `Shimron Hetmyer`
- `Shivam Dube`
- `Shivang Kumar`
- `Shreyas Iyer`
- `Shubman Gill`
- `Sunil Narine`
- `Suryakumar Yadav`
- `Suyash Sharma`
- `T Natarajan`
- `Tilak Varma`
- `Tim David`
- `Travis Head`
- `Trent Boult`
- `Tristan Stubbs`
- `Tushar Deshpande`
- `Vaibhav Arora`
- `Vijaykumar Vyshak`
- `Vipraj Nigam`
- `Virat Kohli`
- `Washington Sundar`
- `Xavier Bartlett`
- `Yashasvi Jaiswal`
- `Yuzvendra Chahal`

---

## ⏳ In Our Squads — Not Yet Appeared in Any Match (117 players)

Names haven't appeared in any of the 15 scorecards yet — could be benched players, or their
name spelling might differ once they do play. Worth re-running this comparison after more matches.

- `Abishek Porel`
- `Adam Milne`
- `Ajay Mandal`
- `Akash Deep`
- `Akash Singh`
- `Akeal Hosein`
- `Akshat Raghuwanshi`
- `Aman Khan`
- `Aman Rao Perala`
- `Amit Kumar`
- `Anuj Rawat`
- `Arjun Tendulkar`
- `Arshin Kulkarni`
- `Ashutosh Sharma`
- `Ashwani Kumar`
- `Atharva Ankolekar`
- `Auqib Dar`
- `Azmatullah Omarzai`
- `Ben Duckett`
- `Ben Dwarshuis`
- `Brydon Carse`
- `Daksh Kamra`
- `Danish Malewar`
- `Dewald Brevis`
- `Dushmantha Chameera`
- `Gurjapneet Singh`
- `Gurnoor Brar`
- `Harnoor Pannu`
- `Harpreet Brar`
- `Harshit Rana`
- `Himmat Singh`
- `Ishant Sharma`
- `Jack Edwards`
- `Jason Holder`
- `Jayant Yadav`
- `Jordan Cox`
- `Josh Hazlewood`
- `Josh Inglis`
- `Kamindu Mendis`
- `Kanishk Chouhan`
- `Karun Nair`
- `Krains Fuletra`
- `Kuldeep Sen`
- `Kwena Maphaka`
- `Kyle Jamieson`
- `Lhuan-dre Pretorius`
- `Lockie Ferguson`
- `Luke Wood`
- `MS Dhoni`
- `Madhav Tiwari`
- `Manav Suthar`
- `Mangesh Yadav`
- `Matheesha Pathirana`
- `Matthew Breetzke`
- `Mayank Rawat`
- `Mayank Yadav`
- `Mitch Owen`
- `Mitchell Starc`
- `Mohammad Izhar`
- `Mohd Arshad Khan`
- `Mukesh Choudhary`
- `Musheer Khan`
- `Naman Tiwari`
- `Nathan Ellis`
- `Nishant Sindhu`
- `Nuwan Thushara`
- `Onkar Tarmale`
- `Pat Cummins`
- `Praful Hinge`
- `Prashant Solanki`
- `Pravin Dubey`
- `Prithvi Raj Yarra`
- `Prithvi Shaw`
- `Pyla Avinash`
- `Quinton de Kock`
- `Rachin Ravindra`
- `Raghu Sharma`
- `Rahul Tripathi`
- `Raj Angad Bawa`
- `Ramakrishna Ghosh`
- `Rasikh Dar`
- `Ravi Singh`
- `Robin Minz`
- `Rovman Powell`
- `Sahil Parakh`
- `Sai Kishore`
- `Sakib Hussain`
- `Sam Curran`
- `Sarthak Ranjan`
- `Satvik Deswal`
- `Shivam Mavi`
- `Shreyas Gopal`
- `Shubham Dubey`
- `Smaran Ravichandran`
- `Suryansh Shedge`
- `Sushant Mishra`
- `Swapnil Singh`
- `Tejasvi Dahiya`
- `Tim Seifert`
- `Tom Banton`
- `Tripurana Vijay`
- `Umran Malik`
- `Urvil Patel`
- `Venkatesh Iyer`
- `Vicky Ostwal`
- `Vignesh Puthur`
- `Vihaan Malhotra`
- `Vishal Nishad`
- `Vishnu Vinod`
- `Wanindu Hasaranga`
- `Will Jacks`
- `Yash Dayal`
- `Yash Raj Punia`
- `Yash Thakur`
- `Yudhvir Singh Charak`
- `Zak Foulkes`
- `Zeeshan Ansari`
