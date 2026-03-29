import { useState, useEffect, useRef, useMemo } from "react";

/* ══════ THEME ══════ */
const TH = {
  dark:{
    bg:"#111827",card:"#1f2937",hdr:"#111827",modal:"#1f2937",
    t1:"#f9fafb",t2:"#9ca3af",t3:"#4b5563",
    brd:"rgba(255,255,255,0.07)",
    selBg:"rgba(16,185,129,0.1)",selBrd:"#10b981",
    inp:"#374151",inpBrd:"rgba(255,255,255,0.1)",
    sep:"rgba(255,255,255,0.06)",
    pill:"rgba(255,255,255,0.08)",pillT:"#d1d5db",
    hdrAccent:"#e8001a",
  },
  light:{
    bg:"#f3f4f6",card:"#ffffff",hdr:"#e8001a",modal:"#fff",
    t1:"#111827",t2:"#6b7280",t3:"#9ca3af",
    brd:"rgba(0,0,0,0.07)",
    selBg:"rgba(16,185,129,0.07)",selBrd:"#00a34a",
    inp:"#f9fafb",inpBrd:"rgba(0,0,0,0.12)",
    sep:"rgba(0,0,0,0.05)",
    pill:"rgba(0,0,0,0.06)",pillT:"#374151",
    hdrAccent:"#e8001a",
  },
};

/* ══════ SQUADS ══════ */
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

/* ══════ SCHEDULE ══════ */
const SC=[
  {m:1,d:"Mar 28",t1:"RCB",t2:"SRH",v:"Chinnaswamy, Bengaluru",hh:19,mm:30},
  {m:2,d:"Mar 29",t1:"MI",t2:"KKR",v:"Wankhede, Mumbai",hh:19,mm:30},
  {m:3,d:"Mar 30",t1:"RR",t2:"CSK",v:"Barsapara, Guwahati",hh:19,mm:30},
  {m:4,d:"Mar 31",t1:"PBKS",t2:"GT",v:"MYS, Chandigarh",hh:19,mm:30},
  {m:5,d:"Apr 01",t1:"LSG",t2:"DC",v:"Ekana, Lucknow",hh:19,mm:30},
  {m:6,d:"Apr 02",t1:"KKR",t2:"SRH",v:"Eden Gardens, Kolkata",hh:19,mm:30},
  {m:7,d:"Apr 03",t1:"CSK",t2:"PBKS",v:"Chepauk, Chennai",hh:19,mm:30},
  {m:8,d:"Apr 04",t1:"DC",t2:"MI",v:"Arun Jaitley, Delhi",hh:15,mm:30},
  {m:9,d:"Apr 04",t1:"GT",t2:"RR",v:"NM Stadium, Ahmedabad",hh:19,mm:30},
  {m:10,d:"Apr 05",t1:"SRH",t2:"LSG",v:"RGI Stadium, Hyderabad",hh:15,mm:30},
  {m:11,d:"Apr 05",t1:"RCB",t2:"CSK",v:"Chinnaswamy, Bengaluru",hh:19,mm:30},
  {m:12,d:"Apr 06",t1:"KKR",t2:"PBKS",v:"Eden Gardens, Kolkata",hh:19,mm:30},
  {m:13,d:"Apr 07",t1:"RR",t2:"MI",v:"Barsapara, Guwahati",hh:19,mm:30},
  {m:14,d:"Apr 08",t1:"DC",t2:"GT",v:"Arun Jaitley, Delhi",hh:19,mm:30},
  {m:15,d:"Apr 09",t1:"KKR",t2:"LSG",v:"Eden Gardens, Kolkata",hh:19,mm:30},
  {m:16,d:"Apr 10",t1:"RR",t2:"RCB",v:"Barsapara, Guwahati",hh:19,mm:30},
  {m:17,d:"Apr 11",t1:"PBKS",t2:"SRH",v:"MYS, Chandigarh",hh:15,mm:30},
  {m:18,d:"Apr 11",t1:"CSK",t2:"DC",v:"Chepauk, Chennai",hh:19,mm:30},
  {m:19,d:"Apr 12",t1:"LSG",t2:"GT",v:"Ekana, Lucknow",hh:15,mm:30},
  {m:20,d:"Apr 12",t1:"MI",t2:"RCB",v:"Wankhede, Mumbai",hh:19,mm:30},
  {m:21,d:"Apr 13",t1:"SRH",t2:"RR",v:"RGI Stadium, Hyderabad",hh:19,mm:30},
  {m:22,d:"Apr 14",t1:"CSK",t2:"KKR",v:"Chepauk, Chennai",hh:19,mm:30},
  {m:23,d:"Apr 15",t1:"RCB",t2:"LSG",v:"Chinnaswamy, Bengaluru",hh:19,mm:30},
  {m:24,d:"Apr 16",t1:"MI",t2:"PBKS",v:"Wankhede, Mumbai",hh:19,mm:30},
  {m:25,d:"Apr 17",t1:"GT",t2:"KKR",v:"NM Stadium, Ahmedabad",hh:19,mm:30},
  {m:26,d:"Apr 18",t1:"RCB",t2:"DC",v:"Chinnaswamy, Bengaluru",hh:15,mm:30},
  {m:27,d:"Apr 18",t1:"SRH",t2:"CSK",v:"RGI Stadium, Hyderabad",hh:19,mm:30},
  {m:28,d:"Apr 19",t1:"KKR",t2:"RR",v:"Eden Gardens, Kolkata",hh:15,mm:30},
  {m:29,d:"Apr 20",t1:"GT",t2:"MI",v:"NM Stadium, Ahmedabad",hh:19,mm:30},
  {m:30,d:"Apr 21",t1:"SRH",t2:"DC",v:"RGI Stadium, Hyderabad",hh:19,mm:30},
  {m:31,d:"Apr 22",t1:"LSG",t2:"RR",v:"Ekana, Lucknow",hh:19,mm:30},
  {m:32,d:"Apr 23",t1:"MI",t2:"CSK",v:"Wankhede, Mumbai",hh:19,mm:30},
  {m:33,d:"Apr 24",t1:"RCB",t2:"GT",v:"Chinnaswamy, Bengaluru",hh:19,mm:30},
  {m:34,d:"Apr 25",t1:"SRH",t2:"RR",v:"Sawai Mansingh, Jaipur",hh:19,mm:30},
  {m:35,d:"Apr 26",t1:"GT",t2:"CSK",v:"NM Stadium, Ahmedabad",hh:15,mm:30},
  {m:36,d:"Apr 26",t1:"LSG",t2:"KKR",v:"Ekana, Lucknow",hh:19,mm:30},
  {m:37,d:"Apr 27",t1:"DC",t2:"RCB",v:"Arun Jaitley, Delhi",hh:19,mm:30},
  {m:38,d:"Apr 29",t1:"PBKS",t2:"RR",v:"MYS, Chandigarh",hh:15,mm:30},
  {m:39,d:"Apr 29",t1:"MI",t2:"SRH",v:"Wankhede, Mumbai",hh:19,mm:30},
  {m:40,d:"Apr 30",t1:"GT",t2:"RCB",v:"NM Stadium, Ahmedabad",hh:19,mm:30},
  {m:41,d:"May 01",t1:"RR",t2:"DC",v:"Sawai Mansingh, Jaipur",hh:19,mm:30},
  {m:42,d:"May 02",t1:"CSK",t2:"MI",v:"Chepauk, Chennai",hh:19,mm:30},
  {m:43,d:"May 03",t1:"SRH",t2:"KKR",v:"RGI Stadium, Hyderabad",hh:15,mm:30},
  {m:44,d:"May 04",t1:"MI",t2:"LSG",v:"Wankhede, Mumbai",hh:15,mm:30},
  {m:45,d:"May 04",t1:"RR",t2:"GT",v:"Sawai Mansingh, Jaipur",hh:19,mm:30},
  {m:46,d:"May 05",t1:"DC",t2:"CSK",v:"Arun Jaitley, Delhi",hh:19,mm:30},
  {m:47,d:"May 06",t1:"SRH",t2:"PBKS",v:"RGI Stadium, Hyderabad",hh:19,mm:30},
  {m:48,d:"May 07",t1:"LSG",t2:"RCB",v:"Ekana, Lucknow",hh:19,mm:30},
  {m:49,d:"May 08",t1:"DC",t2:"KKR",v:"Arun Jaitley, Delhi",hh:19,mm:30},
  {m:50,d:"May 09",t1:"RR",t2:"LSG",v:"Sawai Mansingh, Jaipur",hh:19,mm:30},
  {m:51,d:"May 10",t1:"CSK",t2:"LSG",v:"Chepauk, Chennai",hh:15,mm:30},
  {m:52,d:"May 10",t1:"RCB",t2:"MI",v:"Raipur Cricket Stadium",hh:19,mm:30},
  {m:53,d:"May 12",t1:"GT",t2:"SRH",v:"NM Stadium, Ahmedabad",hh:19,mm:30},
  {m:54,d:"May 13",t1:"RCB",t2:"KKR",v:"Raipur Cricket Stadium",hh:19,mm:30},
  {m:55,d:"May 14",t1:"PBKS",t2:"MI",v:"HPCA, Dharamsala",hh:19,mm:30},
  {m:56,d:"May 15",t1:"LSG",t2:"CSK",v:"Ekana, Lucknow",hh:19,mm:30},
  {m:57,d:"May 16",t1:"KKR",t2:"GT",v:"Eden Gardens, Kolkata",hh:19,mm:30},
  {m:58,d:"May 17",t1:"PBKS",t2:"RCB",v:"HPCA, Dharamsala",hh:15,mm:30},
  {m:59,d:"May 17",t1:"DC",t2:"RR",v:"Arun Jaitley, Delhi",hh:19,mm:30},
  {m:60,d:"May 18",t1:"CSK",t2:"SRH",v:"Chepauk, Chennai",hh:19,mm:30},
  {m:61,d:"May 20",t1:"KKR",t2:"MI",v:"Eden Gardens, Kolkata",hh:19,mm:30},
  {m:62,d:"May 21",t1:"CSK",t2:"GT",v:"Chepauk, Chennai",hh:19,mm:30},
  {m:63,d:"May 22",t1:"SRH",t2:"RCB",v:"RGI Stadium, Hyderabad",hh:19,mm:30},
  {m:64,d:"May 23",t1:"LSG",t2:"GT",v:"Ekana, Lucknow",hh:19,mm:30},
  {m:65,d:"May 24",t1:"KKR",t2:"DC",v:"Eden Gardens, Kolkata",hh:15,mm:30},
  {m:66,d:"May 24",t1:"MI",t2:"RR",v:"Wankhede, Mumbai",hh:19,mm:30},
];

/* ══════ CONSTANTS ══════ */
const BUDGET = 100.0;
const ROLE_LIM = {WK:[1,4],BAT:[3,8],AR:[1,4],BWL:[3,6]};
const ROLE_ICO = {WK:"🧤",BAT:"🏏",AR:"⚡",BWL:"🎳"};
const TC={RCB:"#c8102e",SRH:"#ff6b00",MI:"#0057a8",KKR:"#6b3fa0",CSK:"#f9cd05",RR:"#e84393",GT:"#1d7a8c",PBKS:"#ed1f27",DC:"#00a0e3",LSG:"#00b4d8"};
const RC={WK:"#f59e0b",BAT:"#3b82f6",AR:"#8b5cf6",BWL:"#ef4444"};
const MON={Jan:0,Feb:1,Mar:2,Apr:3,May:4,Jun:5,Jul:6,Aug:7,Sep:8,Oct:9,Nov:10,Dec:11};

function startUTC(s){const[mon,day]=s.d.split(" ");return new Date(Date.UTC(2026,MON[mon],+day,s.hh-5,s.mm-30));}
function lockUTC(s){const d=new Date(startUTC(s));d.setMinutes(d.getMinutes()-5);return d;}
function isLocked(s){return s?Date.now()>=lockUTC(s).getTime():false;}
function secsLeft(s){if(!s)return null;const ms=lockUTC(s).getTime()-Date.now();return ms>0?Math.floor(ms/1000):0;}
function fmtCD(s){if(!s||s<=0)return"LOCKED";if(s>3600)return Math.floor(s/3600)+"h "+String(Math.floor((s%3600)/60)).padStart(2,"0")+"m";return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");}
function dispT(s){return s.hh===15?"3:30 PM":"7:30 PM";}
function isMatchStarted(s){return s?Date.now()>=startUTC(s).getTime():false;}
function secsToStart(s){if(!s)return 0;const ms=startUTC(s).getTime()-Date.now();return ms>0?Math.floor(ms/1000):0;}
function fmtStart(s){
  const sec=secsToStart(s);
  if(sec<=0)return"Starting soon";
  if(sec>86400){const d=Math.floor(sec/86400);const h=Math.floor((sec%86400)/3600);return d+"d "+h+"h";}
  if(sec>3600)return Math.floor(sec/3600)+"h "+String(Math.floor((sec%3600)/60)).padStart(2,"0")+"m";
  return String(Math.floor(sec/60)).padStart(2,"0")+":"+String(sec%60).padStart(2,"0");
}

/* ══════ DREAM11 SCORING ══════ */
function calcPts(stats){
  if(!stats)return{base:4,log:[{l:"Playing XI",p:4}]};
  let pts=4;const log=[{l:"Playing XI",p:4}];
  const{didBat=false,runs=0,balls=0,fours=0,sixes=0,isOut=false,didBowl=false,wickets=0,overs=0,runsConceded=0,maidens=0,lbwBowled=0,catches=0,stumpings=0,roDirect=0,roIndirect=0}=stats;
  if(didBat||balls>0){
    if(runs){pts+=runs;log.push({l:`${runs} runs`,p:runs});}
    if(fours){pts+=fours;log.push({l:`${fours}×4`,p:fours});}
    if(sixes){pts+=sixes*2;log.push({l:`${sixes}×6`,p:sixes*2});}
    const ms=runs>=100?[16,"Century"]:runs>=75?[12,"75+"]:runs>=50?[8,"50+"]:runs>=25?[4,"25+"]:null;
    if(ms){pts+=ms[0];log.push({l:ms[1],p:ms[0]});}
    if(runs===0&&isOut){pts-=2;log.push({l:"Duck",p:-2});}
    if(balls>=10){const sr=runs/balls*100;const sp=sr>170?6:sr>150?4:sr>130?2:sr<50?-6:sr<60?-4:sr<=70?-2:0;if(sp){pts+=sp;log.push({l:`SR ${sr.toFixed(0)}`,p:sp});}}
  }
  if(didBowl||overs>0||wickets>0){
    if(wickets){pts+=wickets*25;log.push({l:`${wickets}w`,p:wickets*25});}
    if(lbwBowled){pts+=lbwBowled*8;log.push({l:"LBW/Bowled",p:lbwBowled*8});}
    const h=wickets>=5?[16,"5w haul"]:wickets>=4?[8,"4w haul"]:wickets>=3?[4,"3w haul"]:null;
    if(h){pts+=h[0];log.push({l:h[1],p:h[0]});}
    if(maidens){pts+=maidens*4;log.push({l:`${maidens} maiden`,p:maidens*4});}
    if(overs>=2){const eco=runsConceded/overs;const ep=eco<5?6:eco<6?4:eco<=7?2:eco>=12?-6:eco>=11?-4:eco>=10?-2:0;if(ep){pts+=ep;log.push({l:`Eco ${eco.toFixed(1)}`,p:ep});}}
  }
  if(catches){pts+=catches*8;log.push({l:`${catches}c`,p:catches*8});if(catches>=3){pts+=4;log.push({l:"3+c",p:4});}}
  if(stumpings){pts+=stumpings*12;log.push({l:`${stumpings}st`,p:stumpings*12});}
  if(roDirect){pts+=roDirect*12;log.push({l:"Direct RO",p:roDirect*12});}
  if(roIndirect){pts+=roIndirect*6;log.push({l:"Indirect RO",p:roIndirect*6});}
  return{base:pts,log};
}
function applyMul(base,isCap,isVC){return isCap?Math.round(base*2):isVC?Math.round(base*1.5):base;}

/* ══════ API (live only) ══════ */
async function fetchLive(match,names){
  const msgs=[{role:"user",content:`IPL 2026 Match ${match.m}: ${match.t1} vs ${match.t2}, ${match.d}. Get live scorecard. My players: ${names.join(", ")}`}];
  let ti=0,to=0;
  const SYS=`Search Cricbuzz/ESPNcricinfo for the LIVE scorecard. Extract stats for each listed player. Return ONLY raw JSON (no markdown):
{"matchStatus":"Live|Innings Break|Complete|Not Started","score":"e.g. MI: 156/6 (19.2) | KKR: 134/8 (20)","players":{"PlayerName":{"didBat":false,"runs":0,"balls":0,"fours":0,"sixes":0,"isOut":false,"didBowl":false,"wickets":0,"overs":0,"runsConceded":0,"maidens":0,"lbwBowled":0,"catches":0,"stumpings":0,"roDirect":0,"roIndirect":0}}}`;
  for(let t=0;t<6;t++){
    const res=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:"claude-sonnet-4-6",max_tokens:1024,system:SYS,messages:msgs,tools:[{type:"web_search_20250305",name:"web_search"}]})});
    if(!res.ok){const e=await res.json().catch(()=>({}));throw new Error(e.error?.message||`API ${res.status}`);}
    const d=await res.json();ti+=d.usage?.input_tokens||0;to+=d.usage?.output_tokens||0;
    const txt=(d.content||[]).filter(b=>b.type==="text").map(b=>b.text).join("\n");
    if(d.stop_reason!=="tool_use")return{text:txt,ti,to};
    msgs.push({role:"assistant",content:d.content});
    const tr=(d.content||[]).filter(b=>b.type==="tool_use").map(b=>({type:"tool_result",tool_use_id:b.id,content:"OK"}));
    if(tr.length)msgs.push({role:"user",content:tr});
  }
  throw new Error("Search timed out.");
}
function parseJSON(raw){
  if(!raw)return null;
  const c=raw.replace(/```json\s*/g,"").replace(/```\s*/g,"").trim();
  try{return JSON.parse(c);}catch{}
  const m=c.match(/\{[\s\S]*\}/);if(m)try{return JSON.parse(m[0]);}catch{}
  return null;
}

/* ══════ STORAGE ══════ */
const ST={
  async save(id,data){try{localStorage.setItem("fc_"+id,JSON.stringify(data));}catch{}},
  async load(id){try{const v=localStorage.getItem("fc_"+id);return v?JSON.parse(v):null;}catch{return null;}},
  async del(id){try{localStorage.removeItem("fc_"+id);}catch{}},
  async ids(){try{return Object.keys(localStorage).filter(k=>k.startsWith("fc_")).map(k=>+k.replace("fc_","")).filter(Boolean);}catch{return[];}},
};

/* ====== LEAGUE STORAGE - in-memory primary, shared storage bonus ====== */
function genCode(){const c='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';return Array.from({length:6},()=>c[Math.floor(Math.random()*c.length)]).join('');}
const LEAGUE_REGISTRY={}; // module-level, persists for full session
const LG={
  async save(lg){
    LEAGUE_REGISTRY[lg.code]=JSON.parse(JSON.stringify(lg)); // always works
    
    try{localStorage.setItem("lg_"+lg.code,JSON.stringify(lg));}catch{}
    return true;
  },
  async load(code){
    const k=code.toUpperCase().trim();
    if(LEAGUE_REGISTRY[k])return JSON.parse(JSON.stringify(LEAGUE_REGISTRY[k]));
    
    try{const v=localStorage.getItem("lg_"+k);if(v){const d=JSON.parse(v);LEAGUE_REGISTRY[k]=d;return d;}}catch{}
    return null;
  },
};

/* ====== DEMO TEAM BUILDER - auto-picks 3 valid teams from match squads ====== */
function buildDemoTeams(match){
  const t1p=(SQUADS[match.t1]||[]).map(p=>({...p,team:match.t1}));
  const t2p=(SQUADS[match.t2]||[]).map(p=>({...p,team:match.t2}));
  const all=[...t1p,...t2p];
  function pick(sortFn,capRole,vcRole){
    const pool=[...all].sort(sortFn);
    const sel=[],rc={WK:0,BAT:0,AR:0,BWL:0},tc={};
    let bud=100;
    const ok=(p)=>{
      if(sel.find(s=>s.n===p.n))return false;
      if((rc[p.r]||0)>=ROLE_LIM[p.r][1])return false;
      if((tc[p.team]||0)>=7)return false;
      const left=11-sel.length-1;
      if(p.c>bud-left*6.0)return false;
      return true;
    };
    for(const p of pool){if(sel.length>=11)break;if(ok(p)){sel.push(p);bud-=p.c;rc[p.r]=(rc[p.r]||0)+1;tc[p.team]=(tc[p.team]||0)+1;}}
    for(const[r,[mn]]of Object.entries(ROLE_LIM)){
      while((rc[r]||0)<mn&&sel.length<11){
        const cands=all.filter(p=>p.r===r&&!sel.find(s=>s.n===p.n)&&ok(p)).sort((a,b)=>a.c-b.c);
        if(!cands.length)break;
        const p=cands[0];sel.push(p);bud-=p.c;rc[p.r]=(rc[p.r]||0)+1;tc[p.team]=(tc[p.team]||0)+1;
      }
    }
    if(sel.length!==11)return null;
    const cap=sel.find(p=>p.r===capRole)||sel.sort((a,b)=>b.c-a.c)[0];
    const vc=sel.filter(p=>p.n!==cap.n).find(p=>p.r===vcRole)||sel.filter(p=>p.n!==cap.n).sort((a,b)=>b.c-a.c)[0];
    return{sel,cap:cap.n,vc:vc.n};
  }
  const prime=pick((a,b)=>b.c-a.c,"AR","BWL");
  const swim=pick((a,b)=>(b.team===match.t2?b.c+0.1:b.c)-(a.team===match.t2?a.c+0.1:a.c),"BAT","AR");
  const dream=pick((a,b)=>b.c!==a.c?b.c-a.c:a.team===match.t1?-1:1,"WK","BWL");
  return{prime,swim,dream};
}



/* ══════ MINI COMPONENTS ══════ */
function Overlay({ msg }) {
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.88)",zIndex:9999,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:14}}>
      <div style={{width:40,height:40,border:"3px solid rgba(232,0,26,0.2)",borderTopColor:"#e8001a",borderRadius:"50%",animation:"_sp 0.7s linear infinite"}} />
      <div style={{color:"#e8001a",fontSize:13,fontWeight:600,textAlign:"center",maxWidth:240}}>{msg}</div>
      <style>{"@keyframes _sp{to{transform:rotate(360deg)}}"}</style>
    </div>
  );
}

function ErrToast({ msg, onClose }) {
  if (!msg) return null;
  return (
    <div style={{position:"fixed",top:0,left:0,right:0,zIndex:9998,background:"#b91c1c",padding:"10px 14px",display:"flex",alignItems:"center",gap:10}}>
      <span style={{flex:1,color:"#fff",fontSize:12,fontWeight:600}}>{msg}</span>
      <button onClick={onClose} style={{background:"none",border:"none",color:"rgba(255,255,255,0.7)",fontSize:18,cursor:"pointer",lineHeight:1}}>×</button>
    </div>
  );
}

/* ══════ MAIN APP ══════ */
export default function D11App(){
  const[dark,setDark]=useState(true);
  const th=dark?TH.dark:TH.light;
  const[phase,setPhase]=useState("home");
  const[match,setMatch]=useState(null);
  const[teamName,setTeamName]=useState("My XI");
  const[sel,setSel]=useState([]);
  const[cap,setCap]=useState(null);
  const[vc,setVC]=useState(null);
  const[roleTab,setRoleTab]=useState("ALL");
  const[teamTab,setTeamTab]=useState("ALL");
  const[sortBy,setSortBy]=useState("cr");  // cr | name | cr_asc
  const[confirmClear,setConfirmClear]=useState(false);
  const[lockSecs,setLockSecs]=useState(null);
  const[locked,setLocked]=useState(false);
  const[startSecs,setStartSecs]=useState(null); // countdown to match start
  const[pStats,setPStats]=useState({});
  const[scoreStr,setScoreStr]=useState("");
  const[matchStatus,setMatchStatus]=useState("");
  const[refreshCt,setRefreshCt]=useState(0);
  const[tokens,setTokens]=useState({in:0,out:0});
  const[lastUpd,setLastUpd]=useState(null);
  const[rCD,setRCD]=useState(600);
  const[savedIds,setSavedIds]=useState([]);
  const[savedTeams,setSavedTeams]=useState({}); // in-memory primary  -  never fails
  const[saveMsg,setSaveMsg]=useState("");
  // ── League state ──
  const[lgView,setLgView]=useState("home"); // "home"|"create"|"join"|"board"|"preview"
  const[league,setLeague]=useState(null);
  const[myOwnerName,setMyOwnerName]=useState("");
  const[lgForm,setLgForm]=useState({name:"",owner:"",maxTeams:6,code:""});
  const[lgLoading,setLgLoading]=useState(false);
  const[lgErr,setLgErr]=useState("");
  const[lgCopied,setLgCopied]=useState(false);
  const[previewTeam,setPreviewTeam]=useState(null);
  const[loading,setLoading]=useState(false);
  const[loadMsg,setLoadMsg]=useState("");
  const[err,setErr]=useState("");
  const[expanded,setExpanded]=useState(null);
  const refreshRef=useRef(null);
  const liveRef=useRef(null);
  const cdRef=useRef(null);
  const lockRef=useRef(null);

  const FONT={fontFamily:"'Inter','DM Sans','Segoe UI',sans-serif"};

  useEffect(()=>{
    if(!match||phase==="live"){setLockSecs(null);return;}
    const tick=()=>{setLockSecs(secsLeft(match));setLocked(isLocked(match));};
    tick();lockRef.current=setInterval(tick,1000);
    return()=>clearInterval(lockRef.current);
  },[match,phase]);

  /* Credits */
  const credUsed=useMemo(()=>sel.reduce((s,p)=>s+p.c,0),[sel]);
  const credLeft=useMemo(()=>+(BUDGET-credUsed).toFixed(1),[credUsed]);

  /* Role counts */
  const rc=useMemo(()=>{const c={WK:0,BAT:0,AR:0,BWL:0};sel.forEach(p=>{if(c[p.r]!==undefined)c[p.r]++;});return c;},[sel]);
  const t1c=useMemo(()=>sel.filter(p=>p.team===match?.t1).length,[sel,match]);
  const t2c=useMemo(()=>sel.filter(p=>p.team===match?.t2).length,[sel,match]);

  /* Validation */
  const valErrs=useMemo(()=>{
    const e=[];
    if(sel.length!==11)e.push(`Select ${11-sel.length} more player${11-sel.length!==1?"s":""}`);
    if(!cap)e.push("Pick a Captain");if(!vc)e.push("Pick a Vice Captain");
    Object.entries(ROLE_LIM).forEach(([r,[mn,mx]])=>{const cnt=rc[r]||0;if(cnt<mn||cnt>mx)e.push(`${r}: ${cnt} (need ${mn}-${mx})`);});
    return e;
  },[sel,cap,vc,rc]);

  /* Toggle player */
  function toggle(player){
    if(locked)return;
    const inTeam=sel.find(p=>p.n===player.n);
    if(inTeam){setSel(s=>s.filter(p=>p.n!==player.n));if(cap===player.n)setCap(null);if(vc===player.n)setVC(null);setErr("");return;}
    if(sel.length>=11){setErr("Already have 11 players.");return;}
    // Credit check: ensure enough credits remain for rest of picks
    const picksLeft=11-sel.length-1;
    const minForRest=picksLeft*6.0;
    if(player.c>(credLeft-minForRest)){setErr(`Not enough credits (need ${player.c}, have ${(credLeft-minForRest).toFixed(1)} spare)`);return;}
    // Role check
    const roleCnt=(rc[player.r]||0)+1;
    const[,mx]=ROLE_LIM[player.r]||[0,11];
    if(roleCnt>mx){setErr(`Max ${mx} ${player.r} players.`);return;}
    // Team check
    const tCnt=sel.filter(p=>p.team===player.team).length+1;
    if(tCnt>7){setErr(`Max 7 from ${player.team}.`);return;}
    setSel(s=>[...s,player]);setErr("");
  }
  function toggleCap(n){if(locked)return;if(vc===n)setVC(null);setCap(c=>c===n?null:n);}
  function toggleVC(n){if(locked)return;if(cap===n)setCap(null);setVC(v=>v===n?null:n);}

  /* Open match */
  async function openMatch(s){
    setMatch(s);setPhase("pick");setRoleTab("ALL");setTeamTab("ALL");setSortBy("cr");setConfirmClear(false);setErr("");setExpanded(null);
    // Check in-memory first (always works), fall back to storage
    const inMem=savedTeams[s.m];
    const saved=inMem||(await ST.load(s.m));
    if(saved?.selected?.length){setTeamName(saved.teamName||"My XI");setSel(saved.selected);setCap(saved.captain||null);setVC(saved.vc||null);}
    else{setTeamName("My XI");setSel([]);setCap(null);setVC(null);}
  }

  function saveTeam(){
    if(!match)return;
    const data={teamName,selected:sel,captain:cap,vc,savedAt:Date.now()};
    // In-memory  -  always works, never throws
    setSavedTeams(prev=>({...prev,[match.m]:data}));
    setSavedIds(ids=>ids.includes(match.m)?ids:[...ids,match.m]);
    setSaveMsg("✓ Saved!");
    setTimeout(()=>setSaveMsg(""),2000);
    // Storage as silent backup  -  fire and forget
    ST.save(match.m,data);
  }
  function clearTeam(){
    setSel([]);setCap(null);setVC(null);setConfirmClear(false);
    if(match){
      setSavedTeams(prev=>{const n={...prev};delete n[match.m];return n;});
      setSavedIds(ids=>ids.filter(id=>id!==match.m));
      ST.del(match.m); // silent backup cleanup
    }
  }

  /* Start live */
  async function startLive(){
    if(valErrs.length){setErr(valErrs[0]);return;}
    setErr("");saveTeam(); // sync, never throws
    const init={};sel.forEach(p=>{init[p.n]={didBat:false,runs:0,balls:0,fours:0,sixes:0,isOut:false,didBowl:false,wickets:0,overs:0,runsConceded:0,maidens:0,lbwBowled:0,catches:0,stumpings:0,roDirect:0,roIndirect:0};});
    const alreadyStarted=isMatchStarted(match);
    setPStats(init);setScoreStr("");
    setMatchStatus(alreadyStarted?"":"Not Started");
    setRCD(600);setRefreshCt(0);setPhase("live");
    // Only auto-fetch if match has actually started
    if(alreadyStarted) setTimeout(()=>refreshRef.current&&refreshRef.current(),300);
  }

  /* ══ League handlers ══ */
  async function openLeague(){
    setLgErr("");setLgCopied(false);setPreviewTeam(null);
    // If already in a league for this match, go straight to board
    if(league&&league.matchId===match?.m){setLgView("board");}
    else{setLgView("home");}
    setPhase("league");
  }

  async function createLeague(){
    if(!lgForm.name.trim()){setLgErr("Enter a league name.");return;}
    if(!lgForm.owner.trim()){setLgErr("Enter your name.");return;}
    setLgLoading(true);setLgErr("");
    const code=genCode();
    const entry={ownerName:lgForm.owner.trim(),teamName,captain:cap,vc,
      selected:sel,points:teamTotal,lastUpdated:Date.now()};
    const lg={code,name:lgForm.name.trim(),matchId:match.m,
      matchTitle:match.t1+" vs "+match.t2+" · "+match.d,
      venue:match.v,createdBy:lgForm.owner.trim(),
      maxTeams:lgForm.maxTeams,createdAt:Date.now(),teams:[entry]};
    await LG.save(lg); // always succeeds (in-memory registry)
    setLeague(lg);setMyOwnerName(lgForm.owner.trim());setLgView("board");
    setLgLoading(false);
  }

  async function joinLeague(){
    if(!lgForm.code.trim()){setLgErr("Enter the invite code.");return;}
    if(!lgForm.owner.trim()){setLgErr("Enter your name.");return;}
    setLgLoading(true);setLgErr("");
    const existing=await LG.load(lgForm.code);
    if(!existing){setLgErr("League not found. Check the code.");setLgLoading(false);return;}
    if(existing.matchId!==match.m){setLgErr("This code is for a different match ("+existing.matchTitle+").");setLgLoading(false);return;}
    if(isMatchStarted(match)){setLgErr("Match has started  -  league is closed to new members.");setLgLoading(false);return;}
    if(existing.teams.length>=existing.maxTeams){setLgErr("League is full ("+existing.maxTeams+"/"+existing.maxTeams+" teams).");setLgLoading(false);return;}
    const dupe=existing.teams.find(t=>t.ownerName.toLowerCase()===lgForm.owner.trim().toLowerCase());
    if(dupe){setLgErr(lgForm.owner.trim()+" is already in this league.");setLgLoading(false);return;}
    const entry={ownerName:lgForm.owner.trim(),teamName,captain:cap,vc,
      selected:sel,points:teamTotal,lastUpdated:Date.now()};
    const updated={...existing,teams:[...existing.teams,entry]};
    await LG.save(updated);
    setLeague(updated);setMyOwnerName(lgForm.owner.trim());setLgView("board");
    setLgLoading(false);
  }

  async function refreshLeagueBoard(){
    if(!league)return;
    setLgLoading(true);
    const fresh=await LG.load(league.code);
    if(fresh)setLeague(fresh);
    setLgLoading(false);
  }

  async function pushLeaguePoints(){
    if(!league||!myOwnerName)return;
    const updated={...league,teams:league.teams.map(t=>
      t.ownerName===myOwnerName?{...t,points:teamTotal,lastUpdated:Date.now()}:t
    )};
    await LG.save(updated);
    setLeague(updated);
  }

  function copyCode(code){
    try{navigator.clipboard.writeText(code).then(()=>{setLgCopied(true);setTimeout(()=>setLgCopied(false),2000);});}
    catch{setLgCopied(false);}
  }

  async function loadDemoLeague(){
    if(!match){setLgErr("Open a match first.");return;}
    setLgLoading(true);setLgErr("");
    const demos=buildDemoTeams(match);
    if(!demos.prime||!demos.swim||!demos.dream){
      setLgErr("Could not build demo teams for this match.");setLgLoading(false);return;
    }
    const code=genCode();
    const mkEntry=(name,tname,d)=>({
      ownerName:name,teamName:tname,captain:d.cap,vc:d.vc,
      selected:d.sel,points:0,lastUpdated:Date.now()
    });
    const lg={
      code,name:"PRIME vs SWIM vs DREAM - Demo",matchId:match.m,
      matchTitle:match.t1+" vs "+match.t2+" · "+match.d,
      venue:match.v,createdBy:"PRIME",maxTeams:6,createdAt:Date.now(),
      teams:[
        mkEntry("PRIME","PRIME XI",demos.prime),
        mkEntry("SWIM","SWIM XI",demos.swim),
        mkEntry("DREAM","DREAM XI",demos.dream),
      ]
    };
    await LG.save(lg);
    setLeague(lg);setMyOwnerName("PRIME");setLgView("board");
    setLgLoading(false);
  }

  /* Live refresh */
  const doRefresh=async()=>{
    if(!match||!sel.length)return;
    // Don't call API if match hasn't started  -  no scorecard exists yet
    if(!isMatchStarted(match)){
      setMatchStatus("Not Started");
      setLoading(false);setLoadMsg("");
      return;
    }
    setLoading(true);setLoadMsg("Fetching live scorecard...");
    try{
      const{text,ti,to}=await fetchLive(match,sel.map(p=>p.n));
      setTokens(t=>({in:t.in+ti,out:t.out+to}));setRefreshCt(c=>c+1);
      const data=parseJSON(text);
      if(data){if(data.matchStatus)setMatchStatus(data.matchStatus);if(data.score)setScoreStr(data.score);if(data.players)setPStats(data.players);}
      setLastUpd(new Date());
      pushLeaguePoints(); // update my points in league (fire-and-forget)
    }catch(e){setErr("Refresh failed: "+e.message);}
    setLoading(false);setLoadMsg("");setRCD(600);
  };
  refreshRef.current=doRefresh;
  useEffect(()=>{
    if(phase!=="live"){clearInterval(liveRef.current);clearInterval(cdRef.current);return;}
    liveRef.current=setInterval(()=>refreshRef.current&&refreshRef.current(),600000);
    cdRef.current=setInterval(()=>{
      setRCD(c=>c<=1?600:c-1);
      // Tick countdown to start and flip to fetching once match begins
      if(match&&!isMatchStarted(match)){
        setStartSecs(secsToStart(match));
      } else if(match&&isMatchStarted(match)&&matchStatus==="Not Started"){
        setMatchStatus(""); // will trigger doRefresh on next interval
        refreshRef.current&&refreshRef.current();
      }
    },1000);
    return()=>{clearInterval(liveRef.current);clearInterval(cdRef.current);};
  },[phase,match,matchStatus]);

  /* Points */
  function getPts(n){const{base,log}=calcPts(pStats[n]);const isCap=n===cap,isVC=n===vc;return{total:applyMul(base,isCap,isVC),base,log,isCap,isVC};}
  const teamTotal=useMemo(()=>sel.reduce((s,p)=>s+getPts(p.n).total,0),[sel,pStats,cap,vc]);
  const costUSD=useMemo(()=>((tokens.in*3+tokens.out*15)/1e6).toFixed(4),[tokens]);

  /* ═══ HOME ═══ */
  if(phase==="home")return(
    <div style={{...FONT,minHeight:"100vh",background:th.bg,color:th.t1}}>
      {/* Top bar */}
      <div style={{background:th.hdrAccent,padding:"12px 16px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        <div>
          <div style={{fontSize:15,fontWeight:800,color:"#fff",letterSpacing:"-0.3px"}}>🏏 IPL Fantasy</div>
          <div style={{fontSize:10,color:"rgba(255,255,255,0.7)",letterSpacing:"0.5px"}}>Dream11 Rules · 2026</div>
        </div>
        <button onClick={()=>setDark(!dark)} style={{background:"rgba(255,255,255,0.15)",border:"none",borderRadius:20,padding:"5px 10px",color:"#fff",fontSize:13,cursor:"pointer",fontWeight:600}}>
          {dark?"☀️ Day":"🌙 Night"}
        </button>
      </div>

      {/* Team name */}
      <div style={{padding:"10px 14px 6px"}}>
        <input value={teamName} onChange={e=>setTeamName(e.target.value)} placeholder="Your team name..."
          style={{background:th.inp,border:`1px solid ${th.inpBrd}`,borderRadius:8,color:th.t1,padding:"9px 12px",width:"100%",fontSize:13,outline:"none",boxSizing:"border-box"}}/>
      </div>

      <div style={{padding:"4px 14px 6px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <span style={{fontSize:11,color:th.t2,fontWeight:600}}>Tap a match to build your team</span>
        <span style={{fontSize:10,color:th.t3}}>Squads pre-loaded · Mar 29</span>
      </div>

      {/* Match cards */}
      <div style={{padding:"0 0 32px"}}>
        {SC.map(s=>{
          const isToday=s.d==="Mar 29",isLive=isLocked(s),hasSaved=savedIds.includes(s.m);
          const c1=TC[s.t1]||"#64748b",c2=TC[s.t2]||"#64748b";
          return(
            <div key={s.m} onClick={()=>openMatch(s)} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 14px",cursor:"pointer",borderBottom:`1px solid ${th.sep}`,background:isToday?`${th.hdrAccent}10`:th.card}}>
              <div style={{width:24,height:24,borderRadius:"50%",background:`${th.hdrAccent}18`,border:`1px solid ${th.hdrAccent}40`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:9,fontWeight:800,color:th.hdrAccent,flexShrink:0}}>{s.m}</div>
              <div style={{flex:1,minWidth:0}}>
                <div style={{display:"flex",alignItems:"center",gap:5,flexWrap:"wrap"}}>
                  <span style={{fontWeight:700,fontSize:13,color:c1}}>{s.t1}</span>
                  <span style={{color:th.t3,fontSize:11}}>vs</span>
                  <span style={{fontWeight:700,fontSize:13,color:c2}}>{s.t2}</span>
                  {isToday&&<span style={{background:th.hdrAccent,color:"#fff",borderRadius:3,padding:"1px 5px",fontSize:9,fontWeight:800}}>TODAY</span>}
                  {isLive&&<span style={{background:"rgba(239,68,68,0.18)",color:"#f87171",borderRadius:3,padding:"1px 5px",fontSize:9,fontWeight:700}}>🔴 LIVE</span>}
                  {hasSaved&&<span style={{background:"rgba(59,130,246,0.15)",color:"#60a5fa",borderRadius:3,padding:"1px 5px",fontSize:9,fontWeight:700}}>💾</span>}
                </div>
                <div style={{fontSize:10,color:th.t3,marginTop:2}}>{s.d} · {dispT(s)} IST · {s.v}</div>
              </div>
              <span style={{color:th.t3,fontSize:16}}>›</span>
            </div>
          );
        })}
      </div>
    </div>
  );

  /* ═══ PICKER ═══ */
  if(phase==="pick"&&match){
    const t1p=(SQUADS[match.t1]||[]).map(p=>({...p,team:match.t1}));
    const t2p=(SQUADS[match.t2]||[]).map(p=>({...p,team:match.t2}));
    let pool=[...t1p,...t2p];
    if(roleTab!=="ALL")pool=pool.filter(p=>p.r===roleTab);
    if(teamTab!=="ALL")pool=pool.filter(p=>p.team===teamTab);
    pool=pool.sort((a,b)=>sortBy==="cr"?b.c-a.c:sortBy==="cr_asc"?a.c-b.c:a.n.localeCompare(b.n));
    const c1=TC[match.t1]||"#64748b",c2=TC[match.t2]||"#64748b";
    const crPct=credUsed/BUDGET*100;

    return(
      <div style={{...FONT,height:"100vh",background:th.bg,color:th.t1,display:"flex",flexDirection:"column"}}>
        {loading&&isMatchStarted(match)&&<Overlay msg={loadMsg}/>}
        <ErrToast msg={err} onClose={()=>setErr("")}/>

        {/* Lock banner */}
        {locked&&<div style={{background:"#dc2626",padding:"6px 14px",textAlign:"center",fontSize:11,color:"#fff",fontWeight:700,flexShrink:0}}>🔒 Match started  -  team locked</div>}
        {!locked&&lockSecs!==null&&lockSecs<3600&&<div style={{background:"#d97706",padding:"6px 14px",textAlign:"center",fontSize:11,color:"#fff",fontWeight:700,flexShrink:0}}>⏳ Locks in {fmtCD(lockSecs)}</div>}

        {/* Header */}
        <div style={{background:th.hdr,padding:"10px 14px",display:"flex",alignItems:"center",gap:10,flexShrink:0,borderBottom:`1px solid ${th.sep}`}}>
          <button onClick={()=>{setPhase("home");setMatch(null);}} style={{background:"none",border:"none",color:dark?"#9ca3af":"#fff",fontSize:20,cursor:"pointer",padding:"0 4px",lineHeight:1}}>‹</button>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:12,fontWeight:700,color:dark?th.t1:"#fff",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{match.t1} vs {match.t2} · {match.d}</div>
            <div style={{fontSize:10,color:dark?th.t2:"rgba(255,255,255,0.7)"}}>{match.v}</div>
          </div>
          <div style={{display:"flex",gap:6,alignItems:"center",flexShrink:0}}>
            <button onClick={()=>setDark(!dark)} style={{background:"rgba(255,255,255,0.12)",border:"none",borderRadius:12,padding:"3px 8px",color:dark?"#fff":"#fff",fontSize:11,cursor:"pointer"}}>{dark?"☀️":"🌙"}</button>
            <div style={{textAlign:"center"}}>
              <div style={{fontSize:13,fontWeight:800,color:"#fbbf24",lineHeight:1}}>{credLeft.toFixed(1)}</div>
              <div style={{fontSize:9,color:dark?"#9ca3af":"rgba(255,255,255,0.7)"}}>Cr Left</div>
            </div>
            <div style={{textAlign:"center"}}>
              <div style={{fontSize:13,fontWeight:800,color:sel.length===11?"#10b981":"#f59e0b",lineHeight:1}}>{sel.length}/11</div>
              <div style={{fontSize:9,color:dark?"#9ca3af":"rgba(255,255,255,0.7)"}}>Players</div>
            </div>
          </div>
        </div>

        {/* Credits bar */}
        <div style={{flexShrink:0,padding:"6px 14px",background:th.card,borderBottom:`1px solid ${th.sep}`}}>
          <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}>
            <span style={{fontSize:10,color:th.t2}}>Credits Used: {credUsed.toFixed(1)} / {BUDGET}</span>
            <span style={{fontSize:10,color:credLeft<10?"#ef4444":th.t2}}>Left: {credLeft.toFixed(1)}</span>
          </div>
          <div style={{background:th.brd,borderRadius:4,height:4,overflow:"hidden"}}>
            <div style={{background:crPct>85?"#ef4444":crPct>70?"#f59e0b":"#10b981",height:4,width:`${crPct}%`,borderRadius:4,transition:"width 0.3s"}}/>
          </div>
        </div>

        {/* Role tabs */}
        <div style={{flexShrink:0,background:th.card,borderBottom:`1px solid ${th.sep}`,display:"flex",overflowX:"auto"}}>
          {["ALL","WK","BAT","AR","BWL"].map(r=>{
            const on=roleTab===r,cnt=r==="ALL"?sel.length:(rc[r]||0);
            const ac=r==="ALL"?th.hdrAccent:RC[r];
            const[mn,mx]=ROLE_LIM[r]||[0,11];
            const warn=r!=="ALL"&&cnt>0&&(cnt<mn||cnt>mx);
            return(
              <button key={r} onClick={()=>setRoleTab(r)} style={{flex:1,background:"none",border:"none",borderBottom:`2px solid ${on?ac:"transparent"}`,padding:"8px 4px",fontSize:11,fontWeight:on?700:500,color:on?ac:warn?"#ef4444":th.t2,cursor:"pointer",whiteSpace:"nowrap",minWidth:50}}>
                {r}{r!=="ALL"?` (${cnt})`:` (${sel.length})`}
              </button>
            );
          })}
        </div>

        {/* Sort + Team filter */}
        <div style={{flexShrink:0,background:th.card,borderBottom:`1px solid ${th.sep}`,padding:"6px 12px",display:"flex",alignItems:"center",justifyContent:"space-between",gap:8}}>
          <div style={{display:"flex",gap:5}}>
            {[["cr","⬇ Credits"],["cr_asc","⬆ Credits"],["name","A-Z"]].map(([v,label])=>(
              <button key={v} onClick={()=>setSortBy(v)} style={{background:sortBy===v?th.hdrAccent:"rgba(232,0,26,0.1)",color:sortBy===v?"#fff":th.hdrAccent,border:"none",borderRadius:20,padding:"4px 9px",fontSize:10,fontWeight:600,cursor:"pointer"}}>{label}</button>
            ))}
          </div>
          <div style={{display:"flex",gap:4}}>
            {["ALL",match.t1,match.t2].map(t=>{
              const on=teamTab===t,ac=TC[t]||th.hdrAccent;
              return <button key={t} onClick={()=>setTeamTab(t)} style={{background:on?`${ac}25`:"transparent",color:on?ac:th.t2,border:`1px solid ${on?ac:th.brd}`,borderRadius:20,padding:"4px 8px",fontSize:10,fontWeight:600,cursor:"pointer"}}>{t==="ALL"?"Both":t}</button>;
            })}
          </div>
        </div>

        {/* Player list */}
        <div style={{flex:1,overflowY:"auto"}}>
          {pool.length===0&&<div style={{textAlign:"center",color:th.t3,padding:"48px 20px",fontSize:13}}>No players match this filter</div>}
          {pool.map(player=>{
            const inTeam=!!sel.find(p=>p.n===player.n);
            const tC=TC[player.team]||"#64748b";
            const rC=RC[player.r];
            return(
              <div key={player.n} onClick={()=>toggle(player)}
                style={{display:"flex",alignItems:"center",gap:10,padding:"9px 14px",borderBottom:`1px solid ${th.sep}`,cursor:locked?"default":"pointer",background:inTeam?th.selBg:th.card,position:"relative",opacity:locked&&!inTeam?0.5:1}}>
                {/* Team color strip */}
                <div style={{position:"absolute",left:0,top:0,bottom:0,width:3,background:tC}}/>
                {/* Selection circle */}
                <div style={{width:22,height:22,borderRadius:"50%",border:`2px solid ${inTeam?"#10b981":th.t3}`,background:inTeam?"#10b981":"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,marginLeft:6}}>
                  {inTeam&&<span style={{color:"#fff",fontSize:11,fontWeight:900,lineHeight:1}}>✓</span>}
                </div>
                {/* Avatar */}
                <div style={{width:36,height:36,borderRadius:"50%",background:`linear-gradient(135deg,${tC}30,${tC}15)`,border:`2px solid ${tC}50`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,flexShrink:0}}>
                  {ROLE_ICO[player.r]}
                </div>
                {/* Info */}
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:13,fontWeight:600,color:th.t1,lineHeight:1.2,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{player.n}{player.os?" 🌍":""}</div>
                  <div style={{fontSize:11,color:th.t2,marginTop:2,display:"flex",alignItems:"center",gap:4}}>
                    <span style={{color:tC,fontWeight:700}}>{player.team}</span>
                    <span>·</span>
                    <span style={{color:rC,fontWeight:600}}>{player.r}</span>
                  </div>
                </div>
                {/* Credits */}
                <div style={{textAlign:"right",flexShrink:0}}>
                  <div style={{fontSize:14,fontWeight:700,color:inTeam?"#10b981":th.t1}}>{player.c}</div>
                  <div style={{fontSize:9,color:th.t3,textTransform:"uppercase",fontWeight:600}}>pts</div>
                </div>
              </div>
            );
          })}
          <div style={{height:90}}/>
        </div>

        {/* Bottom bar */}
        <div style={{flexShrink:0,padding:"10px 14px 12px",background:th.card,borderTop:`1px solid ${th.sep}`}}>
          {confirmClear?(
            <div style={{marginBottom:8,background:"rgba(220,38,38,0.1)",border:"1px solid rgba(220,38,38,0.3)",borderRadius:8,padding:"8px 12px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
              <span style={{fontSize:12,color:"#fca5a5",fontWeight:600}}>Clear entire team?</span>
              <div style={{display:"flex",gap:8}}>
                <button onClick={()=>setConfirmClear(false)} style={{background:"transparent",color:th.t2,border:`1px solid ${th.brd}`,borderRadius:6,padding:"4px 10px",fontSize:11,cursor:"pointer"}}>No</button>
                <button onClick={clearTeam} style={{background:"#dc2626",color:"#fff",border:"none",borderRadius:6,padding:"4px 10px",fontSize:11,fontWeight:700,cursor:"pointer"}}>Clear</button>
              </div>
            </div>
          ):(
            sel.length>0&&!locked&&(
              <div style={{display:"flex",gap:8,marginBottom:8}}>
                <button onClick={()=>setConfirmClear(true)} style={{flex:1,background:"transparent",color:"#ef4444",border:"1px solid rgba(239,68,68,0.3)",borderRadius:8,padding:"7px",fontSize:11,fontWeight:600,cursor:"pointer"}}>🗑 Clear</button>
                <button onClick={saveTeam} style={{flex:2,background:saveMsg?"rgba(16,185,129,0.15)":"rgba(59,130,246,0.12)",color:saveMsg?"#10b981":"#60a5fa",border:`1px solid ${saveMsg?"rgba(16,185,129,0.3)":"rgba(96,165,250,0.25)"}`,borderRadius:8,padding:"7px",fontSize:11,fontWeight:600,cursor:"pointer"}}>{saveMsg||"💾 Save"}</button>
              </div>
            )
          )}
          {/* Selected player mini strip */}
          {sel.length>0&&(
            <div style={{display:"flex",gap:4,overflowX:"auto",marginBottom:8,paddingBottom:2}}>
              {sel.map(p=>{
                const tC=TC[p.team]||"#64748b";
                return(
                  <div key={p.n} onClick={(e)=>{e.stopPropagation();toggle(p);}} style={{flexShrink:0,width:32,height:32,borderRadius:"50%",background:`linear-gradient(135deg,${tC}40,${tC}20)`,border:`2px solid ${tC}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,cursor:"pointer",title:p.n}}>
                    {ROLE_ICO[p.r]}
                  </div>
                );
              })}
              {Array.from({length:11-sel.length}).map((_,i)=>(
                <div key={"empty"+i} style={{flexShrink:0,width:32,height:32,borderRadius:"50%",border:`2px dashed ${th.brd}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,color:th.t3}}>+</div>
              ))}
            </div>
          )}
          <button onClick={()=>{if(sel.length===11){setErr("");setPhase("cvc");}else setErr(`Select ${11-sel.length} more player${11-sel.length!==1?"s":""}`);}}
            style={{width:"100%",background:sel.length===11?"#e8001a":"rgba(232,0,26,0.15)",color:sel.length===11?"#fff":"#e8001a",border:"none",borderRadius:8,padding:"11px",fontWeight:700,fontSize:13,cursor:sel.length===11?"pointer":"default",transition:"all 0.2s"}}>
            {sel.length===11?"Pick C & VC →":`${11-sel.length} more player${11-sel.length!==1?"s":""} needed`}
          </button>
        </div>
      </div>
    );
  }

  /* ═══ C/VC ═══ */
  if(phase==="cvc"&&match)return(
    <div style={{...FONT,height:"100vh",background:th.bg,color:th.t1,display:"flex",flexDirection:"column"}}>
      {loading&&<Overlay msg={loadMsg}/>}
      <ErrToast msg={err} onClose={()=>setErr("")}/>
      {locked&&<div style={{background:"#dc2626",padding:"6px 14px",textAlign:"center",fontSize:11,color:"#fff",fontWeight:700,flexShrink:0}}>🔒 Locked  -  final</div>}

      <div style={{background:th.hdr,padding:"10px 14px",display:"flex",alignItems:"center",gap:10,flexShrink:0}}>
        <button onClick={()=>setPhase("pick")} style={{background:"none",border:"none",color:dark?"#9ca3af":"#fff",fontSize:20,cursor:"pointer",padding:"0 4px",lineHeight:1}}>‹</button>
        <div style={{flex:1}}>
          <div style={{fontSize:13,fontWeight:700,color:dark?th.t1:"#fff"}}>Choose Captain & Vice Captain</div>
          <div style={{fontSize:10,color:dark?th.t2:"rgba(255,255,255,0.7)"}}>C = 2×  ·  VC = 1.5× fantasy points</div>
        </div>
        <button onClick={()=>setDark(!dark)} style={{background:"rgba(255,255,255,0.12)",border:"none",borderRadius:12,padding:"3px 8px",color:"#fff",fontSize:11,cursor:"pointer"}}>{dark?"☀️":"🌙"}</button>
      </div>

      <div style={{flex:1,overflowY:"auto"}}>
        {sel.map(player=>{
          const isCap=cap===player.n,isVC=vc===player.n;
          const tC=TC[player.team]||"#64748b";
          return(
            <div key={player.n} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 14px",borderBottom:`1px solid ${th.sep}`,background:isCap?"rgba(251,191,36,0.07)":isVC?"rgba(251,191,36,0.03)":th.card,position:"relative"}}>
              <div style={{position:"absolute",left:0,top:0,bottom:0,width:3,background:tC}}/>
              <div style={{width:36,height:36,borderRadius:"50%",background:`linear-gradient(135deg,${tC}30,${tC}15)`,border:`2px solid ${tC}50`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,flexShrink:0,marginLeft:4}}>
                {ROLE_ICO[player.r]}
              </div>
              <div style={{flex:1,minWidth:0}}>
                <div style={{fontSize:13,fontWeight:600,color:th.t1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{player.n}</div>
                <div style={{fontSize:11,color:th.t2,marginTop:2}}><span style={{color:tC,fontWeight:700}}>{player.team}</span> · {player.r} · <span style={{color:"#fbbf24",fontWeight:600}}>{player.c} Cr</span></div>
              </div>
              <div style={{display:"flex",gap:6}}>
                <button onClick={()=>toggleCap(player.n)} disabled={locked}
                  style={{width:36,height:36,borderRadius:"50%",border:`2px solid ${isCap?"#fbbf24":"rgba(251,191,36,0.3)"}`,background:isCap?"#fbbf24":"transparent",color:isCap?"#1a1a1a":"#fbbf24",fontSize:12,fontWeight:800,cursor:locked?"default":"pointer"}}>C</button>
                <button onClick={()=>toggleVC(player.n)} disabled={locked}
                  style={{width:36,height:36,borderRadius:"50%",border:`2px solid ${isVC?"#fbbf24":"rgba(251,191,36,0.15)"}`,background:isVC?"rgba(251,191,36,0.2)":"transparent",color:isVC?"#fbbf24":"#6b7280",fontSize:10,fontWeight:800,cursor:locked?"default":"pointer"}}>VC</button>
              </div>
            </div>
          );
        })}
        <div style={{height:80}}/>
      </div>

      <div style={{flexShrink:0,padding:"10px 14px 14px",background:th.card,borderTop:`1px solid ${th.sep}`}}>
        <button onClick={startLive}
          style={{width:"100%",background:valErrs.length?"rgba(232,0,26,0.15)":"#e8001a",color:valErrs.length?"#e8001a":"#fff",border:"none",borderRadius:8,padding:"12px",fontWeight:700,fontSize:13,cursor:valErrs.length?"default":"pointer"}}>
          {valErrs.length?valErrs[0]:"💾 Save & Track Live →"}
        </button>
      </div>
    </div>
  );

  /* ═══ LIVE ═══ */
  if(phase==="live"&&match){
    const sorted=[...sel].sort((a,b)=>getPts(b.n).total-getPts(a.n).total);
    const stC=matchStatus==="Live"?"#10b981":matchStatus==="Complete"?"#3b82f6":"#f59e0b";
    const teamLocked=isLocked(match);
    return(
      <div style={{...FONT,minHeight:"100vh",background:th.bg,color:th.t1}}>
        {loading&&<Overlay msg={loadMsg}/>}
        <ErrToast msg={err} onClose={()=>setErr("")}/>

        {/* Score header */}
        <div style={{background:th.hdr,padding:"10px 14px"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:12}}>
            <div style={{flex:1}}>
              <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:3}}>
                <div style={{width:6,height:6,borderRadius:"50%",background:stC,boxShadow:matchStatus==="Live"?"0 0 8px "+stC:"none"}}/>
                <span style={{fontSize:10,color:stC,fontWeight:700,textTransform:"uppercase",letterSpacing:"1px"}}>{matchStatus||"Waiting..."}</span>
                <button onClick={()=>setDark(!dark)} style={{marginLeft:"auto",background:"rgba(255,255,255,0.12)",border:"none",borderRadius:12,padding:"2px 7px",color:"#fff",fontSize:10,cursor:"pointer"}}>{dark?"☀️":"🌙"}</button>
              </div>
              {matchStatus==="Not Started"?(
                <div style={{marginTop:4}}>
                  <div style={{fontSize:18,fontWeight:800,color:"#fbbf24",lineHeight:1}}>{fmtStart(match)}</div>
                  {startSecs!==null&&startSecs>0&&<div style={{fontSize:10,color:"rgba(255,255,255,0.35)",marginTop:2}}>{startSecs.toLocaleString()}s remaining</div>}
                  <div style={{fontSize:11,color:"rgba(255,255,255,0.6)",marginTop:2}}>until {dispT(match)} IST · {match.d} · {match.v}</div>
                  <div style={{fontSize:10,color:"rgba(255,255,255,0.4)",marginTop:1}}>Tracking will start automatically at match time</div>
                </div>
              ):(
                <div style={{fontSize:12,color:dark?"#e2e8f0":"#fff",fontWeight:600,lineHeight:1.4}}>{scoreStr||match.t1+" vs "+match.t2+" · "+match.d}</div>
              )}
            </div>
            <div style={{textAlign:"right",flexShrink:0}}>
              <div style={{fontSize:28,fontWeight:900,color:"#10b981",lineHeight:1}}>{teamTotal}</div>
              <div style={{fontSize:9,color:dark?"#4ade80":"rgba(255,255,255,0.7)",fontWeight:600,textTransform:"uppercase"}}>Total Pts</div>
              <div style={{fontSize:10,color:dark?"#374151":"rgba(255,255,255,0.5)"}}>{teamName}</div>
            </div>
          </div>
          {!teamLocked&&<button onClick={()=>setPhase("pick")} style={{marginTop:7,width:"100%",background:"rgba(255,255,255,0.12)",color:"#fff",border:"none",borderRadius:7,padding:"6px",fontSize:11,fontWeight:600,cursor:"pointer"}}>✏️ Edit Team · locks {dispT(match)} IST</button>}
        </div>

        {/* Refresh */}
        <div style={{background:th.card,padding:"6px 14px",display:"flex",alignItems:"center",gap:10,borderBottom:`1px solid ${th.sep}`}}>
          <div style={{flex:1}}>
            <div style={{background:th.brd,borderRadius:3,height:3,overflow:"hidden"}}>
              <div style={{background:"#e8001a",height:3,width:`${(rCD/600)*100}%`,transition:"width 1s linear"}}/>
            </div>
            <div style={{fontSize:10,color:th.t3,marginTop:3}}>
              {matchStatus==="Not Started"
                ? "Waiting for match to start · auto-refresh every 10 min"
                : lastUpd?"Updated "+lastUpd.toLocaleTimeString()+" · next "+Math.floor(rCD/60)+":"+String(rCD%60).padStart(2,"0")+" · #"+refreshCt:"Refreshing..."}
            </div>
          </div>
          <button onClick={()=>refreshRef.current&&refreshRef.current()} 
            disabled={loading||matchStatus==="Not Started"}
            style={{background:"transparent",color:matchStatus==="Not Started"?th.t3:"#e8001a",border:"1px solid "+(matchStatus==="Not Started"?th.brd:"rgba(232,0,26,0.4)"),borderRadius:6,padding:"4px 9px",fontSize:11,fontWeight:600,cursor:matchStatus==="Not Started"?"default":"pointer"}}>
            {matchStatus==="Not Started"?"Not live":"↻ Now"}
          </button>
        </div>

        {/* Leaderboard */}
        <div style={{padding:"8px 0"}}>
          {sorted.map((player,i)=>{
            const{total,base,log,isCap,isVC}=getPts(player.n);
            const isExp=expanded===player.n;
            const tC=TC[player.team]||"#64748b";
            const rankC=i===0?"#fbbf24":i===1?"#9ca3af":i===2?"#cd7f32":th.t3;
            return(
              <div key={player.n} style={{borderBottom:`1px solid ${th.sep}`}}>
                <div style={{display:"flex",alignItems:"center",gap:10,padding:"9px 14px",cursor:"pointer",background:i===0?"rgba(251,191,36,0.04)":th.card,position:"relative"}} onClick={()=>setExpanded(isExp?null:player.n)}>
                  <div style={{position:"absolute",left:0,top:0,bottom:0,width:3,background:tC}}/>
                  <div style={{width:22,height:22,borderRadius:"50%",border:`2px solid ${rankC}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:800,color:rankC,flexShrink:0,marginLeft:4}}>{i+1}</div>
                  <div style={{width:34,height:34,borderRadius:"50%",background:`linear-gradient(135deg,${tC}30,${tC}15)`,border:`2px solid ${tC}50`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,flexShrink:0}}>{ROLE_ICO[player.r]}</div>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{display:"flex",alignItems:"center",gap:5,flexWrap:"wrap"}}>
                      <span style={{fontSize:13,fontWeight:600,color:th.t1}}>{player.n}</span>
                      {isCap&&<span style={{background:"#fbbf24",color:"#1a1a1a",borderRadius:3,padding:"1px 5px",fontSize:9,fontWeight:800}}>C</span>}
                      {isVC&&<span style={{background:"rgba(251,191,36,0.2)",color:"#fbbf24",border:"1px solid rgba(251,191,36,0.4)",borderRadius:3,padding:"1px 5px",fontSize:9,fontWeight:700}}>VC</span>}
                    </div>
                    <div style={{fontSize:10,color:th.t2,marginTop:2}}><span style={{color:tC,fontWeight:600}}>{player.team}</span> · {player.r}</div>
                  </div>
                  <div style={{textAlign:"right",flexShrink:0}}>
                    <div style={{fontSize:22,fontWeight:800,color:isCap?"#fbbf24":isVC?"#f59e0b":"#10b981",lineHeight:1}}>{total}</div>
                    {(isCap||isVC)&&<div style={{fontSize:9,color:th.t3}}>{isCap?"2×":"1.5×"}{base}</div>}
                  </div>
                </div>
                {isExp&&(
                  <div style={{padding:"6px 14px 10px",background:th.card}}>
                    <div style={{display:"flex",flexWrap:"wrap",gap:5}}>
                      {log.map((entry,j)=>{const pc=entry.p>0?"#10b981":entry.p<0?"#ef4444":th.t3;return(
                        <div key={j} style={{background:`${pc}12`,border:`1px solid ${pc}25`,borderRadius:5,padding:"3px 7px",display:"flex",gap:5,alignItems:"center"}}>
                          <span style={{color:th.t2,fontSize:10}}>{entry.l}</span>
                          <span style={{color:pc,fontWeight:700,fontSize:11}}>{entry.p>0?"+":""}{entry.p}</span>
                        </div>
                      );})}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div style={{padding:"10px 14px 28px",background:th.card,borderTop:`1px solid ${th.sep}`,marginTop:4}}>
          <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:4,textAlign:"center",marginBottom:10}}>
            {[["🔄",refreshCt,"Refreshes"],["⏱",`${Math.floor(rCD/60)}:${String(rCD%60).padStart(2,"0")})`,"Next"],["🔢",(tokens.in+tokens.out).toLocaleString(),"Tokens"],["💰","$"+costUSD,"Cost"]].map(([ico,val,lbl])=>(
              <div key={lbl}><div style={{fontSize:14}}>{ico}</div><div style={{fontSize:11,fontWeight:700,color:th.t1}}>{val}</div><div style={{fontSize:9,color:th.t3}}>{lbl}</div></div>
            ))}
          </div>
          <div style={{display:"flex",gap:8,marginBottom:0}}>
            <button onClick={saveTeam} style={{flex:1,background:saveMsg?"rgba(16,185,129,0.12)":"rgba(59,130,246,0.1)",color:saveMsg?"#10b981":"#60a5fa",border:"1px solid "+(saveMsg?"rgba(16,185,129,0.25)":"rgba(96,165,250,0.2)"),borderRadius:8,padding:"9px",fontSize:12,fontWeight:600,cursor:"pointer"}}>{saveMsg||"💾 Save Team"}</button>
            <button onClick={openLeague} style={{flex:1,background:league&&league.matchId===match?.m?"rgba(251,191,36,0.12)":"rgba(232,0,26,0.1)",color:league&&league.matchId===match?.m?"#fbbf24":"#e8001a",border:"1px solid "+(league&&league.matchId===match?.m?"rgba(251,191,36,0.3)":"rgba(232,0,26,0.2)"),borderRadius:8,padding:"9px",fontSize:12,fontWeight:700,cursor:"pointer"}}>
              {league&&league.matchId===match?.m?"🏆 My League":"🏆 League"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ═══ LEAGUE ═══ */
  if(phase==="league"&&match){
    const matchStarted=isMatchStarted(match);
    const leagueRanked=league?[...league.teams].sort((a,b)=>b.points-a.points):[];
    const myRank=leagueRanked.findIndex(t=>t.ownerName===myOwnerName)+1;
    const rankColors=["#fbbf24","#9ca3af","#cd7f32"];
    const spotsLeft=league?(league.maxTeams-league.teams.length):0;

    /* ── Preview overlay with team comparison ── */
    if(previewTeam){
      const mySet=new Set(sel.map(p=>p.n));
      const theirSet=new Set((previewTeam.selected||[]).map(p=>p.n));
      const commonPlayers=[...theirSet].filter(n=>mySet.has(n));
      const uniqueToThem=[...theirSet].filter(n=>!mySet.has(n));
      const uniqueToMe=[...mySet].filter(n=>!theirSet.has(n));
      const sameCap=previewTeam.captain===cap;
      const sameVC=previewTeam.vc===vc;
      const isOwnTeam=previewTeam.ownerName===myOwnerName;
      return(
      <div style={{...FONT,minHeight:"100vh",background:th.bg,color:th.t1}}>
        <div style={{background:th.hdr,padding:"10px 14px",display:"flex",alignItems:"center",gap:10}}>
          <button onClick={()=>setPreviewTeam(null)} style={{background:"none",border:"none",color:dark?"#9ca3af":"#fff",fontSize:20,cursor:"pointer",padding:"0 4px",lineHeight:1}}>‹</button>
          <div style={{flex:1}}>
            <div style={{fontSize:13,fontWeight:700,color:dark?th.t1:"#fff"}}>{previewTeam.teamName}</div>
            <div style={{fontSize:10,color:dark?th.t2:"rgba(255,255,255,0.7)"}}>by {previewTeam.ownerName} · {previewTeam.points} pts</div>
          </div>
          {!isOwnTeam&&<div style={{textAlign:"right",flexShrink:0}}>
            <div style={{fontSize:16,fontWeight:900,color:"#10b981"}}>{commonPlayers.length}/11</div>
            <div style={{fontSize:9,color:dark?"#4ade80":"rgba(255,255,255,0.7)"}}>common</div>
          </div>}
        </div>
        {/* Team comparison card */}
        {!isOwnTeam&&(
          <div style={{margin:"10px 14px",background:th.card,border:"1px solid "+th.brd,borderRadius:10,overflow:"hidden"}}>
            {/* Stats row */}
            <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",borderBottom:"1px solid "+th.sep}}>
              {[["✓ Common",commonPlayers.length,"#10b981"],["★ Their Unique",uniqueToThem.length,"#e8001a"],["◇ Your Unique",uniqueToMe.length,"#60a5fa"]].map(([lbl,cnt,cl])=>(
                <div key={lbl} style={{textAlign:"center",padding:"9px 4px"}}>
                  <div style={{fontSize:20,fontWeight:900,color:cl}}>{cnt}</div>
                  <div style={{fontSize:9,color:th.t2,marginTop:1}}>{lbl}</div>
                </div>
              ))}
            </div>
            {/* C/VC comparison */}
            <div style={{padding:"9px 12px",borderBottom:"1px solid "+th.sep}}>
              <div style={{fontSize:10,color:th.t3,fontWeight:700,textTransform:"uppercase",marginBottom:6}}>Captain & Vice Captain</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6}}>
                <div style={{background:sameCap?"rgba(16,185,129,0.08)":"rgba(232,0,26,0.06)",border:"1px solid "+(sameCap?"rgba(16,185,129,0.2)":"rgba(232,0,26,0.15)"),borderRadius:7,padding:"6px 8px"}}>
                  <div style={{fontSize:9,color:th.t3,marginBottom:3}}>CAPTAIN</div>
                  <div style={{fontSize:11,fontWeight:700,color:"#fbbf24"}}>{previewTeam.captain?.split(" ").slice(-1)[0]}</div>
                  {!sameCap&&<div style={{fontSize:10,color:th.t2,marginTop:2}}>Mine: {cap?.split(" ").slice(-1)[0]}</div>}
                  {sameCap&&<div style={{fontSize:9,color:"#10b981",marginTop:2}}>Same as yours</div>}
                </div>
                <div style={{background:sameVC?"rgba(16,185,129,0.08)":"rgba(232,0,26,0.06)",border:"1px solid "+(sameVC?"rgba(16,185,129,0.2)":"rgba(232,0,26,0.15)"),borderRadius:7,padding:"6px 8px"}}>
                  <div style={{fontSize:9,color:th.t3,marginBottom:3}}>VICE CAPTAIN</div>
                  <div style={{fontSize:11,fontWeight:700,color:"#f59e0b"}}>{previewTeam.vc?.split(" ").slice(-1)[0]}</div>
                  {!sameVC&&<div style={{fontSize:10,color:th.t2,marginTop:2}}>Mine: {vc?.split(" ").slice(-1)[0]}</div>}
                  {sameVC&&<div style={{fontSize:9,color:"#10b981",marginTop:2}}>Same as yours</div>}
                </div>
              </div>
            </div>
            {/* Unique players */}
            {uniqueToThem.length>0&&(
              <div style={{padding:"8px 12px",borderBottom:uniqueToMe.length>0?"1px solid "+th.sep:"none"}}>
                <div style={{fontSize:10,color:"#e8001a",fontWeight:700,marginBottom:5}}>
                  Their edge ({uniqueToThem.length} players you don&apos;t have)
                </div>
                <div style={{display:"flex",flexWrap:"wrap",gap:4}}>
                  {uniqueToThem.map(n=>{
                    const pl=(previewTeam.selected||[]).find(p=>p.n===n);
                    return <span key={n} style={{background:"rgba(232,0,26,0.1)",color:th.t1,border:"1px solid rgba(232,0,26,0.2)",borderRadius:5,padding:"3px 7px",fontSize:11,fontWeight:500}}>{n.split(" ").slice(-1)[0]}</span>;
                  })}
                </div>
              </div>
            )}
            {uniqueToMe.length>0&&(
              <div style={{padding:"8px 12px"}}>
                <div style={{fontSize:10,color:"#60a5fa",fontWeight:700,marginBottom:5}}>
                  Your edge ({uniqueToMe.length} players they don&apos;t have)
                </div>
                <div style={{display:"flex",flexWrap:"wrap",gap:4}}>
                  {uniqueToMe.map(n=>(
                    <span key={n} style={{background:"rgba(96,165,250,0.1)",color:th.t1,border:"1px solid rgba(96,165,250,0.2)",borderRadius:5,padding:"3px 7px",fontSize:11,fontWeight:500}}>{n.split(" ").slice(-1)[0]}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        <div style={{padding:"4px 0"}}>
          <div style={{padding:"6px 14px 4px",fontSize:11,color:th.t3,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.5px"}}>Playing XI</div>
          {(previewTeam.selected||[]).map(pl=>{
            const isCap=pl.n===previewTeam.captain,isVC=pl.n===previewTeam.vc;
            const tC=TC[pl.team]||"#64748b";
            return(
              <div key={pl.n} style={{display:"flex",alignItems:"center",gap:10,padding:"8px 14px",borderBottom:"1px solid "+th.sep,background:isCap?"rgba(251,191,36,0.05)":th.card,position:"relative"}}>
                <div style={{position:"absolute",left:0,top:0,bottom:0,width:3,background:tC}}/>
                <div style={{width:32,height:32,borderRadius:"50%",background:"linear-gradient(135deg,"+tC+"30,"+tC+"15)",border:"2px solid "+tC+"50",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,flexShrink:0,marginLeft:4}}>{ROLE_ICO[pl.r]}</div>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:13,fontWeight:600,color:th.t1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{pl.n}</div>
                  <div style={{fontSize:10,color:th.t2,marginTop:1,display:"flex",gap:5}}>
                    <span style={{color:tC,fontWeight:600}}>{pl.team}</span>
                    <span>·</span><span style={{color:RC[pl.r]}}>{pl.r}</span>
                  </div>
                </div>
                <div style={{display:"flex",gap:4,flexShrink:0}}>
                  {isCap&&<span style={{background:"#fbbf24",color:"#000",borderRadius:4,padding:"2px 7px",fontSize:10,fontWeight:800}}>C</span>}
                  {isVC&&<span style={{background:"rgba(251,191,36,0.2)",color:"#fbbf24",border:"1px solid rgba(251,191,36,0.4)",borderRadius:4,padding:"2px 7px",fontSize:10,fontWeight:700}}>VC</span>}
                  <span style={{color:th.t2,fontSize:12,fontWeight:700}}>{pl.c}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );}

    /* ── Board view ── */
    if(lgView==="board"&&league)return(
      <div style={{...FONT,minHeight:"100vh",background:th.bg,color:th.t1}}>
        {lgLoading&&<Overlay msg="Refreshing league..."/>}
        {/* Header */}
        <div style={{background:th.hdr,padding:"10px 14px"}}>
          <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:8}}>
            <button onClick={()=>setPhase("live")} style={{background:"none",border:"none",color:dark?"#9ca3af":"#fff",fontSize:20,cursor:"pointer",padding:"0 4px",lineHeight:1}}>‹</button>
            <div style={{flex:1}}>
              <div style={{fontSize:13,fontWeight:800,color:dark?th.t1:"#fff"}}>{league.name}</div>
              <div style={{fontSize:10,color:dark?th.t2:"rgba(255,255,255,0.7)"}}>{league.matchTitle}</div>
            </div>
            {myRank>0&&<div style={{textAlign:"right",flexShrink:0}}>
              <div style={{fontSize:18,fontWeight:900,color:rankColors[myRank-1]||"#fff",lineHeight:1}}>#{ myRank}</div>
              <div style={{fontSize:9,color:dark?th.t3:"rgba(255,255,255,0.5)"}}>My Rank</div>
            </div>}
          </div>
          {/* Invite code strip */}
          <div style={{background:"rgba(0,0,0,0.25)",borderRadius:8,padding:"8px 12px",display:"flex",alignItems:"center",justifyContent:"space-between",gap:10}}>
            <div>
              <div style={{fontSize:9,color:"rgba(255,255,255,0.5)",textTransform:"uppercase",letterSpacing:"0.8px",marginBottom:2}}>Invite Code</div>
              <div style={{fontSize:22,fontWeight:900,color:"#fff",letterSpacing:"4px",fontFamily:"monospace"}}>{league.code}</div>
            </div>
            <div style={{display:"flex",gap:6}}>
              <button onClick={()=>copyCode(league.code)} style={{background:lgCopied?"rgba(16,185,129,0.3)":"rgba(255,255,255,0.15)",color:lgCopied?"#10b981":"#fff",border:"none",borderRadius:7,padding:"6px 10px",fontSize:11,fontWeight:600,cursor:"pointer"}}>{lgCopied?"✓ Copied":"📋 Copy"}</button>
              <button onClick={refreshLeagueBoard} style={{background:"rgba(255,255,255,0.12)",color:"#fff",border:"none",borderRadius:7,padding:"6px 10px",fontSize:11,fontWeight:600,cursor:"pointer"}}>↻</button>
            </div>
          </div>
        </div>
        {/* Stats row */}
        <div style={{background:th.card,padding:"8px 14px",display:"flex",gap:16,borderBottom:"1px solid "+th.sep}}>
          <div style={{textAlign:"center"}}><div style={{fontSize:14,fontWeight:800,color:th.t1}}>{league.teams.length}</div><div style={{fontSize:9,color:th.t3}}>Teams</div></div>
          <div style={{textAlign:"center"}}><div style={{fontSize:14,fontWeight:800,color:th.t1}}>{league.maxTeams}</div><div style={{fontSize:9,color:th.t3}}>Max</div></div>
          <div style={{textAlign:"center"}}><div style={{fontSize:14,fontWeight:800,color:spotsLeft>0?"#10b981":"#ef4444"}}>{spotsLeft}</div><div style={{fontSize:9,color:th.t3}}>Spots Left</div></div>
          <div style={{textAlign:"center"}}><div style={{fontSize:14,fontWeight:800,color:th.t1}}>{leagueRanked[0]?.points||0}</div><div style={{fontSize:9,color:th.t3}}>Top Score</div></div>
          <div style={{flex:1}}/>
          {!matchStarted&&spotsLeft>0&&<button onClick={()=>{setLgView("join");setLgForm(f=>({...f,code:league.code}));}} style={{background:"rgba(16,185,129,0.12)",color:"#10b981",border:"1px solid rgba(16,185,129,0.25)",borderRadius:6,padding:"5px 10px",fontSize:11,fontWeight:600,cursor:"pointer"}}>+ Invite</button>}
        </div>
        {/* Leaderboard */}
        <div style={{padding:"6px 0"}}>
          {leagueRanked.map((team,i)=>{
            const isMe=team.ownerName===myOwnerName;
            const rC=rankColors[i]||th.t3;
            const preview=matchStarted&&team.selected?.length>0;
            return(
              <div key={team.ownerName} style={{padding:"10px 14px",borderBottom:"1px solid "+th.sep,background:isMe?"rgba(251,191,36,0.04)":th.card}}>
                <div style={{display:"flex",alignItems:"center",gap:10}}>
                  {/* Rank */}
                  <div style={{width:28,height:28,borderRadius:"50%",border:"2px solid "+rC,display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:800,color:rC,flexShrink:0}}>
                    {i+1}
                  </div>
                  {/* Avatar */}
                  <div style={{width:34,height:34,borderRadius:"50%",background:"linear-gradient(135deg,"+rC+"30,"+rC+"15)",border:"2px solid "+rC+"40",display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,fontWeight:700,color:rC,flexShrink:0}}>
                    {team.ownerName.charAt(0).toUpperCase()}
                  </div>
                  {/* Info */}
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{display:"flex",alignItems:"center",gap:5}}>
                      <span style={{fontSize:13,fontWeight:700,color:th.t1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{team.teamName}</span>
                      {isMe&&<span style={{background:"#e8001a",color:"#fff",borderRadius:3,padding:"1px 5px",fontSize:9,fontWeight:800}}>YOU</span>}
                    </div>
                    <div style={{fontSize:10,color:th.t2,marginTop:1,display:"flex",gap:4,alignItems:"center"}}>
                      <span>{team.ownerName}</span>
                      <span style={{color:th.t3}}>·</span>
                      <span style={{color:"#fbbf24",fontWeight:600}}>C: {team.captain?.split(" ").pop()||" - "}</span>
                      <span style={{color:th.t3}}>·</span>
                      <span style={{color:"#f59e0b",fontWeight:600}}>VC: {team.vc?.split(" ").pop()||" - "}</span>
                    </div>
                  </div>
                  {/* Points + preview */}
                  <div style={{textAlign:"right",flexShrink:0}}>
                    <div style={{fontSize:22,fontWeight:900,color:isMe?"#fbbf24":"#10b981",lineHeight:1}}>{team.points}</div>
                    <div style={{fontSize:9,color:th.t3}}>pts</div>
                    {preview&&<button onClick={()=>setPreviewTeam(team)} style={{marginTop:3,background:"rgba(255,255,255,0.08)",color:th.t2,border:"none",borderRadius:4,padding:"2px 7px",fontSize:10,cursor:"pointer"}}>👁 XI</button>}
                  </div>
                </div>
              </div>
            );
          })}
          {/* Empty slots */}
          {Array.from({length:Math.max(0,league.maxTeams-league.teams.length)}).map((_,i)=>(
            <div key={"empty"+i} style={{padding:"10px 14px",borderBottom:"1px solid "+th.sep,background:th.card,display:"flex",alignItems:"center",gap:10,opacity:0.4}}>
              <div style={{width:28,height:28,borderRadius:"50%",border:"2px dashed "+th.t3,display:"flex",alignItems:"center",justifyContent:"center",color:th.t3,fontSize:12}}>?</div>
              <span style={{fontSize:12,color:th.t3,fontStyle:"italic"}}>Waiting for player...</span>
            </div>
          ))}
        </div>
        {/* Join prompt if room */}
        {!matchStarted&&spotsLeft>0&&(
          <div style={{padding:"12px 14px",background:th.card,borderTop:"1px solid "+th.sep,textAlign:"center"}}>
            <div style={{fontSize:11,color:th.t2,marginBottom:6}}>Share code <span style={{color:th.t1,fontWeight:800,letterSpacing:"2px"}}>{league.code}</span> with friends</div>
            <button onClick={()=>copyCode(league.code)} style={{background:lgCopied?"rgba(16,185,129,0.12)":"rgba(232,0,26,0.12)",color:lgCopied?"#10b981":"#e8001a",border:"1px solid "+(lgCopied?"rgba(16,185,129,0.3)":"rgba(232,0,26,0.25)"),borderRadius:8,padding:"9px 20px",fontSize:12,fontWeight:700,cursor:"pointer"}}>{lgCopied?"✓ Code copied!":"📋 Copy Invite Code"}</button>
          </div>
        )}
      </div>
    );

    /* ── Create form ── */
    if(lgView==="create")return(
      <div style={{...FONT,minHeight:"100vh",background:th.bg,color:th.t1,display:"flex",flexDirection:"column"}}>
        {lgLoading&&<Overlay msg="Creating league..."/>}
        <div style={{background:th.hdr,padding:"10px 14px",display:"flex",alignItems:"center",gap:10}}>
          <button onClick={()=>setLgView("home")} style={{background:"none",border:"none",color:dark?"#9ca3af":"#fff",fontSize:20,cursor:"pointer",padding:"0 4px",lineHeight:1}}>‹</button>
          <div style={{flex:1}}>
            <div style={{fontSize:13,fontWeight:700,color:dark?th.t1:"#fff"}}>Create Private League</div>
            <div style={{fontSize:10,color:dark?th.t2:"rgba(255,255,255,0.7)"}}>{match.t1} vs {match.t2} · {match.d}</div>
          </div>
        </div>
        <div style={{flex:1,padding:"16px 14px",overflowY:"auto"}}>
          {lgErr&&<div style={{background:"rgba(185,28,28,0.15)",border:"1px solid rgba(185,28,28,0.3)",borderRadius:8,padding:"9px 12px",color:"#fca5a5",fontSize:12,marginBottom:12}}>{lgErr}</div>}
          {/* League name */}
          <div style={{marginBottom:14}}>
            <label style={{fontSize:11,color:th.t2,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.5px",display:"block",marginBottom:5}}>League Name</label>
            <input value={lgForm.name} onChange={e=>setLgForm(f=>({...f,name:e.target.value}))} placeholder="e.g. Vimal's IPL League"
              style={{background:th.inp,border:"1px solid "+th.inpBrd,borderRadius:8,color:th.t1,padding:"10px 12px",width:"100%",fontSize:13,outline:"none",boxSizing:"border-box"}}/>
          </div>
          {/* Your name */}
          <div style={{marginBottom:14}}>
            <label style={{fontSize:11,color:th.t2,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.5px",display:"block",marginBottom:5}}>Your Name in League</label>
            <input value={lgForm.owner} onChange={e=>setLgForm(f=>({...f,owner:e.target.value}))} placeholder="e.g. Vimal"
              style={{background:th.inp,border:"1px solid "+th.inpBrd,borderRadius:8,color:th.t1,padding:"10px 12px",width:"100%",fontSize:13,outline:"none",boxSizing:"border-box"}}/>
          </div>
          {/* Max teams stepper */}
          <div style={{marginBottom:20}}>
            <label style={{fontSize:11,color:th.t2,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.5px",display:"block",marginBottom:5}}>Max Teams (2-25)</label>
            <div style={{display:"flex",alignItems:"center",gap:14}}>
              <button onClick={()=>setLgForm(f=>({...f,maxTeams:Math.max(2,f.maxTeams-1)}))} style={{width:36,height:36,borderRadius:"50%",background:"rgba(232,0,26,0.12)",color:"#e8001a",border:"1px solid rgba(232,0,26,0.25)",fontSize:20,fontWeight:700,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>−</button>
              <div style={{fontSize:28,fontWeight:800,color:th.t1,minWidth:40,textAlign:"center"}}>{lgForm.maxTeams}</div>
              <button onClick={()=>setLgForm(f=>({...f,maxTeams:Math.min(25,f.maxTeams+1)}))} style={{width:36,height:36,borderRadius:"50%",background:"rgba(16,185,129,0.12)",color:"#10b981",border:"1px solid rgba(16,185,129,0.25)",fontSize:20,fontWeight:700,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>+</button>
              <span style={{fontSize:11,color:th.t3}}>teams can enter</span>
            </div>
          </div>
          {/* Team preview */}
          <div style={{background:th.card,border:"1px solid "+th.brd,borderRadius:10,padding:"12px 14px",marginBottom:20}}>
            <div style={{fontSize:11,color:th.t3,marginBottom:6}}>Your team joining this league:</div>
            <div style={{fontSize:13,fontWeight:700,color:th.t1}}>{teamName}</div>
            <div style={{fontSize:11,color:th.t2,marginTop:2}}>C: {cap||" - "} · VC: {vc||" - "} · {sel.length} players · {teamTotal} pts</div>
          </div>
          <button onClick={createLeague} style={{width:"100%",background:"#e8001a",color:"#fff",border:"none",borderRadius:9,padding:"13px",fontWeight:700,fontSize:14,cursor:"pointer"}}>
            Create League →
          </button>
        </div>
      </div>
    );

    /* ── Join form ── */
    if(lgView==="join")return(
      <div style={{...FONT,minHeight:"100vh",background:th.bg,color:th.t1,display:"flex",flexDirection:"column"}}>
        {lgLoading&&<Overlay msg="Joining league..."/>}
        <div style={{background:th.hdr,padding:"10px 14px",display:"flex",alignItems:"center",gap:10}}>
          <button onClick={()=>setLgView("home")} style={{background:"none",border:"none",color:dark?"#9ca3af":"#fff",fontSize:20,cursor:"pointer",padding:"0 4px",lineHeight:1}}>‹</button>
          <div style={{flex:1}}>
            <div style={{fontSize:13,fontWeight:700,color:dark?th.t1:"#fff"}}>Join a League</div>
            <div style={{fontSize:10,color:dark?th.t2:"rgba(255,255,255,0.7)"}}>{match.t1} vs {match.t2} · {match.d}</div>
          </div>
        </div>
        <div style={{flex:1,padding:"16px 14px",overflowY:"auto"}}>
          {lgErr&&<div style={{background:"rgba(185,28,28,0.15)",border:"1px solid rgba(185,28,28,0.3)",borderRadius:8,padding:"9px 12px",color:"#fca5a5",fontSize:12,marginBottom:12}}>{lgErr}</div>}
          <div style={{marginBottom:14}}>
            <label style={{fontSize:11,color:th.t2,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.5px",display:"block",marginBottom:5}}>Invite Code</label>
            <input value={lgForm.code} onChange={e=>setLgForm(f=>({...f,code:e.target.value.toUpperCase()}))} placeholder="6-letter code"
              maxLength={6}
              style={{background:th.inp,border:"1px solid "+th.inpBrd,borderRadius:8,color:th.t1,padding:"10px 12px",width:"100%",fontSize:20,fontWeight:800,outline:"none",boxSizing:"border-box",letterSpacing:"4px",textAlign:"center",fontFamily:"monospace"}}/>
          </div>
          <div style={{marginBottom:20}}>
            <label style={{fontSize:11,color:th.t2,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.5px",display:"block",marginBottom:5}}>Your Name in League</label>
            <input value={lgForm.owner} onChange={e=>setLgForm(f=>({...f,owner:e.target.value}))} placeholder="e.g. Ram"
              style={{background:th.inp,border:"1px solid "+th.inpBrd,borderRadius:8,color:th.t1,padding:"10px 12px",width:"100%",fontSize:13,outline:"none",boxSizing:"border-box"}}/>
          </div>
          <div style={{background:th.card,border:"1px solid "+th.brd,borderRadius:10,padding:"12px 14px",marginBottom:20}}>
            <div style={{fontSize:11,color:th.t3,marginBottom:6}}>Your team joining this league:</div>
            <div style={{fontSize:13,fontWeight:700,color:th.t1}}>{teamName}</div>
            <div style={{fontSize:11,color:th.t2,marginTop:2}}>C: {cap||" - "} · VC: {vc||" - "} · {sel.length} players · {teamTotal} pts</div>
          </div>
          <button onClick={joinLeague} style={{width:"100%",background:"#e8001a",color:"#fff",border:"none",borderRadius:9,padding:"13px",fontWeight:700,fontSize:14,cursor:"pointer"}}>
            Join League →
          </button>
        </div>
      </div>
    );

    /* ── Home view (create vs join) ── */
    return(
      <div style={{...FONT,minHeight:"100vh",background:th.bg,color:th.t1}}>
        <div style={{background:th.hdr,padding:"10px 14px",display:"flex",alignItems:"center",gap:10}}>
          <button onClick={()=>setPhase("live")} style={{background:"none",border:"none",color:dark?"#9ca3af":"#fff",fontSize:20,cursor:"pointer",padding:"0 4px",lineHeight:1}}>‹</button>
          <div style={{flex:1}}>
            <div style={{fontSize:13,fontWeight:700,color:dark?th.t1:"#fff"}}>🏆 League</div>
            <div style={{fontSize:10,color:dark?th.t2:"rgba(255,255,255,0.7)"}}>{match.t1} vs {match.t2} · {match.d}</div>
          </div>
          <button onClick={()=>setDark(!dark)} style={{background:"rgba(255,255,255,0.12)",border:"none",borderRadius:12,padding:"3px 8px",color:"#fff",fontSize:11,cursor:"pointer"}}>{dark?"☀️":"🌙"}</button>
        </div>
        <div style={{padding:"24px 14px"}}>
          <div style={{textAlign:"center",marginBottom:28}}>
            <div style={{fontSize:40,marginBottom:8}}>🏆</div>
            <div style={{fontSize:16,fontWeight:800,color:th.t1,marginBottom:4}}>Play with Friends</div>
            <div style={{fontSize:12,color:th.t2}}>Create a private league or join one with an invite code</div>
          </div>
          {/* Create card */}
          <div onClick={()=>{setLgErr("");setLgForm(f=>({...f,name:"",owner:"",maxTeams:6}));setLgView("create");}}
            style={{background:th.card,border:"1px solid rgba(232,0,26,0.25)",borderRadius:12,padding:"16px",marginBottom:10,cursor:"pointer",display:"flex",alignItems:"center",gap:14}}>
            <div style={{width:44,height:44,borderRadius:"50%",background:"rgba(232,0,26,0.12)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,flexShrink:0}}>🚀</div>
            <div style={{flex:1}}>
              <div style={{fontSize:14,fontWeight:700,color:th.t1}}>Create New League</div>
              <div style={{fontSize:11,color:th.t2,marginTop:2}}>Set your rules, invite friends, compete for the top spot</div>
            </div>
            <span style={{color:th.t3,fontSize:18}}>›</span>
          </div>
          {/* Join card */}
          <div onClick={()=>{setLgErr("");setLgForm(f=>({...f,code:"",owner:""}));setLgView("join");}}
            style={{background:th.card,border:"1px solid rgba(16,185,129,0.25)",borderRadius:12,padding:"16px",cursor:"pointer",display:"flex",alignItems:"center",gap:14}}>
            <div style={{width:44,height:44,borderRadius:"50%",background:"rgba(16,185,129,0.12)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,flexShrink:0}}>🎟</div>
            <div style={{flex:1}}>
              <div style={{fontSize:14,fontWeight:700,color:th.t1}}>Join with Invite Code</div>
              <div style={{fontSize:11,color:th.t2,marginTop:2}}>Enter the 6-letter code from your friend</div>
            </div>
            <span style={{color:th.t3,fontSize:18}}>›</span>
          </div>
          {/* Dream11 rules note */}
          <div style={{marginTop:20,padding:"10px 12px",background:"rgba(251,191,36,0.06)",border:"1px solid rgba(251,191,36,0.15)",borderRadius:8}}>
            <div style={{fontSize:10,color:"#fbbf24",fontWeight:700,textTransform:"uppercase",letterSpacing:"0.5px",marginBottom:5}}>How it works</div>
            <div style={{fontSize:11,color:th.t2,lineHeight:1.7}}>
              ① Build your team &amp; pick C/VC before match starts<br/>
              ② Create league or share your code with friends<br/>
              ③ Everyone&apos;s team is revealed when match begins<br/>
              ④ Points update every 10 min  -  best score wins
            </div>
          </div>
          {/* Demo / test button */}
          <div style={{marginTop:14,padding:"10px 12px",background:"rgba(139,92,246,0.07)",border:"1px solid rgba(139,92,246,0.2)",borderRadius:8}}>
            <div style={{fontSize:10,color:"#a78bfa",fontWeight:700,textTransform:"uppercase",letterSpacing:"0.5px",marginBottom:6}}>Test Mode</div>
            <div style={{fontSize:11,color:th.t2,marginBottom:8}}>Let PRIME, SWIM and DREAM auto-build teams from this match and join a demo league to verify everything works.</div>
            {lgErr&&<div style={{background:"rgba(185,28,28,0.12)",border:"1px solid rgba(185,28,28,0.25)",borderRadius:6,padding:"6px 10px",color:"#fca5a5",fontSize:11,marginBottom:8}}>{lgErr}</div>}
            <button onClick={loadDemoLeague} disabled={lgLoading}
              style={{width:"100%",background:lgLoading?"rgba(139,92,246,0.1)":"rgba(139,92,246,0.15)",color:"#a78bfa",border:"1px solid rgba(139,92,246,0.3)",borderRadius:7,padding:"9px",fontSize:12,fontWeight:700,cursor:lgLoading?"default":"pointer"}}>
              {lgLoading?"Building teams...":"🤖 Run PRIME / SWIM / DREAM Demo"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{...FONT,minHeight:"100vh",background:th.bg,display:"flex",alignItems:"center",justifyContent:"center",color:"#e8001a",fontSize:14}}>
      Loading&hellip;
    </div>
  );
}
