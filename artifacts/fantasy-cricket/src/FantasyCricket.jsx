import React, { useState, useEffect, useRef, useMemo } from "react";


const GFONT="@import url('https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700;9..40,800&family=DM+Mono:wght@400;500&display=swap');";
const FONT={fontFamily:"'DM Sans',system-ui,sans-serif"};

const TH={
  dark:{bg:"#0D1117",card:"#161B22",card2:"#21262D",hdr:"#161B22",t1:"#E6EDF3",t2:"#8B949E",t3:"#484F58",brd:"rgba(240,246,252,0.08)",sep:"rgba(240,246,252,0.06)",selBg:"rgba(99,102,241,0.14)",selBrd:"#818CF8",inp:"#21262D",inpBrd:"rgba(240,246,252,0.14)",accent:"#818CF8",accentBg:"rgba(99,102,241,0.15)",success:"#2DD4BF",successBg:"rgba(45,212,191,0.12)",warn:"#FCD34D",warnBg:"rgba(252,211,77,0.12)",danger:"#F87171",pill:"rgba(240,246,252,0.07)"},
  light:{bg:"#F7F5F0",card:"#FFFFFF",card2:"#F0EDE8",hdr:"#0D1117",t1:"#1C1917",t2:"#78716C",t3:"#A8A29E",brd:"rgba(28,25,23,0.08)",sep:"rgba(28,25,23,0.05)",selBg:"rgba(99,102,241,0.07)",selBrd:"#6366F1",inp:"#F0EDE8",inpBrd:"rgba(28,25,23,0.12)",accent:"#6366F1",accentBg:"rgba(99,102,241,0.08)",success:"#0D9488",successBg:"rgba(13,148,136,0.08)",warn:"#B45309",warnBg:"rgba(180,83,9,0.08)",danger:"#DC2626",pill:"rgba(28,25,23,0.05)"},
};

/* ── SQUADS ── */
const P=(n,r,c,os=false)=>({n,r,c,os});
const SQUADS={
  RCB:[P("Phil Salt","WK",9.5,true),P("Jitesh Sharma","WK",8.0),P("Virat Kohli","BAT",10.5),P("Rajat Patidar","BAT",9.5),P("Devdutt Padikkal","BAT",8.5),P("Venkatesh Iyer","BAT",8.5),P("Jacob Bethell","BAT",8.5,true),P("Tim David","AR",9.5,true),P("Krunal Pandya","AR",9.0),P("Romario Shepherd","AR",8.5,true),P("Swapnil Singh","AR",7.0),P("Mangesh Yadav","AR",7.0),P("Josh Hazlewood","BWL",9.5,true),P("Bhuvneshwar Kumar","BWL",8.5),P("Nuwan Thushara","BWL",8.0,true),P("Suyash Sharma","BWL",7.5),P("Yash Dayal","BWL",7.5),P("Rasikh Salam","BWL",7.0)],
  SRH:[P("Ishan Kishan","WK",9.5),P("Heinrich Klaasen","WK",9.5,true),P("Travis Head","BAT",10.5,true),P("Abhishek Sharma","BAT",9.5),P("Aniket Verma","BAT",7.5),P("Nitish Kumar Reddy","AR",9.0),P("Pat Cummins","AR",10.0,true),P("Liam Livingstone","AR",9.0,true),P("Harshal Patel","AR",8.5),P("Harsh Dubey","AR",8.0),P("Brydon Carse","AR",8.0,true),P("Kamindu Mendis","AR",8.0,true),P("Shivam Mavi","BWL",8.0),P("Jaydev Unadkat","BWL",7.5),P("Zeeshan Ansari","BWL",7.0),P("Onkar Tarmale","BWL",6.5)],
  MI:[P("Quinton de Kock","WK",9.5,true),P("Ryan Rickelton","WK",8.5,true),P("Robin Minz","WK",7.0),P("Rohit Sharma","BAT",10.0),P("Suryakumar Yadav","BAT",10.5),P("Tilak Varma","BAT",9.5),P("Sherfane Rutherford","BAT",8.5,true),P("Hardik Pandya","AR",10.0),P("Mitchell Santner","AR",8.5,true),P("Will Jacks","AR",8.5,true),P("Naman Dhir","AR",7.5),P("Corbin Bosch","AR",7.5,true),P("Raj Angad Bawa","AR",7.5),P("Atharva Ankolekar","AR",7.5),P("Jasprit Bumrah","BWL",10.5),P("Trent Boult","BWL",9.5,true),P("Deepak Chahar","BWL",8.5),P("Shardul Thakur","BWL",8.0),P("Mayank Rawat","BWL",7.5)],
  KKR:[P("Finn Allen","WK",9.0,true),P("Tim Seifert","WK",8.5,true),P("Tejasvi Dahiya","WK",7.0),P("Ajinkya Rahane","BAT",8.0),P("Angkrish Raghuvanshi","BAT",8.0),P("Rinku Singh","BAT",9.0),P("Rahul Tripathi","BAT",8.0),P("Manish Pandey","BAT",7.5),P("Cameron Green","AR",10.0,true),P("Sunil Narine","AR",10.5,true),P("Ramandeep Singh","AR",8.0),P("Anukul Roy","AR",7.5),P("Rachin Ravindra","AR",8.5,true),P("Varun Chakravarthy","BWL",9.5),P("Harshit Rana","BWL",8.5),P("Vaibhav Arora","BWL",8.0),P("Matheesha Pathirana","BWL",9.0,true),P("Akash Deep","BWL",8.5),P("Blessing Muzarabani","BWL",7.5,true)],
  CSK:[P("MS Dhoni","WK",10.5),P("Sanju Samson","WK",10.0),P("Kartik Sharma","WK",8.0),P("Urvil Patel","WK",7.5),P("Ruturaj Gaikwad","BAT",9.5),P("Ayush Mhatre","BAT",8.5),P("Dewald Brevis","BAT",9.0,true),P("Sarfaraz Khan","BAT",8.5),P("Matthew Short","BAT",8.0,true),P("Shivam Dube","AR",9.0),P("Prashant Veer","AR",8.0),P("Jamie Overton","AR",8.0,true),P("Akeal Hosein","AR",8.0,true),P("Ramakrishna Ghosh","AR",7.5),P("Aman Khan","AR",7.0),P("Zak Foulkes","AR",7.5,true),P("Khaleel Ahmed","BWL",8.5),P("Nathan Ellis","BWL",8.5,true),P("Noor Ahmad","BWL",9.0,true),P("Matt Henry","BWL",8.5,true),P("Mukesh Choudhary","BWL",7.5),P("Anshul Kamboj","BWL",8.0),P("Shreyas Gopal","BWL",7.5)],
  RR:[P("Dhruv Jurel","WK",8.5),P("Donovan Ferreira","WK",8.0,true),P("Lhuan-dre Pretorius","WK",7.5,true),P("Yashasvi Jaiswal","BAT",10.5),P("Riyan Parag","BAT",9.5),P("Vaibhav Suryavanshi","BAT",8.0),P("Shimron Hetmyer","BAT",8.5,true),P("Shubham Dubey","BAT",7.5),P("Ravindra Jadeja","AR",10.5),P("Sam Curran","AR",9.0,true),P("Ravi Bishnoi","AR",8.5),P("Yudhvir Singh Charak","AR",7.5),P("Jofra Archer","BWL",10.0,true),P("Tushar Deshpande","BWL",8.0),P("Sandeep Sharma","BWL",8.0),P("Adam Milne","BWL",7.5,true),P("Nandre Burger","BWL",7.5,true),P("Kwena Maphaka","BWL",7.5,true),P("Vignesh Puthur","BWL",7.0)],
  GT:[P("Jos Buttler","WK",10.0,true),P("Anuj Rawat","WK",7.5),P("Kumar Kushagra","WK",7.5),P("Shubman Gill","BAT",10.5),P("Sai Sudharsan","BAT",9.5),P("Shahrukh Khan","BAT",8.0),P("Glenn Phillips","BAT",8.5,true),P("Rashid Khan","AR",10.5,true),P("Washington Sundar","AR",9.0),P("Rahul Tewatia","AR",8.5),P("Jason Holder","AR",8.5,true),P("Nishant Sindhu","AR",7.5),P("Manav Suthar","AR",7.5),P("Jayant Yadav","AR",7.5),P("Arshad Khan","AR",7.0),P("Kagiso Rabada","BWL",10.5,true),P("Mohammed Siraj","BWL",9.5),P("Prasidh Krishna","BWL",8.5),P("Luke Wood","BWL",8.0,true),P("Gurnoor Brar","BWL",8.0),P("Sai Kishore","BWL",7.5),P("Ishant Sharma","BWL",7.5)],
  PBKS:[P("Prabhsimran Singh","WK",9.0),P("Vishnu Vinod","WK",7.5),P("Shreyas Iyer","BAT",10.0),P("Priyansh Arya","BAT",8.5),P("Nehal Wadhera","BAT",8.0),P("Harnoor Singh","BAT",7.5),P("Musheer Khan","BAT",7.5),P("Suryansh Shedge","BAT",7.0),P("Marcus Stoinis","AR",9.0,true),P("Shashank Singh","AR",8.5),P("Azmatullah Omarzai","AR",8.5,true),P("Marco Jansen","AR",8.5,true),P("Cooper Connolly","AR",8.0,true),P("Mitchell Owen","AR",7.5,true),P("Arshdeep Singh","BWL",10.0),P("Yuzvendra Chahal","BWL",9.5),P("Lockie Ferguson","BWL",8.5,true),P("Xavier Bartlett","BWL",8.0,true),P("Vijaykumar Vyshak","BWL",7.5),P("Harpreet Brar","BWL",7.5),P("Ben Dwarshuis","BWL",7.5,true),P("Yash Thakur","BWL",7.0)],
  DC:[P("KL Rahul","WK",9.5),P("Abishek Porel","WK",8.0),P("Karun Nair","BAT",8.5),P("David Miller","BAT",9.0,true),P("Pathum Nissanka","BAT",8.5,true),P("Prithvi Shaw","BAT",8.0),P("Nitish Rana","BAT",8.0),P("Tristan Stubbs","BAT",8.0,true),P("Sahil Parakh","BAT",7.0),P("Axar Patel","AR",10.0),P("Sameer Rizvi","AR",8.0),P("Ashutosh Sharma","AR",8.0),P("Vipraj Nigam","AR",7.5),P("Ajay Mandal","AR",7.0),P("Kuldeep Yadav","BWL",9.5),P("Mitchell Starc","BWL",9.5,true),P("T Natarajan","BWL",8.5),P("Lungi Ngidi","BWL",8.5,true),P("Kyle Jamieson","BWL",8.5,true),P("Mukesh Kumar","BWL",8.0),P("Dushmantha Chameera","BWL",8.0,true),P("Auqib Nabi","BWL",7.5,true)],
  LSG:[P("Rishabh Pant","WK",10.0),P("Nicholas Pooran","WK",9.5,true),P("Josh Inglis","WK",8.5,true),P("Mukul Choudhary","WK",7.0),P("Aiden Markram","BAT",9.0,true),P("Ayush Badoni","BAT",8.0),P("Abdul Samad","BAT",8.0),P("Himmat Singh","BAT",7.0),P("Mitchell Marsh","AR",9.5,true),P("Wanindu Hasaranga","AR",9.0,true),P("Shahbaz Ahmed","AR",8.0),P("Arshin Kulkarni","AR",7.5),P("Digvesh Rathi","AR",7.5),P("Mohammed Shami","BWL",9.5),P("Mayank Yadav","BWL",8.5),P("Avesh Khan","BWL",8.5),P("Mohsin Khan","BWL",8.0),P("Anrich Nortje","BWL",8.5,true),P("Arjun Tendulkar","BWL",7.0),P("Naman Tiwari","BWL",7.0)],
};

/* ── SCHEDULE ── */
const SC=[
  {m:1,d:"Mar 28",t1:"RCB",t2:"SRH",v:"Chinnaswamy, Bengaluru",hh:19,mm:30},{m:2,d:"Mar 29",t1:"MI",t2:"KKR",v:"Wankhede, Mumbai",hh:19,mm:30},{m:3,d:"Mar 30",t1:"RR",t2:"CSK",v:"Barsapara, Guwahati",hh:19,mm:30},{m:4,d:"Mar 31",t1:"PBKS",t2:"GT",v:"MYS, Chandigarh",hh:19,mm:30},{m:5,d:"Apr 01",t1:"LSG",t2:"DC",v:"Ekana, Lucknow",hh:19,mm:30},{m:6,d:"Apr 02",t1:"KKR",t2:"SRH",v:"Eden Gardens, Kolkata",hh:19,mm:30},{m:7,d:"Apr 03",t1:"CSK",t2:"PBKS",v:"Chepauk, Chennai",hh:19,mm:30},{m:8,d:"Apr 04",t1:"DC",t2:"MI",v:"Arun Jaitley, Delhi",hh:15,mm:30},{m:9,d:"Apr 04",t1:"GT",t2:"RR",v:"NM Stadium, Ahmedabad",hh:19,mm:30},{m:10,d:"Apr 05",t1:"SRH",t2:"LSG",v:"RGI Stadium, Hyderabad",hh:15,mm:30},
  {m:11,d:"Apr 05",t1:"RCB",t2:"CSK",v:"Chinnaswamy, Bengaluru",hh:19,mm:30},{m:12,d:"Apr 06",t1:"KKR",t2:"PBKS",v:"Eden Gardens, Kolkata",hh:19,mm:30},{m:13,d:"Apr 07",t1:"RR",t2:"MI",v:"Barsapara, Guwahati",hh:19,mm:30},{m:14,d:"Apr 08",t1:"DC",t2:"GT",v:"Arun Jaitley, Delhi",hh:19,mm:30},{m:15,d:"Apr 09",t1:"KKR",t2:"LSG",v:"Eden Gardens, Kolkata",hh:19,mm:30},{m:16,d:"Apr 10",t1:"RR",t2:"RCB",v:"Barsapara, Guwahati",hh:19,mm:30},{m:17,d:"Apr 11",t1:"PBKS",t2:"SRH",v:"MYS, Chandigarh",hh:15,mm:30},{m:18,d:"Apr 11",t1:"CSK",t2:"DC",v:"Chepauk, Chennai",hh:19,mm:30},{m:19,d:"Apr 12",t1:"LSG",t2:"GT",v:"Ekana, Lucknow",hh:15,mm:30},{m:20,d:"Apr 12",t1:"MI",t2:"RCB",v:"Wankhede, Mumbai",hh:19,mm:30},
  {m:21,d:"Apr 13",t1:"SRH",t2:"RR",v:"RGI Stadium, Hyderabad",hh:19,mm:30},{m:22,d:"Apr 14",t1:"CSK",t2:"KKR",v:"Chepauk, Chennai",hh:19,mm:30},{m:23,d:"Apr 15",t1:"RCB",t2:"LSG",v:"Chinnaswamy, Bengaluru",hh:19,mm:30},{m:24,d:"Apr 16",t1:"MI",t2:"PBKS",v:"Wankhede, Mumbai",hh:19,mm:30},{m:25,d:"Apr 17",t1:"GT",t2:"KKR",v:"NM Stadium, Ahmedabad",hh:19,mm:30},{m:26,d:"Apr 18",t1:"RCB",t2:"DC",v:"Chinnaswamy, Bengaluru",hh:15,mm:30},{m:27,d:"Apr 18",t1:"SRH",t2:"CSK",v:"RGI Stadium, Hyderabad",hh:19,mm:30},{m:28,d:"Apr 19",t1:"KKR",t2:"RR",v:"Eden Gardens, Kolkata",hh:15,mm:30},{m:29,d:"Apr 20",t1:"GT",t2:"MI",v:"NM Stadium, Ahmedabad",hh:19,mm:30},{m:30,d:"Apr 21",t1:"SRH",t2:"DC",v:"RGI Stadium, Hyderabad",hh:19,mm:30},
  {m:31,d:"Apr 22",t1:"LSG",t2:"RR",v:"Ekana, Lucknow",hh:19,mm:30},{m:32,d:"Apr 23",t1:"MI",t2:"CSK",v:"Wankhede, Mumbai",hh:19,mm:30},{m:33,d:"Apr 24",t1:"RCB",t2:"GT",v:"Chinnaswamy, Bengaluru",hh:19,mm:30},{m:34,d:"Apr 25",t1:"SRH",t2:"RR",v:"Sawai Mansingh, Jaipur",hh:19,mm:30},{m:35,d:"Apr 26",t1:"GT",t2:"CSK",v:"NM Stadium, Ahmedabad",hh:15,mm:30},{m:36,d:"Apr 26",t1:"LSG",t2:"KKR",v:"Ekana, Lucknow",hh:19,mm:30},{m:37,d:"Apr 27",t1:"DC",t2:"RCB",v:"Arun Jaitley, Delhi",hh:19,mm:30},{m:38,d:"Apr 29",t1:"PBKS",t2:"RR",v:"MYS, Chandigarh",hh:15,mm:30},{m:39,d:"Apr 29",t1:"MI",t2:"SRH",v:"Wankhede, Mumbai",hh:19,mm:30},{m:40,d:"Apr 30",t1:"GT",t2:"RCB",v:"NM Stadium, Ahmedabad",hh:19,mm:30},
  {m:41,d:"May 01",t1:"RR",t2:"DC",v:"Sawai Mansingh, Jaipur",hh:19,mm:30},{m:42,d:"May 02",t1:"CSK",t2:"MI",v:"Chepauk, Chennai",hh:19,mm:30},{m:43,d:"May 03",t1:"SRH",t2:"KKR",v:"RGI Stadium, Hyderabad",hh:15,mm:30},{m:44,d:"May 04",t1:"MI",t2:"LSG",v:"Wankhede, Mumbai",hh:15,mm:30},{m:45,d:"May 04",t1:"RR",t2:"GT",v:"Sawai Mansingh, Jaipur",hh:19,mm:30},{m:46,d:"May 05",t1:"DC",t2:"CSK",v:"Arun Jaitley, Delhi",hh:19,mm:30},{m:47,d:"May 06",t1:"SRH",t2:"PBKS",v:"RGI Stadium, Hyderabad",hh:19,mm:30},{m:48,d:"May 07",t1:"LSG",t2:"RCB",v:"Ekana, Lucknow",hh:19,mm:30},{m:49,d:"May 08",t1:"DC",t2:"KKR",v:"Arun Jaitley, Delhi",hh:19,mm:30},{m:50,d:"May 09",t1:"RR",t2:"LSG",v:"Sawai Mansingh, Jaipur",hh:19,mm:30},
  {m:51,d:"May 10",t1:"CSK",t2:"LSG",v:"Chepauk, Chennai",hh:15,mm:30},{m:52,d:"May 10",t1:"RCB",t2:"MI",v:"Raipur Cricket Stadium",hh:19,mm:30},{m:53,d:"May 12",t1:"GT",t2:"SRH",v:"NM Stadium, Ahmedabad",hh:19,mm:30},{m:54,d:"May 13",t1:"RCB",t2:"KKR",v:"Raipur Cricket Stadium",hh:19,mm:30},{m:55,d:"May 14",t1:"PBKS",t2:"MI",v:"HPCA, Dharamsala",hh:19,mm:30},{m:56,d:"May 15",t1:"LSG",t2:"CSK",v:"Ekana, Lucknow",hh:19,mm:30},{m:57,d:"May 16",t1:"KKR",t2:"GT",v:"Eden Gardens, Kolkata",hh:19,mm:30},{m:58,d:"May 17",t1:"PBKS",t2:"RCB",v:"HPCA, Dharamsala",hh:15,mm:30},{m:59,d:"May 17",t1:"DC",t2:"RR",v:"Arun Jaitley, Delhi",hh:19,mm:30},{m:60,d:"May 18",t1:"CSK",t2:"SRH",v:"Chepauk, Chennai",hh:19,mm:30},
  {m:61,d:"May 20",t1:"KKR",t2:"MI",v:"Eden Gardens, Kolkata",hh:19,mm:30},{m:62,d:"May 21",t1:"CSK",t2:"GT",v:"Chepauk, Chennai",hh:19,mm:30},{m:63,d:"May 22",t1:"SRH",t2:"RCB",v:"RGI Stadium, Hyderabad",hh:19,mm:30},{m:64,d:"May 23",t1:"LSG",t2:"GT",v:"Ekana, Lucknow",hh:19,mm:30},{m:65,d:"May 24",t1:"KKR",t2:"DC",v:"Eden Gardens, Kolkata",hh:15,mm:30},{m:66,d:"May 24",t1:"MI",t2:"RR",v:"Wankhede, Mumbai",hh:19,mm:30},
];

/* ── CONSTANTS ── */
const BUDGET=100.0;
const ROLE_LIM={WK:[1,4],BAT:[3,6],AR:[1,4],BWL:[3,6]};
const ROLE_ICO={WK:"🧤",BAT:"🏏",AR:"⚡",BWL:"BALL"};
/* Cricket ball icon — based on MDI cricket-ball path, free/open license */
function CricketBall({size=14}){
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{display:"block",flexShrink:0}}>
      {/* Ball body */}
      <circle cx="12" cy="12" r="10" fill="#CC2222"/>
      {/* Shading for depth */}
      <circle cx="12" cy="12" r="10" fill="url(#ballgrad)" opacity="0.35"/>
      <defs>
        <radialGradient id="ballgrad" cx="35%" cy="35%" r="60%">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.5"/>
          <stop offset="100%" stopColor="#000" stopOpacity="0.3"/>
        </radialGradient>
      </defs>
      {/* Main seam — vertical S-curve through centre */}
      <path d="M12 2 C8 5, 16 9, 12 12 C8 15, 16 19, 12 22"
        fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round"/>
      {/* Cross-stitching left of seam */}
      <path d="M10.2 5.5 L8.8 6.8" stroke="#fff" strokeWidth="0.8" strokeLinecap="round"/>
      <path d="M9.5 7.5 L8.1 8.8" stroke="#fff" strokeWidth="0.8" strokeLinecap="round"/>
      <path d="M9.2 9.8 L7.8 11" stroke="#fff" strokeWidth="0.8" strokeLinecap="round"/>
      <path d="M9.5 12.2 L8.1 13.4" stroke="#fff" strokeWidth="0.8" strokeLinecap="round"/>
      <path d="M10.2 14.5 L8.8 15.8" stroke="#fff" strokeWidth="0.8" strokeLinecap="round"/>
      <path d="M11.2 16.8 L9.8 18" stroke="#fff" strokeWidth="0.8" strokeLinecap="round"/>
      {/* Cross-stitching right of seam */}
      <path d="M13.8 5.5 L15.2 6.8" stroke="#fff" strokeWidth="0.8" strokeLinecap="round"/>
      <path d="M14.5 7.5 L15.9 8.8" stroke="#fff" strokeWidth="0.8" strokeLinecap="round"/>
      <path d="M14.8 9.8 L16.2 11" stroke="#fff" strokeWidth="0.8" strokeLinecap="round"/>
      <path d="M14.5 12.2 L15.9 13.4" stroke="#fff" strokeWidth="0.8" strokeLinecap="round"/>
      <path d="M13.8 14.5 L15.2 15.8" stroke="#fff" strokeWidth="0.8" strokeLinecap="round"/>
      <path d="M12.8 16.8 L14.2 18" stroke="#fff" strokeWidth="0.8" strokeLinecap="round"/>
    </svg>
  );
}

/* Render role icon — returns emoji string or JSX for BWL */
function RoleIcon({role,size=14}){
  if(role==="BWL")return <CricketBall size={size}/>;
  return <span style={{fontSize:size,lineHeight:1}}>{ROLE_ICO[role]}</span>;
}

const TC={RCB:"#c8102e",SRH:"#ff6b00",MI:"#0057a8",KKR:"#6b3fa0",CSK:"#c9a227",RR:"#e84393",GT:"#1d7a8c",PBKS:"#ed1f27",DC:"#00a0e3",LSG:"#00b4d8"};
const RC={WK:"#D97706",BAT:"#6366F1",AR:"#8B5CF6",BWL:"#0EA5E9"};
const MON={Jan:0,Feb:1,Mar:2,Apr:3,May:4,Jun:5,Jul:6,Aug:7,Sep:8,Oct:9,Nov:10,Dec:11};

/* ── HELPERS ── */
/* Dynamic today string — matches the "Mon DD" format used in the schedule */
function getTodayStr(){
  const d=new Date();
  const months=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return months[d.getMonth()]+" "+String(d.getDate()).padStart(2,"0");
}

function startUTC(s){
  // IPL matches at 19:30 or 15:30 IST. IST = UTC+5:30, so subtract 5h 30m for UTC.
  const[m,d]=s.d.split(" ");
  return new Date(Date.UTC(2026,MON[m],+d,s.hh-5,s.mm-30));
}
function lockUTC(s){return startUTC(s);} // lock exactly at match start time
function isLocked(s){return s?Date.now()>=lockUTC(s).getTime():false;}
function isStarted(s){return s?Date.now()>=startUTC(s).getTime():false;}
function secsLeft(s){if(!s)return null;const ms=lockUTC(s).getTime()-Date.now();return ms>0?Math.floor(ms/1000):0;}
function secsToStart(s){if(!s)return 0;const ms=startUTC(s).getTime()-Date.now();return ms>0?Math.floor(ms/1000):0;}
function fmtCD(s){if(!s||s<=0)return"LOCKED";if(s>3600)return Math.floor(s/3600)+"h "+String(Math.floor((s%3600)/60)).padStart(2,"0")+"m";return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");}
function fmtStart(s){if(!s)return"";if(isCompleted(s))return"Done";const sec=secsToStart(s);if(sec<=0)return isStarted(s)?"Live now":"Starting soon";if(sec>86400){return Math.floor(sec/86400)+"d "+Math.floor((sec%86400)/3600)+"h";}if(sec>3600)return Math.floor(sec/3600)+"h "+String(Math.floor((sec%3600)/60)).padStart(2,"0")+"m";return String(Math.floor(sec/60)).padStart(2,"0")+":"+String(sec%60).padStart(2,"0");}
function dispT(s){return s.hh===15?"3:30 PM":"7:30 PM";}
// T20 match ~3.5h; after that treat as completed
function isCompleted(s){return s?Date.now()>=startUTC(s).getTime()+3.5*3600*1000:false;}
function isCompositionVisible(s){
  // Team compositions hidden until EXACTLY match start time (7:30 PM or 3:30 PM IST)
  return s?Date.now()>=startUTC(s).getTime():false;
}
function isActuallyLive(s){return s?isStarted(s)&&!isCompleted(s):false;}
function pubLeagueCode(m){return "PUB"+String(m).padStart(3,"0");} // e.g. PUB001
function getFeaturedMatch(){
  // 1. Live right now
  const live=SC.find(s=>isActuallyLive(s));
  if(live)return live;
  // 2. Today's completed match (still relevant for score fetching)
  const todayStr=getTodayStr();
  const todayDone=SC.find(s=>s.d===todayStr&&isCompleted(s));
  if(todayDone)return todayDone;
  // 3. Next upcoming
  return SC.find(s=>!isStarted(s))||null;
}

/* ── SCORING ── */
function calcPts(stats){
  if(!stats)return{base:4,log:[{l:"Playing XI",p:4}]};
  let pts=4;const log=[{l:"Playing XI",p:4}];
  // Support both verbose (didBat/runs/fours) and compact API response (r/b/4s/6s/sr/ov/w/eco/m/lb/ct/st)
  const runs=stats.runs??stats.r??0;
  const balls=stats.balls??stats.b??0;
  const fours=stats.fours??stats["4s"]??0;
  const sixes=stats.sixes??stats["6s"]??0;
  const isOut=stats.isOut??stats.out??false;
  const strikeRate=stats.strikeRate??stats.sr??null;
  const didBat=stats.didBat??(runs>0||balls>0);
  const wickets=stats.wickets??stats.w??0;
  const oversBowled=stats.oversBowled??stats.ov??0;
  const economyRate=stats.economyRate??stats.eco??null;
  const maidens=stats.maidens??stats.m??0;
  const lbwBowled=stats.lbwBowled??stats.lb??0;
  const catches=stats.catches??stats.ct??0;
  const stumpings=stats.stumpings??stats.st??0;
  const roDirect=stats.roDirect??0;
  const roIndirect=stats.roIndirect??0;
  const didBowl=stats.didBowl??(wickets>0||oversBowled>0);

  // ── BATTING ──
  if(didBat||balls>0){
    if(runs){pts+=runs;log.push({l:runs+"r",p:runs});}
    if(fours){pts+=fours*4;log.push({l:fours+"x4",p:fours*4});}
    if(sixes){pts+=sixes*6;log.push({l:sixes+"x6",p:sixes*6});}
    // Milestone: only ONE bonus (century overrides 50/25)
    const ms=runs>=100?[16,"100"]:runs>=75?[12,"75+"]:runs>=50?[8,"50"]:runs>=25?[4,"25"]:null;
    if(ms){pts+=ms[0];log.push({l:ms[1],p:ms[0]});}
    if(runs===0&&isOut){pts-=2;log.push({l:"Duck",p:-2});}
    // SR: use Cricbuzz-fetched value if available, else calculate from balls
    const sr=strikeRate!==null?strikeRate:(balls>=10?runs/balls*100:null);
    if(sr!==null&&(strikeRate!==null?true:balls>=10)){
      const sp=sr>170?6:sr>150?4:sr>130?2:sr<=70&&sr>=60?-2:sr<=59&&sr>=50?-4:sr<50?-6:0;
      if(sp){pts+=sp;log.push({l:"SR "+sr.toFixed(1),p:sp});}
    }
  }

  // ── BOWLING ──
  if(didBowl||oversBowled>0||wickets>0){
    if(wickets){pts+=wickets*25;log.push({l:wickets+"w",p:wickets*25});}
    if(lbwBowled){pts+=lbwBowled*8;log.push({l:"LBW/Bowled",p:lbwBowled*8});}
    const h=wickets>=5?[16,"5w haul"]:wickets>=4?[8,"4w haul"]:wickets>=3?[4,"3w haul"]:null;
    if(h){pts+=h[0];log.push({l:h[1],p:h[0]});}
    if(maidens){pts+=maidens*4;log.push({l:"Maiden",p:maidens*4});}
    // Economy: use Cricbuzz value directly if available, else skip (avoids bad calc)
    const eco=economyRate!==null?economyRate:(oversBowled>=2&&stats.runsConceded!==undefined?stats.runsConceded/oversBowled:null);
    const minOvers=eco!==null;
    if(eco!==null&&minOvers){
      const ep=eco<5?6:eco<6?4:eco<=7?2:eco>=12?-6:eco>=11?-4:eco>=10?-2:0;
      if(ep){pts+=ep;log.push({l:"Eco "+eco.toFixed(2),p:ep});}
    }
  }

  // ── FIELDING ──
  if(catches){pts+=catches*8;log.push({l:catches+"c",p:catches*8});if(catches>=3){pts+=4;log.push({l:"3+ catches",p:4});}}
  if(stumpings){pts+=stumpings*12;log.push({l:"Stumping",p:stumpings*12});}
  if(roDirect){pts+=roDirect*12;log.push({l:"Direct RO",p:roDirect*12});}
  if(roIndirect){pts+=roIndirect*6;log.push({l:"Indirect RO",p:roIndirect*6});}
  return{base:pts,log};
}
function applyMul(base,isCap,isVC){return isCap?Math.round(base*2):isVC?Math.round(base*1.5):base;}

/* ── API ── */
// CricAPI-based scorecard fetching — no AI token limits, direct structured JSON
function normN(s){return(s||"").toLowerCase().replace(/[^a-z\s]/g,"").replace(/\s+/g," ").trim();}
function lastName(s){const p=normN(s).split(" ");return p[p.length-1];}
function matchName(apiName,ourName){
  const a=normN(apiName),o=normN(ourName);
  if(a===o)return true;
  // Last name match
  if(lastName(a)===lastName(o)&&lastName(a).length>3)return true;
  // Both contain at least 2 common words
  const aw=new Set(a.split(" ")),ow=o.split(" ");
  const common=ow.filter(w=>w.length>3&&aw.has(w));
  return common.length>=2;
}
async function fetchLive(match,names,storedMatchId){
  // Include stored matchId so completed matches can be re-fetched by ID
  let url="/api/cricapi/score?t1="+match.t1+"&t2="+match.t2;
  if(storedMatchId)url+="&mid="+encodeURIComponent(storedMatchId);
  const res=await fetch(url);
  if(!res.ok){const e=await res.json().catch(()=>({}));throw new Error(e.error||"CricAPI "+res.status);}
  const data=await res.json();

  // data.players keys are CricAPI names — remap to our exact squad names
  const apiPlayers=data.players||{};
  const apiKeys=Object.keys(apiPlayers);
  const mapped={};
  names.forEach(ourName=>{
    // Try exact match first, then fuzzy
    const exact=apiPlayers[ourName];
    if(exact!==undefined){mapped[ourName]=exact;return;}
    const fuzzy=apiKeys.find(k=>matchName(k,ourName));
    mapped[ourName]=fuzzy?apiPlayers[fuzzy]:{};
  });

  const result={
    matchStatus:data.matchStatus||"Not Started",
    score:data.score||"",
    players:mapped,
    matchId:data.matchId||storedMatchId||null,
  };
  return{text:JSON.stringify(result),ti:0,to:0};
}
function parseJSON(raw){
  if(!raw)return null;
  const c=raw.replace(/```json\s*/g,"").replace(/```\s*/g,"").trim();
  // Try direct parse
  try{return JSON.parse(c);}catch{}
  // Try extracting first {...} block (handles extra text before/after)
  const m=c.match(/\{[\s\S]*\}/);
  if(m)try{return JSON.parse(m[0]);}catch(e){
    // Last resort: try to fix truncated JSON by closing open structures
    let s=m[0];
    const opens=(s.match(/\{/g)||[]).length-(s.match(/\}/g)||[]).length;
    const aarr=(s.match(/\[/g)||[]).length-(s.match(/\]/g)||[]).length;
    s+="]".repeat(Math.max(0,aarr))+"}".repeat(Math.max(0,opens));
    try{return JSON.parse(s);}catch{}
  }
  return null;
}

/* ── STORAGE — localStorage primary, localStorage secondary ── */
function lsSet(k,v){try{localStorage.setItem(k,v);}catch{}}
function lsGet(k){try{return localStorage.getItem(k);}catch{return null;}}
function lsDel(k){try{localStorage.removeItem(k);}catch{}}
function lsKeys(prefix){try{return Object.keys(localStorage).filter(k=>k.startsWith(prefix));}catch{return[];}}
/* ── Server-first storage — all data persisted in PostgreSQL ──────────── */
const api=(url,opts={})=>fetch(url,{credentials:"include",...opts,headers:{"Content-Type":"application/json",...(opts.headers||{})}});
const ST={
  /* Team selection per match — source of truth: server DB */
  async save(id,data){
    try{await api("/api/user/team/"+id,{method:"POST",body:JSON.stringify(data)});}catch{}
    lsSet("ipl_fc_"+id,JSON.stringify(data)); // local cache
  },
  async load(id){
    try{
      const r=await api("/api/user/team/"+id);
      if(r.ok){const d=await r.json();lsSet("ipl_fc_"+id,JSON.stringify(d));return d;}
    }catch{}
    const r=lsGet("ipl_fc_"+id);if(r)try{return JSON.parse(r);}catch{}
    return null;
  },
  async del(id){
    try{await api("/api/user/team/"+id,{method:"DELETE"});}catch{}
    lsDel("ipl_fc_"+id);
  },
  /* Preferences key/value — source of truth: server DB */
  async setVal(key,val){
    try{await api("/api/user/prefs",{method:"POST",body:JSON.stringify({[key]:val})});}catch{}
    lsSet("ipl_app_"+key,JSON.stringify({v:val}));
  },
  async getVal(key,fallback=null){
    const r=lsGet("ipl_app_"+key);if(r)try{return JSON.parse(r).v;}catch{}
    return fallback;
  },
  /* Load ALL prefs at once from server — call on boot after auth */
  async loadAllPrefs(){
    try{
      const r=await api("/api/user/prefs");
      if(r.ok){
        const d=await r.json();
        // Cache each key in localStorage for offline use
        for(const[k,v]of Object.entries(d))lsSet("ipl_app_"+k,JSON.stringify({v}));
        return d;
      }
    }catch{}
    return null;
  },
  /* Migrate existing localStorage team data to server (one-time on login) */
  async migrateLocal(){
    const ids=lsKeys("ipl_fc_").map(k=>+k.replace("ipl_fc_","")).filter(n=>n>0);
    for(const id of ids){
      const d=lsGet("ipl_fc_"+id);
      if(d)try{await api("/api/user/team/"+id,{method:"POST",body:d});}catch{}
    }
  },
  async listMatchIds(){
    try{
      const r=await api("/api/user/teams");
      if(r.ok){const d=await r.json();if(d.matchIds?.length)return d.matchIds;}
    }catch{}
    return lsKeys("ipl_fc_").map(k=>+k.replace("ipl_fc_","")).filter(n=>n>0);
  },
};

/* ── SEASON STATS ENGINE ──────────────────────────────────────────────── */
// leagueCode scopes season stats per league so all players in same league share the same stats
async function loadSeasonStats(leagueCode){
  // 1. Server (shared, primary)
  if(leagueCode){
    try{
      const r=await fetch("/api/season/"+leagueCode);
      if(r.ok){const d=await r.json();if(d)return d;}
    }catch{}
  }
  // 2. localStorage fallback
  try{const ls=localStorage.getItem("ipl_season_"+(leagueCode||"global"));if(ls)return JSON.parse(ls);}catch{}
  // 3. localStorage legacy fallback
  try{const r=await localStorage.get("season_stats_v1");if(r?.value)return JSON.parse(r.value);}catch{}
  return{players:{},knownMatches:{}};
}
async function saveSeasonStats(stats,leagueCode){
  // 1. Server (shared, primary)
  if(leagueCode){
    try{await fetch("/api/season/"+leagueCode,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(stats)});}catch{}
  }
  // 2. localStorage fallback
  try{localStorage.setItem("ipl_season_"+(leagueCode||"global"),JSON.stringify(stats));}catch{}
}
function computeSeasonStats(stats){
  // Derive aggregate fields for each player from their match history
  const knownMatchIds=Object.keys(stats.knownMatches||{}).map(Number);
  const totalMatchCount=knownMatchIds.length;
  const players={};
  for(const[name,p]of Object.entries(stats.players||{})){
    const matches=p.matches||{};
    let total=0,wins=0,top3=0,zeros=0,played=0;
    for(const[mid,m]of Object.entries(matches)){
      if(m.joined===false)continue;
      played++;
      total+=m.pts||0;
      if(m.rank===1)wins++;
      if(m.rank<=3)top3++;
      if((m.pts||0)===0&&m.done)zeros++;
    }
    const misses=totalMatchCount-played;
    players[name]={matches,total,wins,top3,zeros,played,misses};
  }
  return{...stats,players,totalMatchCount};
}

const LR={};
function genCode(){const c="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";return Array.from({length:6},()=>c[Math.floor(Math.random()*c.length)]).join("");}
function lgEncode(lg){try{const s={...lg,teams:lg.teams.map(t=>({...t,selected:undefined}))};return btoa(unescape(encodeURIComponent(JSON.stringify(s))));}catch{return "";}}
function lgDecode(s){try{return JSON.parse(decodeURIComponent(escape(atob(s))));}catch{return null;}}
function getShareLink(lg){try{const base=window.location.href.split("?")[0];const enc=lgEncode(lg);return base+"?join="+lg.code+(enc?"&lg="+enc:"");}catch{return "?join="+(lg.code||lg);}}
const LG={
  async save(lg){
    const v=JSON.stringify(lg);
    // 1. Server-side — cross-device, everyone sees the same data
    try{await api("/api/league/"+lg.code,{method:"POST",body:v});}catch{}
    // 2. localStorage — device fallback so app works offline too
    lsSet("ipl_lg_"+lg.code,v);
    // 3. localStorage — Claude artifact env fallback
    try{await localStorage.set("lg_"+lg.code,v,true);}catch{}
    LR[lg.code]=JSON.parse(JSON.stringify(lg));
    return true;
  },
  async load(code,skipCache=false){
    const k=code.toUpperCase().trim();
    if(!skipCache&&LR[k]){
      LG.load(k,true).then(fresh=>{if(fresh)LR[k]=fresh;}).catch(()=>{});
      return JSON.parse(JSON.stringify(LR[k]));
    }
    // 1. Server-side (always fresh, always cross-device)
    try{
      const r=await api("/api/league/"+k);
      if(r.ok){const d=await r.json();if(d&&d.code){lsSet("ipl_lg_"+k,JSON.stringify(d));LR[k]=d;return d;}}
    }catch{}
    // 2. localStorage fallback
    const ls=lsGet("ipl_lg_"+k);
    if(ls)try{const d=JSON.parse(ls);LR[k]=d;return d;}catch{}
    // 3. localStorage fallback
    try{const r=await localStorage.get("lg_"+k,true);if(r?.value){const d=JSON.parse(r.value);lsSet("ipl_lg_"+k,r.value);LR[k]=d;return d;}}catch{}
    // 4. In-memory last resort
    if(LR[k])return JSON.parse(JSON.stringify(LR[k]));
    return null;
  },
  async refresh(code){return LG.load(code,true);},
};

/* ── DEMO BUILDER ── */
function buildDemoTeams(match){
  const all=[...(SQUADS[match.t1]||[]).map(p=>({...p,team:match.t1})),...(SQUADS[match.t2]||[]).map(p=>({...p,team:match.t2}))];
  function pick(sortFn,capRole,vcRole){
    const pool=[...all].sort(sortFn);const sel=[],rc={WK:0,BAT:0,AR:0,BWL:0},tc={};let bud=100;
    const ok=(p)=>{if(sel.find(s=>s.n===p.n))return false;if((rc[p.r]||0)>=ROLE_LIM[p.r][1])return false;if((tc[p.team]||0)>=7)return false;if(p.c>bud-(11-sel.length-1)*6.0)return false;return true;};
    for(const p of pool){if(sel.length>=11)break;if(ok(p)){sel.push(p);bud-=p.c;rc[p.r]=(rc[p.r]||0)+1;tc[p.team]=(tc[p.team]||0)+1;}}
    for(const[r,[mn]]of Object.entries(ROLE_LIM)){while((rc[r]||0)<mn&&sel.length<11){const c=[...all].filter(p=>p.r===r&&!sel.find(s=>s.n===p.n)&&ok(p)).sort((a,b)=>a.c-b.c);if(!c.length)break;const p=c[0];sel.push(p);bud-=p.c;rc[p.r]=(rc[p.r]||0)+1;tc[p.team]=(tc[p.team]||0)+1;}}
    if(sel.length!==11)return null;
    const cap=sel.find(p=>p.r===capRole)||sel.sort((a,b)=>b.c-a.c)[0];
    const vc=sel.filter(p=>p.n!==cap.n).find(p=>p.r===vcRole)||sel.filter(p=>p.n!==cap.n).sort((a,b)=>b.c-a.c)[0];
    return{sel,cap:cap.n,vc:vc.n};
  }
  return{prime:pick((a,b)=>b.c-a.c,"AR","BWL"),swim:pick((a,b)=>(b.team===match.t2?b.c+0.1:b.c)-(a.team===match.t2?a.c+0.1:a.c),"BAT","AR"),dream:pick((a,b)=>b.c!==a.c?b.c-a.c:a.team===match.t1?-1:1,"WK","BWL")};
}

/* ── SHARED COMPONENTS ── */
function Spinner(){return <div style={{width:32,height:32,border:"2px solid rgba(129,140,248,0.15)",borderTopColor:"#818CF8",borderRadius:"50%",animation:"_sp 0.8s linear infinite"}}/>;}
function Overlay({msg}){return <div style={{position:"fixed",inset:0,background:"rgba(13,17,23,0.85)",zIndex:9999,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:14,backdropFilter:"blur(4px)"}}><Spinner/><div style={{color:"#818CF8",fontSize:13,fontWeight:600,textAlign:"center",maxWidth:220,lineHeight:1.5}}>{msg}</div><style>{"@keyframes _sp{to{transform:rotate(360deg)}}"}</style></div>;}
function Toast({msg,onClose}){if(!msg)return null;return <div style={{position:"fixed",bottom:72,left:14,right:14,zIndex:9998,background:"#1e293b",borderRadius:12,padding:"11px 14px",display:"flex",alignItems:"center",gap:10,boxShadow:"0 8px 32px rgba(0,0,0,0.4)",border:"1px solid rgba(148,163,184,0.15)"}}><span style={{flex:1,color:"#e2e8f0",fontSize:12,fontWeight:500,lineHeight:1.4}}>{msg}</span><button onClick={onClose} style={{background:"none",border:"none",color:"#64748b",fontSize:20,cursor:"pointer",lineHeight:1}}>x</button></div>;}

/* ── MAIN APP ── */
export default function App(){
  const[dark,setDark]=useState(false);
  const th=dark?TH.dark:TH.light;

  /* Tabs: 0=Team, 1=League, 2=Standings */
  const[tab,setTab]=useState(0);

  /* Tab 1 - Team flow */
  const[phase,setPhase]=useState("home"); // home | pick | cvc | live
  const[match,setMatch]=useState(null);
  const[teamName,setTeamName]=useState(()=>{try{return localStorage.getItem("ipl_teamName")||"My XI";}catch{return"My XI";}});
  const[editingName,setEditingName]=useState(false);
  const[sel,setSel]=useState([]);
  const[cap,setCap]=useState(null);
  const[vc,setVC]=useState(null);
  const[roleTab,setRoleTab]=useState("ALL");
  const[teamTab,setTeamTab]=useState("ALL");
  const[sortBy,setSortBy]=useState("cr");
  const[confirmClear,setConfirmClear]=useState(false);
  const[saveMsg,setSaveMsg]=useState("");
  const[savedTeams,setSavedTeams]=useState({});
  const[savedIds,setSavedIds]=useState([]);
  const[lockSecs,setLockSecs]=useState(null);
  const[locked,setLocked]=useState(false);
  const[startSecs,setStartSecs]=useState(null);
  const[expanded,setExpanded]=useState(null);
  /* Live */
  const[pStats,setPStats]=useState({});
  const[scoreStr,setScoreStr]=useState("");
  const[matchStatus,setMatchStatus]=useState("");
  const[refreshCt,setRefreshCt]=useState(0);
  const[tokens,setTokens]=useState({in:0,out:0});
  const[lastUpd,setLastUpd]=useState(null);
  const[rCD,setRCD]=useState(900);
  const[loading,setLoading]=useState(false);
  const[loadMsg,setLoadMsg]=useState("");

  /* Auth */
  const[loggedInUser,setLoggedInUser]=useState(null); // null=checking, ""=not logged in, "NAME"=logged in
  const[authChecking,setAuthChecking]=useState(true);
  const[loginForm,setLoginForm]=useState({username:"",password:"",mode:"login",err:"",loading:false});

  /* League state (shared across tabs 1+2+3) */
  const[league,setLeague]=useState(null);
  const[myOwnerName,setMyOwnerName]=useState("");
  const[lgForm,setLgForm]=useState({name:"",owner:"",maxTeams:6,code:""});
  const[lgLoading,setLgLoading]=useState(false);
  const[lgErr,setLgErr]=useState("");
  const[lgView,setLgView]=useState("home"); // home|create|join (Tab 2 sub-views)
  const[copied,setCopied]=useState("");
  const[previewTeam,setPreviewTeam]=useState(null); // Tab 3 preview modal
  const[drillTeam,setDrillTeam]=useState(null); // player-points drill-down in standings
  const[autoJoinCode,setAutoJoinCode]=useState("");
  const[lgMatchSecs,setLgMatchSecs]=useState(null); // countdown shown in league tab

  /* Season stats + delete */
  const[seasonStats,setSeasonStats]=useState({players:{},knownMatches:{}});
  const[viewingPlayer,setViewingPlayer]=useState(null); // drill-down in season tab
  const[confirmDelete,setConfirmDelete]=useState(false);
  /* Match info — toss + playing XI, fetched max 2x in toss window */
  const[matchInfo,setMatchInfo]=useState(null);
  const[matchInfoFetching,setMatchInfoFetching]=useState(false);
  const matchInfoFetchCount=useRef(0);
  /* CricAPI matchId (UUID) — stored so completed matches can still be re-fetched */
  const matchIdRef=useRef(null);
  /* Standings manual fetch */
  const[sfLoading,setSfLoading]=useState(false);
  const[diagMode,setDiagMode]=useState(false);
  const[diagTaps,setDiagTaps]=useState(0);
  const[diagResults,setDiagResults]=useState([]);
  const[diagRunning,setDiagRunning]=useState(false);
  const[sfMsg,setSfMsg]=useState("");
  const[stdCountdown,setStdCountdown]=useState(null);
  const[compareTeams,setCompareTeams]=useState(null); // {teamA, teamB} for head-to-head compare view // live countdown in standings tab
  const[compareSelected,setCompareSelected]=useState([]); // up to 2 ownerNames selected for comparison
  const[allLocalLeagues,setAllLocalLeagues]=useState([]); // all leagues saved in localStorage for quick-switch
  const[archiveList,setArchiveList]=useState([]); // list of archived league snapshots
  const[archiveView,setArchiveView]=useState(null); // currently viewing an archived league
  /* Toast */
  const[err,setErr]=useState("");

  const refreshRef=useRef(null),liveRef=useRef(null),cdRef=useRef(null),lockRef=useRef(null);
  const rcdMaxRef=useRef(900);
  const currentOvRef=useRef(0); // current over count, updated on each score fetch — drives refresh interval
  const sfLastFetch=useRef(0); // timestamp of last fetch — for 60s cooldown
  const hasBooted=useRef(false); // prevents persist hooks from overwriting storage before boot completes
  const matchTabFetchedRef=useRef(false); // auto-fetch toss once per match per session

  /* ── Boot loader: restore all persisted state on startup ── */
  useEffect(()=>{
    async function boot(){
      // ── Step 0: Check authentication ──────────────────────────────────
      let username="";
      try{
        const meRes=await api("/api/auth/me");
        if(meRes.ok){
          const me=await meRes.json();
          username=me.username||"";
          setLoggedInUser(username);
          setMyOwnerName(username);
        } else {
          // Not logged in — show login screen, stop boot
          setLoggedInUser("");
          setAuthChecking(false);
          return;
        }
      }catch{
        setLoggedInUser("");
        setAuthChecking(false);
        return;
      }
      setAuthChecking(false);

      // ── Step 1: Migrate any existing localStorage team data to server ──
      // (silent, one-time — idempotent since server upserts)
      ST.migrateLocal().catch(()=>{});

      // ── Step 2: Load all server prefs (activeLeagueCode, teamName, theme) ─
      const prefs=await ST.loadAllPrefs();
      const lgCode=prefs?.activeLeagueCode||await ST.getVal("activeLeagueCode")||null;

      // ── Step 3: Restore saved match IDs ─────────────────────────────────
      const ids=await ST.listMatchIds();
      if(ids.length)setSavedIds(ids);

      // ── Step 4: Restore active league ───────────────────────────────────
      if(lgCode){
        const lg=await LG.load(lgCode);
        if(lg){
          setLeague(lg);
          // Restore teamName from: league entry → server prefs → localStorage → default
          // First try matching by username (new auth flow)
          let entry=lg.teams?.find(t=>t.ownerName===username);
          // Fallback: match by saved teamName or prefs teamName (pre-auth users)
          if(!entry){
            const savedTN=prefs?.teamName||localStorage.getItem("ipl_teamName")||"";
            if(savedTN&&savedTN!=="My XI"){
              entry=lg.teams?.find(t=>t.ownerName===savedTN||t.teamName===savedTN);
            }
          }
          if(entry){
            // Restore the owner name so league identity is correct
            if(entry.ownerName&&entry.ownerName!==username){
              setMyOwnerName(entry.ownerName);
            }
            if(entry.teamName&&entry.teamName!=="My XI"){
              setTeamName(entry.teamName);
            }
          } else if(prefs?.teamName&&prefs.teamName!=="My XI"){
            setTeamName(prefs.teamName);
          }
        }
      }

      // ── Step 5: Restore teamName from saved teams if still default ───────
      if(!teamName||teamName==="My XI"){
        const allIds=await ST.listMatchIds();
        for(const id of allIds){
          const t=await ST.load(id);
          if(t?.teamName&&t.teamName!=="My XI"){setTeamName(t.teamName);break;}
        }
      }

      // ── Step 6: Load season stats ────────────────────────────────────────
      const rawStats=await loadSeasonStats(lgCode||null);
      setSeasonStats(computeSeasonStats(rawStats));

      // ── Step 7: URL-based invite link handling ───────────────────────────
      // Safety rule: NEVER overwrite an existing active league from a URL param alone.
      // Only act when:
      //   B) ?join + ?lg present (explicit share-link invite) AND code differs from saved code
      try{
        const p=new URLSearchParams(window.location.search);
        const jc=p.get("join"),lgParam=p.get("lg");
        if(jc&&/^[A-Z0-9]{6}$/i.test(jc)){
          const code=jc.toUpperCase();
          const alreadyMember=lgCode===code;
          if(alreadyMember){
            setAutoJoinCode("");
          } else if(lgParam&&lgCode!==code){
            // Explicit share-link invite to a different league
            setAutoJoinCode(code);
            const d=lgDecode(lgParam);
            if(d&&d.code){
              LR[d.code]=d;LG.save(d);
              setSel([]);setCap(null);setVC(null);
              if(d.matchId){await ST.del(d.matchId);}
              if(lgCode!==code){setLeague(null);}
            }
          }
        }
      }catch{}
    }
    boot().then(()=>{hasBooted.current=true;}).catch(()=>{hasBooted.current=true;});
  },[]);

  /* Update season stats from a league snapshot */
  async function updateSeasonStatsFromLeague(lg){
    if(!lg||!lg.matchId||!lg.teams)return;
    const matchObj=SC.find(s=>s.m===lg.matchId);
    const done=matchObj?isCompleted(matchObj):false;
    const title=lg.matchTitle||("Match "+lg.matchId);
    // Load current stats
    const raw=await loadSeasonStats();
    // Register this match as "known"
    raw.knownMatches=raw.knownMatches||{};
    raw.knownMatches[lg.matchId]={title,leagueCode:lg.code,done};
    raw.players=raw.players||{};
    // Rank teams
    const ranked=[...lg.teams].sort((a,b)=>b.points-a.points);
    ranked.forEach((team,i)=>{
      const name=team.ownerName;
      if(!raw.players[name])raw.players[name]={matches:{}};
      raw.players[name].matches=raw.players[name].matches||{};
      raw.players[name].matches[lg.matchId]={
        pts:team.points||0,rank:i+1,title,done,
        leagueCode:lg.code,teamName:team.teamName,
        captain:team.captain,vc:team.vc,joined:true,
        updatedAt:Date.now()
      };
    });
    await saveSeasonStats(raw,lg.code);
    setSeasonStats(computeSeasonStats(raw));
  }

  /* Remove a player from season stats permanently */
  async function deleteSeasonPlayer(name){
    const lc=league?.code||null;
    const raw=await loadSeasonStats(lc);
    delete raw.players[name];
    await saveSeasonStats(raw,lc);
    setSeasonStats(computeSeasonStats(raw));
    if(viewingPlayer===name)setViewingPlayer(null);
  }

  /* Archive current league — frozen snapshot saved to DB per owner, additive only */
  async function archiveLeague(){
    if(!league||!myOwnerName)return;
    const ranked=[...league.teams].sort((a,b)=>b.points-a.points);
    const entry={leagueCode:league.code,name:league.name,matchTitle:league.matchTitle||"",teams:ranked,archivedAt:Date.now()};
    try{
      await fetch("/api/archives/"+encodeURIComponent(myOwnerName),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(entry)});
      setArchiveList(prev=>{const l=[...prev.filter(e=>e.leagueCode!==league.code),entry];return l.sort((a,b)=>b.archivedAt-a.archivedAt);});
      setSfMsg("✓ League archived!");
      setTimeout(()=>setSfMsg(""),3000);
    }catch{setSfMsg("Archive failed. Try again.");}
  }

  /* Fetch toss + playing XI from CricAPI match_info — max 2 calls per match */
  async function fetchMatchInfo(t1,t2,mid){
    if(matchInfoFetchCount.current>=2||matchInfoFetching)return;
    setMatchInfoFetching(true);
    try{
      let url="/api/cricapi/matchinfo?t1="+t1+"&t2="+t2;
      if(mid)url+="&mid="+encodeURIComponent(mid);
      const r=await fetch(url);
      if(!r.ok)return;
      const d=await r.json();
      if(d&&(d.tossWinner||d.players)){
        setMatchInfo(d);
        matchInfoFetchCount.current++;
      }
    }catch{}
    finally{setMatchInfoFetching(false);}
  }

  /* ── Persist teamName: localStorage + server so it survives any device/reload ── */
  useEffect(()=>{
    try{localStorage.setItem("ipl_teamName",teamName);}catch{}
    if(!hasBooted.current)return;
    // Save to server keyed by ownerName so it restores on any device
    if(myOwnerName&&teamName&&teamName!=="My XI"){
      try{fetch("/api/prefs/teamName_"+encodeURIComponent(myOwnerName),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({teamName,savedAt:Date.now()})});}catch{}
    }
    if(league&&myOwnerName){
      const updated={...league,teams:league.teams.map(t=>
        t.ownerName===myOwnerName?{...t,teamName}:t
      )};
      LG.save(updated);
      setLeague(updated);
    }
  },[teamName]);
  useEffect(()=>{
    if(league)ST.setVal("activeLeagueCode",league.code);setDrillTeam(null);
  },[league]);
  useEffect(()=>{
    if(myOwnerName)ST.setVal("activeOwnerName",myOwnerName);
  },[myOwnerName]);

  /* Load archive list from server when owner name is known */
  useEffect(()=>{
    if(!myOwnerName)return;
    fetch("/api/archives/"+encodeURIComponent(myOwnerName))
      .then(r=>r.ok?r.json():null)
      .then(d=>{if(Array.isArray(d))setArchiveList(d);})
      .catch(()=>{});
  },[myOwnerName]);

  /* Auto-fetch toss info when Match tab (tab 2) is opened in toss window */
  useEffect(()=>{
    if(tab!==2)return;
    // Mirror the same match-selection logic as renderMatchTab
    const lgMatch=league?.matchId?SC.find(s=>s.m===league.matchId):null;
    const lm=(lgMatch&&(isActuallyLive(lgMatch)||lgMatch.d===getTodayStr()))?lgMatch:getFeaturedMatch();
    if(!lm||matchInfo||matchInfoFetching||matchTabFetchedRef.current)return;
    const ms=startUTC(lm).getTime();
    const now=Date.now();
    const inTossWindow=now>=ms-35*60*1000&&now<=ms+10*60*1000;
    const matchLive=isActuallyLive(lm);
    if((inTossWindow||matchLive)&&matchInfoFetchCount.current<2){
      matchTabFetchedRef.current=true;
      fetchMatchInfo(lm.t1,lm.t2,matchIdRef.current);
    }
  },[tab,league?.matchId]);

  /* Reset match-tab auto-fetch flag when match changes */
  useEffect(()=>{matchTabFetchedRef.current=false;},[league?.matchId]);

  /* Pre-fill league form owner with logged-in username */
  useEffect(()=>{
    if(loggedInUser)setLgForm(f=>({...f,owner:f.owner||loggedInUser}));
  },[loggedInUser]);

  /* Auto-save team to server whenever selection changes — debounced 800ms */
  const autoSaveTimer=useRef(null);
  useEffect(()=>{
    if(!hasBooted.current||!match||!loggedInUser)return;
    clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current=setTimeout(()=>{
      ST.save(match.m,{sel,cap,vc,teamName});
    },800);
    return()=>clearTimeout(autoSaveTimer.current);
  },[sel,cap,vc,teamName,match?.m,loggedInUser]);

  /* Fetch all leagues from server for the quick-switch panel — runs when active league changes */
  useEffect(()=>{
    (async()=>{
      try{
        const r=await api("/api/leagues/all");
        if(r.ok){
          const srvLeagues=await r.json();
          if(Array.isArray(srvLeagues)&&srvLeagues.length>0){
            setAllLocalLeagues(srvLeagues);
            return;
          }
        }
      }catch{}
      // Fallback: scan localStorage for cached leagues
      try{
        const found=[];
        for(let i=0;i<localStorage.length;i++){
          const k=localStorage.key(i);
          if(k&&k.startsWith("ipl_lg_")){
            try{const d=JSON.parse(localStorage.getItem(k));if(d&&d.code)found.push(d);}catch{}
          }
        }
        found.sort((a,b)=>(b.teams?.length||0)-(a.teams?.length||0));
        setAllLocalLeagues(found);
      }catch{}
    })();
  },[league?.code]);

  /* Credits */
  const credUsed=useMemo(()=>sel.reduce((s,p)=>s+p.c,0),[sel]);
  const credLeft=useMemo(()=>+(BUDGET-credUsed).toFixed(1),[credUsed]);
  const crPct=credUsed/BUDGET*100;
  const rc=useMemo(()=>{const c={WK:0,BAT:0,AR:0,BWL:0};sel.forEach(p=>{if(c[p.r]!==undefined)c[p.r]++;});return c;},[sel]);
  const valErrs=useMemo(()=>{const e=[];if(sel.length!==11)e.push("Select "+(11-sel.length)+" more");if(!cap)e.push("Pick Captain");if(!vc)e.push("Pick VC");Object.entries(ROLE_LIM).forEach(([r,[mn,mx]])=>{const cnt=rc[r]||0;if(cnt<mn||cnt>mx)e.push(r+": "+cnt+" ("+mn+"-"+mx+")");});return e;},[sel,cap,vc,rc]);
  function getPts(n){const{base,log}=calcPts(pStats[n]);const isCap=n===cap,isVC=n===vc;return{total:applyMul(base,isCap,isVC),base,log,isCap,isVC};}
  const teamTotal=useMemo(()=>sel.reduce((s,p)=>s+getPts(p.n).total,0),[sel,pStats,cap,vc]);
  const costUSD=useMemo(()=>((tokens.in*3+tokens.out*15)/1e6).toFixed(4),[tokens]);

  /* League computed */
  const leagueRanked=useMemo(()=>league?[...league.teams].sort((a,b)=>b.points-a.points):[],[league]);
  const myRank=useMemo(()=>leagueRanked.findIndex(t=>t.ownerName===myOwnerName)+1,[leagueRanked,myOwnerName]);

  /* Lock timer + league countdown ticker */
  useEffect(()=>{
    if(!match||phase==="live"){setLockSecs(null);return;}
    const tick=()=>{
      setLockSecs(secsLeft(match));
      setLocked(isLocked(match));
      setLgMatchSecs(secsToStart(match)); // keeps league tab countdown live
    };
    tick();lockRef.current=setInterval(tick,1000);return()=>clearInterval(lockRef.current);
  },[match,phase]);

  /* Team actions */
  function toggle(player){
    if(locked)return;
    const inTeam=sel.find(p=>p.n===player.n);
    if(inTeam){setSel(s=>s.filter(p=>p.n!==player.n));if(cap===player.n)setCap(null);if(vc===player.n)setVC(null);setErr("");return;}
    if(sel.length>=11){setErr("Already 11 players.");return;}
    const left=11-sel.length-1;if(player.c>(credLeft-left*6.0)){setErr("Not enough credits.");return;}
    if((rc[player.r]||0)+1>ROLE_LIM[player.r][1]){setErr("Max "+ROLE_LIM[player.r][1]+" "+player.r+".");return;}
    if(sel.filter(p=>p.team===player.team).length+1>7){setErr("Max 7 from "+player.team+".");return;}
    setSel(s=>[...s,player]);setErr("");
  }
  function toggleCap(n){if(locked)return;if(vc===n)setVC(null);setCap(c=>c===n?null:n);}
  function toggleVC(n){if(locked)return;if(cap===n)setCap(null);setVC(v=>v===n?null:n);}
  async function openMatch(s){
    setMatch(s);setPhase("pick");setRoleTab("ALL");setTeamTab("ALL");setSortBy("cr");setConfirmClear(false);setErr("");setExpanded(null);
    const saved=savedTeams[s.m]||(await ST.load(s.m));
    if(saved?.selected?.length){setSel(saved.selected);setCap(saved.captain||null);setVC(saved.vc||null);}
    else{setSel([]);setCap(null);setVC(null);}
    // teamName is global — never reset it per match
  }
  function saveTeam(){
    if(!match)return;
    const data={teamName,selected:sel,captain:cap,vc,savedAt:Date.now()};
    setSavedTeams(p=>({...p,[match.m]:data}));
    setSavedIds(ids=>ids.includes(match.m)?ids:[...ids,match.m]);
    setSaveMsg("Saved");
    setTimeout(()=>setSaveMsg(""),2000);
    ST.save(match.m,data);
    // Auto-sync to league entry on server so Standings "View XI" reflects latest picks
    if(league&&myOwnerName&&league.matchId===match.m&&!isStarted(match)){
      const upd={...league,teams:league.teams.map(t=>
        t.ownerName===myOwnerName
          ?{...t,teamName,captain:cap,vc,selected:sel,lastUpdated:Date.now()}
          :t
      )};
      LG.save(upd);
      setLeague(upd);
    }
  }
  function clearTeam(){setSel([]);setCap(null);setVC(null);setConfirmClear(false);if(match){setSavedTeams(p=>{const n={...p};delete n[match.m];return n;});setSavedIds(ids=>ids.filter(id=>id!==match.m));ST.del(match.m);}}
  function startLive(){
    if(valErrs.length){setErr(valErrs[0]);return;}
    setErr("");saveTeam();
    const alreadyStarted=isStarted(match);
    const init={};sel.forEach(p=>{init[p.n]={didBat:false,runs:0,balls:0,fours:0,sixes:0,isOut:false,strikeRate:null,didBowl:false,oversBowled:0,wickets:0,economyRate:null,maidens:0,lbwBowled:0,catches:0,stumpings:0,roDirect:0,roIndirect:0};});
    currentOvRef.current=0;
    setPStats(init);setScoreStr("");setMatchStatus(alreadyStarted?"":"Not Started");setRCD(900);setRefreshCt(0);setPhase("live");
    if(alreadyStarted)setTimeout(()=>refreshRef.current&&refreshRef.current(),300);
  }

  /* Over-based refresh schedule (matches CricAPI quota plan):
     Overs 1–10  → 15 min (900s)  ~10 calls/innings
     Overs 11–15 → 10 min (600s)  ~5 calls
     Overs 16–20 →  3 min (180s)  ~10 calls
     Total ~25 calls/innings, ~50 for both — cheap enough for 2000/day quota */
  function parseCurrentOvers(score){
    const m=[...(score||"").matchAll(/\((\d+\.?\d*)\s*(?:ov)?\)/g)];
    if(!m.length)return 0;
    return parseFloat(m[m.length-1][1])||0;
  }
  function getRefreshInterval(){
    const ov=currentOvRef.current;
    if(ov<=10)return 900;
    if(ov<=15)return 600;
    return 180;
  }
  const retryRef=useRef(0);
  const doRefresh=async(isRetry=false)=>{
    if(!match||!sel.length)return;
    if(!isStarted(match)){
      setMatchStatus("Not Started");
      setLgMatchSecs(secsToStart(match));
      setLoading(false);setLoadMsg("");
      return;
    }
    // Show subtle "updating" without hiding existing scorecard
    if(!isRetry)setLoadMsg("Updating...");
    setLoading(true);
    try{
      const{text,ti,to}=await fetchLive(match,sel.map(p=>p.n),matchIdRef.current);
      setTokens(t=>({in:t.in+ti,out:t.out+to}));setRefreshCt(c=>c+1);
      const data=parseJSON(text);
      if(data){
        if(data.matchStatus)setMatchStatus(data.matchStatus);
        if(data.score){setScoreStr(data.score);currentOvRef.current=parseCurrentOvers(data.score);}
        if(data.matchId)matchIdRef.current=data.matchId;
        // Only replace pStats if we got valid player data (don't wipe good data with empty)
        if(data.players&&Object.keys(data.players).length>0){
          setPStats(data.players);
          // Save to server so all users see live player points (include matchId for future re-fetch)
          if(league){
            try{fetch("/api/scores/"+league.code,{method:"POST",headers:{"Content-Type":"application/json"},
              body:JSON.stringify({players:data.players,matchStatus:data.matchStatus||"",score:data.score||"",matchId:data.matchId||matchIdRef.current||null})});}catch{}
          }
        }
      }
      setLastUpd(new Date());
      setErr(""); // clear any previous error on success
      retryRef.current=0;
      // Push points to league — compute fresh from latest pStats, not stale teamTotal
      if(league&&myOwnerName){
        // Recalculate total fresh with the new pStats we just got
        const freshTotal=sel.reduce((sum,p)=>{
          const{base}=calcPts(data?.players?.[p.n]||pStats[p.n]);
          return sum+applyMul(base,p.n===cap,p.n===vc);
        },0);
        const upd={...league,teams:league.teams.map(t=>t.ownerName===myOwnerName?{...t,points:freshTotal,lastUpdated:Date.now()}:t)};
        LG.save(upd);setLeague(upd);
        updateSeasonStatsFromLeague(upd);
      }
    }catch(e){
      retryRef.current=(retryRef.current||0)+1;
      const errMsg=e?.message||"unknown error";
      if(retryRef.current<=2){
        // Show the actual error immediately so user knows what's happening
        setLoadMsg("Retry "+retryRef.current+"/2: "+errMsg.slice(0,60));
        setTimeout(()=>refreshRef.current&&refreshRef.current(true),30000);
      } else {
        setErr("Score fetch failed: "+errMsg.slice(0,80)+". Tap Refresh to retry.");
        setLoadMsg("");
        retryRef.current=0;
      }
    }
    setLoading(false);setLoadMsg("");
    if(!isRetry){const iv=getRefreshInterval();rcdMaxRef.current=iv;setRCD(iv);}
  };
  refreshRef.current=doRefresh;
  /* Auto-refresh league standings every over when on standings tab, every 30s otherwise */
  const lgRefreshRef=useRef(null);
  const stdCdRef=useRef(null);
  useEffect(()=>{
    if(tab===3&&league){
      // Pull fresh league from server
      LG.refresh(league.code).then(f=>{if(f)setLeague(f);}).catch(()=>{});
      const lm=SC.find(s=>s.m===league.matchId);
      // Load latest match scores so View XI shows player points without manual fetch
      // If server has no scores yet but match has started → auto-fetch from CricAPI once
      fetch("/api/scores/"+league.code).then(r=>r.ok?r.json():null).then(d=>{
        if(d?.players&&Object.keys(d.players).length>0){
          setPStats(d.players);
        } else if(lm&&(isStarted(lm)||isCompleted(lm))&&sfLastFetch.current===0){
          // No cached scores and match has started — auto-fetch once (respects 60s cooldown)
          setTimeout(()=>fetchAndUpdateMyPoints(),2000);
        }
        if(d?.matchId)matchIdRef.current=d.matchId;
      }).catch(()=>{});
      const live=lm?isActuallyLive(lm):false;
      const interval=live?60*1000:30000;
      lgRefreshRef.current=setInterval(async()=>{
        const f=await LG.refresh(league.code);
        if(f)setLeague(f);
        // Also refresh scores from server so player points stay current
        fetch("/api/scores/"+league.code).then(r=>r.ok?r.json():null).then(d=>{
          if(d?.players&&Object.keys(d.players).length>0)setPStats(d.players);
        }).catch(()=>{});
      },interval);
      // 1-second countdown ticker for upcoming match
      if(lm&&!isStarted(lm)){
        setStdCountdown(secsToStart(lm));
        stdCdRef.current=setInterval(()=>{
          setStdCountdown(secsToStart(lm));
        },1000);
      } else {
        setStdCountdown(null);
      }
    }
    return()=>{clearInterval(lgRefreshRef.current);clearInterval(stdCdRef.current);};
  },[tab,league?.code]);

  useEffect(()=>{
    if(phase!=="live"){clearInterval(liveRef.current);clearInterval(cdRef.current);return;}
    // Single 1-second ticker — drives both countdown display and auto-refresh
    cdRef.current=setInterval(()=>{
      setRCD(c=>{
        if(c<=1){
          // Time to refresh — fire on next tick to avoid state-update-inside-state-update
          if(match&&isActuallyLive(match)){
            setTimeout(()=>refreshRef.current&&refreshRef.current(),0);
          } else if(match&&isCompleted(match)){
            clearInterval(cdRef.current);
            setTimeout(()=>{if(matchStatus!=="Complete")refreshRef.current&&refreshRef.current();},0);
          }
          const iv=getRefreshInterval();
          rcdMaxRef.current=iv;
          return iv;
        }
        return c-1;
      });
      if(match&&!isStarted(match)){
        setStartSecs(secsToStart(match));
        setLgMatchSecs(secsToStart(match));
      } else if(match&&isStarted(match)&&matchStatus==="Not Started"){
        // Match just started — kick off first fetch immediately
        setMatchStatus("");
        refreshRef.current&&refreshRef.current();
      }
    },1000);
    return()=>{clearInterval(liveRef.current);clearInterval(cdRef.current);};
  },[phase,match,matchStatus]);

  /* Public league per-match auto-join */
  async function joinPublicLeague(m){
    if(!m)return;
    if(sel.length!==11||!cap||!vc){setErr("Build your 11-player team for this match first.");return;}
    setLgLoading(true);setLgErr("");
    const code=pubLeagueCode(m.m);
    let lg=await LG.load(code);
    const owner=myOwnerName||teamName||"Player";
    if(!lg){
      // First person creates the public league automatically
      lg={code,name:m.t1+" vs "+m.t2+" - Public League",matchId:m.m,
        matchTitle:m.t1+" vs "+m.t2+" - "+m.d,venue:m.v,
        createdBy:"Public",maxTeams:500,createdAt:Date.now(),teams:[]};
    }
    if(isStarted(m)){setLgErr("Match has started - league is closed to new entries.");setLgLoading(false);return;}
    // Already in?
    const already=lg.teams.find(t=>t.ownerName===owner);
    if(already){setLeague(lg);setMyOwnerName(owner);setTab(3);setLgLoading(false);return;}
    // Handle name collision - append number
    let finalOwner=owner;
    let suffix=2;
    while(lg.teams.find(t=>t.ownerName===finalOwner)){finalOwner=owner+"_"+suffix;suffix++;}
    const entry={ownerName:finalOwner,teamName,captain:cap,vc,selected:sel,points:teamTotal,lastUpdated:Date.now()};
    const updated={...lg,teams:[...lg.teams,entry]};
    await LG.save(updated);
    setLeague(updated);setMyOwnerName(finalOwner);setTab(3);
    setLgLoading(false);
  }

  /* League actions */
  async function createLeague(){
    if(!lgForm.name.trim()){setLgErr("Enter a league name.");return;}
    if(!lgForm.owner.trim()){setLgErr("Enter your name.");return;}
    if(!match){setLgErr("Select a match first (Tab 1).");return;}
    setLgLoading(true);setLgErr("");
    const code=genCode();
    const entry={ownerName:lgForm.owner.trim(),teamName,captain:cap,vc,selected:sel,points:teamTotal,lastUpdated:Date.now()};
    const lg={code,name:lgForm.name.trim(),matchId:match.m,matchTitle:match.t1+" vs "+match.t2+" - "+match.d,venue:match.v,createdBy:lgForm.owner.trim(),maxTeams:lgForm.maxTeams,createdAt:Date.now(),teams:[entry]};
    await LG.save(lg);setLeague(lg);setMyOwnerName(lgForm.owner.trim());setLgView("home");setTab(3);
    setLgLoading(false);
  }
  async function joinLeague(){
    if(!lgForm.code.trim()){setLgErr("Enter the invite code.");return;}
    if(!lgForm.owner.trim()){setLgErr("Enter your name.");return;}
    if(!match){setLgErr("Select a match first (Tab 1).");return;}
    setLgLoading(true);setLgErr("");
    const existing=await LG.load(lgForm.code);
    if(!existing){setLgErr("League not found. Use the share link (not just the code) for cross-device joining.");setLgLoading(false);return;}
    if(existing.matchId!==match.m){setLgErr("Code is for a different match: "+existing.matchTitle);setLgLoading(false);return;}
    if(isStarted(match)){setLgErr("Match started - league closed.");setLgLoading(false);return;}
    if(existing.teams.length>=existing.maxTeams){setLgErr("League full ("+existing.maxTeams+"/"+existing.maxTeams+").");setLgLoading(false);return;}
    if(existing.teams.find(t=>t.ownerName.toLowerCase()===lgForm.owner.trim().toLowerCase())){setLgErr(lgForm.owner.trim()+" is already in this league.");setLgLoading(false);return;}
    const entry={ownerName:lgForm.owner.trim(),teamName,captain:cap,vc,selected:sel,points:teamTotal,lastUpdated:Date.now()};
    const updated={...existing,teams:[...existing.teams,entry]};
    await LG.save(updated);setLeague(updated);setMyOwnerName(lgForm.owner.trim());setAutoJoinCode("");setLgView("home");setTab(3);
    setLgLoading(false);
  }
  /* Fetch live scores from standings tab — no live-mode needed */
  async function fetchAndUpdateMyPoints(){
    if(!league)return;
    // 60-second cooldown to avoid token errors on rapid re-fetch
    const now=Date.now();
    const secsSince=Math.floor((now-sfLastFetch.current)/1000);
    if(sfLastFetch.current>0&&secsSince<60){
      setSfMsg("Please try after "+(60-secsSince)+" seconds.");
      setTimeout(()=>setSfMsg(""),3000);return;
    }
    const lm=SC.find(s=>s.m===league.matchId);
    if(!lm){setSfMsg("No match found for this league.");return;}
    // Reject future matches — no scores exist yet
    const todayStr=getTodayStr();
    const matchIsFuture=!isStarted(lm)&&lm.d!==todayStr;
    const matchIsToday=lm.d===todayStr;
    if(matchIsFuture){
      setSfMsg("No scores for future matches yet.");
      setTimeout(()=>setSfMsg(""),3000);return;
    }
    if(!isStarted(lm)&&matchIsToday){
      setSfMsg("Today's match starts at "+dispT(lm)+" IST. Check back then.");
      setTimeout(()=>setSfMsg(""),3000);return;
    }
    // isCompleted = true is fine — fetch final scores

    // Load saved team for this match
    const savedTeam=await ST.load(lm.m);
    if(!savedTeam||!savedTeam.selected||savedTeam.selected.length!==11){
      setSfMsg("Build & save your XI for this match in the Team tab first.");
      setTimeout(()=>setSfMsg(""),4000);return;
    }

    sfLastFetch.current=Date.now(); // start cooldown timer
    setSfLoading(true);setSfMsg("Fetching real-time scores...");
    try{
      const{text,ti,to}=await fetchLive(lm,savedTeam.selected.map(p=>p.n),matchIdRef.current);
      setTokens(t=>({in:t.in+ti,out:t.out+to}));
      const data=parseJSON(text);
      if(!data||!data.players){
        setSfMsg("Could not parse scorecard. Try again.");
        setTimeout(()=>setSfMsg(""),3000);setSfLoading(false);return;
      }
      if(data.matchId)matchIdRef.current=data.matchId;
      // Store pStats locally AND on server so all users see player points
      if(Object.keys(data.players).length>0){
        setPStats(data.players);
        try{fetch("/api/scores/"+league.code,{method:"POST",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({players:data.players,matchStatus:data.matchStatus||"",score:data.score||"",matchId:data.matchId||matchIdRef.current||null})});}catch{}
      }
      // Calculate fresh total with the fetched stats
      const myCap=savedTeam.captain,myVC=savedTeam.vc;
      const freshTotal=savedTeam.selected.reduce((sum,p)=>{
        const{base}=calcPts(data.players[p.n]||{});
        return sum+applyMul(base,p.n===myCap,p.n===myVC);
      },0);
      // Update MY entry
      const myEntry=league.teams.find(t=>t.ownerName===myOwnerName)
                  ||league.teams.find(t=>t.teamName===teamName);
      const owner=myEntry?.ownerName||myOwnerName;
      if(!myEntry){setSfMsg("Your team wasn't found in this league. Rejoin via League tab.");setSfLoading(false);return;}
      // Recalculate points for ALL teams using shared scorecard data
      const updatedTeams=league.teams.map(t=>{
        if(t.ownerName===owner){
          // My team — use saved XI
          return{...t,points:freshTotal,captain:myCap,vc:myVC,selected:savedTeam.selected,lastUpdated:Date.now()};
        }
        // Other teams — recalculate if they have a saved XI (with fuzzy name match)
        const theirSel=t.selected||[];
        if(theirSel.length===11){
          const allKeys=Object.keys(data.players);
          const lN=n=>n.trim().split(" ").slice(-1)[0].toLowerCase();
          const fuzz=name=>{
            if(data.players[name])return data.players[name];
            const m=allKeys.find(k=>lN(k)===lN(name));
            return m?data.players[m]:{};
          };
          const theirTotal=theirSel.reduce((sum,p)=>{
            const{base}=calcPts(fuzz(p.n));
            return sum+applyMul(base,p.n===t.captain,p.n===t.vc);
          },0);
          return{...t,points:theirTotal,lastUpdated:Date.now()};
        }
        return t;
      });
      const upd={...league,teams:updatedTeams};
      await LG.save(upd);
      // Also pull fresh data from storage so we see other players' latest points
      const fresh=await LG.refresh(league.code);
      setLeague(fresh||upd);
      updateSeasonStatsFromLeague(fresh||upd);
      setSfMsg("✓ All teams updated · Your points: "+freshTotal+(data.matchStatus?" · "+data.matchStatus:""));
      setTimeout(()=>setSfMsg(""),4000);
    }catch(e){
      const msg=e?.message||"unknown";
      setSfMsg("Fetch failed: "+msg.slice(0,60)+". Try again.");
      setTimeout(()=>setSfMsg(""),5000);
    }
    setSfLoading(false);
  }

  async function refreshLeague(){
    if(!league)return;
    setLgLoading(true);
    // Always bypass cache for manual refresh — go straight to storage
    const f=await LG.refresh(league.code);
    if(f)setLeague(f);
    setLgLoading(false);
  }
  function copyText(text,id){try{navigator.clipboard.writeText(text).then(()=>{setCopied(id);setTimeout(()=>setCopied(""),2500);});}catch{}}
  async function loadDemo(){
    if(!match){setLgErr("Select a match first (Tab 1).");return;}
    setLgLoading(true);setLgErr("");
    const demos=buildDemoTeams(match);
    if(!demos.prime||!demos.swim||!demos.dream){setLgErr("Could not build demo teams.");setLgLoading(false);return;}
    const mkE=(nm,tn,d)=>({ownerName:nm,teamName:tn,captain:d.cap,vc:d.vc,selected:d.sel,points:0,lastUpdated:Date.now()});
    const code=genCode();
    const lg={code,name:"PRIME vs SWIM vs DREAM",matchId:match.m,matchTitle:match.t1+" vs "+match.t2+" - "+match.d,venue:match.v,createdBy:"PRIME",maxTeams:6,createdAt:Date.now(),teams:[mkE("PRIME","PRIME XI",demos.prime),mkE("SWIM","SWIM XI",demos.swim),mkE("DREAM","DREAM XI",demos.dream)]};
    await LG.save(lg);setLeague(lg);setMyOwnerName("PRIME");setLgView("home");setTab(3);setLgLoading(false);
  }

  /* ── STYLE HELPERS ── */
  const s={
    card:(ex={})=>({background:th.card,borderRadius:12,border:"1px solid "+th.brd,...ex}),
    btn:(bg,ex={})=>({background:bg,border:"none",borderRadius:9,padding:"11px 16px",fontWeight:700,fontSize:13,cursor:"pointer",color:"#fff",fontFamily:"'DM Sans',sans-serif",...ex}),
    btnOut:(cl,ex={})=>({background:"transparent",border:"1px solid "+cl+"40",borderRadius:9,padding:"9px 14px",fontWeight:600,fontSize:12,cursor:"pointer",color:cl,fontFamily:"'DM Sans',sans-serif",...ex}),
    inp:(ex={})=>({background:th.inp,border:"1px solid "+th.inpBrd,borderRadius:9,color:th.t1,padding:"10px 13px",width:"100%",fontSize:13,outline:"none",boxSizing:"border-box",fontFamily:"'DM Sans',sans-serif",...ex}),
    hdr:(title,sub,back,right)=>(
      <div style={{background:th.hdr,padding:"11px 14px",display:"flex",alignItems:"center",gap:10}}>
        {back&&<button onClick={back} style={{background:"rgba(255,255,255,0.07)",border:"none",borderRadius:8,width:32,height:32,color:"#E6EDF3",fontSize:18,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>&#8249;</button>}
        <div style={{flex:1,minWidth:0}}><div style={{fontSize:14,fontWeight:700,color:"#E6EDF3",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{title}</div>{sub&&<div style={{fontSize:10,color:"#8B949E",marginTop:1}}>{sub}</div>}</div>
        {right}
      </div>
    ),
    nightBtn:()=><button onClick={()=>setDark(!dark)} style={{background:"rgba(255,255,255,0.07)",border:"none",borderRadius:8,padding:"5px 9px",color:"#8B949E",fontSize:12,cursor:"pointer",flexShrink:0}}>{dark?"Day":"Night"}</button>,
    lbl:(txt)=><label style={{fontSize:11,color:th.t2,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.5px",display:"block",marginBottom:5}}>{txt}</label>,
    errBox:(msg)=>msg&&<div style={{background:"rgba(248,113,113,0.06)",border:"1px solid rgba(248,113,113,0.18)",borderRadius:8,padding:"9px 12px",color:"#F87171",fontSize:12,marginBottom:12}}>{msg}</div>,
  };

  /* ── TAB BAR ── */
  const nPlayers=Object.keys(seasonStats.players||{}).length;
  const TAB_BAR=(
    <div style={{position:"fixed",bottom:0,left:0,right:0,background:th.card,borderTop:"1px solid "+th.sep,display:"flex",zIndex:100,paddingBottom:"env(safe-area-inset-bottom)"}}>
      {[
        {icon:"🏏",label:"Team",badge:phase!=="home"&&sel.length>0?sel.length+"/11":null},
        {icon:"🏆",label:"League",badge:!league?"new":null},
        {icon:"🪙",label:"Match",badge:matchInfo?"XI":null},
        {icon:"📊",label:"Standings",badge:myRank>0?"#"+myRank:null},
        {icon:diagMode?"🔬":"📈",label:diagMode?"Diag":"Season",badge:nPlayers>0?nPlayers+"p":null,diag:true},
      ].map(({icon,label,badge},i)=>{
        const on=tab===i;
        return(
          <button key={i} onClick={()=>{setTab(i);if(i===4){const nt=diagTaps+1;setDiagTaps(nt);if(nt>=5){setDiagMode(m=>!m);setDiagTaps(0);setDiagResults([]);}}else{setDiagMode(false);setDiagTaps(0);}}} style={{flex:1,background:"none",border:"none",padding:"8px 4px 6px",cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:2,position:"relative"}}>
            <div style={{fontSize:18,lineHeight:1,opacity:on?1:0.45}}>{icon}</div>
            <div style={{fontSize:9,fontWeight:on?700:500,color:on?th.accent:th.t3}}>{label}</div>
            {badge&&<div style={{position:"absolute",top:5,right:"50%",transform:"translateX(10px)",background:i===4?"#10B981":i===3?th.accent:i===2?"#2DD4BF":"#F87171",color:"#fff",borderRadius:7,padding:"1px 4px",fontSize:7,fontWeight:800,lineHeight:1.4}}>{badge}</div>}
            {on&&<div style={{position:"absolute",bottom:0,left:"50%",transform:"translateX(-50%)",width:18,height:2,background:th.accent,borderRadius:1}}/>}
          </button>
        );
      })}
    </div>
  );

  /* ─────────────── TAB 1: My Team ─────────────── */
  function renderTeamTab(){
    /* PICK screen — Dream11-style two-column layout */
    if(phase==="pick"&&match){
      const t1p=(SQUADS[match.t1]||[]).map(p=>({...p,team:match.t1}));
      const t2p=(SQUADS[match.t2]||[]).map(p=>({...p,team:match.t2}));
      const sortFn=(a,b)=>sortBy==="cr"?b.c-a.c:sortBy==="cr_asc"?a.c-b.c:a.n.localeCompare(b.n);
      const filterRole=(arr)=>roleTab==="ALL"?arr:arr.filter(p=>p.r===roleTab);
      const left=filterRole(t1p).sort(sortFn);
      const right=filterRole(t2p).sort(sortFn);
      const maxRows=Math.max(left.length,right.length);
      const c1=TC[match.t1]||"#64748b", c2=TC[match.t2]||"#64748b";
      function PlayerCell({player,side}){
        if(!player)return <div style={{flex:1}}/>;
        const inTeam=!!sel.find(p=>p.n===player.n);
        const tC=TC[player.team]||"#64748b";
        const isLeft=side==="left";
        return(
          <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:isLeft?"flex-start":"flex-end",padding:"6px 8px",borderBottom:"1px solid "+th.sep,background:inTeam?tC+"14":th.card,position:"relative",minWidth:0}}>
            <div style={{display:"flex",alignItems:"center",gap:5,width:"100%",flexDirection:isLeft?"row":"row-reverse"}}>
              {/* Role badge */}
              <div style={{fontSize:8,fontWeight:700,color:RC[player.r],background:RC[player.r]+"18",borderRadius:3,padding:"1px 4px",flexShrink:0}}>{player.r}</div>
              {/* Name */}
              <div style={{fontSize:10,fontWeight:600,color:th.t1,lineHeight:1.3,flex:1,textAlign:isLeft?"left":"right"}}>{player.n}{player.os?" 🌍":""}</div>
            </div>
            <div style={{display:"flex",alignItems:"center",gap:6,marginTop:3,width:"100%",flexDirection:isLeft?"row":"row-reverse"}}>
              <div style={{fontSize:10,fontWeight:700,color:tC}}>{player.c}cr</div>
              {/* + / ✓ button */}
              <button onClick={e=>{e.stopPropagation();toggle(player);}} disabled={locked&&!inTeam} style={{
                width:20,height:20,borderRadius:"50%",border:"2px solid "+(inTeam?tC:th.t3),
                background:inTeam?tC:"transparent",
                color:inTeam?"#fff":th.t3,fontSize:13,fontWeight:900,
                display:"flex",alignItems:"center",justifyContent:"center",
                cursor:locked&&!inTeam?"default":"pointer",flexShrink:0,padding:0,lineHeight:1
              }}>{inTeam?"✓":"+"}</button>
            </div>
          </div>
        );
      }
      return(
        <div style={{height:"100vh",display:"flex",flexDirection:"column",background:th.bg}}>
          {loading&&<Overlay msg={loadMsg}/>}
          {/* Header */}
          {locked&&<div style={{background:"rgba(248,113,113,0.08)",borderBottom:"1px solid rgba(248,113,113,0.1)",padding:"5px 14px",textAlign:"center",fontSize:11,color:"#F87171",fontWeight:600,flexShrink:0}}>Team locked · match started</div>}
          {!locked&&lockSecs!==null&&lockSecs<3600&&<div style={{background:th.warnBg,borderBottom:"1px solid "+th.warn+"25",padding:"5px 14px",textAlign:"center",fontSize:11,color:th.warn,fontWeight:600,flexShrink:0}}>Locks in {fmtCD(lockSecs)}</div>}
          <div style={{background:"#0D1117",padding:"10px 14px 8px",flexShrink:0}}>
            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}>
              <button onClick={()=>setPhase("home")} style={{background:"rgba(255,255,255,0.08)",border:"none",borderRadius:8,width:30,height:30,color:"#E6EDF3",fontSize:18,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>&#8249;</button>
              <div style={{flex:1,fontSize:13,fontWeight:700,color:"#E6EDF3",textAlign:"center"}}>{match.t1} vs {match.t2}</div>
              {s.nightBtn()}
            </div>
            {/* Progress bar Dream11-style */}
            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}>
              <span style={{fontSize:11,fontWeight:700,color:sel.length===11?th.success:th.warn}}>{sel.length}/11</span>
              <div style={{flex:1,background:"rgba(255,255,255,0.12)",borderRadius:3,height:5,overflow:"hidden"}}>
                <div style={{background:sel.length===11?th.success:th.warn,height:5,width:(sel.length/11*100)+"%",borderRadius:3,transition:"width 0.3s"}}/>
              </div>
              <span style={{fontSize:11,color:"#8B949E"}}>Budget: {credLeft.toFixed(1)} cr</span>
            </div>
          </div>
          {/* Role tabs */}
          <div style={{background:th.card,borderBottom:"1px solid "+th.sep,display:"flex",flexShrink:0,padding:"6px 10px",gap:4,overflowX:"auto"}}>
            {["ALL","WK","BAT","AR","BWL"].map(r=>{
              const on=roleTab===r;const cnt=r==="ALL"?sel.length:(rc[r]||0);
              const ac=r==="ALL"?th.accent:RC[r];
              const[mn,mx]=ROLE_LIM[r]||[0,11];
              const warn=r!=="ALL"&&cnt>0&&(cnt<mn||cnt>mx);
              return <button key={r} onClick={()=>setRoleTab(r)} style={{background:on?ac+"22":"transparent",border:"1px solid "+(on?ac+"70":th.brd),borderRadius:20,padding:"4px 10px",fontSize:11,fontWeight:on?700:500,color:on?ac:warn?"#F87171":th.t2,cursor:"pointer",flexShrink:0}}>
                {r==="ALL"?"ALL":r}{r!=="ALL"&&` (${cnt})`}
              </button>;
            })}
            <div style={{flex:1}}/>
            {[["cr","Pts"],["cr_asc","Budget"],["name","A-Z"]].map(([v,l])=>(
              <button key={v} onClick={()=>setSortBy(v)} style={{background:sortBy===v?th.accentBg:"transparent",color:sortBy===v?th.accent:th.t3,border:"none",borderRadius:12,padding:"3px 7px",fontSize:10,fontWeight:600,cursor:"pointer",flexShrink:0}}>{l}</button>
            ))}
          </div>
          {/* Two-column team header */}
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",background:"#0D1117",borderBottom:"1px solid "+th.sep,flexShrink:0}}>
            <div style={{padding:"6px 10px",borderRight:"1px solid "+th.sep,display:"flex",alignItems:"center",gap:6}}>
              <div style={{width:20,height:20,borderRadius:"50%",background:c1+"25",display:"flex",alignItems:"center",justifyContent:"center",fontSize:9,fontWeight:800,color:c1,flexShrink:0}}>{match.t1.slice(0,2)}</div>
              <span style={{fontSize:12,fontWeight:700,color:c1}}>{match.t1}</span>
              <span style={{fontSize:10,color:th.t3,marginLeft:"auto"}}>{left.length} players</span>
            </div>
            <div style={{padding:"6px 10px",display:"flex",alignItems:"center",gap:6}}>
              <div style={{width:20,height:20,borderRadius:"50%",background:c2+"25",display:"flex",alignItems:"center",justifyContent:"center",fontSize:9,fontWeight:800,color:c2,flexShrink:0}}>{match.t2.slice(0,2)}</div>
              <span style={{fontSize:12,fontWeight:700,color:c2}}>{match.t2}</span>
              <span style={{fontSize:10,color:th.t3,marginLeft:"auto"}}>{right.length} players</span>
            </div>
          </div>
          {/* Two-column player grid */}
          <div style={{flex:1,overflowY:"auto"}}>
            {Array.from({length:maxRows}).map((_,i)=>(
              <div key={i} style={{display:"grid",gridTemplateColumns:"1fr 1fr",borderBottom:"1px solid "+th.sep}}>
                <div style={{borderRight:"1px solid "+th.sep}}><PlayerCell player={left[i]} side="left"/></div>
                <div><PlayerCell player={right[i]} side="right"/></div>
              </div>
            ))}
            <div style={{height:140}}/>
          </div>
          {/* Bottom bar */}
          {err&&<div style={{background:"rgba(248,113,113,0.08)",padding:"5px 14px",textAlign:"center",fontSize:11,color:"#F87171",fontWeight:600,flexShrink:0}}>{err}</div>}
          <div style={{flexShrink:0,padding:"8px 14px",background:th.card,borderTop:"1px solid "+th.sep,paddingBottom:"calc(60px + env(safe-area-inset-bottom))"}}>
            {confirmClear?(
              <div style={{marginBottom:8,background:"rgba(248,113,113,0.06)",border:"1px solid rgba(248,113,113,0.15)",borderRadius:8,padding:"7px 12px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                <span style={{fontSize:12,color:"#fca5a5",fontWeight:600}}>Clear team?</span>
                <div style={{display:"flex",gap:8}}>
                  <button onClick={()=>setConfirmClear(false)} style={s.btnOut(th.t2,{padding:"4px 10px",fontSize:11})}>No</button>
                  <button onClick={clearTeam} style={s.btn("#DC2626",{padding:"4px 10px",fontSize:11})}>Clear</button>
                </div>
              </div>
            ):(sel.length>0&&!locked&&
              <div style={{display:"flex",gap:6,marginBottom:8}}>
                <button onClick={()=>setConfirmClear(true)} style={s.btnOut("#F87171",{flex:1,padding:"6px"})}>Clear</button>
                <button onClick={saveTeam} style={{...s.btnOut(saveMsg?th.success:th.accent,{flex:2,padding:"6px"}),color:saveMsg?th.success:th.accent}}>{saveMsg||"Save"}</button>
              </div>
            )}
            {/* Selected players strip */}
            <div style={{display:"flex",gap:3,overflowX:"auto",marginBottom:7}}>
              {sel.map(p=>{const tC=TC[p.team]||"#64748b";return(
                <div key={p.n} onClick={e=>{e.stopPropagation();toggle(p);}} style={{flexShrink:0,width:26,height:26,borderRadius:"50%",background:tC+"30",border:"1.5px solid "+tC+"70",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,cursor:"pointer",position:"relative"}}>
                  <RoleIcon role={p.r} size={12}/>
                </div>
              );})}
              {Array.from({length:11-sel.length}).map((_,i)=>(
                <div key={"e"+i} style={{flexShrink:0,width:26,height:26,borderRadius:"50%",border:"1.5px dashed "+th.brd,display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,color:th.t3}}>·</div>
              ))}
            </div>
            <button onClick={()=>{if(sel.length===11){setErr("");setPhase("cvc");}else setErr("Select "+(11-sel.length)+" more");}} style={s.btn(sel.length===11?th.accent:th.accent+"50",{width:"100%",padding:"11px",opacity:sel.length===11?1:0.6})}>
              {sel.length===11?"Pick Captain & Vice Captain →":"Need "+(11-sel.length)+" more"}
            </button>
          </div>
        </div>
      );
    }

    /* CVC screen */
    if(phase==="cvc"&&match)return(
      <div style={{height:"100vh",display:"flex",flexDirection:"column",background:th.bg}}>
        {locked&&<div style={{background:"rgba(248,113,113,0.08)",borderBottom:"1px solid rgba(248,113,113,0.1)",padding:"6px 14px",textAlign:"center",fontSize:11,color:"#F87171",fontWeight:600,flexShrink:0}}>Team locked</div>}
        {s.hdr("Captain & Vice Captain","C = 2x   VC = 1.5x points",()=>setPhase("pick"),s.nightBtn())}
        <div style={{flex:1,overflowY:"auto"}}>
          {sel.map(player=>{
            const isCap=cap===player.n,isVC=vc===player.n;const tC=TC[player.team]||"#64748b";
            return <div key={player.n} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 14px",borderBottom:"1px solid "+th.sep,background:isCap?th.warnBg:isVC?"rgba(252,211,77,0.03)":th.card,position:"relative"}}>
              <div style={{position:"absolute",left:0,top:0,bottom:0,width:3,background:tC,borderRadius:"2px 0 0 2px"}}/>
              <div style={{width:32,height:32,borderRadius:"50%",background:tC+"18",border:"1.5px solid "+tC+"35",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,flexShrink:0,marginLeft:4}}><RoleIcon role={player.r} size={14}/></div>
              <div style={{flex:1,minWidth:0}}><div style={{fontSize:13,fontWeight:600,color:th.t1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{player.n}</div><div style={{fontSize:10,color:th.t2,marginTop:2}}><span style={{color:tC,fontWeight:600}}>{player.team}</span> · {player.r} · <span style={{color:th.warn,fontWeight:600}}>{player.c} cr</span></div></div>
              <div style={{display:"flex",gap:6}}>
                <button onClick={()=>toggleCap(player.n)} disabled={locked} style={{width:36,height:36,borderRadius:"50%",border:"2px solid "+(isCap?th.warn:th.warn+"28"),background:isCap?th.warn:"transparent",color:isCap?th.hdr:th.warn,fontSize:12,fontWeight:800,cursor:locked?"default":"pointer"}}>C</button>
                <button onClick={()=>toggleVC(player.n)} disabled={locked} style={{width:36,height:36,borderRadius:"50%",border:"2px solid "+(isVC?th.warn:th.warn+"14"),background:isVC?th.warn+"20":"transparent",color:isVC?th.warn:th.t3,fontSize:10,fontWeight:800,cursor:locked?"default":"pointer"}}>VC</button>
              </div>
            </div>;
          })}
          <div style={{height:80}}/>
        </div>
        <div style={{flexShrink:0,padding:"10px 14px",background:th.card,borderTop:"1px solid "+th.sep,paddingBottom:"calc(60px + env(safe-area-inset-bottom))"}}>
          <button onClick={startLive} style={s.btn(valErrs.length?th.accent+"50":th.accent,{width:"100%",padding:"13px",opacity:valErrs.length?0.6:1})}>
            {valErrs.length?valErrs[0]:"Save & Start Tracking →"}
          </button>
        </div>
      </div>
    );

    /* LIVE screen */
    if(phase==="live"&&match){
      const sorted=[...sel].sort((a,b)=>getPts(b.n).total-getPts(a.n).total);
      const stC=matchStatus==="Live"?th.success:matchStatus==="Complete"?"#818CF8":th.warn;
      return(
        <div style={{minHeight:"100vh",background:th.bg,paddingBottom:72}}>
          {loading&&isStarted(match)&&<Overlay msg={loadMsg}/>}
          {/* Score header */}
          <div style={{background:"#0D1117",padding:"12px 14px"}}>
            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:8}}>
              <button onClick={()=>setPhase("home")} style={{background:"rgba(255,255,255,0.08)",border:"none",borderRadius:8,width:32,height:32,color:"#E6EDF3",fontSize:18,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>&#8249;</button>
              <div style={{flex:1,fontSize:13,fontWeight:700,color:"#E6EDF3"}}>{match.t1} vs {match.t2}</div>
              {s.nightBtn()}
            </div>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:12}}>
              <div style={{flex:1}}>
                <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:4}}>
                  <div style={{width:7,height:7,borderRadius:"50%",background:stC,boxShadow:matchStatus==="Live"?"0 0 10px "+stC:"none"}}/>
                  <span style={{fontSize:10,color:stC,fontWeight:700,textTransform:"uppercase",letterSpacing:"1.5px"}}>{matchStatus||"Loading..."}</span>
                </div>
                {matchStatus==="Not Started"?(<div><div style={{fontSize:20,fontWeight:800,color:"#FCD34D",lineHeight:1}}>{fmtStart(match)}</div><div style={{fontSize:11,color:"#8B949E",marginTop:2}}>until {dispT(match)} IST · {match.d}</div></div>):(<div style={{fontSize:12,color:"#C9D1D9",fontWeight:600,lineHeight:1.5}}>{scoreStr||match.t1+" vs "+match.t2}</div>)}
              </div>
              <div style={{textAlign:"right",flexShrink:0}}>
                <div style={{fontSize:28,fontWeight:900,color:th.success,lineHeight:1}}>{teamTotal}</div>
                <div style={{fontSize:9,color:"#4ade80",fontWeight:600,textTransform:"uppercase"}}>Total pts</div>
                <div style={{fontSize:10,color:"#484F58",marginTop:2}}>{teamName}</div>
              </div>
            </div>
            {!isStarted(match)&&<button onClick={()=>setPhase("pick")} style={{marginTop:8,width:"100%",background:"rgba(255,255,255,0.06)",color:"#8B949E",border:"none",borderRadius:7,padding:"7px",fontSize:11,cursor:"pointer"}}>Edit team - locks at {dispT(match)} IST</button>}
          </div>
          {/* Refresh bar */}
          <div style={{background:th.card,padding:"6px 14px",display:"flex",alignItems:"center",gap:10,borderBottom:"1px solid "+th.sep}}>
            <div style={{flex:1}}>
              <div style={{background:th.brd,borderRadius:2,height:2,marginBottom:3,overflow:"hidden"}}><div style={{background:th.accent,height:2,width:(rCD/rcdMaxRef.current*100)+"%",transition:"width 1s linear"}}/></div>
              <div style={{fontSize:10,color:th.t3}}>{matchStatus==="Not Started"?"Waiting for match to start":lastUpd?"Updated "+lastUpd.toLocaleTimeString()+" · next "+Math.floor(rCD/60)+":"+String(rCD%60).padStart(2,"0")+" · #"+refreshCt:"..."}</div>
            </div>
            <button onClick={()=>refreshRef.current&&refreshRef.current()} disabled={loading||matchStatus==="Not Started"} style={s.btnOut(matchStatus==="Not Started"?th.t3:th.accent,{padding:"4px 10px",fontSize:10,opacity:matchStatus==="Not Started"?0.35:1})}>Refresh</button>
          </div>
          {/* Player leaderboard */}
          <div style={{padding:"6px 0"}}>
            {sorted.map((player,i)=>{
              const{total,base,log,isCap,isVC}=getPts(player.n);const isExp=expanded===player.n;const tC=TC[player.team]||"#64748b";const rankC=i===0?"#FCD34D":i===1?"#9CA3AF":i===2?"#CD7F32":th.t3;
              return <div key={player.n} style={{borderBottom:"1px solid "+th.sep}}>
                <div style={{display:"flex",alignItems:"center",gap:10,padding:"9px 14px",cursor:"pointer",background:i===0?th.warnBg:th.card,position:"relative"}} onClick={()=>setExpanded(isExp?null:player.n)}>
                  <div style={{position:"absolute",left:0,top:0,bottom:0,width:3,background:tC,borderRadius:"2px 0 0 2px"}}/>
                  <div style={{width:20,height:20,borderRadius:"50%",border:"2px solid "+rankC,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:800,color:rankC,flexShrink:0,marginLeft:4}}>{i+1}</div>
                  <div style={{width:30,height:30,borderRadius:"50%",background:tC+"18",border:"1.5px solid "+tC+"35",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,flexShrink:0}}><RoleIcon role={player.r} size={14}/></div>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{display:"flex",alignItems:"center",gap:4}}>
                      <span style={{fontSize:12,fontWeight:600,color:th.t1}}>{player.n}</span>
                      {isCap&&<span style={{background:th.warn,color:th.hdr,borderRadius:3,padding:"1px 5px",fontSize:8,fontWeight:800}}>C</span>}
                      {isVC&&<span style={{background:th.warnBg,color:th.warn,border:"1px solid "+th.warn+"35",borderRadius:3,padding:"1px 5px",fontSize:8,fontWeight:700}}>VC</span>}
                    </div>
                    <div style={{fontSize:10,color:th.t2,marginTop:1}}><span style={{color:tC,fontWeight:600}}>{player.team}</span> · {player.r}</div>
                  </div>
                  <div style={{textAlign:"right",flexShrink:0}}><div style={{fontSize:20,fontWeight:800,color:isCap?th.warn:isVC?"#FCD34D":th.success,lineHeight:1}}>{total}</div>{(isCap||isVC)&&<div style={{fontSize:9,color:th.t3}}>{isCap?"2x":"1.5x"}{base}</div>}</div>
                </div>
                {isExp&&<div style={{padding:"6px 14px 10px",background:th.card,display:"flex",flexWrap:"wrap",gap:4}}>{log.map((e,j)=>{const pc=e.p>0?th.success:e.p<0?"#F87171":th.t3;return <div key={j} style={{background:pc+"10",border:"1px solid "+pc+"20",borderRadius:5,padding:"2px 7px",display:"flex",gap:4,alignItems:"center"}}><span style={{color:th.t2,fontSize:10}}>{e.l}</span><span style={{color:pc,fontWeight:700,fontSize:10}}>{e.p>0?"+":""}{e.p}</span></div>;})}</div>}
              </div>;
            })}
          </div>
          {/* Footer stats */}
          <div style={{padding:"10px 14px 14px",background:th.card,borderTop:"1px solid "+th.sep,marginTop:4}}>
            <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:4,marginBottom:10}}>
              {[["Refreshes",refreshCt],["Next",Math.floor(rCD/60)+":"+String(rCD%60).padStart(2,"0")],["Tokens",(tokens.in+tokens.out).toLocaleString()],["Cost","$"+costUSD]].map(([l,v])=>(
                <div key={l} style={{background:th.card2,borderRadius:8,padding:"6px 4px",textAlign:"center"}}><div style={{fontSize:11,fontWeight:700,color:th.t1}}>{v}</div><div style={{fontSize:9,color:th.t3}}>{l}</div></div>
              ))}
            </div>
            <button onClick={saveTeam} style={{...s.btnOut(saveMsg?th.success:th.accent,{width:"100%"}),color:saveMsg?th.success:th.accent,borderColor:saveMsg?th.success+"40":th.accent+"40"}}>{saveMsg||"Save Team"}</button>
          </div>
        </div>
      );
    }

    /* HOME screen (match list) */
    return(
      <div style={{minHeight:"100vh",background:th.bg,paddingBottom:72}}>
        {s.hdr("IPL Fantasy 2026","74 matches · Dream11 scoring rules",null,s.nightBtn())}
        {autoJoinCode&&<div style={{margin:"8px 14px 0",background:th.accentBg,border:"1px solid "+th.accent+"30",borderRadius:10,padding:"9px 12px",display:"flex",gap:10,alignItems:"center"}}><span style={{fontSize:16}}>🎟</span><div style={{flex:1}}><div style={{fontSize:12,fontWeight:700,color:th.accent}}>You are invited to a league!</div><div style={{fontSize:11,color:th.t2,marginTop:1}}>Pick a match, build your team, then go to League tab.</div></div></div>}
        {/* Team name hero */}
        <div style={{padding:"14px 14px 10px",background:th.card,borderBottom:"1px solid "+th.sep}}>
          <div style={{fontSize:10,color:th.t3,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.8px",marginBottom:6}}>Your Team Name</div>
          {editingName?(
            <div style={{display:"flex",gap:8,alignItems:"center"}}>
              <input
                autoFocus
                value={teamName}
                onChange={e=>setTeamName(e.target.value)}
                onBlur={()=>setEditingName(false)}
                onKeyDown={e=>{if(e.key==="Enter")setEditingName(false);}}
                placeholder="Enter team name..."
                style={{...s.inp(),flex:1,fontSize:18,fontWeight:700,padding:"8px 12px",border:"2px solid "+th.accent,background:th.inp}}
              />
              <button onClick={()=>setEditingName(false)} style={s.btn(th.accent,{padding:"8px 14px",fontSize:13})}>Done</button>
            </div>
          ):(
            <div onClick={()=>setEditingName(true)} style={{display:"flex",alignItems:"center",gap:10,cursor:"pointer"}}>
              <div style={{flex:1}}>
                <span style={{fontSize:22,fontWeight:800,color:(!teamName||teamName==="My XI")?th.warn:th.t1,letterSpacing:"-0.5px"}}>{teamName||"My XI"}</span>
                {(!teamName||teamName==="My XI")&&<div style={{fontSize:11,color:th.warn,marginTop:2,fontWeight:600}}>👆 Tap to set your team name</div>}
              </div>
              <div style={{display:"flex",alignItems:"center",gap:6,background:(!teamName||teamName==="My XI")?th.warnBg:th.accentBg,border:"1px solid "+((!teamName||teamName==="My XI")?th.warn+"40":th.accent+"30"),borderRadius:8,padding:"6px 10px",flexShrink:0}}>
                <span style={{fontSize:12}}>✏️</span>
                <span style={{fontSize:11,fontWeight:600,color:(!teamName||teamName==="My XI")?th.warn:th.accent}}>Edit</span>
              </div>
            </div>
          )}
        </div>
        <div style={{padding:"8px 14px 4px"}}><span style={{fontSize:11,color:th.t3}}>Tap a match to build your team</span></div>
        {SC.map(s2=>{
          const today=s2.d===getTodayStr();
          const live2=isActuallyLive(s2),done=isCompleted(s2),saved=savedIds.includes(s2.m);
          const c1=TC[s2.t1]||"#64748b",c2=TC[s2.t2]||"#64748b";
          return <div key={s2.m} onClick={()=>openMatch(s2)} style={{display:"flex",alignItems:"center",gap:10,padding:"9px 14px",cursor:"pointer",borderBottom:"1px solid "+th.sep,background:today&&!done?th.accentBg:done?"transparent":"transparent",opacity:done?0.5:1}}>
            <div style={{width:26,height:26,borderRadius:7,background:th.card,border:"1px solid "+th.brd,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:700,color:done?th.t3:th.t3,flexShrink:0}}>{s2.m}</div>
            <div style={{flex:1,minWidth:0}}>
              <div style={{display:"flex",alignItems:"center",gap:4,flexWrap:"wrap"}}>
                <span style={{fontWeight:700,fontSize:13,color:done?th.t3:c1}}>{s2.t1}</span>
                <span style={{color:th.t3,fontSize:11}}>vs</span>
                <span style={{fontWeight:700,fontSize:13,color:done?th.t3:c2}}>{s2.t2}</span>
                {done&&<span style={{background:th.pill,color:th.t3,borderRadius:3,padding:"1px 5px",fontSize:9,fontWeight:600}}>DONE</span>}
                {!done&&today&&<span style={{background:th.accent,color:"#fff",borderRadius:3,padding:"1px 5px",fontSize:9,fontWeight:700}}>TODAY</span>}
                {!done&&live2&&<span style={{background:th.successBg,color:th.success,borderRadius:3,padding:"1px 5px",fontSize:9,fontWeight:700}}>LIVE</span>}
                {saved&&<span style={{background:th.accentBg,color:th.accent,borderRadius:3,padding:"1px 5px",fontSize:9,fontWeight:600}}>Saved</span>}
              </div>
              <div style={{fontSize:10,color:th.t3,marginTop:2}}>{s2.d} · {dispT(s2)} IST · {s2.v}</div>
            </div>
            <span style={{color:th.t3,fontSize:17}}>›</span>
          </div>;
        })}
      </div>
    );
  }

  /* ─────────────── TAB 2: Match Centre ─────────────── */
  function renderMatchTab(){
    // Choose the match to display:
    // • Use the league's match when it is today's match or currently live (the normal case)
    // • Fall back to getFeaturedMatch() only if the league's match is from a past day
    //   (prevents showing stale old-match data when user hasn't created a new league yet)
    const lm=(()=>{
      if(league?.matchId){
        const lgMatch=SC.find(s=>s.m===league.matchId);
        if(lgMatch&&(isActuallyLive(lgMatch)||lgMatch.d===getTodayStr()))return lgMatch;
      }
      return getFeaturedMatch();
    })();
    const allLive=SC.filter(s=>isActuallyLive(s));
    // Second live match banner — shown only when a DIFFERENT match is also live simultaneously
    const lm2=allLive.length>=2?allLive.find(s=>s.m!==lm?.m):null;
    if(!lm)return(
      <div style={{minHeight:"100vh",background:th.bg,paddingBottom:72}}>
        {s.hdr("Match Centre","No match selected",null,s.nightBtn())}
        <div style={{padding:"64px 24px",textAlign:"center"}}>
          <div style={{fontSize:48,marginBottom:16}}>🪙</div>
          <div style={{fontSize:15,fontWeight:700,color:th.t1,marginBottom:8}}>No match found</div>
          <div style={{fontSize:12,color:th.t2,marginBottom:16}}>Join a league to see match info here.</div>
          <button onClick={()=>setTab(1)} style={s.btn(th.accent,{padding:"10px 24px"})}>Go to Leagues</button>
        </div>
      </div>
    );
    const c1=TC[lm.t1]||"#64748b",c2=TC[lm.t2]||"#64748b";
    const msec=startUTC(lm).getTime();
    const now2=Date.now();
    const inTossWindow=now2>=msec-35*60*1000&&now2<=msec+10*60*1000;
    const liveNow2=isActuallyLive(lm),done2=isCompleted(lm);
    const canFetch=(inTossWindow||liveNow2)&&matchInfoFetchCount.current<2;
    const rankGradients3=["linear-gradient(135deg,#FFD700,#FFA500)","linear-gradient(135deg,#C0C0C0,#A0A0A0)","linear-gradient(135deg,#CD7F32,#A0522D)"];
    return(
      <div style={{minHeight:"100vh",background:th.bg,paddingBottom:72}}>
        {s.hdr("Match Centre",lm.t1+" vs "+lm.t2,null,s.nightBtn())}
        {/* Match banner */}
        <div style={{background:"#0D1117",padding:"14px 16px 12px"}}>
          <div style={{display:"grid",gridTemplateColumns:"1fr auto 1fr",alignItems:"center",gap:10,marginBottom:10}}>
            <div>
              <div style={{fontSize:22,fontWeight:900,color:c1}}>{lm.t1}</div>
              <div style={{fontSize:10,color:"#8B949E",marginTop:2}}>{(SQUADS[lm.t1]||[]).length} in squad</div>
            </div>
            <div style={{textAlign:"center",padding:"6px 12px",background:"rgba(255,255,255,0.04)",borderRadius:8}}>
              <div style={{fontSize:10,color:"#8B949E",marginBottom:2}}>{lm.d}</div>
              <div style={{fontSize:13,fontWeight:800,color:"#8B949E"}}>VS</div>
              <div style={{fontSize:10,color:"#8B949E",marginTop:2}}>{dispT(lm)} IST</div>
            </div>
            <div style={{textAlign:"right"}}>
              <div style={{fontSize:22,fontWeight:900,color:c2}}>{lm.t2}</div>
              <div style={{fontSize:10,color:"#8B949E",marginTop:2,textAlign:"right"}}>{(SQUADS[lm.t2]||[]).length} in squad</div>
            </div>
          </div>
          <div style={{display:"flex",alignItems:"center",justifyContent:"center",marginBottom:8}}>
            <span style={{fontSize:10,color:"#484F58"}}>📍 {lm.v}</span>
          </div>
          {liveNow2&&scoreStr&&<div style={{background:"rgba(45,212,191,0.08)",border:"1px solid rgba(45,212,191,0.2)",borderRadius:8,padding:"8px 12px",textAlign:"center"}}>
            <div style={{fontSize:11,fontWeight:700,color:"#2DD4BF",marginBottom:3}}>🟢 LIVE</div>
            <div style={{fontSize:13,color:"#E6EDF3",fontWeight:600}}>{scoreStr}</div>
            {matchStatus&&matchStatus!=="Live"&&<div style={{fontSize:10,color:"#8B949E",marginTop:2}}>{matchStatus}</div>}
          </div>}
          {done2&&scoreStr&&<div style={{background:"rgba(139,92,246,0.08)",border:"1px solid rgba(139,92,246,0.2)",borderRadius:8,padding:"8px 12px",textAlign:"center"}}>
            <div style={{fontSize:11,fontWeight:700,color:"#A78BFA",marginBottom:3}}>RESULT</div>
            <div style={{fontSize:13,color:"#E6EDF3",fontWeight:600}}>{scoreStr}</div>
            {matchStatus&&<div style={{fontSize:10,color:"#8B949E",marginTop:2}}>{matchStatus}</div>}
          </div>}
          {!liveNow2&&!done2&&!isStarted(lm)&&<div style={{background:"rgba(252,211,77,0.06)",border:"1px solid rgba(252,211,77,0.15)",borderRadius:8,padding:"6px 12px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
            <div style={{fontSize:10,color:"#8B949E"}}>Starts in</div>
            <div style={{fontFamily:"'DM Mono',monospace",fontSize:15,fontWeight:800,color:"#FCD34D"}}>{fmtStart(lm)}</div>
          </div>}
        </div>
        {/* Toss & Playing XI card */}
        {(()=>{
          const xiAvailable=matchInfo&&Object.keys(matchInfo.players||{}).length>0;
          // Allow re-fetch if we have toss but no XI yet (match may have just started)
          const canRefetch=canFetch&&matchInfo&&!xiAvailable&&matchInfoFetchCount.current<4;
          const showFetchBtn=canFetch&&(!matchInfo||canRefetch)&&matchInfoFetchCount.current<4;
          return(
          <div style={{margin:"12px 14px 8px",background:"linear-gradient(135deg,rgba(99,102,241,0.06),rgba(45,212,191,0.04))",borderRadius:14,border:"1px solid "+th.accent+"25",overflow:"hidden"}}>
            <div style={{padding:"10px 14px 8px",borderBottom:"1px solid "+th.sep,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
              <div style={{display:"flex",alignItems:"center",gap:8}}>
                <span style={{fontSize:16}}>🪙</span>
                <div>
                  <div style={{fontSize:13,fontWeight:700,color:th.t1}}>Toss & Playing XI</div>
                  <div style={{fontSize:10,color:th.t3}}>{matchInfoFetchCount.current}/4 fetches used</div>
                </div>
              </div>
              {showFetchBtn&&<button onClick={()=>{matchInfoFetchCount.current=Math.min(matchInfoFetchCount.current,3);fetchMatchInfo(lm.t1,lm.t2,matchIdRef.current);}} disabled={matchInfoFetching}
                style={{background:th.accent,color:"#fff",border:"none",borderRadius:8,padding:"6px 14px",fontSize:11,fontWeight:700,cursor:"pointer",opacity:matchInfoFetching?0.6:1}}>
                {matchInfoFetching?"Fetching...":(matchInfo&&!xiAvailable?"Refresh XI":"Fetch XI")}
              </button>}
              {!inTossWindow&&!liveNow2&&!matchInfo&&<span style={{fontSize:10,color:th.t3,textAlign:"right",maxWidth:110,lineHeight:1.3}}>Available 35min before match</span>}
              {matchInfoFetchCount.current>=4&&!xiAvailable&&<span style={{fontSize:10,color:th.t3}}>Max fetches used</span>}
            </div>
            {matchInfo?(()=>{
              const tw=matchInfo.tossWinner||"",tc2=matchInfo.tossChoice||"";
              const teamKeys2=Object.keys(matchInfo.players||{});
              return(
                <div style={{padding:"12px 14px"}}>
                  {tw&&<div style={{display:"flex",alignItems:"center",gap:8,marginBottom:teamKeys2.length?10:0,padding:"8px 12px",background:th.warnBg,borderRadius:10,border:"1px solid "+th.warn+"25"}}>
                    <span style={{fontSize:18}}>🪙</span>
                    <div>
                      <div style={{fontSize:12,fontWeight:700,color:th.warn}}>{tw.split(" ").slice(-2).join(" ")} won the toss</div>
                      <div style={{fontSize:11,color:th.t2}}>Elected to <span style={{fontWeight:700,color:th.t1}}>{tc2}</span> first</div>
                    </div>
                  </div>}
                  {teamKeys2.length===0&&(
                    <div style={{marginTop:tw?10:0,padding:"10px 0 4px",textAlign:"center"}}>
                      <div style={{fontSize:11,color:th.t2,lineHeight:1.6}}>
                        {liveNow2?"Playing XI loading from live scorecard — tap Refresh XI.":"Playing XI not yet available. Will appear once the match begins."}
                      </div>
                    </div>
                  )}
                  {teamKeys2.slice(0,2).map(tName=>{
                    const players2=matchInfo.players[tName]||[];
                    const tCode2=Object.keys(TC).find(k=>tName.toLowerCase().includes(k.toLowerCase()))||null;
                    const tC2=tCode2?TC[tCode2]:"#64748b";
                    return(
                      <div key={tName} style={{marginTop:10}}>
                        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:5}}>
                          <div style={{fontSize:10,fontWeight:700,color:tC2,textTransform:"uppercase",letterSpacing:"1px"}}>
                            {tName.split(" ").slice(-2).join(" ")}
                          </div>
                          <div style={{fontSize:9,color:th.t3}}>{players2.length} players</div>
                        </div>
                        <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:"3px 6px"}}>
                          {players2.map((p,idx)=>{
                            const inMyXI=sel.some(s=>matchName(s.n,p.name));
                            return(
                              <div key={p.id||p.name} style={{display:"flex",alignItems:"center",gap:4,padding:"4px 7px",
                                background:inMyXI?th.successBg:th.card2,
                                border:"1px solid "+(inMyXI?th.success+"40":th.brd),borderRadius:6}}>
                                <span style={{fontSize:9,color:th.t3,minWidth:12,fontWeight:700}}>{idx+1}</span>
                                <span style={{fontSize:10,color:inMyXI?th.success:th.t1,fontWeight:inMyXI?700:500,flex:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{p.name||""}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                  {teamKeys2.length>0&&matchInfo.xiFromScorecard&&(
                    <div style={{marginTop:8,fontSize:9,color:th.t3,textAlign:"center"}}>Sourced from live scorecard · green = in your XI</div>
                  )}
                </div>
              );
            })():(
              <div style={{padding:"28px 14px",textAlign:"center"}}>
                <div style={{fontSize:32,marginBottom:10}}>🪙</div>
                <div style={{fontSize:12,color:th.t2,lineHeight:1.6}}>
                  {inTossWindow?"Tap 'Fetch XI' to load toss result and playing XIs.":done2?"Match completed · toss info not cached.":"Toss info available ~35min before "+dispT(lm)+" IST."}
                </div>
              </div>
            )}
          </div>
          );
        })()}
        {/* My picks vs Playing XI overlap — only when XI is loaded from scorecard */}
        {matchInfo&&Object.keys(matchInfo.players||{}).length>0&&sel.length===11&&(
          <div style={{margin:"0 14px 12px",...s.card({padding:"11px 13px"})}}>
            <div style={{fontSize:10,color:th.t3,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.5px",marginBottom:8}}>Your XI vs Playing XI</div>
            <div style={{display:"flex",flexWrap:"wrap",gap:4}}>
              {sel.map(p=>{
                const allXI=Object.values(matchInfo.players||{}).flat().map(pp=>pp.name||"");
                const inXI=allXI.some(n=>matchName(n,p.n));
                return(
                  <span key={p.n} style={{padding:"3px 9px",borderRadius:6,fontSize:10,fontWeight:600,
                    background:inXI?th.successBg:"rgba(248,113,113,0.07)",
                    color:inXI?th.success:"#F87171",
                    border:"1px solid "+(inXI?th.success+"30":"rgba(248,113,113,0.2)")}}>
                    {p.n.split(" ").slice(-1)[0]}
                  </span>
                );
              })}
            </div>
            <div style={{fontSize:9,color:th.t3,marginTop:6}}>Green = playing · Red = not yet in scorecard</div>
          </div>
        )}
        {/* Second live match banner — shown when two matches are live simultaneously */}
        {lm2&&(()=>{
          const c1b=TC[lm2.t1]||"#64748b",c2b=TC[lm2.t2]||"#64748b";
          return(
            <div style={{margin:"0 14px 12px",background:"rgba(45,212,191,0.06)",border:"1px solid rgba(45,212,191,0.2)",borderRadius:12,padding:"12px 14px"}}>
              <div style={{fontSize:9,fontWeight:700,color:"#2DD4BF",textTransform:"uppercase",letterSpacing:"1px",marginBottom:8}}>🟢 Also Live Now</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr auto 1fr",alignItems:"center",gap:8}}>
                <div><div style={{fontSize:18,fontWeight:900,color:c1b}}>{lm2.t1}</div></div>
                <div style={{textAlign:"center",padding:"4px 8px",background:"rgba(255,255,255,0.04)",borderRadius:6}}>
                  <div style={{fontSize:11,fontWeight:800,color:"#8B949E"}}>VS</div>
                  <div style={{fontSize:9,color:"#484F58",marginTop:1}}>{dispT(lm2)} IST</div>
                </div>
                <div style={{textAlign:"right"}}><div style={{fontSize:18,fontWeight:900,color:c2b}}>{lm2.t2}</div></div>
              </div>
              <div style={{fontSize:9,color:"#484F58",marginTop:6,textAlign:"center"}}>📍 {lm2.v}</div>
            </div>
          );
        })()}
      </div>
    );
  }

  /* ─────────────── TAB 3: League ─────────────── */
  function renderLeagueTab(){
    const featured=getFeaturedMatch();
    const todayStr=getTodayStr();
    const todayMatches=SC.filter(s=>s.d===todayStr); // all today's matches (completed or live)
    const liveNow=SC.filter(s=>isActuallyLive(s));
    const upcoming=SC.filter(s=>!isCompleted(s)&&!isStarted(s)&&s.d!==todayStr);
    // Today first (completed + live), then upcoming — deduplicated
    const seen=new Set();
    const joinableMatches=[...todayMatches,...liveNow,...upcoming].filter(m=>{
      if(seen.has(m.m))return false;seen.add(m.m);return true;
    }).slice(0,10);

    /* Archive view — read-only frozen standings for a past league */
    if(archiveView){
      const arcRanked=[...(archiveView.teams||[])].sort((a,b)=>b.points-a.points);
      const arcRankG=["linear-gradient(135deg,#FFD700,#FFA500)","linear-gradient(135deg,#C0C0C0,#A0A0A0)","linear-gradient(135deg,#CD7F32,#A0522D)"];
      const arcRankC=["#FCD34D","#9CA3AF","#CD7F32"];
      return(
        <div style={{minHeight:"100vh",background:th.bg,paddingBottom:72}}>
          {s.hdr(archiveView.name,"Archived · "+new Date(archiveView.archivedAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}),()=>setArchiveView(null))}
          <div style={{padding:"6px 14px 4px"}}>
            <div style={{fontSize:10,color:th.t2,fontStyle:"italic"}}>{archiveView.matchTitle}</div>
          </div>
          <div style={{padding:"0 14px 8px",display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginTop:4}}>
            {arcRanked.map((t,i)=>{
              const rc=arcRankC[i]||th.t3;
              return(
                <div key={t.ownerName} style={{background:th.card,borderRadius:12,border:"1px solid "+(i===0?"rgba(255,215,0,0.25)":th.brd),padding:"11px 12px",position:"relative",overflow:"hidden"}}>
                  {i<3&&<div style={{position:"absolute",top:0,left:0,right:0,height:2,background:arcRankG[i]}}/>}
                  <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:6}}>
                    <div style={{width:22,height:22,borderRadius:"50%",flexShrink:0,background:i<3?arcRankG[i]:th.card2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:800,color:i<3?"#1a1a1a":th.t3}}>{i===0?"🏆":i+1}</div>
                    <div style={{width:22,height:22,borderRadius:"50%",flexShrink:0,background:rc+"25",border:"1.5px solid "+rc+"50",display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:800,color:rc}}>{(t.ownerName||"?").charAt(0).toUpperCase()}</div>
                  </div>
                  <div style={{fontSize:11,fontWeight:700,color:th.t1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{t.teamName||t.ownerName}</div>
                  <div style={{fontSize:9,color:th.t2,marginBottom:4,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{t.ownerName}</div>
                  <div style={{fontSize:22,fontWeight:900,color:i===0?"#FCD34D":th.success,lineHeight:1}}>{t.points}</div>
                  <div style={{fontSize:8,color:th.warn,marginTop:3}}>C: {t.captain?.split(" ").pop()||"-"}</div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    /* Create private league sub-view */
    if(lgView==="create")return(
      <div style={{minHeight:"100vh",background:th.bg,paddingBottom:72}}>
        {lgLoading&&<Overlay msg="Creating league..."/>}
        {s.hdr("Create Private League",match?match.t1+" vs "+match.t2:"Select a match first",()=>setLgView("home"))}
        <div style={{padding:"14px"}}>
          {s.errBox(lgErr)}
          {[["League Name",lgForm.name,v=>setLgForm(f=>({...f,name:v})),"e.g. Vimal's IPL League"],["Your Name",lgForm.owner,v=>setLgForm(f=>({...f,owner:v})),"e.g. Vimal"]].map(([label,val,onChange,ph])=>(
            <div key={label} style={{marginBottom:12}}>{s.lbl(label)}<input value={val} onChange={e=>onChange(e.target.value)} placeholder={ph} style={s.inp()}/></div>
          ))}
          <div style={{marginBottom:18}}>
            {s.lbl("Max Teams (2-25)")}
            <div style={{display:"flex",alignItems:"center",gap:16}}>
              <button onClick={()=>setLgForm(f=>({...f,maxTeams:Math.max(2,f.maxTeams-1)}))} style={{width:36,height:36,borderRadius:"50%",background:th.accentBg,color:th.accent,border:"1px solid "+th.accent+"30",fontSize:20,fontWeight:700,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>-</button>
              <div style={{fontSize:28,fontWeight:800,color:th.t1,minWidth:36,textAlign:"center"}}>{lgForm.maxTeams}</div>
              <button onClick={()=>setLgForm(f=>({...f,maxTeams:Math.min(25,f.maxTeams+1)}))} style={{width:36,height:36,borderRadius:"50%",background:th.successBg,color:th.success,border:"1px solid "+th.success+"30",fontSize:20,fontWeight:700,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>+</button>
            </div>
          </div>
          <div style={{...s.card({padding:"11px 14px",marginBottom:16})}}>
            <div style={{fontSize:10,color:th.t3,marginBottom:4}}>Your team</div>
            <div style={{fontSize:13,fontWeight:700,color:th.t1}}>{teamName}</div>
            <div style={{fontSize:11,color:th.t2,marginTop:2}}>C: {cap||"-"} · VC: {vc||"-"} · {sel.length}/11</div>
          </div>
          <button onClick={createLeague} style={s.btn(th.accent,{width:"100%",padding:"13px",fontSize:13})}>Create Private League →</button>
        </div>
      </div>
    );

    /* Join private league sub-view */
    if(lgView==="join")return(
      <div style={{minHeight:"100vh",background:th.bg,paddingBottom:72}}>
        {lgLoading&&<Overlay msg="Joining..."/>}
        {s.hdr("Join Private League","Enter the invite code",()=>setLgView("home"))}
        <div style={{padding:"14px"}}>
          {autoJoinCode&&<div style={{...s.card({padding:"10px 13px",marginBottom:12,background:th.accentBg,border:"1px solid "+th.accent+"30"})}}>
            <div style={{fontSize:11,fontWeight:600,color:th.accent}}>Invite link detected - code pre-filled.</div>
          </div>}
          {s.errBox(lgErr)}
          <div style={{marginBottom:12}}>{s.lbl("Invite Code")}<input value={lgForm.code} onChange={e=>setLgForm(f=>({...f,code:e.target.value.toUpperCase()}))} placeholder="6-letter code" maxLength={6} style={s.inp({fontSize:22,fontWeight:800,letterSpacing:"5px",textAlign:"center",fontFamily:"'DM Mono',monospace"})}/></div>
          <div style={{marginBottom:16}}>{s.lbl("Your Name")}<input value={lgForm.owner} onChange={e=>setLgForm(f=>({...f,owner:e.target.value}))} placeholder="e.g. Ram" style={s.inp()}/></div>
          <button onClick={joinLeague} style={s.btn(th.accent,{width:"100%",padding:"13px",fontSize:13})}>Join →</button>
        </div>
      </div>
    );

    /* League home — match list with one-click join */
    return(
      <div style={{minHeight:"100vh",background:th.bg,paddingBottom:72}}>
        {lgLoading&&<Overlay msg="Joining league..."/>}
        {s.hdr("Leagues","One tap to join any match league",null,s.nightBtn())}

        {/* My Leagues — all leagues from server (works across devices) */}
        {allLocalLeagues.length>0&&(
          <div style={{margin:"10px 14px 0"}}>
            <div style={{fontSize:9,fontWeight:700,color:th.t3,textTransform:"uppercase",letterSpacing:"1px",marginBottom:6}}>ALL LEAGUES</div>
            {allLocalLeagues.map(lg=>{
              const isActive=league?.code===lg.code;
              const lgMatch=SC.find(s=>s.m===lg.matchId);
              const liveTag=lgMatch&&isActuallyLive(lgMatch);
              const topPts=lg.teams?.length?Math.max(...lg.teams.map(t=>t.points||0)):0;
              const leader=lg.teams?.find(t=>(t.points||0)===topPts);
              return(
                <div key={lg.code} style={{...s.card({padding:"10px 14px",marginBottom:8,border:"1px solid "+(isActive?th.accent+"50":th.brd),background:isActive?th.accentBg:"transparent"})}}>
                  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8}}>
                    <div style={{minWidth:0,flex:1}}>
                      <div style={{display:"flex",alignItems:"center",gap:5,marginBottom:2}}>
                        {isActive&&<span style={{fontSize:9,background:th.accent,color:"#fff",borderRadius:3,padding:"1px 5px",fontWeight:700}}>ACTIVE</span>}
                        {liveTag&&<span style={{fontSize:9,background:th.successBg,color:th.success,borderRadius:3,padding:"1px 5px",fontWeight:700}}>LIVE</span>}
                      </div>
                      <div style={{fontSize:12,fontWeight:700,color:th.t1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{lg.name||lg.code}</div>
                      <div style={{fontSize:10,color:th.t2}}>{lgMatch?lgMatch.t1+" vs "+lgMatch.t2:lg.matchTitle||"Unknown match"} · {lg.teams?.length||0} teams</div>
                      {leader&&topPts>0&&<div style={{fontSize:9,color:th.t3,marginTop:1}}>🏆 {leader.teamName||leader.ownerName} {topPts}pts</div>}
                      <div style={{fontSize:9,color:th.t3,fontFamily:"'DM Mono',monospace",marginTop:1}}>{lg.code}</div>
                    </div>
                    {isActive
                      ?<button onClick={()=>setTab(3)} style={s.btn(th.accent,{padding:"6px 12px",fontSize:11,whiteSpace:"nowrap"})}>Standings</button>
                      :<button
                        onClick={async()=>{
                          try{
                            const fresh=await LG.load(lg.code,true);
                            const loaded=fresh||lg;
                            await ST.setVal("activeLeagueCode",lg.code);
                            setLeague(loaded);
                            // Restore myOwnerName from the league entry matching current teamName
                            const tn=teamName||"";
                            const myEntry=loaded.teams?.find(t=>t.ownerName===loggedInUser||t.ownerName===tn||t.teamName===tn);
                            if(myEntry?.ownerName)setMyOwnerName(myEntry.ownerName);
                            setTab(3);
                          }catch(e){console.error("Switch failed:",e);}
                        }}
                        style={s.btn(th.accent,{padding:"6px 14px",fontSize:11,whiteSpace:"nowrap"})}>Switch →</button>
                    }
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── Match Info — toss + playing XI (fetched in toss window) ── */}
        {league&&(()=>{
          const lm=SC.find(s=>s.m===league.matchId);
          if(!lm)return null;
          // Toss window: 35min before match start to 10min after
          const msSec=startUTC(lm).getTime();
          const now=Date.now();
          const inTossWindow=now>=msSec-35*60*1000&&now<=msSec+10*60*1000;
          const matchLive3=isActuallyLive(lm);
          const showFetchBtn=(inTossWindow||matchLive3)&&!matchInfo&&matchInfoFetchCount.current<2;
          if(!matchInfo&&!showFetchBtn)return null;
          return(
            <div style={{margin:"8px 14px 4px",background:"linear-gradient(135deg,rgba(99,102,241,0.06),rgba(45,212,191,0.04))",borderRadius:14,border:"1px solid "+th.accent+"25",overflow:"hidden"}}>
              <div style={{padding:"10px 14px 8px",borderBottom:"1px solid "+th.sep,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                <div style={{display:"flex",alignItems:"center",gap:8}}>
                  <span style={{fontSize:14}}>🪙</span>
                  <div>
                    <div style={{fontSize:12,fontWeight:700,color:th.t1}}>Toss & Playing XI</div>
                    <div style={{fontSize:10,color:th.t3}}>{lm.t1} vs {lm.t2} · {lm.d}</div>
                  </div>
                </div>
                {showFetchBtn&&<button onClick={()=>fetchMatchInfo(lm.t1,lm.t2,matchIdRef.current)} disabled={matchInfoFetching}
                  style={{background:th.accent,color:"#fff",border:"none",borderRadius:8,padding:"5px 12px",fontSize:11,fontWeight:700,cursor:"pointer",opacity:matchInfoFetching?0.6:1}}>
                  {matchInfoFetching?"Fetching...":"Fetch Toss"}
                </button>}
                {matchInfoFetchCount.current>=2&&!matchInfo&&<span style={{fontSize:10,color:th.t3}}>Max fetches used</span>}
              </div>
              {matchInfo&&(()=>{
                const tw=matchInfo.tossWinner||"";
                const tc=matchInfo.tossChoice||"";
                const teamKeys=Object.keys(matchInfo.players||{});
                return(
                  <div style={{padding:"10px 14px"}}>
                    {tw&&<div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10,padding:"8px 12px",background:th.warnBg,borderRadius:10,border:"1px solid "+th.warn+"25"}}>
                      <span style={{fontSize:16}}>🪙</span>
                      <div>
                        <div style={{fontSize:12,fontWeight:700,color:th.warn}}>{tw.split(" ").slice(-2).join(" ")} won the toss</div>
                        <div style={{fontSize:11,color:th.t2}}>Chose to <span style={{fontWeight:700,color:th.t1}}>{tc}</span> first</div>
                      </div>
                    </div>}
                    {teamKeys.slice(0,2).map(teamName=>{
                      const players=matchInfo.players[teamName]||[];
                      const tCode=Object.keys(TC).find(k=>teamName.toLowerCase().includes(k.toLowerCase()))||null;
                      const tC=tCode?TC[tCode]:"#64748b";
                      return(
                        <div key={teamName} style={{marginBottom:8}}>
                          <div style={{fontSize:10,fontWeight:700,color:tC,textTransform:"uppercase",letterSpacing:"1px",marginBottom:5}}>{teamName.split(" ").slice(-2).join(" ")} Playing XI</div>
                          <div style={{display:"flex",flexWrap:"wrap",gap:4}}>
                            {players.slice(0,11).map(p=>(
                              <span key={p.id||p.name} style={{background:th.card2,border:"1px solid "+th.brd,borderRadius:6,padding:"3px 8px",fontSize:10,color:th.t1,fontWeight:500}}>{(p.name||"").split(" ").slice(-1)[0]}</span>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                    <div style={{fontSize:9,color:th.t3,marginTop:4}}>Fetched {matchInfoFetchCount.current}/2 times · cached until next session</div>
                  </div>
                );
              })()}
            </div>
          );
        })()}

        {/* Upcoming / live matches — one-click join */}
        <div style={{padding:"10px 14px 4px"}}><span style={{fontSize:11,color:th.t3,fontWeight:600}}>TAP TO JOIN MATCH LEAGUE</span></div>
        {joinableMatches.map(m=>{
          const c1=TC[m.t1]||"#64748b",c2=TC[m.t2]||"#64748b";
          const live2=isActuallyLive(m),today=m.d===getTodayStr();
          const alreadyIn=league&&league.matchId===m.m&&!!myOwnerName&&league.teams.some(t=>t.ownerName===myOwnerName);
          const teamReady=match&&match.m===m.m&&sel.length===11&&cap&&vc;
          return(
            <div key={m.m} style={{...s.card({margin:"0 14px 8px",padding:"12px 14px",border:alreadyIn?"1px solid "+th.accent+"50":"1px solid "+th.brd})}}>
              <div style={{display:"flex",alignItems:"center",gap:10}}>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{display:"flex",alignItems:"center",gap:5,flexWrap:"wrap",marginBottom:3}}>
                    <span style={{fontWeight:700,fontSize:13,color:c1}}>{m.t1}</span>
                    <span style={{color:th.t3,fontSize:11}}>vs</span>
                    <span style={{fontWeight:700,fontSize:13,color:c2}}>{m.t2}</span>
                    {live2&&<span style={{background:th.successBg,color:th.success,borderRadius:3,padding:"1px 5px",fontSize:9,fontWeight:700}}>LIVE</span>}
                    {isCompleted(m)&&<span style={{background:"rgba(139,92,246,0.12)",color:"#A78BFA",borderRadius:3,padding:"1px 5px",fontSize:9,fontWeight:700}}>DONE</span>}
                    {today&&!live2&&!isCompleted(m)&&<span style={{background:th.accent,color:"#fff",borderRadius:3,padding:"1px 5px",fontSize:9,fontWeight:700}}>TODAY</span>}
                  </div>
                  <div style={{fontSize:10,color:th.t3}}>{m.d} · {dispT(m)} IST</div>
                </div>
                {alreadyIn?(
                  <button onClick={()=>setTab(3)} style={s.btn(th.accent,{padding:"7px 12px",fontSize:11,flexShrink:0})}>View</button>
                ):(
                  <button
                    onClick={()=>{
                      if(!match||match.m!==m.m){setErr("Select this match in the Team tab first and build your XI.");return;}
                      joinPublicLeague(m);
                    }}
                    style={{...s.btn(th.accent,{padding:"7px 12px",fontSize:11,flexShrink:0,opacity:teamReady?1:0.45})}}>
                    Join
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {/* Private league options */}
        <div style={{padding:"10px 14px 4px",marginTop:4}}><span style={{fontSize:11,color:th.t3,fontWeight:600}}>PRIVATE LEAGUES</span></div>
        <div style={{padding:"0 14px 4px",display:"flex",gap:8}}>
          <div onClick={()=>{setLgErr("");setLgForm(f=>({...f,name:"",owner:"",maxTeams:6}));setLgView("create");}} style={{...s.card({flex:1,padding:"11px",cursor:"pointer",display:"flex",alignItems:"center",gap:8,border:"1px solid "+th.accent+"20"})}}>
            <span style={{fontSize:18}}>🔒</span>
            <div><div style={{fontSize:12,fontWeight:700,color:th.t1}}>Create Private</div><div style={{fontSize:10,color:th.t2}}>Invite-only league</div></div>
          </div>
          <div onClick={()=>{setLgErr("");setLgForm(f=>({...f,code:autoJoinCode,owner:""}));setLgView("join");}} style={{...s.card({flex:1,padding:"11px",cursor:"pointer",display:"flex",alignItems:"center",gap:8,border:"1px solid "+th.success+"20"})}}>
            <span style={{fontSize:18}}>🎟</span>
            <div><div style={{fontSize:12,fontWeight:700,color:th.t1}}>Join Private</div><div style={{fontSize:10,color:th.t2}}>Enter invite code{autoJoinCode?" ("+autoJoinCode+")":""}</div></div>
          </div>
        </div>

        {/* Demo */}
        {match&&<div style={{padding:"8px 14px 0"}}>
          <div style={{...s.card({padding:"11px 14px",border:"1px solid rgba(139,92,246,0.18)"})}}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
              <div><div style={{fontSize:11,color:"#A78BFA",fontWeight:600}}>Test Mode</div><div style={{fontSize:10,color:th.t2}}>PRIME/SWIM/DREAM auto-build teams</div></div>
              <button onClick={loadDemo} disabled={lgLoading} style={s.btn("#7C3AED",{padding:"6px 12px",fontSize:11})}>{lgLoading?"...":"Run Demo"}</button>
            </div>
          </div>
        </div>}

        {/* Archive current league button — only shown when match is complete */}
        {league&&(()=>{
          const lm2=SC.find(s=>s.m===league.matchId);
          if(!lm2||!isCompleted(lm2))return null;
          const alreadyArc=archiveList.some(a=>a.leagueCode===league.code);
          return(
            <div style={{padding:"8px 14px 0"}}>
              <button onClick={archiveLeague} style={{...s.btnOut(alreadyArc?th.success:th.warn,{width:"100%",padding:"9px",fontSize:11}),color:alreadyArc?th.success:th.warn}}>
                {alreadyArc?"📦 League Archived ✓":"📦 Archive This League's Result"}
              </button>
            </div>
          );
        })()}

        {/* Past archived leagues */}
        {archiveList.length>0&&<>
          <div style={{padding:"10px 14px 4px",marginTop:4}}>
            <span style={{fontSize:11,color:th.t3,fontWeight:600}}>PAST ARCHIVES</span>
          </div>
          {[...archiveList].sort((a,b)=>b.archivedAt-a.archivedAt).map(arc=>(
            <div key={arc.leagueCode} onClick={()=>setArchiveView(arc)}
              style={{...s.card({margin:"0 14px 8px",padding:"11px 14px",cursor:"pointer",border:"1px solid "+th.brd})}}>
              <div style={{display:"flex",alignItems:"center",gap:10}}>
                <span style={{fontSize:20,flexShrink:0}}>📦</span>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:12,fontWeight:700,color:th.t1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{arc.name}</div>
                  <div style={{fontSize:10,color:th.t2,marginTop:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{arc.matchTitle}</div>
                  <div style={{fontSize:9,color:th.t3,marginTop:1}}>{new Date(arc.archivedAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}</div>
                </div>
                {arc.teams?.[0]&&<div style={{textAlign:"right",flexShrink:0}}>
                  <div style={{fontSize:9,fontWeight:700,color:"#FCD34D"}}>🏆 {arc.teams[0].ownerName}</div>
                  <div style={{fontSize:14,fontWeight:800,color:th.success}}>{arc.teams[0].points}</div>
                </div>}
                <span style={{color:th.t3,fontSize:14,flexShrink:0}}>›</span>
              </div>
            </div>
          ))}
        </>}
      </div>
    );
  }

  /* ─────────────── TAB 3: Standings ─────────────── */
  function renderStandingsTab(){
        /* Team preview modal — only accessible after match start */
    if(previewTeam){
      const previewMatch=SC.find(s=>s.m===league?.matchId);
      if(previewMatch&&!isCompositionVisible(previewMatch)&&previewTeam.ownerName!==myOwnerName){
        // Shouldn't reach here via UI, but belt-and-suspenders
        setPreviewTeam(null);
      }
    }
    if(previewTeam){
      const mySet=new Set(sel.map(p=>p.n));
      const theirSet=new Set((previewTeam.selected||[]).map(p=>p.n));
      const common=[...theirSet].filter(n=>mySet.has(n));
      const uniqueToThem=[...theirSet].filter(n=>!mySet.has(n));
      const uniqueToMe=[...mySet].filter(n=>!theirSet.has(n));
      const isOwnTeam=previewTeam.ownerName===myOwnerName;
      return(
        <div style={{minHeight:"100vh",background:th.bg,paddingBottom:72}}>
          {s.hdr(previewTeam.teamName,"by "+previewTeam.ownerName+" - "+previewTeam.points+" pts",()=>setPreviewTeam(null),
            !isOwnTeam&&<div style={{background:th.successBg,borderRadius:8,padding:"4px 8px",textAlign:"center"}}>
              <div style={{fontSize:14,fontWeight:800,color:th.success}}>{common.length}/11</div>
              <div style={{fontSize:9,color:th.success,opacity:0.7}}>common</div>
            </div>
          )}
          {/* Comparison */}
          {!isOwnTeam&&<div style={{margin:"10px 14px",...s.card()}}>
            <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",borderBottom:"1px solid "+th.sep}}>
              {[[common.length,"Common","#10B981"],[uniqueToThem.length,"Their edge","#F87171"],[uniqueToMe.length,"Your edge",th.accent]].map(([cnt,lbl,cl])=>(
                <div key={lbl} style={{textAlign:"center",padding:"9px 4px"}}>
                  <div style={{fontSize:20,fontWeight:900,color:cl,lineHeight:1}}>{cnt}</div>
                  <div style={{fontSize:10,color:th.t2,marginTop:2}}>{lbl}</div>
                </div>
              ))}
            </div>
            <div style={{padding:"9px 12px",borderBottom:uniqueToThem.length+uniqueToMe.length>0?"1px solid "+th.sep:"none"}}>
              <div style={{fontSize:10,color:th.t3,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.5px",marginBottom:6}}>Captain & VC</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:7}}>
                {[["Captain",previewTeam.captain,cap,previewTeam.captain===cap],["VC",previewTeam.vc,vc,previewTeam.vc===vc]].map(([lbl,theirs,mine,same])=>(
                  <div key={lbl} style={{background:same?th.successBg:th.accentBg,border:"1px solid "+(same?th.success+"20":th.accent+"20"),borderRadius:8,padding:"7px 9px"}}>
                    <div style={{fontSize:9,color:th.t3,marginBottom:3}}>{lbl.toUpperCase()}</div>
                    <div style={{fontSize:12,fontWeight:700,color:th.warn}}>{theirs?.split(" ").slice(-1)[0]||"-"}</div>
                    {same?<div style={{fontSize:9,color:th.success,marginTop:1}}>Same as yours</div>:<div style={{fontSize:10,color:th.t2,marginTop:1}}>Yours: {mine?.split(" ").slice(-1)[0]||"-"}</div>}
                  </div>
                ))}
              </div>
            </div>
            {uniqueToThem.length>0&&<div style={{padding:"7px 12px",borderBottom:uniqueToMe.length>0?"1px solid "+th.sep:"none"}}>
              <div style={{fontSize:10,color:"#F87171",fontWeight:600,marginBottom:4}}>Their edge ({uniqueToThem.length})</div>
              <div style={{display:"flex",flexWrap:"wrap",gap:4}}>{uniqueToThem.map(n=><span key={n} style={{background:"rgba(248,113,113,0.07)",color:th.t1,border:"1px solid rgba(248,113,113,0.15)",borderRadius:5,padding:"2px 7px",fontSize:11}}>{n.split(" ").slice(-1)[0]}</span>)}</div>
            </div>}
            {uniqueToMe.length>0&&<div style={{padding:"7px 12px"}}>
              <div style={{fontSize:10,color:th.accent,fontWeight:600,marginBottom:4}}>Your edge ({uniqueToMe.length})</div>
              <div style={{display:"flex",flexWrap:"wrap",gap:4}}>{uniqueToMe.map(n=><span key={n} style={{background:th.accentBg,color:th.t1,border:"1px solid "+th.accent+"20",borderRadius:5,padding:"2px 7px",fontSize:11}}>{n.split(" ").slice(-1)[0]}</span>)}</div>
            </div>}
          </div>}
          {/* Players */}
          <div style={{padding:"4px 0"}}>
            <div style={{padding:"5px 14px 3px",fontSize:10,color:th.t3,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.5px"}}>Playing XI</div>
            {(previewTeam.selected||[]).map(pl=>{
              const isCap=pl.n===previewTeam.captain,isVC=pl.n===previewTeam.vc;const tC=TC[pl.team]||"#64748b";const inMine=mySet.has(pl.n);
              return <div key={pl.n} style={{display:"flex",alignItems:"center",gap:10,padding:"7px 14px",borderBottom:"1px solid "+th.sep,background:isCap?th.warnBg:th.card,position:"relative"}}>
                <div style={{position:"absolute",left:0,top:0,bottom:0,width:3,background:tC,borderRadius:"2px 0 0 2px"}}/>
                <div style={{width:30,height:30,borderRadius:"50%",background:tC+"18",border:"1.5px solid "+tC+"35",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,flexShrink:0,marginLeft:4}}><RoleIcon role={pl.r} size={14}/></div>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:12,fontWeight:600,color:th.t1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{pl.n}</div>
                  <div style={{fontSize:10,color:th.t2,marginTop:1,display:"flex",gap:4}}><span style={{color:tC,fontWeight:600}}>{pl.team}</span><span>·</span><span style={{color:RC[pl.r]}}>{pl.r}</span>{inMine&&!isOwnTeam&&<span style={{color:th.success,fontWeight:600}}>· yours</span>}</div>
                </div>
                <div style={{display:"flex",gap:4,flexShrink:0,alignItems:"center"}}>
                  {isCap&&<span style={{background:th.warn,color:th.hdr,borderRadius:3,padding:"1px 6px",fontSize:9,fontWeight:800}}>C</span>}
                  {isVC&&<span style={{background:th.warnBg,color:th.warn,border:"1px solid "+th.warn+"35",borderRadius:3,padding:"1px 6px",fontSize:9,fontWeight:700}}>VC</span>}
                  {(()=>{
                    const lm3=SC.find(s=>s.m===league?.matchId);
                    const started=lm3?isStarted(lm3):false;
                    if(started&&previewTeam.ownerName===myOwnerName){
                      // Show our own points per player using live pStats
                      const{total,isCap,isVC}=getPts(pl.n);
                      return <div style={{textAlign:"right"}}>
                        <div style={{fontSize:14,fontWeight:800,color:isCap?th.warn:th.success,lineHeight:1}}>{total}</div>
                        <div style={{fontSize:8,color:th.t3}}>pts</div>
                      </div>;
                    }
                    if(started){
                      // Other player — show their stored points from league (split evenly per player as estimate)
                      const teamPts=previewTeam.points||0;
                      const n=(previewTeam.selected||[]).length||11;
                      return <div style={{textAlign:"right"}}>
                        <div style={{fontSize:12,fontWeight:700,color:th.t2,lineHeight:1}}>{Math.round(teamPts/n)}</div>
                        <div style={{fontSize:8,color:th.t3}}>avg</div>
                      </div>;
                    }
                    return <span style={{color:th.t2,fontSize:11,fontWeight:600}}>{pl.c}</span>;
                  })()}
                </div>
              </div>;
            })}
          </div>
        </div>
      );
    }


    /* ── Team comparison view ── */
    if(compareTeams){
      const{teamA,teamB}=compareTeams;
      const sA=new Set((teamA.selected||[]).map(p=>p.n));
      const sB=new Set((teamB.selected||[]).map(p=>p.n));
      const common=[...(teamA.selected||[])].filter(p=>sB.has(p.n));
      const onlyA=[...(teamA.selected||[])].filter(p=>!sB.has(p.n));
      const onlyB=[...(teamB.selected||[])].filter(p=>!sA.has(p.n));
      const hasPts=Object.keys(pStats).length>0;
      function getP(name,cap,vc){
        if(!hasPts)return null;
        const{base}=calcPts(pStats[name]);
        return applyMul(base,name===cap,name===vc);
      }
      function PlayerRow({p,cap,vc,highlight}){
        const tC=TC[p.team]||"#64748b";
        const isCap=p.n===cap,isVC=p.n===vc;
        const pts=getP(p.n,cap,vc);
        return(
          <div style={{display:"flex",alignItems:"center",gap:9,padding:"8px 14px",borderBottom:"1px solid "+th.sep,position:"relative",background:highlight?highlight:th.card}}>
            <div style={{position:"absolute",left:0,top:0,bottom:0,width:3,background:tC,borderRadius:"2px 0 0 2px"}}/>
            <div style={{width:28,height:28,borderRadius:"50%",background:tC+"18",border:"1.5px solid "+tC+"35",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,marginLeft:5}}><RoleIcon role={p.r} size={12}/></div>
            <div style={{flex:1,minWidth:0}}>
              <div style={{display:"flex",alignItems:"center",gap:4}}>
                <span style={{fontSize:12,fontWeight:600,color:th.t1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{p.n}</span>
                {isCap&&<span style={{background:th.warn,color:th.hdr,borderRadius:3,padding:"1px 4px",fontSize:8,fontWeight:800}}>C</span>}
                {isVC&&<span style={{background:th.warnBg,color:th.warn,border:"1px solid "+th.warn+"30",borderRadius:3,padding:"1px 4px",fontSize:8,fontWeight:700}}>VC</span>}
              </div>
              <div style={{fontSize:10,color:tC,fontWeight:600,marginTop:1}}>{p.team} · <span style={{color:th.t3,fontWeight:400}}>{p.r}</span></div>
            </div>
            {pts!==null&&<div style={{fontSize:17,fontWeight:800,color:isCap?th.warn:th.success,flexShrink:0}}>{pts}</div>}
          </div>
        );
      }
      function Section({title,bg,players,cap,vc}){
        if(!players.length)return null;
        return(<>
          <div style={{padding:"6px 14px 4px",background:bg,display:"flex",alignItems:"center",gap:8}}>
            <span style={{fontSize:10,fontWeight:700,color:th.t2,textTransform:"uppercase",letterSpacing:"0.8px"}}>{title}</span>
            <span style={{fontSize:10,color:th.t3}}>({players.length})</span>
          </div>
          {players.map(p=><PlayerRow key={p.n} p={p} cap={cap} vc={vc} highlight={bg}/>)}
        </>);
      }
      const lm=SC.find(s=>s.m===league?.matchId);
      const totA=hasPts?(teamA.selected||[]).reduce((s,p)=>s+(getP(p.n,teamA.captain,teamA.vc)||0),0):teamA.points;
      const totB=hasPts?(teamB.selected||[]).reduce((s,p)=>s+(getP(p.n,teamB.captain,teamB.vc)||0),0):teamB.points;
      return(
        <div style={{minHeight:"100vh",background:th.bg,paddingBottom:72}}>
          {s.hdr("Compare Teams",null,()=>setCompareTeams(null))}
          {/* Head-to-head banner */}
          <div style={{background:"#0D1117",padding:"10px 14px",display:"grid",gridTemplateColumns:"1fr auto 1fr",gap:8,alignItems:"center"}}>
            <div style={{textAlign:"left"}}>
              <div style={{fontSize:12,fontWeight:700,color:th.t1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{teamA.teamName}</div>
              <div style={{fontSize:10,color:th.t3}}>{teamA.ownerName}</div>
              <div style={{fontSize:22,fontWeight:900,color:totA>=totB?th.success:th.t2,marginTop:2}}>{totA}</div>
            </div>
            <div style={{textAlign:"center",padding:"6px 10px",background:"rgba(255,255,255,0.04)",borderRadius:8}}>
              <div style={{fontSize:9,color:th.t3,marginBottom:2}}>COMMON</div>
              <div style={{fontSize:18,fontWeight:900,color:th.warn}}>{common.length}</div>
              <div style={{fontSize:9,color:th.t3,marginTop:2}}>players</div>
            </div>
            <div style={{textAlign:"right"}}>
              <div style={{fontSize:12,fontWeight:700,color:th.t1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{teamB.teamName}</div>
              <div style={{fontSize:10,color:th.t3}}>{teamB.ownerName}</div>
              <div style={{fontSize:22,fontWeight:900,color:totB>totA?th.success:th.t2,marginTop:2}}>{totB}</div>
            </div>
          </div>
          {/* Captain/VC diff */}
          <div style={{background:th.card,borderBottom:"1px solid "+th.sep,padding:"8px 14px",display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
            {[["Captain",teamA.captain,teamB.captain,teamA,teamB],["Vice Capt",teamA.vc,teamB.vc,teamA,teamB]].map(([lbl,a,b,ta,tb])=>{
              const same=a===b;
              const ptA=a?getP(a,ta.captain,ta.vc):null;
              const ptB=b?getP(b,tb.captain,tb.vc):null;
              return(
                <div key={lbl} style={{background:same?th.successBg:"rgba(248,113,113,0.05)",borderRadius:8,padding:"7px 10px",border:"1px solid "+(same?th.success+"25":"rgba(248,113,113,0.15)")}}>
                  <div style={{fontSize:9,color:th.t3,fontWeight:700,textTransform:"uppercase",marginBottom:4}}>{lbl}</div>
                  <div style={{fontSize:10,color:th.t1,fontWeight:600,marginBottom:1}}>{a?.split(" ").slice(-1)[0]||"-"} {ptA!==null&&<span style={{color:th.warn}}>({ptA})</span>}</div>
                  <div style={{fontSize:9,color:th.t3,marginBottom:3}}>vs</div>
                  <div style={{fontSize:10,color:th.t1,fontWeight:600}}>{b?.split(" ").slice(-1)[0]||"-"} {ptB!==null&&<span style={{color:th.warn}}>({ptB})</span>}</div>
                  <div style={{marginTop:4,fontSize:8,fontWeight:700,color:same?th.success:"#F87171"}}>{same?"✓ Same pick":"✗ Different"}</div>
                </div>
              );
            })}
          </div>
          {/* Player sections */}
          <Section title={"Common players"} bg={th.warnBg+"55"} players={common} cap={teamA.captain} vc={teamA.vc}/>
          {onlyA.length>0&&<div style={{padding:"6px 14px 0",marginTop:4}}><span style={{fontSize:10,fontWeight:700,color:"#818CF8",textTransform:"uppercase",letterSpacing:"0.8px"}}>Only in {teamA.ownerName}</span><span style={{fontSize:10,color:th.t3}}> ({onlyA.length})</span></div>}
          {onlyA.map(p=><PlayerRow key={p.n} p={p} cap={teamA.captain} vc={teamA.vc} highlight={"rgba(129,140,248,0.06)"}/>)}
          {onlyB.length>0&&<div style={{padding:"6px 14px 0",marginTop:4}}><span style={{fontSize:10,fontWeight:700,color:th.success,textTransform:"uppercase",letterSpacing:"0.8px"}}>Only in {teamB.ownerName}</span><span style={{fontSize:10,color:th.t3}}> ({onlyB.length})</span></div>}
          {onlyB.map(p=><PlayerRow key={p.n} p={p} cap={teamB.captain} vc={teamB.vc} highlight={"rgba(45,212,191,0.06)"}/>)}
        </div>
      );
    }

    /* Team drill-down — show this player's XI with per-player fantasy points */
    if(drillTeam){
      const lMatch=SC.find(s=>s.m===league?.matchId);
      const isLive=lMatch?isActuallyLive(lMatch):false;
      const isMe=drillTeam.ownerName===myOwnerName;
      // Use live pStats for my own team, stored stats for others
      // For own team: use live pStats if available. For others: show stored points only (no per-player breakdown)
      // If we have pStats (live data), use it for ALL teams — not just own
      const hasPStats=Object.keys(pStats).length>0;
      // Fuzzy name match: Cricbuzz may return "P Singh" for "Prabhsimran Singh"
      // Build a lookup map: normalized last name → pStats key
      const pStatsKeys=Object.keys(pStats);
      const normName=n=>n.toLowerCase().replace(/[^a-z]/g,"");
      const lastName=n=>n.trim().split(" ").slice(-1)[0].toLowerCase();
      function fuzzyFindStats(playerName){
        if(pStats[playerName]!==undefined)return pStats[playerName];
        // Try last-name match
        const last=lastName(playerName);
        const match=pStatsKeys.find(k=>lastName(k)===last);
        if(match)return pStats[match];
        // Try any word in playerName matches any word in key
        const words=normName(playerName);
        const match2=pStatsKeys.find(k=>normName(k).includes(words.slice(0,6))||words.includes(normName(k).slice(0,6)));
        if(match2)return pStats[match2];
        // Not found → return empty object so calcPts gives 4pts (Playing XI baseline), never '-'
        return {};
      }
      const getPlayerPts=function(playerName){
        if(hasPStats){
          // fuzzyFindStats always returns {} minimum — so every player gets at least 4pts
          const stats_raw=fuzzyFindStats(playerName);
          const stats=calcPts(stats_raw);
          const isCp=playerName===drillTeam.captain;
          const isVc=playerName===drillTeam.vc;
          return{total:applyMul(stats.base,isCp,isVc),base:stats.base,hasData:Object.keys(stats_raw).length>0};
        }
        return{total:null,base:null,hasData:false};
      };
      const players=drillTeam.selected||[];
      const sorted=[...players].sort((a,b)=>{
        const pa=getPlayerPts(a.n),pb=getPlayerPts(b.n);
        if(pa.total!==null&&pb.total!==null)return pb.total-pa.total;
        return b.c-a.c;
      });
      const totalPts=isMe?players.reduce((s,p)=>s+getPlayerPts(p.n).total,0):drillTeam.points;
      return(
        <div style={{minHeight:"100vh",background:th.bg,paddingBottom:72}}>
          {s.hdr(drillTeam.teamName,"by "+drillTeam.ownerName+" · "+totalPts+" pts",()=>setDrillTeam(null),
            isLive&&isMe&&<div style={{background:th.successBg,borderRadius:6,padding:"3px 8px",fontSize:9,color:th.success,fontWeight:700}}>LIVE</div>
          )}
          {players.length===0&&(
            <div style={{padding:"40px 24px",textAlign:"center"}}>
              <div style={{fontSize:32,marginBottom:12}}>📋</div>
              <div style={{fontSize:14,fontWeight:700,color:th.t1,marginBottom:8}}>No XI saved yet</div>
              <div style={{fontSize:12,color:th.t2,marginBottom:16}}>{drillTeam.ownerName} hasn't saved their team for this match.</div>
              <button onClick={()=>setDrillTeam(null)} style={s.btn(th.accent,{padding:"9px 20px"})}>Back to Standings</button>
            </div>
          )}
          <div style={{padding:"5px 0"}}>
            {sorted.map((player,i)=>{
              const{total,base}=getPlayerPts(player.n);
              const isCap=player.n===drillTeam.captain,isVC=player.n===drillTeam.vc;
              const tC=TC[player.team]||"#64748b";
              const rankC2=["#FCD34D","#9CA3AF","#CD7F32"];
              return(
                <div key={player.n} style={{display:"flex",alignItems:"center",gap:10,padding:"9px 14px",borderBottom:"1px solid "+th.sep,background:isCap?th.warnBg:th.card,position:"relative"}}>
                  <div style={{position:"absolute",left:0,top:0,bottom:0,width:3,background:tC,borderRadius:"2px 0 0 2px"}}/>
                  <div style={{width:20,height:20,borderRadius:"50%",border:"1.5px solid "+(rankC2[i]||th.t3),display:"flex",alignItems:"center",justifyContent:"center",fontSize:9,fontWeight:800,color:rankC2[i]||th.t3,flexShrink:0,marginLeft:4}}>{i+1}</div>
                  <div style={{width:30,height:30,borderRadius:"50%",background:tC+"18",border:"1.5px solid "+tC+"35",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                    <RoleIcon role={player.r} size={13}/>
                  </div>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{display:"flex",alignItems:"center",gap:4}}>
                      <span style={{fontSize:12,fontWeight:600,color:th.t1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{player.n}</span>
                      {isCap&&<span style={{background:th.warn,color:th.hdr,borderRadius:3,padding:"1px 4px",fontSize:8,fontWeight:800}}>C</span>}
                      {isVC&&<span style={{background:th.warnBg,color:th.warn,border:"1px solid "+th.warn+"35",borderRadius:3,padding:"1px 4px",fontSize:8,fontWeight:700}}>VC</span>}
                    </div>
                    <div style={{fontSize:10,color:th.t2,marginTop:1,display:"flex",gap:4}}>
                      <span style={{color:tC,fontWeight:600}}>{player.team}</span>
                      <span>·</span>
                      <span style={{color:RC[player.r]}}>{player.r}</span>
                    </div>
                  </div>
                  <div style={{textAlign:"right",flexShrink:0}}>
                    {total!==null?(
                      <>
                        <div style={{fontSize:20,fontWeight:800,color:isCap?th.warn:th.success,lineHeight:1}}>{total}</div>
                        {(isCap||isVC)&&<div style={{fontSize:9,color:th.t3}}>{isCap?"2x":"1.5x"} {base}</div>}
                      </>
                    ):(
                      <div style={{fontSize:12,color:th.t3}}>-</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div style={{padding:"10px 14px 14px",background:th.card,borderTop:"1px solid "+th.sep,textAlign:"center"}}>
            <div style={{fontSize:13,color:th.t2}}>Total: <b style={{color:isMe?th.accent:th.success,fontSize:18}}>{hasPStats?sorted.reduce((s,p)=>s+(getPlayerPts(p.n).total||0),0):drillTeam.points}</b> pts</div>
            {!hasPStats&&!isMe&&<div style={{fontSize:10,color:th.t3,marginTop:4}}>Tap ⚡ Fetch My Points in Standings to load live scores</div>}
          </div>
        </div>
      );
    }

    /* Determine featured match for standings */
    const featuredMatch=getFeaturedMatch();
    const featuredCode=featuredMatch?pubLeagueCode(featuredMatch.m):null;
    const showLeague=league||(featuredCode?null:null); // use loaded league
    const matchStarted=featuredMatch?isStarted(featuredMatch):false;

    /* No featured match + no league */
    if(!league&&!featuredMatch)return(
      <div style={{minHeight:"100vh",background:th.bg,paddingBottom:72,display:"flex",flexDirection:"column"}}>
        {s.hdr("Standings","League Leaderboard",null,s.nightBtn())}
        <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"32px 24px",textAlign:"center"}}>
          <div style={{fontSize:48,marginBottom:16}}>📊</div>
          <div style={{fontSize:16,fontWeight:700,color:th.t1,marginBottom:8}}>Season not started</div>
          <div style={{fontSize:13,color:th.t2,marginBottom:20}}>Build a team and join a league in the League tab.</div>
          <button onClick={()=>setTab(1)} style={s.btn(th.accent,{padding:"11px 24px"})}>Go to Leagues</button>
        </div>
      </div>
    );

    /* No personal league yet — nudge */
    if(!league)return(
      <div style={{minHeight:"100vh",background:th.bg,paddingBottom:72,display:"flex",flexDirection:"column"}}>
        {s.hdr("Standings","League Leaderboard",null,s.nightBtn())}
        {featuredMatch&&<div style={{padding:"16px 14px",textAlign:"center"}}>
          <div style={{fontSize:13,color:th.t2,marginBottom:4}}>{featuredMatch.t1} vs {featuredMatch.t2} · {featuredMatch.d}</div>
          <div style={{fontSize:28,fontWeight:900,color:th.warn}}>{isActuallyLive(featuredMatch)?"LIVE NOW":isCompleted(featuredMatch)?"Done · "+featuredMatch.d:fmtStart(featuredMatch)}</div>
          <div style={{fontSize:12,color:th.t2,marginTop:6,marginBottom:16}}>Join the public league to see standings here.</div>
          <button onClick={()=>setTab(1)} style={s.btn(th.accent,{padding:"11px 24px"})}>Join Match League</button>
        </div>}
      </div>
    );

    /* Standings board */
    const leagueRanked2=[...league.teams].sort((a,b)=>b.points-a.points);
    const myRank2=leagueRanked2.findIndex(t=>t.ownerName===myOwnerName)+1;
    const spotsLeft=Math.max(0,league.maxTeams-league.teams.length);
    const rankC=["#FCD34D","#9CA3AF","#CD7F32"];
    const lMatch=SC.find(s=>s.m===league.matchId);
    const lStarted=lMatch?isStarted(lMatch):false;
    return(
      <div style={{minHeight:"100vh",background:th.bg,paddingBottom:72}}>
        {lgLoading&&<Overlay msg="Refreshing..."/>}
        <div style={{background:"#0D1117",padding:"12px 14px"}}>
          <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:8}}>
            <div style={{flex:1}}>
              <div style={{fontSize:14,fontWeight:700,color:"#E6EDF3"}}>{league.name}</div>
              <div style={{fontSize:10,color:"#8B949E"}}>{league.matchTitle}</div>
            </div>
            {myRank2>0&&<div style={{background:"rgba(252,211,77,0.1)",borderRadius:8,padding:"5px 10px",textAlign:"center"}}>
              <div style={{fontSize:18,fontWeight:900,color:rankC[myRank2-1]||"#8B949E",lineHeight:1}}>#{myRank2}</div>
              <div style={{fontSize:9,color:"#484F58"}}>My rank</div>
            </div>}
          </div>
          <div style={{background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:10,padding:"8px 12px",display:"flex",alignItems:"center",gap:10}}>
            <div style={{flex:1}}>
              <div style={{fontSize:9,color:"#484F58",textTransform:"uppercase",letterSpacing:"1px",marginBottom:2}}>League Code</div>
              <div style={{fontFamily:"'DM Mono',monospace",fontSize:16,fontWeight:800,color:"#E6EDF3",letterSpacing:"3px"}}>{league.code}</div>
            </div>
            <button onClick={()=>copyText(getShareLink(league),"lkb")} style={{background:copied==="lkb"?"rgba(45,212,191,0.15)":"rgba(255,255,255,0.07)",border:"none",borderRadius:6,padding:"5px 10px",color:copied==="lkb"?"#2DD4BF":"#8B949E",fontSize:10,fontWeight:600,cursor:"pointer"}}>{copied==="lkb"?"Copied!":"Share Link"}</button>
            <button onClick={refreshLeague} style={{background:"rgba(255,255,255,0.07)",border:"none",borderRadius:6,padding:"5px 8px",color:"#8B949E",fontSize:12,cursor:"pointer"}}>↻</button>
            {league.createdBy===myOwnerName&&(
              confirmDelete?(
                <div style={{display:"flex",gap:4}}>
                  <button onClick={async()=>{try{await localStorage.delete("lg_"+league.code,true);}catch{}try{await localStorage.delete("lg_"+league.code);}catch{}delete LR[league.code];setLeague(null);await ST.setVal("activeLeagueCode",null);setConfirmDelete(false);setTab(1);}} style={{background:"rgba(248,113,113,0.2)",border:"none",borderRadius:6,padding:"4px 8px",color:"#F87171",fontSize:9,fontWeight:700,cursor:"pointer"}}>Delete</button>
                  <button onClick={()=>setConfirmDelete(false)} style={{background:"rgba(255,255,255,0.07)",border:"none",borderRadius:6,padding:"4px 8px",color:"#8B949E",fontSize:9,cursor:"pointer"}}>Cancel</button>
                </div>
              ):(
                <button onClick={()=>setConfirmDelete(true)} style={{background:"transparent",border:"none",borderRadius:6,padding:"5px 6px",color:"rgba(248,113,113,0.5)",fontSize:14,cursor:"pointer"}}>🗑</button>
              )
            )}
          </div>
        </div>
        {/* Status strip + countdown */}
        <div style={{background:th.card,borderBottom:"1px solid "+th.sep}}>
          <div style={{padding:"7px 14px",display:"flex"}}>
            {[[league.teams.length,"Teams"],[lStarted?isCompleted(lMatch)?"Done":"Locked":"Open","Status"],[lMatch?dispT(lMatch):"","Kickoff"],[lMatch?lMatch.d:"","Date"]].map(([v,l])=>(
              <div key={l} style={{flex:1,textAlign:"center"}}>
                <div style={{fontSize:12,fontWeight:700,color:l==="Status"&&lStarted&&!isCompleted(lMatch)?"#F87171":l==="Status"&&isCompleted(lMatch)?"#A78BFA":l==="Status"?th.success:th.t1}}>{v}</div>
                <div style={{fontSize:9,color:th.t3,marginTop:1}}>{l}</div>
              </div>
            ))}
          </div>
          {/* Countdown banner — only when match hasn't started */}
          {lMatch&&!lStarted&&stdCountdown!==null&&stdCountdown>0&&(
            <div style={{background:"rgba(252,211,77,0.07)",borderTop:"1px solid rgba(252,211,77,0.12)",padding:"8px 14px",display:"flex",alignItems:"center",gap:10}}>
              <div style={{flex:1}}>
                <div style={{fontSize:9,color:th.warn,fontWeight:700,textTransform:"uppercase",letterSpacing:"1px",marginBottom:3}}>Next match starts in</div>
                <div style={{fontFamily:"'DM Mono',monospace",fontSize:22,fontWeight:800,color:th.warn,letterSpacing:"2px",lineHeight:1}}>
                  {stdCountdown>3600
                    ? Math.floor(stdCountdown/3600)+"h "+String(Math.floor((stdCountdown%3600)/60)).padStart(2,"0")+"m "+String(stdCountdown%60).padStart(2,"0")+"s"
                    : String(Math.floor(stdCountdown/60)).padStart(2,"0")+":"+String(stdCountdown%60).padStart(2,"0")}
                </div>
              </div>
              <div style={{textAlign:"right"}}>
                <div style={{fontSize:11,color:th.t2,fontWeight:600}}>{lMatch.t1} vs {lMatch.t2}</div>
                <div style={{fontSize:10,color:th.t3}}>{dispT(lMatch)} IST · {lMatch.d}</div>
              </div>
            </div>
          )}
          {/* Match completed banner */}
          {lMatch&&isCompleted(lMatch)&&(
            <div style={{background:"rgba(139,92,246,0.07)",borderTop:"1px solid rgba(139,92,246,0.12)",padding:"7px 14px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
              <div style={{fontSize:11,color:"#A78BFA",fontWeight:600}}>Match complete · Tap ⚡ below for final points</div>
              <span style={{fontSize:10,color:"#A78BFA"}}>Done</span>
            </div>
          )}
          {/* Live banner */}
          {lMatch&&isActuallyLive(lMatch)&&(
            <div style={{background:"rgba(45,212,191,0.07)",borderTop:"1px solid rgba(45,212,191,0.12)",padding:"7px 14px",display:"flex",alignItems:"center",gap:8}}>
              <div style={{width:7,height:7,borderRadius:"50%",background:th.success,boxShadow:"0 0 8px "+th.success,flexShrink:0}}/>
              <div style={{fontSize:11,color:th.success,fontWeight:600}}>Match live · scores updating every over</div>
            </div>
          )}
        </div>
        {/* Leaderboard — compact 2-column grid with compare checkboxes */}
        <div style={{padding:"6px 14px 4px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <span style={{fontSize:9,fontWeight:700,color:th.t3,letterSpacing:"1.5px",textTransform:"uppercase"}}>Leaderboard</span>
          {compareSelected.length>0&&(
            <button onClick={()=>setCompareSelected([])} style={{background:"transparent",border:"none",color:th.t3,fontSize:10,cursor:"pointer",padding:"2px 6px"}}>
              ☐ Clear ({compareSelected.length}/2)
            </button>
          )}
        </div>
        {compareSelected.length===2&&(
          <div style={{padding:"0 14px 6px"}}>
            <button onClick={()=>{
              const [aName,bName]=compareSelected;
              const teamA=leagueRanked2.find(t=>t.ownerName===aName);
              const teamB=leagueRanked2.find(t=>t.ownerName===bName);
              if(teamA&&teamB){setCompareTeams({teamA,teamB});setCompareSelected([]);}
            }} style={s.btn("#7C3AED",{width:"100%",padding:"9px",fontSize:12})}>
              ⚔ Compare: {compareSelected[0]} vs {compareSelected[1]}
            </button>
          </div>
        )}
        <div style={{padding:"0 14px 8px"}}>
          {leagueRanked2.map((team,i)=>{
            const isMe=team.ownerName===myOwnerName;
            const rc2=rankC[i]||th.t3;
            const isWinner=i===0&&isCompleted(lMatch)&&team.points>0;
            const rankGradients2=["linear-gradient(135deg,#FFD700,#FFA500)","linear-gradient(135deg,#C0C0C0,#A0A0A0)","linear-gradient(135deg,#CD7F32,#A0522D)"];
            const isSelected=compareSelected.includes(team.ownerName);
            return(
              <div key={team.ownerName+i}
                onClick={()=>{if(lStarted||isMe)setDrillTeam(team);}}
                style={{
                  display:"flex",alignItems:"center",gap:10,
                  padding:"9px 11px",marginBottom:5,
                  background:isMe?th.accentBg:th.card,
                  borderRadius:10,
                  border:"1.5px solid "+(isSelected?"#A78BFA":isMe?th.accent+"50":isWinner?"rgba(255,215,0,0.25)":th.brd),
                  cursor:(lStarted||isMe)?"pointer":"default",
                  position:"relative",overflow:"hidden"
                }}>
                {/* Left rank bar for top-3 */}
                {i<3&&<div style={{position:"absolute",left:0,top:0,bottom:0,width:3,background:rankGradients2[i],opacity:0.9}}/>}
                {/* Rank badge */}
                <div style={{width:24,height:24,borderRadius:"50%",flexShrink:0,background:i<3?rankGradients2[i]:th.card2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:800,color:i<3?"#1a1a1a":th.t3,marginLeft:4}}>
                  {isWinner?"🏆":i+1}
                </div>
                {/* Avatar */}
                <div style={{width:28,height:28,borderRadius:"50%",flexShrink:0,background:rc2+"25",border:"1.5px solid "+rc2+"50",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:800,color:rc2}}>
                  {team.ownerName.charAt(0).toUpperCase()}
                </div>
                {/* Name + owner */}
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:12,fontWeight:700,color:th.t1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>
                    {team.teamName}
                    {isMe&&<span style={{background:th.accent,color:"#fff",borderRadius:3,padding:"0 4px",fontSize:7,fontWeight:800,marginLeft:5}}>YOU</span>}
                  </div>
                  <div style={{fontSize:9,color:th.t3,marginTop:1}}>
                    {team.ownerName} · <span style={{color:th.warn}}>C: {team.captain?.split(" ").pop()||"-"}</span>
                  </div>
                </div>
                {/* Points */}
                <div style={{textAlign:"right",flexShrink:0}}>
                  <div style={{fontSize:20,fontWeight:900,color:isWinner?"#FFD700":isMe?th.accent:th.success,lineHeight:1}}>{team.points}</div>
                  <div style={{fontSize:8,color:th.t3,marginTop:1}}>pts</div>
                </div>
                {/* XI button */}
                {(team.selected||[]).length>0&&lStarted&&(
                  <button onClick={e=>{e.stopPropagation();setDrillTeam(team);}}
                    style={{background:th.accent+"20",color:th.accent,border:"1px solid "+th.accent+"30",borderRadius:5,padding:"3px 7px",fontSize:9,cursor:"pointer",fontWeight:700,flexShrink:0}}>
                    XI
                  </button>
                )}
                {(team.selected||[]).length>0&&!lStarted&&(
                  <span style={{fontSize:8,color:th.t3,flexShrink:0}}>🔒</span>
                )}
                {/* Compare checkbox */}
                <button
                  onClick={e=>{e.stopPropagation();setCompareSelected(prev=>prev.includes(team.ownerName)?prev.filter(n=>n!==team.ownerName):prev.length<2?[...prev,team.ownerName]:prev);}}
                  style={{width:20,height:20,borderRadius:4,border:"1.5px solid "+(isSelected?th.accent:th.t3+"60"),background:isSelected?th.accent:"transparent",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",flexShrink:0,color:"#fff",fontSize:11,fontWeight:700,padding:0}}>
                  {isSelected?"✓":""}
                </button>
              </div>
            );
          })}
          {spotsLeft>0&&league.maxTeams<500&&Array.from({length:Math.min(2,spotsLeft)}).map((_,i)=>(
            <div key={"e"+i} style={{padding:"9px 11px",marginBottom:5,borderRadius:10,border:"1.5px dashed "+th.brd,opacity:0.35,display:"flex",alignItems:"center",gap:8}}>
              <div style={{width:24,height:24,borderRadius:"50%",background:th.card2,flexShrink:0}}/>
              <div style={{fontSize:10,color:th.t3,fontStyle:"italic"}}>Waiting for player...</div>
            </div>
          ))}
        </div>
        {/* Footer — always show fetch button + share */}
        <div style={{padding:"10px 14px 14px",background:th.card,borderTop:"1px solid "+th.sep}}>
          {sfMsg&&<div style={{marginBottom:8,padding:"7px 12px",background:sfMsg.startsWith("✓")?th.successBg:"rgba(248,113,113,0.07)",border:"1px solid "+(sfMsg.startsWith("✓")?th.success+"30":"rgba(248,113,113,0.2)"),borderRadius:8,fontSize:11,color:sfMsg.startsWith("✓")?th.success:"#F87171",fontWeight:600,textAlign:"center"}}>{sfMsg}</div>}
          <button
            onClick={fetchAndUpdateMyPoints}
            disabled={sfLoading}
            style={{...s.btn(sfLoading?"#374151":th.success,{width:"100%",padding:"12px",fontSize:13,marginBottom:8,opacity:sfLoading?0.7:1})}}>
            {sfLoading?"🔄 Fetching real-time scores...":"⚡ Fetch My Points Now"}
          </button>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:6}}>
            <button onClick={()=>copyText(getShareLink(league),"lf2")} style={{...s.btnOut(copied==="lf2"?th.success:th.accent,{padding:"8px",fontSize:11}),color:copied==="lf2"?th.success:th.accent}}>{copied==="lf2"?"✓ Copied!":"Share Invite Link"}</button>
            {myOwnerName&&<button onClick={()=>{
              try{const base=window.location.href.split("?")[0];const link=base+"?join="+league.code+"&owner="+encodeURIComponent(myOwnerName);copyText(link,"pwa");}catch{}
            }} style={{...s.btnOut(copied==="pwa"?"#10B981":th.t3,{padding:"8px",fontSize:11}),color:copied==="pwa"?"#10B981":th.t3}}>{copied==="pwa"?"✓ Copied!":"📱 My Home Screen Link"}</button>}
          </div>
          <div style={{fontSize:10,color:th.t3,textAlign:"center"}}>
            Fetches real-time scores · works during and after match
            {myOwnerName&&<span> · Use "My Home Screen Link" when adding to your phone's home screen</span>}
          </div>
        </div>
      </div>
    );
  }

    /* ─────────────── TAB 4: Season ─────────────── */

  /* ─────────────── DIAGNOSTIC PANEL ─────────────── */
  async function runDiagnostics(){
    setDiagRunning(true);
    const results=[];
    const add=(label,status,detail)=>{results.push({label,status,detail});setDiagResults([...results]);};

    // 1. Server reachable
    try{
      const r=await fetch("/api/league/PING_TEST_404");
      add("Server reachable",r.status===404?"✓":"✓",`HTTP ${r.status}`);
    }catch(e){add("Server reachable","✗","Cannot reach /api — "+e.message);}

    // 2. League save + load round-trip
    try{
      const testLg={code:"DIAG01",name:"Diag Test",matchId:99,createdBy:"diag",maxTeams:2,teams:[{ownerName:"TestUser",teamName:"Test XI",points:0,selected:[],captain:null,vc:null}]};
      const w=await fetch("/api/league/DIAG01",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(testLg)});
      const r=await fetch("/api/league/DIAG01");
      const d=await r.json();
      const lgOk=d?.code===testLg.code;
      add("League save → load",lgOk?"✓ PASS":"✗ FAIL",`Saved DIAG01, loaded: ${d?.code}`);
    }catch(e){add("League save → load","✗",e.message);}

    // 3. Scores save + load round-trip  
    try{
      const testScores={players:{"Test Player":{runs:72,wickets:0}},matchStatus:"Test"};
      await fetch("/api/scores/DIAG01",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(testScores)});
      const r=await fetch("/api/scores/DIAG01");
      const d=await r.json();
      const ok=d?.players?.["Test Player"]?.runs===72;
      add("Scores save → load",ok?"✓ PASS":"✗ FAIL",ok?"Player runs=72 preserved":"Got: "+JSON.stringify(d));
    }catch(e){add("Scores save → load","✗",e.message);}

    // 4. User prefs save + load
    try{
      await fetch("/api/prefs/diag_test",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({teamName:"DiagTeam"})});
      const r=await fetch("/api/prefs/diag_test");
      const d=await r.json();
      const ok=d?.teamName==="DiagTeam";
      add("Prefs save → load",ok?"✓ PASS":"✗ FAIL",ok?"teamName=DiagTeam":"Got: "+JSON.stringify(d));
    }catch(e){add("Prefs save → load","✗",e.message);}

    // 5. Archive save → load round-trip
    try{
      const testEntry={leagueCode:"DIAG_ARC",name:"Diag Archive",matchTitle:"RCB vs CSK",teams:[{ownerName:"DiagUser",points:123,teamName:"Diag XI",captain:"Kohli",vc:"Rohit",selected:[]}],archivedAt:Date.now()};
      await fetch("/api/archives/DiagUser",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(testEntry)});
      const r=await fetch("/api/archives/DiagUser");
      const d=await r.json();
      const found=Array.isArray(d)&&d.some(e=>e.leagueCode==="DIAG_ARC");
      add("Archive save → load",found?"✓ PASS":"✗ FAIL",found?"DIAG_ARC stored and retrieved":"Got: "+JSON.stringify(d).slice(0,80));
    }catch(e){add("Archive save → load","✗",e.message);}

    // 6. Active league loaded
    if(league){
      add("League in state","✓ LOADED",`${league.code} · ${league.teams?.length||0} teams`);
    }else{
      add("League in state","⚠ NONE","Join a league first");
    }

    // 6. pStats in memory
    const pCount=Object.keys(pStats).length;
    add("pStats in memory",pCount>0?"✓ LOADED":"⚠ EMPTY",
      pCount>0?`${pCount} players · top: ${Object.keys(pStats)[0]}`:"Tap ⚡ Fetch or wait for auto-refresh");

    // 7. pStats on server — show ACTUAL player names and their key stats
    if(league){
      try{
        const r=await fetch("/api/scores/"+league.code);
        const d=await r.json();
        const sc=d?.players?Object.keys(d.players).length:0;
        if(sc>0){
          // Show each player name + runs/wickets so we can see exactly what API returned
          const playerLines=Object.entries(d.players).map(([n,s])=>{
            const r2=s.runs??s.r??0, w=s.wickets??s.w??0, b=s.balls??s.b??0;
            const eco=s.economyRate??s.eco??null, ov=s.oversBowled??s.ov??0;
            if(r2>0||b>0)return`${n}: ${r2}r/${b}b`;
            if(w>0||ov>0)return`${n}: ${w}w (${ov}ov${eco?` eco${eco}`:""})`;
            return`${n}: XI(4pts)`;
          }).join(" | ");
          add("pStats on server","✓ SAVED",`${sc} players @ ${d.updatedAt?new Date(d.updatedAt).toLocaleTimeString():"?"} — ${playerLines}`);
        } else {
          add("pStats on server","⚠ EMPTY","Fetch scores first so server has data for all users");
        }
      }catch(e){add("pStats on server","✗",e.message);}
    }

    // 8. Anthropic API reachable — add delay so we don't hit rate limit running diagnostics
    await new Promise(r=>setTimeout(r,1500));
    try{
      const r=await fetch("/api/messages",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({model:"claude-haiku-4-5-20251001",max_tokens:10,messages:[{role:"user",content:"say OK"}]})});
      const d=await r.json();
      const isRL=d?.error?.message?.toLowerCase().includes("rate limit");
      const ok=!d?.error&&d?.content?.length>0;
      add("Anthropic API",
        isRL?"⚠ RATE LIMIT (run again in 1 min)":ok?"✓ REACHABLE":"✗ "+( d?.error?.type||"ERROR"),
        isRL?"Temporary — just ran a fetch. Wait 60s and retry diag.":(d?.error?.message||d?.content?.[0]?.text||"OK"));
    }catch(e){add("Anthropic API","✗","Fetch failed: "+e.message);}

    // 9. Web search tool — add delay, check schema only
    try{
      // Validate by checking a minimal request — tool_choice:none means it won't actually search
      const r=await fetch("/api/messages",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({model:"claude-haiku-4-5-20251001",max_tokens:20,
          messages:[{role:"user",content:"Reply: ready"}],
          tools:[{type:"web_search_20250305",name:"web_search"}],
          tool_choice:{type:"none"}})});
      const d=await r.json();
      const isRateLimit=d?.error?.message?.toLowerCase().includes("rate limit");
      const isOk=!d?.error&&d?.content;
      add("web_search tool",
        isRateLimit?"✗ RATE LIMIT":isOk?"✓ OK":"✗ "+( d?.error?.type||"error"),
        isRateLimit?"Wait 1 min then retry fetch":(d?.content?.[0]?.text||d?.error?.message||"Accepted"));
    }catch(e){add("web_search tool","✗",e.message);}

    // 10. Scoring engine sanity check
    try{
      const{base}=calcPts({runs:72,balls:44,fours:5,sixes:5,strikeRate:163.6,didBat:true});
      const cap=applyMul(base,true,false);
      const ok=base===138&&cap===276;
      add("Scoring engine",ok?"✓ CORRECT":"✗ WRONG",`Connolly base=${base} (exp 138) · cap=${cap} (exp 276)`);
    }catch(e){add("Scoring engine","✗",e.message);}

    setDiagRunning(false);
  }

  function renderDiagPanel(){
    const stC=(s)=>s.startsWith("✓")?"#2DD4BF":s.startsWith("✗")?"#F87171":"#FCD34D";
    return(
      <div style={{minHeight:"100vh",background:th.bg,paddingBottom:80}}>
        {s.hdr("Live Diagnostics","Testing real server + API",()=>setDiagMode(false))}
        <div style={{padding:"10px 14px"}}>
          <div style={{background:"rgba(248,113,113,0.06)",border:"1px solid rgba(248,113,113,0.15)",borderRadius:10,padding:"10px 12px",marginBottom:10,fontSize:11,color:"#fca5a5",lineHeight:1.6}}>
            ⚠ These are LIVE tests against your real Replit server and Anthropic API. Results tell you exactly what works in production.
          </div>
          <button onClick={runDiagnostics} disabled={diagRunning}
            style={{...s.btn(diagRunning?"#374151":th.accent,{width:"100%",padding:"13px",fontSize:13,marginBottom:10,opacity:diagRunning?0.7:1})}}>
            {diagRunning?"⏳ Running tests...":"▶ Run All Diagnostics"}
          </button>
          {diagResults.length>0&&(
            <div style={{display:"flex",flexDirection:"column",gap:6}}>
              {diagResults.map((r,i)=>(
                <div key={i} style={{background:th.card,border:"1px solid "+th.sep,borderRadius:8,padding:"9px 12px",borderLeft:"3px solid "+stC(r.status)}}>
                  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:2}}>
                    <span style={{fontSize:12,fontWeight:700,color:th.t1}}>{r.label}</span>
                    <span style={{fontSize:11,fontWeight:800,color:stC(r.status)}}>{r.status}</span>
                  </div>
                  <div style={{fontSize:10,color:th.t3,lineHeight:1.4}}>{r.detail}</div>
                </div>
              ))}
              {!diagRunning&&(
                <div style={{marginTop:6,padding:"8px 12px",background:"rgba(255,255,255,0.04)",borderRadius:8,fontSize:11,color:th.t3,textAlign:"center"}}>
                  {diagResults.filter(r=>r.status.startsWith("✓")).length}/{diagResults.length} checks passed
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  function renderSeasonTab(){
    const ss=seasonStats;
    const players=ss.players||{};
    const knownMatches=ss.knownMatches||{};
    const matchIds=Object.keys(knownMatches).map(Number).sort((a,b)=>a-b);
    const totalMatches=matchIds.length;

    // Sort players by total points for the leaderboard
    const ranked=Object.entries(players)
      .sort((a,b)=>b[1].total-a[1].total);

    // Quick stat winners
    const mostWins=ranked.reduce((best,[n,p])=>p.wins>=(best?best[1].wins:0)?[n,p]:best,null);
    const mostTop3=ranked.reduce((best,[n,p])=>p.top3>=(best?best[1].top3:0)?[n,p]:best,null);
    const mostZeros=ranked.reduce((best,[n,p])=>p.zeros>=(best?best[1].zeros:0)?[n,p]:best,null);
    const mostMisses=ranked.reduce((best,[n,p])=>p.misses>=(best?best[1].misses:0)?[n,p]:best,null);
    const rankC=["#FCD34D","#9CA3AF","#CD7F32"];

    /* Player history drill-down */
    if(viewingPlayer){
      const p=players[viewingPlayer];
      if(!p)return null;
      const history=matchIds.map(mid=>{
        const m=p.matches?.[mid];
        const km=knownMatches[mid];
        if(!m||m.joined===false)return{mid,title:km?.title||"Match "+mid,pts:0,rank:null,joined:false};
        return{mid,title:km?.title||m.title||"Match "+mid,pts:m.pts||0,rank:m.rank,joined:true,done:m.done,captain:m.captain,vc:m.vc};
      });
      return(
        <div style={{minHeight:"100vh",background:th.bg,paddingBottom:72}}>
          {s.hdr(viewingPlayer,"Season history",()=>setViewingPlayer(null),
            <button onClick={()=>{if(window.confirm("Remove "+viewingPlayer+" from season stats? They can rejoin by playing again.")){deleteSeasonPlayer(viewingPlayer);}}} style={{background:"transparent",border:"1px solid rgba(248,113,113,0.25)",borderRadius:7,padding:"4px 9px",color:"rgba(248,113,113,0.6)",fontSize:11,cursor:"pointer",flexShrink:0}}>Remove</button>
          )}
          {/* Player summary */}
          <div style={{padding:"10px 14px"}}>
            <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:6,marginBottom:14}}>
              {[["Total",p.total||0,th.success],["Wins",p.wins||0,"#FCD34D"],["Top 3",p.top3||0,th.accent],["Misses",p.misses||0,"#F87171"]].map(([l,v,cl])=>(
                <div key={l} style={{...s.card({padding:"9px 6px",textAlign:"center"})}}>
                  <div style={{fontSize:18,fontWeight:800,color:cl,lineHeight:1}}>{v}</div>
                  <div style={{fontSize:9,color:th.t3,marginTop:2}}>{l}</div>
                </div>
              ))}
            </div>
            {/* Match-by-match history */}
            {history.map(h=>{
              const rankColor=h.rank===1?"#FCD34D":h.rank===2?"#9CA3AF":h.rank===3?"#CD7F32":th.t2;
              return(
                <div key={h.mid} style={{...s.card({padding:"10px 12px",marginBottom:6,opacity:h.joined?1:0.45})}}>
                  <div style={{display:"flex",alignItems:"center",gap:10}}>
                    <div style={{width:32,height:32,borderRadius:"50%",border:"2px solid "+(h.joined?rankColor:th.brd),display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                      {h.joined&&h.rank?<span style={{fontSize:11,fontWeight:800,color:rankColor}}>#{h.rank}</span>:<span style={{fontSize:11,color:th.t3}}>-</span>}
                    </div>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{fontSize:12,fontWeight:600,color:th.t1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{h.title}</div>
                      {h.joined&&h.captain&&<div style={{fontSize:10,color:th.t2,marginTop:1}}>C: {h.captain?.split(" ").pop()} · VC: {h.vc?.split(" ").pop()}</div>}
                      {!h.joined&&<div style={{fontSize:10,color:"#F87171",marginTop:1}}>Did not join</div>}
                    </div>
                    <div style={{textAlign:"right",flexShrink:0}}>
                      <div style={{fontSize:18,fontWeight:800,color:h.joined?th.success:th.t3,lineHeight:1}}>{h.joined?h.pts:"-"}</div>
                      <div style={{fontSize:9,color:th.t3}}>pts</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    /* Main season view */
    return(
      <div style={{minHeight:"100vh",background:th.bg,paddingBottom:72}}>
        {s.hdr("IPL 2026 Season","Cumulative standings · all matches",null,s.nightBtn())}

        {/* Signed-in account bar */}
        <div style={{margin:"8px 14px 4px",padding:"9px 13px",background:th.card2,borderRadius:10,border:"1px solid "+th.brd,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <div>
            <div style={{fontSize:9,color:th.t3,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.5px"}}>Signed in as</div>
            <div style={{fontSize:13,fontWeight:800,color:th.t1,letterSpacing:"0.5px"}}>{loggedInUser}</div>
          </div>
          <button onClick={async()=>{
            try{await api("/api/auth/logout",{method:"POST"});}catch{}
            setLoggedInUser("");
            setMyOwnerName("");
            setLeague(null);
            setLoginForm({username:"",password:"",mode:"login",err:"",loading:false});
          }} style={{background:"rgba(248,113,113,0.12)",border:"1px solid rgba(248,113,113,0.25)",borderRadius:8,padding:"5px 12px",color:"#F87171",fontSize:11,fontWeight:700,cursor:"pointer"}}>Sign Out</button>
        </div>

        {ranked.length===0&&(
          <div style={{padding:"48px 24px",textAlign:"center"}}>
            <div style={{fontSize:40,marginBottom:12}}>📈</div>
            <div style={{fontSize:15,fontWeight:700,color:th.t1,marginBottom:6}}>No season data yet</div>
            <div style={{fontSize:12,color:th.t2}}>Join a league in the League tab. After each match, your points will be tracked here automatically.</div>
          </div>
        )}

        {ranked.length>0&&<>
          {/* Season overview chips */}
          <div style={{padding:"10px 14px 4px",display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:8}}>
            {[
              {label:"Most Wins",name:mostWins?.[0],val:mostWins?.[1].wins+"W","cl":"#FCD34D"},
              {label:"Most Top-3",name:mostTop3?.[0],val:mostTop3?.[1].top3+" podiums",cl:th.accent},
              {label:"Most Zeros",name:mostZeros?.[1].zeros>0?mostZeros?.[0]:"-",val:mostZeros?.[1].zeros>0?mostZeros?.[1].zeros+" zeros":"-",cl:"#F87171"},
              {label:"Most Misses",name:mostMisses?.[1].misses>0?mostMisses?.[0]:"-",val:mostMisses?.[1].misses>0?mostMisses?.[1].misses+" skipped":"-",cl:th.t3},
            ].map(({label,name,val,cl})=>(
              <div key={label} style={{...s.card({padding:"10px 12px"})}}>
                <div style={{fontSize:9,color:th.t3,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.5px",marginBottom:3}}>{label}</div>
                <div style={{fontSize:13,fontWeight:700,color:cl,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{name||"-"}</div>
                <div style={{fontSize:10,color:th.t2,marginTop:1}}>{val||"-"}</div>
              </div>
            ))}
          </div>

          {/* Matches tracked */}
          <div style={{padding:"8px 14px 4px"}}>
            <span style={{fontSize:11,color:th.t3,fontWeight:600}}>SEASON LEADERBOARD · {totalMatches} match{totalMatches!==1?"es":""} tracked</span>
          </div>

          {/* Full leaderboard */}
          {ranked.map(([name,p],i)=>{
            const isMe=name===myOwnerName;
            const rc=rankC[i]||th.t3;
            return(
              <div key={name} style={{...s.card({margin:"0 14px 6px",padding:"11px 13px",border:isMe?"1px solid "+th.accent+"40":th.brd})}}>
                <div style={{display:"flex",alignItems:"center",gap:10}}>
                  <div onClick={()=>setViewingPlayer(name)} style={{width:28,height:28,borderRadius:"50%",border:"2px solid "+rc,display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:800,color:rc,flexShrink:0,cursor:"pointer"}}>{i+1}</div>
                  <div onClick={()=>setViewingPlayer(name)} style={{flex:1,minWidth:0,cursor:"pointer"}}>
                    <div style={{display:"flex",alignItems:"center",gap:6}}>
                      <span style={{fontSize:13,fontWeight:700,color:th.t1}}>{name}</span>
                      {isMe&&<span style={{background:th.accent,color:"#fff",borderRadius:3,padding:"1px 5px",fontSize:8,fontWeight:700}}>YOU</span>}
                    </div>
                    <div style={{display:"flex",gap:8,marginTop:3,flexWrap:"wrap"}}>
                      <span style={{fontSize:10,color:"#FCD34D",fontWeight:600}}>{p.wins||0}W</span>
                      <span style={{fontSize:10,color:th.accent}}>{p.top3||0} top-3</span>
                      <span style={{fontSize:10,color:th.t3}}>{p.played||0} played</span>
                      {(p.zeros||0)>0&&<span style={{fontSize:10,color:"#F87171"}}>{p.zeros} zero{p.zeros!==1?"s":""}</span>}
                      {(p.misses||0)>0&&<span style={{fontSize:10,color:th.t3}}>{p.misses} miss{p.misses!==1?"es":""}</span>}
                    </div>
                  </div>
                  <div onClick={()=>setViewingPlayer(name)} style={{textAlign:"right",flexShrink:0,cursor:"pointer"}}>
                    <div style={{fontSize:22,fontWeight:900,color:isMe?th.accent:th.success,lineHeight:1}}>{p.total||0}</div>
                    <div style={{fontSize:9,color:th.t3}}>total pts</div>
                  </div>
                  <div style={{display:"flex",flexDirection:"column",gap:4,flexShrink:0}}>
                    <button onClick={e=>{e.stopPropagation();setViewingPlayer(name);}} style={{background:"transparent",border:"none",padding:"4px 5px",cursor:"pointer",color:th.t3,fontSize:13}}>›</button>
                    <button onClick={e=>{e.stopPropagation();if(window.confirm("Remove "+name+" from season stats? They can rejoin by joining a league again.")){deleteSeasonPlayer(name);}}} style={{background:"transparent",border:"none",padding:"4px 5px",cursor:"pointer",color:"rgba(248,113,113,0.4)",fontSize:13,lineHeight:1}}>🗑</button>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Match history strip */}
          {matchIds.length>0&&<>
            <div style={{padding:"12px 14px 4px"}}>
              <span style={{fontSize:11,color:th.t3,fontWeight:600}}>MATCH HISTORY</span>
            </div>
            {matchIds.map(mid=>{
              const km=knownMatches[mid];
              const matchRanked=Object.entries(players)
                .filter(([,p])=>p.matches?.[mid]?.joined!==false&&p.matches?.[mid])
                .sort((a,b)=>(b[1].matches[mid]?.pts||0)-(a[1].matches[mid]?.pts||0));
              const winner=matchRanked[0];
              return(
                <div key={mid} style={{...s.card({margin:"0 14px 6px",padding:"10px 13px"})}}>
                  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{fontSize:11,fontWeight:600,color:th.t1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{km?.title||"Match "+mid}</div>
                      <div style={{fontSize:10,color:th.t2,marginTop:2}}>
                        {matchRanked.length} players
                        {winner&&<span style={{color:"#FCD34D",marginLeft:6}}>Winner: {winner[0]} ({winner[1].matches[mid]?.pts||0}pts)</span>}
                      </div>
                    </div>
                    {km?.done&&<span style={{background:th.pill,color:th.t3,borderRadius:3,padding:"1px 6px",fontSize:9,marginLeft:8}}>DONE</span>}
                  </div>
                </div>
              );
            })}
          </>}
        </>}
      </div>
    );
  }

  /* ── AUTH CHECKING / LOGIN SCREEN ── */
  if(authChecking){
    return(
      <div style={{...FONT,minHeight:"100vh",background:th.bg,display:"flex",alignItems:"center",justifyContent:"center"}}>
        <style>{GFONT}</style>
        <div style={{textAlign:"center",color:th.t2}}>
          <div style={{fontSize:28,marginBottom:8}}>🏏</div>
          <div style={{fontSize:13,color:th.t3}}>Loading...</div>
        </div>
      </div>
    );
  }

  if(!loggedInUser){
    const isReg=loginForm.mode==="register";
    async function doAuth(){
      const u=loginForm.username.trim().toUpperCase();
      const p=loginForm.password.trim();
      if(!u||!p){setLoginForm(f=>({...f,err:"Please fill in both fields"}));return;}
      if(isReg&&u.length<2){setLoginForm(f=>({...f,err:"Name must be at least 2 characters"}));return;}
      setLoginForm(f=>({...f,loading:true,err:""}));
      const url=isReg?"/api/auth/register":"/api/auth/login";
      try{
        const r=await api(url,{method:"POST",body:JSON.stringify({username:u,password:p})});
        const d=await r.json();
        if(!r.ok){setLoginForm(f=>({...f,loading:false,err:d.error||"Failed"}));return;}
        setLoggedInUser(d.username);
        setMyOwnerName(d.username);
        setAuthChecking(false);
        // Trigger full boot after login
        hasBooted.current=false;
        const prefs=await ST.loadAllPrefs();
        const lgCode=prefs?.activeLeagueCode||null;
        if(lgCode){const lg=await LG.load(lgCode);if(lg){setLeague(lg);}}
        const ids=await ST.listMatchIds();
        if(ids.length)setSavedIds(ids);
        // Migrate any old localStorage data
        ST.migrateLocal().catch(()=>{});
        hasBooted.current=true;
      }catch(e){setLoginForm(f=>({...f,loading:false,err:"Network error — try again"}));}
    }
    return(
      <div style={{...FONT,minHeight:"100vh",background:th.bg,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"0 24px"}}>
        <style>{GFONT}</style>
        <div style={{width:"100%",maxWidth:380}}>
          <div style={{textAlign:"center",marginBottom:28}}>
            <div style={{fontSize:40}}>🏏</div>
            <div style={{fontSize:22,fontWeight:900,color:th.t1,marginTop:8}}>IPL Fantasy 2026</div>
            <div style={{fontSize:12,color:th.t3,marginTop:4}}>Private league for the squad</div>
          </div>
          <div style={{background:th.card,borderRadius:16,padding:"24px 20px",border:"1px solid "+th.brd}}>
            <div style={{display:"flex",background:th.card2,borderRadius:10,padding:2,marginBottom:20}}>
              {["login","register"].map(m=>(
                <button key={m} onClick={()=>setLoginForm(f=>({...f,mode:m,err:""}))}
                  style={{flex:1,padding:"8px",border:"none",borderRadius:8,fontSize:12,fontWeight:700,cursor:"pointer",
                    background:loginForm.mode===m?th.accent:"transparent",color:loginForm.mode===m?"#fff":th.t2,transition:"all 0.15s"}}>
                  {m==="login"?"Sign In":"Register"}
                </button>
              ))}
            </div>
            {loginForm.err&&<div style={{background:"rgba(248,113,113,0.1)",border:"1px solid rgba(248,113,113,0.3)",borderRadius:8,padding:"8px 12px",color:"#F87171",fontSize:12,marginBottom:14}}>{loginForm.err}</div>}
            <div style={{marginBottom:12}}>
              <div style={{fontSize:10,fontWeight:700,color:th.t3,textTransform:"uppercase",letterSpacing:"0.5px",marginBottom:5}}>Your Name</div>
              <input value={loginForm.username} onChange={e=>setLoginForm(f=>({...f,username:e.target.value.toUpperCase()}))}
                onKeyDown={e=>e.key==="Enter"&&doAuth()}
                placeholder="e.g. VIMAL"
                style={{width:"100%",background:th.card2,border:"1px solid "+th.brd,borderRadius:10,padding:"11px 13px",color:th.t1,fontSize:14,fontWeight:700,boxSizing:"border-box",outline:"none",letterSpacing:"1px"}}/>
            </div>
            <div style={{marginBottom:20}}>
              <div style={{fontSize:10,fontWeight:700,color:th.t3,textTransform:"uppercase",letterSpacing:"0.5px",marginBottom:5}}>Password</div>
              <input type="password" value={loginForm.password} onChange={e=>setLoginForm(f=>({...f,password:e.target.value}))}
                onKeyDown={e=>e.key==="Enter"&&doAuth()}
                placeholder="Enter password"
                style={{width:"100%",background:th.card2,border:"1px solid "+th.brd,borderRadius:10,padding:"11px 13px",color:th.t1,fontSize:13,boxSizing:"border-box",outline:"none"}}/>
            </div>
            <button onClick={doAuth} disabled={loginForm.loading}
              style={{width:"100%",background:th.accent,color:"#fff",border:"none",borderRadius:12,padding:"13px",fontSize:14,fontWeight:800,cursor:loginForm.loading?"not-allowed":"pointer",opacity:loginForm.loading?0.7:1}}>
              {loginForm.loading?"Please wait...":(isReg?"Create Account →":"Sign In →")}
            </button>
            {isReg&&<div style={{fontSize:10,color:th.t3,marginTop:12,textAlign:"center",lineHeight:1.5}}>
              This creates your account for the squad's fantasy league. Use a name your friends will recognise.
            </div>}
          </div>
        </div>
      </div>
    );
  }

  /* ── FINAL RENDER ── */
  return(
    <div style={{...FONT,minHeight:"100vh",background:th.bg,color:th.t1}}>
      <style>{GFONT}</style>
      <Toast msg={err} onClose={()=>setErr("")}/>
      {tab===0&&renderTeamTab()}
      {tab===1&&renderLeagueTab()}
      {tab===2&&renderMatchTab()}
      {tab===3&&renderStandingsTab()}
      {tab===4&&(diagMode?renderDiagPanel():renderSeasonTab())}
      {TAB_BAR}
    </div>
  );
}
