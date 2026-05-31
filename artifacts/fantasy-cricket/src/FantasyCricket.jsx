import React, { useState, useEffect, useRef, useMemo } from "react";
// Match schedule is the single source of truth in @workspace/match-schedule
// (lib/match-schedule). Server (artifacts/api-server) imports the same module
// for lock-time logic, so client-vs-server schedule drift is impossible.
import { SCHEDULE as SC } from "@workspace/match-schedule";


const GFONT="@import url('https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700;9..40,800&family=DM+Mono:wght@400;500&display=swap');";
const FONT={fontFamily:"'DM Sans',system-ui,sans-serif"};

const TH={
  dark:{bg:"#0D1117",card:"#161B22",card2:"#21262D",hdr:"#161B22",t1:"#E6EDF3",t2:"#8B949E",t3:"#484F58",brd:"rgba(240,246,252,0.08)",sep:"rgba(240,246,252,0.06)",selBg:"rgba(99,102,241,0.14)",selBrd:"#818CF8",inp:"#21262D",inpBrd:"rgba(240,246,252,0.14)",accent:"#818CF8",accentBg:"rgba(99,102,241,0.15)",success:"#2DD4BF",successBg:"rgba(45,212,191,0.12)",warn:"#FCD34D",warnBg:"rgba(252,211,77,0.12)",danger:"#F87171",pill:"rgba(240,246,252,0.07)"},
  light:{bg:"#F7F5F0",card:"#FFFFFF",card2:"#F0EDE8",hdr:"#0D1117",t1:"#1C1917",t2:"#78716C",t3:"#A8A29E",brd:"rgba(28,25,23,0.08)",sep:"rgba(28,25,23,0.05)",selBg:"rgba(99,102,241,0.07)",selBrd:"#6366F1",inp:"#F0EDE8",inpBrd:"rgba(28,25,23,0.12)",accent:"#6366F1",accentBg:"rgba(99,102,241,0.08)",success:"#0D9488",successBg:"rgba(13,148,136,0.08)",warn:"#B45309",warnBg:"rgba(180,83,9,0.08)",danger:"#DC2626",pill:"rgba(28,25,23,0.05)"},
};

/* ── SQUADS ── */
const P=(n,r,c,os=false)=>({n,r,c,os});
const SQUADS={
  RCB:[P("Philip Salt","WK",9.5,true),P("Jitesh Sharma","WK",8.0),P("Jordan Cox","WK",7.5,true),P("Virat Kohli","BAT",10.5),P("Rajat Patidar","BAT",9.5),P("Devdutt Padikkal","BAT",8.5),P("Venkatesh Iyer","BAT",8.5),P("Jacob Bethell","AR",8.5,true),P("Tim David","AR",9.5,true),P("Krunal Pandya","AR",9.0),P("Romario Shepherd","AR",8.5,true),P("Swapnil Singh","AR",7.0),P("Mangesh Yadav","AR",7.0),P("Vicky Ostwal","AR",7.0),P("Satvik Deswal","AR",6.5),P("Vihaan Malhotra","AR",6.5),P("Kanishk Chouhan","AR",6.5),P("Josh Hazlewood","BWL",9.5,true),P("Bhuvneshwar Kumar","BWL",8.5),P("Nuwan Thushara","BWL",8.0,true),P("Suyash Sharma","BWL",7.5),P("Yash Dayal","BWL",7.5),P("Rasikh Dar","BWL",7.0),P("Jacob Duffy","BWL",7.0,true),P("Abhinandan Singh","BWL",6.5)],
  SRH:[P("Ishan Kishan","WK",9.5),P("Heinrich Klaasen","WK",9.5,true),P("Salil Arora","WK",7.0),P("Travis Head","BAT",10.5,true),P("Abhishek Sharma","BAT",9.5),P("Aniket Verma","BAT",7.5),P("Smaran Ravichandran","BAT",7.0),P("Nitish Kumar Reddy","AR",9.0),P("Pat Cummins","AR",10.0,true),P("Liam Livingstone","AR",9.0,true),P("Jack Edwards","AR",7.5,true),P("Harshal Patel","AR",8.5),P("Harsh Dubey","AR",8.0),P("Brydon Carse","AR",8.0,true),P("Kamindu Mendis","AR",8.0,true),P("Shivang Kumar","AR",6.5),P("Krains Fuletra","AR",6.0),P("Shivam Mavi","BWL",8.0),P("Jaydev Unadkat","BWL",7.5),P("Zeeshan Ansari","BWL",7.0),P("Onkar Tarmale","BWL",6.5),P("Eshan Malinga","BWL",6.5,true),P("Sakib Hussain","BWL",6.5),P("Amit Kumar","BWL",6.0),P("Praful Hinge","BWL",6.0),P("David Payne","BWL",7.5,true)],
  MI:[P("Quinton de Kock","WK",9.5,true),P("Ryan Rickelton","WK",8.5,true),P("Robin Minz","WK",7.0),P("Rohit Sharma","BAT",10.0),P("Suryakumar Yadav","BAT",10.5),P("Tilak Varma","BAT",9.5),P("Sherfane Rutherford","BAT",8.5,true),P("Danish Malewar","BAT",6.5),P("Hardik Pandya","AR",10.0),P("Mitchell Santner","AR",8.5,true),P("Will Jacks","AR",8.5,true),P("Naman Dhir","AR",7.5),P("Corbin Bosch","AR",7.5,true),P("Raj Angad Bawa","AR",7.5),P("Atharva Ankolekar","AR",7.5),P("Shardul Thakur","AR",8.0),P("Mayank Rawat","AR",7.5),P("Jasprit Bumrah","BWL",10.5),P("Trent Boult","BWL",9.5,true),P("Deepak Chahar","BWL",8.5),P("Mayank Markande","BWL",7.0),P("Ashwani Kumar","BWL",6.5),P("Mohammad Izhar","BWL",6.5),P("Raghu Sharma","BWL",6.5),P("AM Ghazanfar","BWL",7.5,true)],
  KKR:[P("Finn Allen","WK",9.0,true),P("Tim Seifert","WK",8.5,true),P("Tejasvi Dahiya","WK",7.0),P("Ajinkya Rahane","BAT",8.0),P("Angkrish Raghuvanshi","BAT",8.0),P("Rinku Singh","BAT",9.0),P("Rahul Tripathi","BAT",8.0),P("Manish Pandey","BAT",7.5),P("Rovman Powell","BAT",8.5,true),P("Cameron Green","AR",10.0,true),P("Sunil Narine","AR",10.5,true),P("Ramandeep Singh","AR",8.0),P("Anukul Roy","AR",7.5),P("Rachin Ravindra","AR",8.5,true),P("Sarthak Ranjan","AR",6.5),P("Daksh Kamra","AR",6.5),P("Varun Chakaravarthy","BWL",9.5),P("Harshit Rana","BWL",8.5),P("Vaibhav Arora","BWL",8.0),P("Matheesha Pathirana","BWL",9.0,true),P("Akash Deep","BWL",8.5),P("Blessing Muzarabani","BWL",7.5,true),P("Umran Malik","BWL",7.5),P("Kartik Tyagi","BWL",7.0),P("Prashant Solanki","BWL",6.5),P("Navdeep Saini","BWL",7.5)],
  CSK:[P("MS Dhoni","WK",10.5),P("Sanju Samson","WK",10.0),P("Kartik Sharma","WK",8.0),P("Urvil Patel","WK",7.5),P("Ruturaj Gaikwad","BAT",9.5),P("Ayush Mhatre","BAT",8.5),P("Dewald Brevis","BAT",9.0,true),P("Sarfaraz Khan","BAT",8.5),P("Matthew Short","AR",8.0,true),P("Shivam Dube","AR",9.0),P("Prashant Veer","AR",8.0),P("Jamie Overton","AR",8.0,true),P("Akeal Hosein","AR",8.0,true),P("Ramakrishna Ghosh","AR",7.5),P("Aman Khan","AR",7.0),P("Zak Foulkes","AR",7.5,true),P("Anshul Kamboj","AR",8.0),P("Khaleel Ahmed","BWL",8.5),P("Nathan Ellis","BWL",8.5,true),P("Noor Ahmad","BWL",9.0,true),P("Matt Henry","BWL",8.5,true),P("Mukesh Choudhary","BWL",7.5),P("Shreyas Gopal","BWL",7.5),P("Gurjapneet Singh","BWL",6.5),P("Rahul Chahar","BWL",8.0)],
  RR:[P("Dhruv Jurel","WK",8.5),P("Donovan Ferreira","WK",8.0,true),P("Lhuan-dre Pretorius","WK",7.5,true),P("Yashasvi Jaiswal","BAT",10.5),P("Riyan Parag","BAT",9.5),P("Vaibhav Sooryavanshi","BAT",8.0),P("Shimron Hetmyer","BAT",8.5,true),P("Shubham Dubey","BAT",7.5),P("Ravi Singh","BAT",6.5),P("Aman Rao Perala","BAT",6.5),P("Ravindra Jadeja","AR",10.5),P("Sam Curran","AR",9.0,true),P("Dasun Shanaka","AR",7.5,true),P("Ravi Bishnoi","AR",8.5),P("Yudhvir Singh Charak","AR",7.5),P("Jofra Archer","BWL",10.0,true),P("Tushar Deshpande","BWL",8.0),P("Sandeep Sharma","BWL",8.0),P("Adam Milne","BWL",7.5,true),P("Nandre Burger","BWL",7.5,true),P("Kwena Maphaka","BWL",7.5,true),P("Vignesh Puthur","BWL",7.0),P("Sushant Mishra","BWL",6.5),P("Kuldeep Sen","BWL",6.5),P("Brijesh Sharma","BWL",6.5),P("Yash Raj Punja","BWL",6.5)],
  GT:[P("Jos Buttler","WK",10.0,true),P("Anuj Rawat","WK",7.5),P("Kumar Kushagra","WK",7.5),P("Tom Banton","WK",7.5,true),P("Shubman Gill","BAT",10.5),P("Sai Sudharsan","BAT",9.5),P("Shahrukh Khan","BAT",8.0),P("Glenn Phillips","BAT",8.5,true),P("Rashid Khan","AR",10.5,true),P("Washington Sundar","AR",9.0),P("Rahul Tewatia","AR",8.5),P("Jason Holder","AR",8.5,true),P("Nishant Sindhu","AR",7.5),P("Manav Suthar","AR",7.5),P("Jayant Yadav","AR",7.5),P("Sai Kishore","AR",7.5),P("Mohd Arshad Khan","AR",7.0),P("Kagiso Rabada","BWL",10.5,true),P("Mohammed Siraj","BWL",9.5),P("Prasidh Krishna","BWL",8.5),P("Luke Wood","BWL",8.0,true),P("Gurnoor Brar","BWL",8.0),P("Ishant Sharma","BWL",7.5),P("Ashok Sharma","BWL",7.0),P("Prithvi Raj Yarra","BWL",6.5)],
  PBKS:[P("Prabhsimran Singh","WK",9.0),P("Vishnu Vinod","WK",7.5),P("Shreyas Iyer","BAT",10.0),P("Priyansh Arya","BAT",8.5),P("Nehal Wadhera","BAT",8.0),P("Harnoor Pannu","BAT",7.5),P("Musheer Khan","BAT",7.5),P("Suryansh Shedge","BAT",7.0),P("Shashank Singh","BAT",8.5),P("Pyla Avinash","BAT",6.5),P("Marcus Stoinis","AR",9.0,true),P("Azmatullah Omarzai","AR",8.5,true),P("Marco Jansen","AR",8.5,true),P("Cooper Connolly","AR",8.0,true),P("Mitch Owen","AR",7.5,true),P("Harpreet Brar","AR",7.5),P("Ben Dwarshuis","AR",7.5,true),P("Arshdeep Singh","BWL",10.0),P("Yuzvendra Chahal","BWL",9.5),P("Lockie Ferguson","BWL",8.5,true),P("Xavier Bartlett","BWL",8.0,true),P("Vijaykumar Vyshak","BWL",7.5),P("Yash Thakur","BWL",7.0),P("Pravin Dubey","BWL",6.5),P("Vishal Nishad","BWL",6.5)],
  DC:[P("KL Rahul","WK",9.5),P("Abishek Porel","WK",8.0),P("Ben Duckett","WK",8.5,true),P("Tristan Stubbs","BAT",8.0,true),P("Karun Nair","BAT",8.5),P("David Miller","BAT",9.0,true),P("Pathum Nissanka","BAT",8.5,true),P("Prithvi Shaw","BAT",8.0),P("Nitish Rana","AR",8.0),P("Sahil Parakh","BAT",7.0),P("Axar Patel","AR",10.0),P("Sameer Rizvi","AR",8.0),P("Ashutosh Sharma","AR",8.0),P("Vipraj Nigam","AR",7.5),P("Ajay Mandal","AR",7.0),P("Tripurana Vijay","AR",6.5),P("Madhav Tiwari","AR",6.5),P("Auqib Nabi Dar","AR",7.5),P("Kuldeep Yadav","BWL",9.5),P("Mitchell Starc","BWL",9.5,true),P("T Natarajan","BWL",8.5),P("Lungi Ngidi","BWL",8.5,true),P("Kyle Jamieson","BWL",8.5,true),P("Mukesh Kumar","BWL",8.0),P("Dushmantha Chameera","BWL",8.0,true)],
  LSG:[P("Rishabh Pant","WK",10.0),P("Nicholas Pooran","WK",9.5,true),P("Josh Inglis","WK",8.5,true),P("Mukul Choudhary","WK",7.0),P("Akshat Raghuwanshi","BAT",7.0),P("Matthew Breetzke","BAT",7.5,true),P("Aiden Markram","BAT",9.0,true),P("Ayush Badoni","BAT",8.0),P("Abdul Samad","BAT",8.0),P("Himmat Singh","BAT",7.0),P("Mitchell Marsh","AR",9.5,true),P("Wanindu Hasaranga","AR",9.0,true),P("Shahbaz Ahmed","AR",8.0),P("Arshin Kulkarni","AR",7.5),P("Digvesh Singh Rathi","AR",7.5),P("Mohammed Shami","BWL",9.5),P("Mayank Yadav","BWL",8.5),P("Avesh Khan","BWL",8.5),P("Mohsin Khan","BWL",8.0),P("Anrich Nortje","BWL",8.5,true),P("Arjun Tendulkar","BWL",7.0),P("Naman Tiwari","BWL",7.0),P("Manimaran Siddharth","BWL",7.0),P("Akash Singh","BWL",6.5),P("Prince Yadav","BWL",6.5)],
};

/* ── SCHEDULE ── imported at top from @workspace/match-schedule ── */

/* ── CONSTANTS ── */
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

/* IPL team logo from official scores CDN */
function TeamLogo({team,size=22,style={}}){
  return(
    <img
      src={"https://scores.iplt20.com/ipl/teamlogos/"+team+".png"}
      alt={team}
      onError={e=>{e.target.style.display="none";}}
      style={{width:size,height:size,objectFit:"contain",flexShrink:0,...style}}
    />
  );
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
function lockUTC(s){return startUTC(s);} // scheduled lock time (display only)
function isLocked(s){return s?Date.now()>=lockUTC(s).getTime():false;}
// Real lock = ACTUAL match start. Use live status when available so rain delays
// don't lock teams prematurely. Failsafe: hard-lock 6h past schedule if status missing.
function isLockedLive(s, status){
  if(!s) return false;
  if(status === "Live" || status === "Complete") return true;
  // If we have an explicit "Not Started" from server (rain delay), trust it for up to 6h.
  if(status === "Not Started") return Date.now() >= startUTC(s).getTime() + 6*3600*1000;
  // No status info yet — fall back to scheduled time (with no extra grace).
  return Date.now() >= lockUTC(s).getTime();
}
function isStarted(s){return s?Date.now()>=startUTC(s).getTime():false;}
function secsLeft(s){if(!s)return null;const ms=lockUTC(s).getTime()-Date.now();return ms>0?Math.floor(ms/1000):0;}
function secsToStart(s){if(!s)return 0;const ms=startUTC(s).getTime()-Date.now();return ms>0?Math.floor(ms/1000):0;}
function fmtCD(s){if(!s||s<=0)return"LOCKED";if(s>3600)return Math.floor(s/3600)+"h "+String(Math.floor((s%3600)/60)).padStart(2,"0")+"m";return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");}
function fmtStart(s){if(!s)return"";if(isCompleted(s))return"Done";const sec=secsToStart(s);if(sec<=0)return isStarted(s)?"Live now":"Starting soon";if(sec>86400){return Math.floor(sec/86400)+"d "+Math.floor((sec%86400)/3600)+"h";}if(sec>3600)return Math.floor(sec/3600)+"h "+String(Math.floor((sec%3600)/60)).padStart(2,"0")+"m";return String(Math.floor(sec/60)).padStart(2,"0")+":"+String(sec%60).padStart(2,"0");}
function dispT(s){return s.hh===15?"3:30 PM":"7:30 PM";}
// T20 match can run ~4-5h with toss/DLS/super overs; use 5.5h safety window
function isCompleted(s){return s?Date.now()>=startUTC(s).getTime()+5.5*3600*1000:false;}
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
  if(!stats)return{base:0,log:[]};
  let pts=0;const log=[];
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

  // ── PLAYING XI BONUS ── (+4 for any player who appeared in the scorecard)
  pts+=4;log.push({l:"XI",p:4});

  // ── BATTING ──
  if(didBat||balls>0){
    if(runs){pts+=runs;log.push({l:runs+"r",p:runs});}
    // Boundary bonus: +4 per four, +6 per six (Dream11 T20 official)
    if(fours){pts+=fours*4;log.push({l:fours+"x4",p:fours*4});}
    if(sixes){pts+=sixes*6;log.push({l:sixes+"x6",p:sixes*6});}
    // Milestone: only ONE bonus (century overrides 50/25)
    const ms=runs>=100?[16,"100"]:runs>=75?[12,"75+"]:runs>=50?[8,"50"]:runs>=25?[4,"25"]:null;
    if(ms){pts+=ms[0];log.push({l:ms[1],p:ms[0]});}
    if(runs===0&&isOut){pts-=2;log.push({l:"Duck",p:-2});}
    // SR bonus/penalty: requires 10+ balls faced (Dream11 standard — no exceptions)
    const sr=balls>=10?(strikeRate!==null?strikeRate:runs/balls*100):null;
    if(sr!==null){
      const sp=sr>=170?6:sr>150?4:sr>=130?2:sr<70&&sr>=60?-2:sr<60&&sr>=50?-4:sr<50?-6:0;
      if(sp){pts+=sp;log.push({l:"SR "+sr.toFixed(1),p:sp});}
    }
  }

  // ── BOWLING ──
  if(didBowl||oversBowled>0||wickets>0){
    // Wicket: +30 each (Dream11 T20 official)
    if(wickets){pts+=wickets*30;log.push({l:wickets+"w",p:wickets*30});}
    if(lbwBowled){pts+=lbwBowled*8;log.push({l:"LBW/Bowled",p:lbwBowled*8});}
    // Haul bonus: 3w=+4, 4w=+8, 5w=+12 (Dream11 T20 official)
    const h=wickets>=5?[12,"5w haul"]:wickets>=4?[8,"4w haul"]:wickets>=3?[4,"3w haul"]:null;
    if(h){pts+=h[0];log.push({l:h[1],p:h[0]});}
    // Maiden: +12 each (Dream11 T20 official)
    if(maidens){pts+=maidens*12;log.push({l:"Maiden",p:maidens*12});}
    // Economy: use CricAPI value directly; thresholds per Dream11 T20 official rules
    const eco=economyRate!==null?economyRate:(oversBowled>=2&&stats.runsConceded!==undefined?stats.runsConceded/oversBowled:null);
    if(eco!==null){
      // Dream11: "Above 12" → -6, "11.01-12" → -4, "10-11" → -2, "6-7" → +2, "5-5.99" → +4, "below 5" → +6
      const ep=eco<5?6:eco<6?4:eco<=7?2:eco>12?-6:eco>11?-4:eco>=10?-2:0;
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
// Edit distance — handles spelling variants like "Chakaravarthy" vs "Chakravarthy"
function editDist(a,b){
  const m=a.length,n=b.length;
  const d=Array.from({length:m+1},(_,i)=>Array.from({length:n+1},(_,j)=>j===0?i:i===0?j:0));
  for(let i=1;i<=m;i++)for(let j=1;j<=n;j++)d[i][j]=a[i-1]===b[j-1]?d[i-1][j-1]:1+Math.min(d[i-1][j],d[i][j-1],d[i-1][j-1]);
  return d[m][n];
}
function matchName(apiName,ourName){
  const a=normN(apiName),o=normN(ourName);
  if(a===o)return true;
  // Last name exact match + first 3 chars of first name must match
  const aLast=lastName(a),oLast=lastName(o);
  const aFirst=a.split(" ")[0],oFirst=o.split(" ")[0];
  if(aLast===oLast&&aLast.length>3&&aFirst.slice(0,3)===oFirst.slice(0,3)&&aFirst.slice(0,3).length>0)return true;
  // Last name within 1-char edit distance + first 3 of first name match.
  // Handles single-letter spelling typos in our squad data vs the Cricbuzz
  // feed, e.g. squad "Yash Raj Punia" vs scorecard "Yash Raj Punja".
  // Without this, fetchLive maps the squad name to null and the user loses
  // all of that player's runs/wickets/catches.
  if(aLast.length>3&&oLast.length>3&&aFirst.slice(0,3)===oFirst.slice(0,3)){
    const la=aLast.length,lb=oLast.length;
    if(Math.abs(la-lb)<=1){
      let i=0,j=0,edits=0,ok=true;
      while(i<la&&j<lb){
        if(aLast[i]===oLast[j]){i++;j++;}
        else{edits++;if(edits>1){ok=false;break;}
          if(la===lb){i++;j++;}else if(la>lb){i++;}else{j++;}}
      }
      if(ok&&(i<la||j<lb))edits++;
      if(ok&&edits<=1)return true;
    }
  }
  return false;
}
function genInsights(teams,pStats){
  const fn=n=>(n||"").trim().split(/\s+/)[0]; // first name
  const rd=(s,vk,ck,d=0)=>{if(!s)return d;const v=s[vk];if(v!==undefined&&v!==null)return v;const c=s[ck];return c!==undefined&&c!==null?c:d;};
  const hasBatted=s=>{if(!s)return false;return rd(s,"balls","b",0)>0||rd(s,"runs","r",0)>0||rd(s,"isOut","out",false)===true;};
  const hasBowled=s=>{if(!s)return false;return rd(s,"oversBowled","ov",0)>0||rd(s,"wickets","w",0)>0;};
  const hasFielded=s=>{if(!s)return false;return rd(s,"catches","ct",0)>0||rd(s,"stumpings","st",0)>0||(s.roDirect||0)>0||(s.roIndirect||0)>0;};
  const hasPlayed=s=>hasBatted(s)||hasBowled(s)||hasFielded(s);
  const isDismissed=s=>!!s&&rd(s,"isOut","out",false)===true&&rd(s,"balls","b",0)>0;
  const getPts=name=>{const s=pStats[name];return s?calcPts(s).base:null;};
  const getStats=name=>pStats[name]||null;
  const realPts=name=>{const s=pStats[name];if(!s)return 0;const b=calcPts(s).base;return Math.max(0,b-4);};

  const ins=[];
  const sorted=[...teams].sort((a,b)=>b.points-a.points);
  const leader=sorted[0];

  // ── Compute real pts per team ──
  const teamReal=t=>{
    if(!t.players)return 0;
    let tot=0;
    for(const p of t.players){
      const rb=realPts(p);if(rb<=0)continue;
      if(p===t.captain)tot+=Math.round(rb*2);
      else if(p===t.vc)tot+=Math.round(rb*1.5);
      else tot+=rb;
    }
    return tot;
  };
  const realTotals=sorted.map(t=>({t,real:teamReal(t)}));
  const anyRealAction=realTotals.some(x=>x.real>0);

  // ── Flavor adjective from team name keywords ──
  const teamFlavor=name=>{
    const n=(name||"").toLowerCase();
    if(n.includes("dragon"))return "breathing fire 🔥";
    if(n.includes("wolf")||n.includes("winter"))return "hunting in the dark 🐺";
    if(n.includes("king")||n.includes("royal")||n.includes("prince"))return "ruling the battlefield 👑";
    if(n.includes("warrior")||n.includes("war"))return "going to war ⚔️";
    if(n.includes("lion")||n.includes("beast"))return "roaring loud 🦁";
    if(n.includes("thunder")||n.includes("storm"))return "striking like lightning ⚡";
    if(n.includes("shadow")||n.includes("dark")||n.includes("night"))return "lurking in the shadows 🌑";
    if(n.includes("fire")||n.includes("flame"))return "on fire 🔥";
    if(n.includes("hawk")||n.includes("eagle")||n.includes("falcon"))return "flying high 🦅";
    if(n.includes("shark"))return "smelling blood 🦈";
    if(n.includes("titan")||n.includes("giant"))return "stomping through ⚡";
    return null;
  };

  // ── Build player → teams map (who owns whom) ──
  const playerOwners={};
  for(const t of sorted){
    for(const p of (t.players||[])){
      if(!playerOwners[p])playerOwners[p]=[];
      playerOwners[p].push(t);
    }
  }
  // unique to exactly one team
  const uniqueToTeam=t=>(t.players||[]).filter(p=>playerOwners[p]?.length===1);
  // players both teams share
  const sharedWith=(tA,tB)=>(tA.players||[]).filter(p=>(tB.players||[]).includes(p));

  // ── 1. Leader flavor + bragging rights ──
  if(anyRealAction&&leader){
    const tn=leader.teamName||leader.ownerName;
    const flv=teamFlavor(tn);
    if(flv)ins.push(`👑 ${tn} is ${flv} — sitting pretty at ${leader.points} pts`);
    else ins.push(`👑 ${tn} leads the battlefield with ${leader.points} pts. Gap to 2nd: ${leader.points-(sorted[1]?.points||0)} pts`);
  }

  // ── 2. Unique weapon — player only one team has that's doing well ──
  for(const t of sorted){
    const tn=t.teamName||t.ownerName;
    const uniq=uniqueToTeam(t);
    // find their best performing unique player
    const stars=uniq.map(p=>({p,pts:realPts(p),s:getStats(p)})).filter(x=>x.pts>0&&hasPlayed(x.s)).sort((a,b)=>b.pts-a.pts);
    if(stars.length===0)continue;
    const star=stars[0];
    const isLeader=t===leader;
    const s=star.s;
    const runs=rd(s,"runs","r",0),wkts=rd(s,"wickets","w",0),balls=rd(s,"balls","b",0);
    if(star.pts>=30){
      if(isLeader){
        if(wkts>=2)ins.push(`🎯 ${tn}'s secret weapon ${fn(star.p)} (${wkts} wickets!) is ONLY theirs — and that's why they're leading`);
        else if(runs>=40)ins.push(`⭐ ${tn}'s trump card ${fn(star.p)} (${runs} runs) is exclusively theirs — nobody else picked him`);
        else ins.push(`💎 ${fn(star.p)} is ${tn}'s diamond — ${star.pts} pts and nobody else in this league has him`);
      } else {
        // trailing team — frame as hope
        const gap=leader.points-t.points;
        if(wkts>=2)ins.push(`🎯 ${tn} needs ${fn(star.p)} — ${wkts} wickets already, only they have him. That's ${gap} pts to claw back`);
        else if(runs>=40)ins.push(`🏏 ${tn}'s only hope: ${fn(star.p)} at ${runs}(${balls}) — unique to them, and ${gap} pts behind ${leader.teamName||leader.ownerName}`);
        else ins.push(`🔑 ${fn(star.p)} is ${tn}'s x-factor (${star.pts} pts) — exclusively theirs. ${gap} pts off the lead`);
      }
    } else if(star.pts<10&&hasPlayed(star.s)&&!isLeader){
      // unique player underperforming for trailing team
      const gap=leader.points-t.points;
      if(gap>=20)ins.push(`😤 ${tn} is banking on ${fn(star.p)} who's their only unique bet — still quiet with ${star.pts} pts. ${gap} pts to go`);
    }
  }

  // ── 3. Differential between leader and a chaser — what chaser needs ──
  if(anyRealAction&&sorted.length>1){
    for(let i=1;i<Math.min(sorted.length,4);i++){
      const chaser=sorted[i];
      const gap=leader.points-chaser.points;
      if(gap<5||gap>120)continue;
      const chaserUniq=uniqueToTeam(chaser).filter(p=>!isDismissed(getStats(p)));
      const leaderUniq=uniqueToTeam(leader).filter(p=>!isDismissed(getStats(p)));
      // find chaser's best still-active unique player
      const chaserHope=chaserUniq.map(p=>({p,pts:realPts(p),s:getStats(p)})).filter(x=>hasPlayed(x.s)||x.s).sort((a,b)=>b.pts-a.pts)[0];
      // find leader's best still-active unique player
      const leaderEdge=leaderUniq.map(p=>({p,pts:realPts(p),s:getStats(p)})).filter(x=>x.pts>0).sort((a,b)=>b.pts-a.pts)[0];
      const cn=chaser.teamName||chaser.ownerName;
      const ln=leader.teamName||leader.ownerName;
      if(chaserHope&&leaderEdge&&leaderEdge.pts>0){
        const ls=leaderEdge.s;
        const lRuns=rd(ls,"runs","r",0),lWkts=rd(ls,"wickets","w",0);
        const desc=lWkts>0?`${lWkts} wickets`:lRuns>0?`${lRuns} runs`:`${leaderEdge.pts} pts`;
        ins.push(`📊 ${cn} is ${gap} pts behind — ${ln}'s edge is ${fn(leaderEdge.p)} (${desc}) that only they have. ${chaserHope?`${cn} needs ${fn(chaserHope.p)} to go big`:""}`);
      } else if(chaserHope&&chaserHope.pts<15){
        const s=chaserHope.s;
        const isBowler=hasBowled(s)&&!hasBatted(s);
        if(isBowler)ins.push(`🎳 ${cn} is ${gap} pts back — needs ${fn(chaserHope.p)} to rip through. Only ${cn} has him in this league`);
        else ins.push(`🏏 ${cn} is ${gap} pts off — ${fn(chaserHope.p)} is their exclusive bet. Needs to fire NOW`);
      }
    }
  }

  // ── 4. Captain insights ──
  for(const t of sorted){
    if(!t.captain)continue;
    const cs=getStats(t.captain),cp=getPts(t.captain);
    if(cp===null)continue;
    const tn=t.teamName||t.ownerName,cf=fn(t.captain);
    const runs=rd(cs,"runs","r",0),balls=rd(cs,"balls","b",0),wkts=rd(cs,"wickets","w",0);
    if(cp>=60){
      const flv=teamFlavor(tn);
      ins.push(`🔥 ${tn}'s captain ${cf} is the real star — ${Math.round(cp*2)} pts with 2× bonus. ${flv?"Truly "+flv:""}`);
    } else if(cp>=35)ins.push(`⚡ ${tn} backed ${cf} as captain and it's paying off — ${Math.round(cp*2)} pts`);
    else if(isDismissed(cs)&&runs<=8)ins.push(`😬 ${tn}'s captain ${cf} gone for ${runs}(${balls}) — tough day, needs the rest of the team to step up`);
    else if(hasBowled(cs)&&rd(cs,"oversBowled","ov",0)>=2&&wkts===0&&rd(cs,"economyRate","eco",0)>=10)ins.push(`💸 ${tn}'s captain ${cf} leaking runs — economy ${rd(cs,"economyRate","eco",0).toFixed(1)}, still waiting for a wicket`);
    else if(hasBatted(cs)&&!isDismissed(cs)&&runs>=25)ins.push(`👀 ${tn}'s captain ${cf} is building — ${runs}(${balls}) and still at the crease. Could go big`);
  }

  // ── 5. VC outshining captain ──
  for(const t of sorted){
    if(!t.captain||!t.vc)continue;
    const cs=getStats(t.captain),vs=getStats(t.vc);
    if(!hasPlayed(cs)||!hasPlayed(vs))continue;
    const cp=getPts(t.captain),vp=getPts(t.vc);
    if(cp===null||vp===null)continue;
    if(vp>cp&&vp>=30)ins.push(`🔄 ${t.teamName||t.ownerName}: VC ${fn(t.vc)} (${Math.round(vp*1.5)} pts) is outshining captain ${fn(t.captain)} (${Math.round(cp*2)} pts) — wrong call!`);
  }

  // ── 6. Shared captain going boom or bust ──
  const capCount={};
  for(const t of sorted){if(t.captain)capCount[t.captain]=(capCount[t.captain]||0)+1;}
  for(const[cap,cnt] of Object.entries(capCount)){
    if(cnt<2)continue;
    const cs=getStats(cap),cp=getPts(cap);
    if(cp===null)continue;
    const runs=rd(cs,"runs","r",0);
    if(cp>=40)ins.push(`🤝 ${cnt} teams all captained ${fn(cap)} — collective genius! ${Math.round(cp*2)} pts rolling in for everyone`);
    else if(isDismissed(cs)&&runs<=10)ins.push(`🤦 ${cnt} managers went with ${fn(cap)} — out for ${runs}. Collective facepalm incoming`);
  }

  // ── 7. Neck and neck thriller ──
  if(anyRealAction){
    for(let i=0;i<realTotals.length-1;i++){
      const a=realTotals[i],b=realTotals[i+1];
      if(a.real<20||b.real<20)continue;
      const diff=a.t.points-b.t.points;
      if(diff>=0&&diff<=10){
        const aFlv=teamFlavor(a.t.teamName||a.t.ownerName);
        const bFlv=teamFlavor(b.t.teamName||b.t.ownerName);
        if(aFlv&&bFlv)ins.push(`⚔️ ${a.t.teamName||a.t.ownerName} (${aFlv}) vs ${b.t.teamName||b.t.ownerName} (${bFlv}) — only ${diff} pts between them!`);
        else ins.push(`⚔️ ${a.t.teamName||a.t.ownerName} and ${b.t.teamName||b.t.ownerName} are toe-to-toe — just ${diff} pts apart!`);
        break;
      }
    }
  }

  // ── 8. Top performer shoutout ──
  const top=Object.entries(pStats).filter(([,s])=>hasPlayed(s)).map(([n,s])=>({n,p:calcPts(s).base,s})).sort((a,b)=>b.p-a.p)[0];
  if(top&&top.p>=35){
    const owners=sorted.filter(t=>(t.players||[]).includes(top.n));
    const s=top.s;
    const runs=rd(s,"runs","r",0),wkts=rd(s,"wickets","w",0),balls=rd(s,"balls","b",0);
    const desc=wkts>=2?`${wkts} wickets`:runs>=30?`${runs}(${balls})`:null;
    if(owners.length===1)ins.push(`⭐ ${fn(top.n)} is the ONLY one performing${desc?" ("+desc+")":""} — and only ${owners[0].teamName||owners[0].ownerName} has him. Lucky them!`);
    else if(owners.length>1)ins.push(`⭐ ${fn(top.n)} is the match winner${desc?" ("+desc+")":""} — ${owners.length} teams benefit equally. Shared advantage`);
  }

  // ── 9. Runaway leader ──
  if(realTotals.length>1&&realTotals[0].real>=80&&realTotals[1].real>0){
    const margin=(realTotals[0].real-realTotals[1].real)/realTotals[0].real;
    const tn=realTotals[0].t.teamName||realTotals[0].t.ownerName;
    const flv=teamFlavor(tn);
    if(margin>0.4)ins.push(`🏆 ${tn} isn't just winning — ${flv?"they are "+flv+" and ":""}running away with this one`);
  }

  // ── 10. Last place desperate situation ──
  if(anyRealAction&&sorted.length>2){
    const last=sorted[sorted.length-1];
    const gap=leader.points-last.points;
    if(gap>=30){
      const ln=last.teamName||last.ownerName;
      const uniq=uniqueToTeam(last).filter(p=>!isDismissed(getStats(p)));
      const hope=uniq.map(p=>({p,s:getStats(p)})).filter(x=>x.s&&!isDismissed(x.s)&&!hasBatted(x.s)&&!hasBowled(x.s))[0];
      if(hope)ins.push(`🙏 ${ln} is ${gap} pts behind — only miracle left is ${fn(hope.p)} who hasn't batted yet. Please fire!`);
      else ins.push(`😰 ${ln} is ${gap} pts off the lead — looking for any miracle at this point`);
    }
  }

  return ins.length>0?ins:["📊 Match in progress — insights will sharpen as players get going"];
}
async function fetchLive(match,names,storedMatchId,leagueCode){
  // Include stored matchId so completed matches can be re-fetched by ID.
  // Include leagueCode so server can self-heal cross-contamination (find the
  // right cached scorecard when the stored matchId points at the wrong match).
  let url="/api/cricapi/score?t1="+match.t1+"&t2="+match.t2;
  if(storedMatchId)url+="&mid="+encodeURIComponent(storedMatchId);
  if(leagueCode)url+="&code="+encodeURIComponent(leagueCode);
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
    mapped[ourName]=fuzzy?apiPlayers[fuzzy]:null;
  });

  const result={
    matchStatus:data.matchStatus||"Not Started",
    score:data.score||"",
    players:mapped,
    matchId:data.matchId||storedMatchId||null,
    // Pass through so the caller can detect expired/unavailable scorecards
    ...(data.scorecardUnavailable?{scorecardUnavailable:true}:{}),
    // Pass through no-result flag (rain-abandoned matches)
    ...(data.noResult?{noResult:true}:{}),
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

/* ── Match winner detection from CricAPI result text ── */
const WINNER_NAMES_FOR={
  RCB:["royal challengers"],SRH:["sunrisers"],MI:["mumbai indians"],
  KKR:["kolkata knight"],CSK:["chennai super kings"],RR:["rajasthan royals"],
  GT:["gujarat titans"],PBKS:["punjab kings","kings xi"],
  DC:["delhi capitals","delhi daredevils"],LSG:["lucknow super giants"],
};
function parseWinner(resultText,t1,t2){
  if(!resultText||!t1||!t2)return null;
  const rt=resultText.toLowerCase();
  if(!rt.includes("won"))return null;
  const before=rt.substring(0,rt.indexOf("won"));
  const check=(code)=>(WINNER_NAMES_FOR[code]||[code.toLowerCase()]).some(n=>before.includes(n));
  if(check(t1))return t1;
  if(check(t2))return t2;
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
// All season data is stored under a single fixed key (SEASON_KEY) so matches accumulate
// across daily league rotations. Rebuilt from /api/leagues/all when Season tab opens.
const SEASON_KEY="IPL2026";

/* ── HISTORICAL DATA (pre-app matches 1-15, from Google Sheet) ─────────
   Prizes: [Vinay K, Adipolygon, Ram, Vijay, Tham] per match.
   Ranks computed from prize amounts (25=1st, 15=2nd, 10=3rd, 0=4th/5th).
   _manualOverride:true ensures these survive all future rebuilds.       */
const HIST_TEAMS={
  "Vinay K":"Texas Kings","Adipolygon":"Dragonshire",
  "Ram":"Winterfell Wolves","Vijay":"RightArmOver","Tham":"Game of sixer "
};
function _histRanks(prizes){
  const idx=prizes.map((p,i)=>({i,p})).sort((a,b)=>b.p-a.p);
  const r=new Array(prizes.length);let rank=1;
  for(let j=0;j<idx.length;j++){if(j>0&&idx[j].p<idx[j-1].p)rank=j+1;r[idx[j].i]=rank;}
  return r;
}
const HIST_MATCH_LIST=[
  {id:1, title:"RCB vs SRH - Mar 28",prizes:[0,   25,  15,  10,   0]},
  {id:2, title:"MI vs KKR - Mar 29",  prizes:[10,   0,  15,   0,  25]},
  {id:3, title:"RR vs CSK - Mar 30",  prizes:[12.5, 0,12.5,   0,  25]},
  {id:4, title:"PBKS vs GT - Mar 31", prizes:[0,   10,  15,  25,   0]},
  {id:5, title:"LSG vs DC - Apr 01",  prizes:[0,    0,  15,  25,  10]},
  {id:6, title:"KKR vs SRH - Apr 02", prizes:[15,   0,  10,   0,  25]},
  {id:7, title:"CSK vs PBKS - Apr 03",prizes:[0,   10,  25,  15,   0]},
  {id:9, title:"GT vs RR - Apr 04",   prizes:[15,   0,  10,   0,  25]},
  {id:11,title:"RCB vs CSK - Apr 05", prizes:[0,    0,  15,  25,  10]},
  {id:13,title:"RR vs MI - Apr 07",   prizes:[15,   0,  25,   0,  10]},
  {id:14,title:"DC vs GT - Apr 08",   prizes:[15,  10,   0,   0,  25]},
  {id:15,title:"KKR vs LSG - Apr 09", prizes:[0,    0,  15,  25,  10]},
];
const HIST_PLAYERS=["Vinay K","Adipolygon","Ram","Vijay","Tham"];
function mergeHistoricalData(data){
  const d=JSON.parse(JSON.stringify(data));
  d.players=d.players||{};d.knownMatches=d.knownMatches||{};
  for(const{id,title,prizes}of HIST_MATCH_LIST){
    const k=String(id);
    if(d.knownMatches[k])continue;
    d.knownMatches[k]={title,leagueCode:"HIST",done:true};
    const ranks=_histRanks(prizes);
    HIST_PLAYERS.forEach((name,i)=>{
      if(!d.players[name])d.players[name]={matches:{},teamName:HIST_TEAMS[name]};
      d.players[name].matches[k]={
        pts:0,rank:ranks[i],title,done:true,joined:true,
        teamName:HIST_TEAMS[name],leagueCode:"HIST",
        _manualOverride:true,_teamCount:5,_prizeAmt:prizes[i]
      };
    });
  }
  return d;
}

async function loadSeasonStats(){
  // 1. Server (shared, primary)
  try{
    const r=await fetch("/api/season/"+SEASON_KEY);
    if(r.ok){const d=await r.json();if(d&&(d.players||d.knownMatches))return mergeHistoricalData(d);}
  }catch{}
  // 2. localStorage fallback
  try{const ls=localStorage.getItem("ipl_season_"+SEASON_KEY);if(ls)return mergeHistoricalData(JSON.parse(ls));}catch{}
  return mergeHistoricalData({players:{},knownMatches:{}});
}
async function saveSeasonStats(stats){
  // 1. Server (shared, primary)
  try{await fetch("/api/season/"+SEASON_KEY,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(stats)});}catch{}
  // 2. localStorage fallback
  try{localStorage.setItem("ipl_season_"+SEASON_KEY,JSON.stringify(stats));}catch{}
}
const SEASON_PRIZE=[25,15,10,0]; // legacy 4-player default (kept only as a back-compat constant)
const ENTRY_FEE=10; // ₹ per league-stage match joined (May 25 2026 and earlier)
// ── Playoff economics (Qualifier 1 / Eliminator / Qualifier 2 / Final) ──
// Match IDs 200-203 = IPL 2026 playoffs (see lib/match-schedule). From these
// matches onwards the entry fee doubles to ₹20 and the 6-player prize table
// becomes 60/30/20/10/0/0 (pool ₹120 = 6 × ₹20). User decision May 24 2026.
const PLAYOFF_MID_MIN=200;
const PLAYOFF_ENTRY_FEE=20;
const PLAYOFF_PRIZE_6=[60,30,20,10,0,0];
const PLAYOFF_MIDS=new Set([200,201,202,203]);
const isPlayoffMid=mid=>PLAYOFF_MIDS.has(Number(mid));
const getEntryFee=mid=>isPlayoffMid(mid)?PLAYOFF_ENTRY_FEE:ENTRY_FEE;
// Active season expected player count. From PUB068 (May 03 2026) onwards we lock
// the league at 6 players — prize table is fixed at 30/15/10/5/0/0 (₹60 pool)
// regardless of attendance. Missing players still owe the ₹10 entry fee, which
// effectively funds the gap between active-player fees and the ₹60 pool.
const SEASON_TEAM_COUNT=6;
const SEASON_LOCK_MID=68; // first matchId where the 6-player rule applies
// Chronological position lookup. SC is hand-curated in date order, so a match's
// index in SC is its true chronological position. Some matchIds (like 999, an
// Apr 19 PBKS vs LSG game inserted between mids 28 and 29) are sentinels that
// look "huge" numerically but are actually early-season. Comparing raw mids
// makes late joiners (CROWKILLER at PUB068 / May 03) look obligated for mid 999
// even though it predates them by ~2 weeks. Always compare via chronoMid.
const SC_ORDER=new Map(SC.map((s,i)=>[s.m,i]));
const chronoMid=mid=>{const n=Number(mid);return SC_ORDER.has(n)?SC_ORDER.get(n):n;};

/* ── HALL OF FAME — hardcoded, sourced from Google Sheet "Hall of Fame" tab ──
   Add new entry when each season ends. Names as shown in the sheet.          */
const HALL_OF_FAME=[
  {year:"2020 IPL",    winner:"Ram",      runnerUp:"Vinay",    third:"Laksh"    },
  {year:"2021 IPL",    winner:"Thamarai", runnerUp:"Ram",      third:"Vinay"    },
  {year:"2021 T20 WC", winner:"Ram",      runnerUp:"Thamarai", third:"Vijay"    },
  {year:"2022 IPL",    winner:"Ram",      runnerUp:"Vijay",    third:"Vimal"    },
  {year:"2022 Asia Cup",winner:"Vimal",   runnerUp:"Ram",      third:"Thamarai" },
  {year:"2023 IPL",    winner:"Vimal",    runnerUp:"Vijay",    third:"Thamarai" },
  {year:"2024 IPL",    winner:"Vinay",    runnerUp:"Thamarai", third:"Vijay"    },
  {year:"2024 T20 WC", winner:"Vinay",    runnerUp:"Ram",      third:"Thamarai" },
  {year:"2025 IPL",    winner:"Thamarai", runnerUp:"Ram",      third:"Vinay"    },
  // IPL 2026 → add after this season ends
];
// Prize varies by how many players entered that match.
// matchId is optional — when present and the match is a playoff (mid≥200)
// the 6-player table is overridden to PLAYOFF_PRIZE_6 (₹120 pool).
function getMatchPrize(rank,playerCount,matchId){
  if(isPlayoffMid(matchId)&&playerCount===6)return(PLAYOFF_PRIZE_6[rank-1]??0); // playoff 6p
  if(playerCount<=2)return([30,20][rank-1]??0);              // 2p: ₹30 + ₹20 = ₹50
  if(playerCount===3)return([25,15,10][rank-1]??0);          // 3p: ₹25 + ₹15 + ₹10 = ₹50
  if(playerCount===4)return([25,15,10,0][rank-1]??0);        // 4p: ₹25 + ₹15 + ₹10 + ₹0 = ₹50
  if(playerCount===5)return([25,15,10,0,0][rank-1]??0);      // 5p: ₹25 + ₹15 + ₹10 + ₹0 + ₹0 = ₹50
  if(playerCount===6)return([30,15,10,5,0,0][rank-1]??0);    // 6p league: ₹60 pool
  // 7+: extend 6-player scheme with zeros for tail ranks
  return([30,15,10,5,0,0,0,0,0,0][rank-1]??0);
}
function getPrizeStructure(playerCount,matchId){
  if(playerCount<=0)return[];
  return Array.from({length:playerCount},(_,i)=>getMatchPrize(i+1,playerCount,matchId));
}
/* ── Tie-aware prize distribution ──────────────────────────────────────
   Given an array of teams already sorted by points DESC and a total player
   count, return parallel arrays of {rank, prize} per team.

   Tied teams (same points) share a "competition" rank (1, 2, 2, 4 style)
   and POOL the prize money for the slots they collectively occupy, then
   split it evenly. Example for 6-player league prize table [30,15,10,5,0,0]:
     • Rank 2-3 tied: each gets (15 + 10) / 2 = 12.5
     • Rank 1-2 tied: each gets (30 + 15) / 2 = 22.5
     • Rank 4-5-6 tied: each gets (5 + 0 + 0) / 3 ≈ 1.67
   This matches Dream11 / standard fantasy-league behaviour and the user's
   manually-entered HIST entries (e.g. RR vs CSK Mar 30: 12.5/12.5 split).
*/
function distributePrizesWithTies(rankedTeams,playerCount,matchId){
  const out=new Array(rankedTeams.length);
  let i=0,rankSlot=1;
  while(i<rankedTeams.length){
    let j=i;
    while(j<rankedTeams.length&&(rankedTeams[j].points||0)===(rankedTeams[i].points||0))j++;
    const groupSize=j-i;
    let pool=0;
    for(let k=0;k<groupSize;k++)pool+=getMatchPrize(rankSlot+k,playerCount,matchId);
    const each=pool/groupSize;
    for(let k=i;k<j;k++)out[k]={rank:rankSlot,prize:each};
    rankSlot+=groupSize;
    i=j;
  }
  return out;
}
function computeSeasonStats(stats){
  // Derive aggregate fields for each player from their match history
  const players={};
  // Per-player firstJoinedMid — the earliest matchId this player joined.
  // Late joiners (e.g. CROWKILLER joining at PUB068) are only obligated to
  // pay entry fees from this match onwards, not retroactively for the entire
  // season they weren't part of.
  const firstJoinedMid={};
  for(const[name,p]of Object.entries(stats.players||{})){
    const matches=p.matches||{};
    let total=0,wins=0,top3=0,zeros=0,played=0,winAmount=0,firstMid=Infinity;
    // Track per-match net profit in chronological order so we can compute
    // last-10 form trend (always per-played-match — form metric isn't affected
    // by missed-match penalties).
    const matchProfits=[];
    // Sort by chronoMid (true date order), NOT raw mid number. Late joiners
    // like CROWKILLER joined PUB068 (mid 68, May 03) before PUB044 (mid 44,
    // May 04), so numeric sort would falsely make 44 appear "first joined"
    // and obligate Crowkiller for PUB067 (Apr 28) too.
    const sortedMids=Object.keys(matches).map(k=>parseInt(k,10)).filter(k=>!isNaN(k)).sort((a,b)=>chronoMid(a)-chronoMid(b));
    for(const midNum of sortedMids){
      const m=matches[midNum];
      if(!m||m.joined===false)continue;
      played++;
      if(firstMid===Infinity||chronoMid(midNum)<chronoMid(firstMid))firstMid=midNum;
      total+=m.pts||0;
      if(m.rank===1)wins++;
      if(m.rank<=3)top3++;
      // Use stored _teamCount if set (HIST_MATCH_LIST entries hardcode 5).
      // Legacy April matches had no _teamCount → 5-player default.
      // PUB068 onwards is locked at SEASON_TEAM_COUNT (=6). Compare via
      // chronoMid so out-of-order sentinel mids like 999 (Apr 19 PBKS vs LSG)
      // are correctly treated as pre-lock 5-team matches, not 6-team.
      const tc=m._teamCount||(chronoMid(midNum)>=chronoMid(SEASON_LOCK_MID)?SEASON_TEAM_COUNT:5);
      const mp=m._prizeAmt!=null?m._prizeAmt:getMatchPrize(m.rank,tc,midNum);
      if(mp===0)zeros++; // won ₹0 this match
      winAmount+=mp;
      matchProfits.push(mp-getEntryFee(midNum));
    }
    firstJoinedMid[name]=firstMid;
    const recent=matchProfits.slice(-10);
    const recent10Avg=recent.length>0?recent.reduce((a,b)=>a+b,0)/recent.length:0;
    players[name]={matches,total,wins,top3,zeros,played,winAmount,recent10Avg,recent10Count:recent.length,teamName:p.teamName};
  }
  // All known match ids (run via updateSeasonStatsFromLeague + HIST_MATCH_LIST seeds)
  const knownMids=Object.keys(stats.knownMatches||{}).map(k=>parseInt(k,10)).filter(k=>!isNaN(k));
  // Global settled-match count — used as the league-wide "matches played"
  // header in the season tab. Falls back to max(played) for backward
  // compatibility if knownMatches isn't populated.
  const settledMatches=knownMids.length||Object.values(players).reduce((mx,p)=>Math.max(mx,p.played),0);
  for(const name of Object.keys(players)){
    const p=players[name];
    // A player is "obligated" only for matches that ran ON OR AFTER the first
    // match they ever joined. This way new joiners aren't charged retroactively
    // for matches that happened before they were in the league. Missed matches
    // AFTER joining still count — that's the no-show penalty.
    const fm=firstJoinedMid[name];
    // Filter by chronological order (not raw mid) so late joiners aren't
    // billed for sentinel-id matches that predate them — see chronoMid.
    const fmChrono=chronoMid(fm);
    const obligatedMids=fm===Infinity?[]:knownMids.filter(k=>chronoMid(k)>=fmChrono);
    const obligated=obligatedMids.length;
    p.misses=Math.max(0,obligated-p.played);
    // Per-match fee (₹10 league / ₹20 playoff) — sum, don't multiply by flat fee
    p.entryFee=obligatedMids.reduce((s,k)=>s+getEntryFee(k),0);
    p.profit=p.winAmount-p.entryFee;
    p.seasonAvg=obligated>0?p.profit/obligated:0;
    p.firstJoinedMid=fm===Infinity?null:fm;
    p.obligated=obligated;
  }
  return{...stats,players,totalMatchCount:settledMatches};
}

const LR={};
function genCode(){const c="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";return Array.from({length:6},()=>c[Math.floor(Math.random()*c.length)]).join("");}
function lgEncode(lg){try{const s={...lg,teams:lg.teams.map(t=>({...t,selected:undefined}))};return btoa(unescape(encodeURIComponent(JSON.stringify(s))));}catch{return "";}}
function lgDecode(s){try{return JSON.parse(decodeURIComponent(escape(atob(s))));}catch{return null;}}
function getShareLink(lg){try{const base=window.location.href.split("?")[0];const enc=lgEncode(lg);return base+"?join="+lg.code+(enc?"&lg="+enc:"");}catch{return "?join="+(lg.code||lg);}}
const LG={
  async save(lg){
    const v=JSON.stringify(lg);
    // DB is primary — server save is mandatory, fail loudly on error
    const r=await api("/api/league/"+lg.code,{method:"POST",body:v});
    if(!r.ok){
      const err=await r.json().catch(()=>({}));
      throw new Error("DB save failed ("+r.status+"): "+(err.error||"unknown"));
    }
    // localStorage is cache only — written after confirmed server save
    lsSet("ipl_lg_"+lg.code,v);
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
      // 404 = league was deleted from DB — purge all local copies so it never ghosts back
      if(r.status===404){lsDel("ipl_lg_"+k);delete LR[k];return null;}
    }catch{}
    // 2. localStorage fallback — only reached on network error (not 404)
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
    const pool=[...all].sort(sortFn);const sel=[],tc={};
    // No credit or role limits — just pick top 11 respecting max 7 per team
    const ok=(p)=>{if(sel.find(s=>s.n===p.n))return false;if((tc[p.team]||0)>=7)return false;return true;};
    for(const p of pool){if(sel.length>=11)break;if(ok(p)){sel.push(p);tc[p.team]=(tc[p.team]||0)+1;}}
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
  const[showCompleted,setShowCompleted]=useState(false);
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
  // Playing XI from CricAPI — cached by matchId so we don't re-fetch on navigation
  const[xiInfo,setXiInfo]=useState({});   // matchId → {isPlaying fn, count, toss, source, loaded}
  const[loadingXI,setLoadingXI]=useState(false);
  const[xiFilter,setXiFilter]=useState(false); // when true, show only confirmed XI players
  const[lockSecs,setLockSecs]=useState(null);
  const[locked,setLocked]=useState(false);
  const[startSecs,setStartSecs]=useState(null);
  const[expanded,setExpanded]=useState(null);
  /* Live */
  const[pStats,setPStats]=useState({});
  const[faceMap,setFaceMap]=useState({}); // {playerName: cricbuzzFaceId}
  const refreshFaceMap=()=>fetch("/api/face-map").then(r=>r.ok?r.json():{}).then(m=>setFaceMap(prev=>({...prev,...(m||{})}))).catch(()=>{});
  useEffect(()=>{refreshFaceMap();},[]);
  // Squads overrides hydration: pulls DB-saved mid-season signings (added via the
  // Intel tab's Cricbuzz roster check) and merges them into the module-level SQUADS
  // object in place. Bump `overridesLoaded` to force any consumers to re-render.
  const[overridesLoaded,setOverridesLoaded]=useState(0);
  const hydrateSquadsOverrides=async()=>{
    try{
      const r=await fetch("/api/cricapi/squads/overrides");
      if(!r.ok)return;
      const data=await r.json();
      if(!data||typeof data!=="object")return;
      const norm=s=>(s||"").toLowerCase().replace(/[^a-z0-9]/g,"");
      let mutated=false;
      for(const team of Object.keys(data)){
        if(!Array.isArray(SQUADS[team]))continue;
        const have=new Set(SQUADS[team].map(p=>norm(p.n)));
        for(const o of (data[team]||[])){
          if(!o||!o.n)continue;
          const k=norm(o.n);
          if(!k||have.has(k))continue;
          have.add(k);
          SQUADS[team].push({n:o.n,r:o.r||"AR",c:typeof o.c==="number"?o.c:7.0,os:!!o.os});
          mutated=true;
        }
      }
      if(mutated)setOverridesLoaded(x=>x+1);
    }catch{}
  };
  useEffect(()=>{hydrateSquadsOverrides();},[]);
  // Refresh face map shortly after a score fetch — server adds player IDs from CB scorecards
  useEffect(()=>{if(Object.keys(pStats).length===0)return;const t=setTimeout(refreshFaceMap,1500);return()=>clearTimeout(t);},[pStats]);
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
  const[seasonAdmin,setSeasonAdmin]=useState(false);    // admin mode — loggedInUser==="ADIPOLYGON" check
  const[backupLoading,setBackupLoading]=useState(false);
  const[backupMsg,setBackupMsg]=useState("");
  const[confirmDelete,setConfirmDelete]=useState(false);
  /* CricAPI matchId (UUID) — stored so completed matches can still be re-fetched */
  const matchIdRef=useRef(null);
  /* Standings manual fetch */
  const[sfLoadingCode,setSfLoadingCode]=useState(null); // league code currently fetching (null = idle)
  const[sfMsgCode,setSfMsgCode]=useState(null);         // league code the last sfMsg belongs to
  const[deletingCode,setDeletingCode]=useState(null);   // league code pending delete confirmation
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
  const[expandedLeagues,setExpandedLeagues]=useState(()=>new Set());
  const[predMap,setPredMap]=useState({}); // {leagueCode: {picks:{ownerName:team},result:null|team,t1,t2}}
  /* Toast */
  const[err,setErr]=useState("");

  const predFetchedRef=useRef(new Map()); // code -> last-fetched-timestamp (for throttling)
  const resultAutoSavedRef=useRef(new Set()); // codes where we've already auto-saved the winner
  const refreshRef=useRef(null),liveRef=useRef(null),cdRef=useRef(null),lockRef=useRef(null);
  const rcdMaxRef=useRef(900);
  const currentOvRef=useRef(0); // current over count, updated on each score fetch — drives refresh interval
  const sfLastFetch=useRef(0); // timestamp of last fetch — for 60s cooldown
  const autoFetchRef=useRef(null); // auto-fetch timer for standings tab
  const hasBooted=useRef(false); // prevents persist hooks from overwriting storage before boot completes
  const doneFetchedRef=useRef(null); // matchId we've already auto-fetched for in "completed" state this session
  const seasonBuiltRef=useRef(false); // whether we've rebuilt season stats from all leagues this session
  const[seasonLoading,setSeasonLoading]=useState(false);
  const[seasonMsg,setSeasonMsg]=useState("");
  const[seasonPlayerPts,setSeasonPlayerPts]=useState({}); // {playerName: totalPts} for team picker
  const[winForecast,setWinForecast]=useState(null); // {leader, winPct, projected, owners, updatedAt}
  const winForecastFetchedRef=useRef(0); // last fetch timestamp this session (in ms)
  const[backfillLoading,setBackfillLoading]=useState(false);
  const[backfillMsg,setBackfillMsg]=useState("");
  const[refreshLoading,setRefreshLoading]=useState(false);
  const[refreshMsg,setRefreshMsg]=useState("");
  const[fetchIdInput,setFetchIdInput]=useState("");
  const[fetchIdLoading,setFetchIdLoading]=useState(false);
  const[fetchIdMsg,setFetchIdMsg]=useState("");
  const[repairCodeInput,setRepairCodeInput]=useState("");
  const[repairLoading,setRepairLoading]=useState(false);
  const[repairMsg,setRepairMsg]=useState("");
  // Intel tab state — ADIPOLYGON only, not stored in DB
  const[intelData,setIntelData]=useState(null);
  const[intelLoading,setIntelLoading]=useState(false);
  const[intelMsg,setIntelMsg]=useState("");
  const[intelMatch,setIntelMatch]=useState(null); // which match was last fetched
  const[faceLoading,setFaceLoading]=useState(false);
  const[faceMsg,setFaceMsg]=useState("");
  const[apiMetrics,setApiMetrics]=useState(null);
  const[metricsLoading,setMetricsLoading]=useState(false);
  const[nameCheckData,setNameCheckData]=useState(null);
  const[cbRosterData,setCbRosterData]=useState(null);
  const[cbRosterLoading,setCbRosterLoading]=useState(false);
  const[cbApplyLoading,setCbApplyLoading]=useState(false);
  const[cbApplyResult,setCbApplyResult]=useState(null);
  const[nameCheckLoading,setNameCheckLoading]=useState(false);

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
        if(!lg){
          // League was deleted from DB — clear the saved code so it never reappears
          ST.setVal("activeLeagueCode",null);
          lsDel("ipl_lg_"+lgCode);
        }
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
      const rawStats=await loadSeasonStats();
      setSeasonStats(computeSeasonStats(rawStats));

      // ── Step 6b: Load season player pts for team picker ──────────────────
      try{
        const spr=await fetch("/api/season-player-pts");
        if(spr.ok){const spd=await spr.json();if(spd?.totals)setSeasonPlayerPts(spd.totals);}
      }catch{}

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
    // Load current stats from fixed global key (aggregates all matches across all leagues)
    const raw=await loadSeasonStats();
    // Register this match as "known"
    raw.knownMatches=raw.knownMatches||{};
    raw.knownMatches[lg.matchId]={title,leagueCode:lg.code,done};
    raw.players=raw.players||{};
    // Rank teams (tie-aware: shared rank + pooled prize split)
    const ranked=[...lg.teams].sort((a,b)=>(b.points||0)-(a.points||0));
    // Use chronoMid, not the raw mid number: out-of-order ids (sentinel 999 sorts
    // before the lock; mids 48/57/62 are numerically < 68 but chronologically
    // after it) must be classed by true date so the pool size matches how many
    // owners were in the league (= owed an entry fee) that match. Post-lock
    // matches always use the fixed 6-player pool even when someone is a no-show.
    const tcForPrize=chronoMid(lg.matchId)>=chronoMid(SEASON_LOCK_MID)?SEASON_TEAM_COUNT:(ranked.length||5);
    const dist=distributePrizesWithTies(ranked,tcForPrize,lg.matchId);
    ranked.forEach((team,i)=>{
      const name=normalizeOwner(team.ownerName); // normalize casing to prevent duplicate rows
      if(!raw.players[name])raw.players[name]={matches:{}};
      raw.players[name].matches=raw.players[name].matches||{};
      // Always keep latest teamName at player level — available even with 0 matches played
      // Store display name exactly like standings: teamName || ownerName
      raw.players[name].teamName=team.teamName||normalizeOwner(team.ownerName);
      // Never overwrite a manually-locked entry
      if(raw.players[name].matches[lg.matchId]?._manualOverride)return;
      raw.players[name].matches[lg.matchId]={
        pts:team.points||0,rank:dist[i].rank,title,done,
        leagueCode:lg.code,teamName:team.teamName,
        captain:team.captain,vc:team.vc,joined:true,
        // Lock match at fixed season size so prize stays 30/15/10/5/0/0
        // even when fewer than 6 owners actually joined this match. Classed by
        // chronoMid so out-of-order ids (999 / 48 / 57 / 62) get the right era.
        _teamCount:chronoMid(lg.matchId)>=chronoMid(SEASON_LOCK_MID)?SEASON_TEAM_COUNT:undefined,
        // Persist tie-split prize so computeSeasonStats reads it directly
        // instead of recomputing from rank (which would lose the split).
        _prizeAmt:dist[i].prize,
        updatedAt:Date.now()
      };
    });
    await saveSeasonStats(raw);
    setSeasonStats(computeSeasonStats(raw));
  }

  /* Remove a player from season stats permanently */
  async function deleteSeasonPlayer(name){
    const raw=await loadSeasonStats();
    const nk=normalizeOwner(name);
    // Delete both the normalized and original key to ensure stale variants are removed
    delete raw.players[name];
    if(nk!==name)delete raw.players[nk];
    await saveSeasonStats(raw);
    setSeasonStats(computeSeasonStats(raw));
    if(viewingPlayer===name||viewingPlayer===nk)setViewingPlayer(null);
  }
  async function deleteSeasonMatch(matchId){
    const raw=await loadSeasonStats();
    const key=String(matchId);
    delete raw.knownMatches[key];
    Object.values(raw.players||{}).forEach(pl=>{if(pl.matches?.[key])delete pl.matches[key];});
    await saveSeasonStats(raw);
    setSeasonStats(computeSeasonStats(raw));
  }
  async function clearAllSeasonData(){
    const empty={players:{},knownMatches:{}};
    await saveSeasonStats(empty);
    setSeasonStats(computeSeasonStats(empty));
    setViewingPlayer(null);
  }
  async function doDriveBackup(){
    setBackupLoading(true);setBackupMsg("");
    try{
      const r=await api("/api/backup/drive",{method:"POST"});
      const d=await r.json();
      if(d.success)setBackupMsg("✓ Backed up: "+d.files.join(", "));
      else setBackupMsg("✗ "+(d.error||"Upload failed"));
    }catch(e){setBackupMsg("✗ "+e.message);}
    setBackupLoading(false);
    setTimeout(()=>setBackupMsg(""),6000);
  }
  async function editPlayerMatchPts(playerName,matchId,newPts){
    const raw=await loadSeasonStats();
    const key=String(matchId);
    if(raw.players?.[playerName]?.matches?.[key]){
      raw.players[playerName].matches[key].pts=Number(newPts);
      raw.players[playerName].matches[key]._manualOverride=true; // lock against auto-rebuild
    }
    await saveSeasonStats(raw);
    setSeasonStats(computeSeasonStats(raw));
  }
  async function editPlayerMatchRank(playerName,matchId,newRank){
    const raw=await loadSeasonStats();
    const key=String(matchId);
    if(raw.players?.[playerName]?.matches?.[key]){
      raw.players[playerName].matches[key].rank=Number(newRank);
      raw.players[playerName].matches[key]._manualOverride=true; // lock against auto-rebuild
    }
    await saveSeasonStats(raw);
    setSeasonStats(computeSeasonStats(raw));
  }
  async function deletePlayerMatch(playerName,matchId){
    const raw=await loadSeasonStats();
    const key=String(matchId);
    if(raw.players?.[playerName]?.matches?.[key])delete raw.players[playerName].matches[key];
    await saveSeasonStats(raw);
    setSeasonStats(computeSeasonStats(raw));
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
    if(league)ST.setVal("activeLeagueCode",league.code);
    setDrillTeam(null);
  },[league?.code]);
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

  /* Pre-fill league form owner with logged-in username */
  useEffect(()=>{
    if(loggedInUser)setLgForm(f=>({...f,owner:f.owner||loggedInUser}));
  },[loggedInUser]);

  /* Auto-save team to server whenever selection changes — debounced 800ms.
     Also syncs to the league record so Standings always reflects the latest
     picks regardless of which phase the user is in (live or pick). Without
     this, changes made in "live" phase before lock time only reached the
     personal team record, not the league — causing standings to show stale
     player selections. */
  const autoSaveTimer=useRef(null);
  useEffect(()=>{
    if(!hasBooted.current||!match||!loggedInUser)return;
    clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current=setTimeout(()=>{
      const data={teamName,selected:sel,captain:cap,vc,savedAt:Date.now()};
      ST.save(match.m,data);
      // Keep savedTeams in sync so openMatch() doesn't reload a stale explicit-save
      // and overwrite the latest auto-save when the user navigates away and back
      setSavedTeams(p=>({...p,[match.m]:data}));
      // Sync to league entry as long as the match hasn't actually started yet
      // (rain delays past the scheduled time should NOT block edits)
      if(league&&myOwnerName&&league.matchId===match.m&&!isLockedLive(match,matchStatus)){
        const upd={...league,teams:league.teams.map(t=>
          t.ownerName===myOwnerName
            ?{...t,teamName,captain:cap,vc,selected:sel,lastUpdated:Date.now()}
            :t
        )};
        LG.save(upd);
        setLeague(upd);
      }
    },800);
    return()=>clearTimeout(autoSaveTimer.current);
  },[sel,cap,vc,teamName,match?.m,loggedInUser,matchStatus]);

  /* Auto-expand active league in Standings when it changes */
  useEffect(()=>{
    if(league?.code){
      setExpandedLeagues(prev=>{
        if(prev.has(league.code))return prev;
        const next=new Set(prev);next.add(league.code);return next;
      });
    }
  },[league?.code]);

  /* Fetch prediction data whenever a league is expanded.
     Always re-fetch on expand (no dedup gate) so transient errors or pre-match
     empty snapshots don't leave the FE permanently stuck on "No predictions made".
     We do throttle to once per 10s per code to avoid spam if React re-renders. */
  useEffect(()=>{
    for(const code of expandedLeagues){
      const last=predFetchedRef.current.get?.(code)||0;
      const now=Date.now();
      if(now-last<10000)continue; // throttle
      // Pass matchId so backend can detect if a new match started (same teams, new game)
      const lg=allLocalLeagues.find(l=>l.code===code);
      const mid=lg?.matchId??"";
      fetch("/api/pred/"+code+(mid?"?matchId="+encodeURIComponent(mid):""),{cache:"no-store"}).then(r=>r.ok?r.json():null).then(d=>{
        if(d){
          setPredMap(m=>({...m,[code]:d}));
          predFetchedRef.current.set?.(code,Date.now());
        }
      }).catch(()=>{});
    }
  },[expandedLeagues,allLocalLeagues]);

  /* Boot prefetch: as soon as we know the user's leagues, fetch pred data for
     any league whose match is today or within the last 2 days. This way the
     "No predictions made" empty state never shows just because the user hasn't
     expanded the card yet. */
  useEffect(()=>{
    if(!allLocalLeagues||allLocalLeagues.length===0)return;
    const todayStr=getTodayStr();
    const months=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    const y=new Date(); y.setDate(y.getDate()-1);
    const yStr=months[y.getMonth()]+" "+String(y.getDate()).padStart(2,"0");
    const recent=new Set();
    SC.forEach(s=>{ if(s.d===todayStr||s.d===yStr)recent.add(s.m); });
    allLocalLeagues.forEach(lg=>{
      if(!lg?.code||!recent.has(lg.matchId))return;
      const mid=lg.matchId??"";
      fetch("/api/pred/"+lg.code+(mid?"?matchId="+encodeURIComponent(mid):""),{cache:"no-store"}).then(r=>r.ok?r.json():null).then(d=>{
        if(d)setPredMap(m=>({...m,[lg.code]:d}));
      }).catch(()=>{});
    });
  },[allLocalLeagues]);

  /* Batch-fetch pred records for all known matches when Season tab opens.
     We re-fetch any pred whose result is still null on every tab open — late-
     completing matches (e.g. result settles 5–6h after start) won't otherwise
     show up in the accuracy chart until a full page reload. We only add a code
     to predFetchedRef once its result is resolved, so resolved matches don't
     re-hit the network. */
  useEffect(()=>{
    if(tab!==3)return;
    const km=seasonStats.knownMatches||{};
    Object.values(km).forEach((info)=>{
      const code=info?.leagueCode;
      if(!code)return;
      const cached=predMap[code];
      // Skip only if we've already resolved this code (or it's locally known to have a result)
      if(predFetchedRef.current.has(code) && cached?.result)return;
      // Probe again — but don't add to predFetchedRef until we actually have a result
      fetch("/api/pred/"+code,{cache:"no-store"}).then(r=>r.ok?r.json():null).then(pd=>{
          if(pd){
            setPredMap(m=>({...m,[code]:pd}));
            if(pd.result)predFetchedRef.current.set(code,Date.now()); // resolved → stop probing
            // Auto-resolve winner if null and match completed
            if(pd.result===null && !resultAutoSavedRef.current.has(code)){
              fetch("/api/scores/"+code).then(r=>r.ok?r.json():null).then(d=>{
                if(d?.resultText){
                  // Find t1/t2 from pd, or seasonStats.knownMatches info, or allLocalLeagues fallback
                  const t1=pd.t1||info.t1||allLocalLeagues.find(l=>l.code===code)?.t1;
                  const t2=pd.t2||info.t2||allLocalLeagues.find(l=>l.code===code)?.t2;
                  // If still missing, check SC (if matchId is known)
                  let fT1=t1, fT2=t2;
                  if(!fT1 || !fT2){
                    const matchId = info.matchId || allLocalLeagues.find(l=>l.code===code)?.matchId;
                    const scm = SC.find(s=>s.m===matchId);
                    if(scm){ fT1=fT1||scm.t1; fT2=fT2||scm.t2; }
                  }
                  const winner=parseWinner(d.resultText, fT1, fT2);
                  if(winner){
                    resultAutoSavedRef.current.add(code);
                    setMatchResult(code, winner);
                  }
                }
              }).catch(()=>{});
            }
          }
        }).catch(()=>{});
    });
  },[tab,seasonStats]);

  /* Tournament winner forecast — fetch when Season tab opens, refresh after 6h */
  useEffect(()=>{
    if(tab!==0)return;
    const SIX_H=6*3600*1000;
    if(Date.now()-winForecastFetchedRef.current<SIX_H&&winForecast)return;
    // Compute remaining matches from SC: not completed, not started, dedupe rescheduled fixtures by team-pair+venue within 14 days
    const upcoming=SC.filter(s=>!isCompleted(s)&&!isStarted(s))
      .sort((a,b)=>startUTC(a).getTime()-startUTC(b).getTime());
    const pairSeen=new Map();
    const leagueRemaining=upcoming.filter(m=>{
      const key=[m.t1,m.t2].sort().join("-")+"@"+(m.v||"");
      const t=startUTC(m).getTime(),prev=pairSeen.get(key);
      if(prev!==undefined&&Math.abs(t-prev)<14*86400000)return false;
      pairSeen.set(key,t);return true;
    }).length;
    // Add playoff games (Qualifier 1 + Eliminator + Qualifier 2 + Final) — these
    // aren't in SC because the participating teams are TBD until the league
    // table closes, but they're real matches everyone will join. Drop to 0
    // once the league phase is complete and we move into playoff scheduling.
    const PLAYOFF_REMAINING = leagueRemaining > 0 ? 4 : 0;
    const remaining = leagueRemaining + PLAYOFF_REMAINING;
    fetch("/api/season/win-forecast/"+SEASON_KEY+"?remaining="+remaining)
      .then(r=>r.ok?r.json():null)
      .then(d=>{if(d&&d.leader){setWinForecast(d);winForecastFetchedRef.current=Date.now();}})
      .catch(()=>{});
  },[tab,winForecast]);

  /* Fetch all leagues from server for the quick-switch panel — runs when active league changes */
  useEffect(()=>{
    (async()=>{
      try{
        const r=await api("/api/leagues/all");
        if(r.ok){
          const srvLeagues=await r.json();
          if(Array.isArray(srvLeagues)){
            setAllLocalLeagues(srvLeagues); // trust DB even if empty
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
  const rc=useMemo(()=>{const c={WK:0,BAT:0,AR:0,BWL:0};sel.forEach(p=>{if(c[p.r]!==undefined)c[p.r]++;});return c;},[sel]);
  const valErrs=useMemo(()=>{const e=[];if(sel.length!==11)e.push("Select "+(11-sel.length)+" more");if(rc.WK<1)e.push("Need at least 1 Wicket Keeper");if(rc.AR<1)e.push("Need at least 1 All Rounder");if(!cap)e.push("Pick Captain");if(!vc)e.push("Pick VC");return e;},[sel,cap,vc,rc]);
  // Fuzzy pStats lookup: exact match first, then last-name + first-3-letters match.
  // Requires last name AND first 3 letters to match — prevents "Swapnil Singh"
  // colliding with "Abhinandan Singh" (swa≠abh) while still catching "Phil"→"Philip".
  const pStatsKeysGlobal=Object.keys(pStats);
  function fuzzyPStats(name){
    if(!name||typeof name!=="string")return {};
    if(pStats[name]!==undefined)return pStats[name]??{};
    const ws=n=>(typeof n==="string"?n.trim().toLowerCase().split(/\s+/):[]);
    const lN=n=>ws(n).slice(-1)[0]||"";
    const f3=n=>(typeof n==="string"?n.trim().toLowerCase().slice(0,3):"");
    const f1=n=>(typeof n==="string"?n.trim().toLowerCase()[0]||"":"");
    const last=lN(name),first3=f3(name),first1=f1(name);
    if(!last)return {};
    // 1. Last name + first 3 chars
    const ms1=pStatsKeysGlobal.filter(k=>lN(k)===last&&f3(k)===first3);
    if(ms1.length===1)return pStats[ms1[0]]??{};
    // 2. Last name + first initial (handles "A Mhatre" ↔ "Ayush Mhatre")
    const ms2=pStatsKeysGlobal.filter(k=>lN(k)===last&&f1(k)===first1);
    if(ms2.length===1)return pStats[ms2[0]]??{};
    // 3. All words of squad name appear in API name (handles "Auqib Nabi" ↔ "Auqib Nabi Dar")
    const myW=ws(name);
    const ms3=pStatsKeysGlobal.filter(k=>myW.every(w=>ws(k).includes(w)));
    if(ms3.length===1)return pStats[ms3[0]]??{};
    // 4. Last name within 1-char edit distance + first 3 chars match.
    //    Handles single-letter spelling typos in our squad data, e.g.
    //    "Yash Raj Punia" (squad) vs "Yash Raj Punja" (Cricbuzz feed).
    //    Without this, the typo silently strips all of that player's
    //    runs/wickets/catches from the owner's points.
    const ed1=(a,b)=>{
      if(a===b)return true;
      const la=a.length,lb=b.length;
      if(Math.abs(la-lb)>1)return false;
      let i=0,j=0,edits=0;
      while(i<la&&j<lb){
        if(a[i]===b[j]){i++;j++;}
        else{edits++;if(edits>1)return false;
          if(la===lb){i++;j++;}else if(la>lb){i++;}else{j++;}}
      }
      if(i<la||j<lb)edits++;
      return edits<=1;
    };
    // Require last name length > 3 to avoid short-surname collisions
    // (e.g. "Khan" vs "Chan"). Reserve this fallback for typo-class diffs.
    const ms4=last.length>3
      ?pStatsKeysGlobal.filter(k=>f3(k)===first3&&lN(k).length>3&&ed1(lN(k),last))
      :[];
    if(ms4.length===1)return pStats[ms4[0]]??{};
    return {};
  }
  function getPts(n){const{base,log}=calcPts(fuzzyPStats(n));const isCap=n===cap,isVC=n===vc;return{total:applyMul(base,isCap,isVC),base,log,isCap,isVC};}
  const teamTotal=useMemo(()=>sel.reduce((s,p)=>s+getPts(p.n).total,0),[sel,pStats,cap,vc]);
  const costUSD=useMemo(()=>((tokens.in*3+tokens.out*15)/1e6).toFixed(4),[tokens]);

  /* League computed */
  const leagueRanked=useMemo(()=>league?[...league.teams].sort((a,b)=>b.points-a.points):[],[league]);
  const myRank=useMemo(()=>leagueRanked.findIndex(t=>t.ownerName===myOwnerName)+1,[leagueRanked,myOwnerName]);

  /* Lock timer + league countdown ticker */
  useEffect(()=>{
    if(!match){setLockSecs(null);setLocked(false);return;}
    const tick=()=>{
      const lk=isLockedLive(match,matchStatus); // lock at ACTUAL match start (rain-safe)
      setLocked(lk);
      setLgMatchSecs(secsToStart(match)); // keeps league tab countdown live
      if(phase!=="live")setLockSecs(secsLeft(match)); // only show countdown outside live view
    };
    tick();lockRef.current=setInterval(tick,1000);return()=>clearInterval(lockRef.current);
  },[match,phase,matchStatus]);

  /* Team actions */
  function toggle(player){
    if(locked)return;
    const inTeam=sel.find(p=>p.n===player.n);
    if(inTeam){setSel(s=>s.filter(p=>p.n!==player.n));if(cap===player.n)setCap(null);if(vc===player.n)setVC(null);setErr("");return;}
    if(sel.length>=11){setErr("Already 11 players.");return;}
    if(sel.filter(p=>p.team===player.team).length+1>7){setErr("Max 7 from "+player.team+".");return;}
    setSel(s=>[...s,player]);setErr("");
  }
  function toggleCap(n){if(locked)return;if(vc===n)setVC(null);setCap(c=>c===n?null:n);}
  function toggleVC(n){if(locked)return;if(cap===n)setCap(null);setVC(v=>v===n?null:n);}
  async function openMatch(s){
    setMatch(s);setRoleTab("ALL");setTeamTab("ALL");setSortBy("cr");setConfirmClear(false);setErr("");setXiFilter(false);setExpanded(null);
    // Reset matchStatus when switching matches — otherwise yesterday's "Complete"
    // status sticks and isLockedLive() will lock the new match before it starts.
    // For a not-yet-started match, "Not Started" is the correct initial status.
    setMatchStatus(isStarted(s)?"":"Not Started");
    // 1. Try in-memory cache first (fastest)
    // 2. Try server DB (requires auth session)
    // 3. Fallback: check league entry for this match (works cross-device even without ST key)
    let saved=savedTeams[s.m]||(await ST.load(s.m));
    if(!saved?.selected?.length){
      // ST.load failed — try restoring from league entry (league data is always in DB)
      const lgEntry=league?.matchId===s.m
        ?league.teams?.find(t=>t.ownerName===myOwnerName||t.teamName===teamName)
        :null;
      if(lgEntry?.selected?.length){
        saved={selected:lgEntry.selected,captain:lgEntry.captain,vc:lgEntry.vc};
        // Backfill ST so next load is faster
        ST.save(s.m,{...saved,teamName,savedAt:Date.now()});
      }
    }
    if(saved?.selected?.length){
      setSel(saved.selected);setCap(saved.captain||null);setVC(saved.vc||null);
      // If user already has a team in a league for this match, go straight to live view
      const alreadyInLeague=league?.matchId===s.m&&league.teams?.some(t=>t.ownerName===myOwnerName);
      setPhase(alreadyInLeague?"live":"pick");
    } else {
      setSel([]);setCap(null);setVC(null);
      setPhase("pick");
    }
    // teamName is global — never reset it per match
  }
  function saveTeam(navigateAfter=false){
    if(!match)return;
    // Validation parity with createLeague/startLive — never persist a partial team.
    // Without this guard, hitting "Save" with sel.length<11 would overwrite the
    // user's league entry (line ~1500) with a partial roster and freeze their score.
    if(sel.length!==11||!cap||!vc){
      setErr(sel.length!==11?"Pick all 11 players first ("+(11-sel.length)+" missing).":!cap?"Pick a Captain first.":"Pick a Vice Captain first.");
      return;
    }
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
    // Navigate after an explicit Save button press (not when called from startLive)
    if(navigateAfter){
      const alreadyInLeague=league?.matchId===match.m&&league.teams?.some(t=>t.ownerName===myOwnerName);
      if(alreadyInLeague){setTab(1);setLgView("home");}
      else setPhase("home");
    }
  }
  function clearTeam(){setSel([]);setCap(null);setVC(null);setConfirmClear(false);if(match){setSavedTeams(p=>{const n={...p};delete n[match.m];return n;});setSavedIds(ids=>ids.filter(id=>id!==match.m));ST.del(match.m);}}
  /* Fetch playing XI from CricAPI matchinfo, map to our squad names via matchName.
     Results are cached by matchId so navigation away and back doesn't re-fetch. */
  async function fetchXI(){
    if(!match||loadingXI)return;
    const cKey=match.m;
    // Only short-circuit when we already have XI data. If a previous attempt found
    // nothing (pre-toss check), allow the user to retry once the lineup is announced.
    if(xiInfo[cKey]?.isPlaying)return;
    setLoadingXI(true);
    try{
      const mid=matchIdRef.current||"";
      const url="/api/cricapi/matchinfo?t1="+match.t1+"&t2="+match.t2+(mid?"&mid="+encodeURIComponent(mid):"");
      const r=await api(url);
      if(r.ok){
        const d=await r.json();
        const t1Xi=(d.players?.[match.t1]||[]).map(p=>p.name);
        const t2Xi=(d.players?.[match.t2]||[]).map(p=>p.name);
        const t1Sub=(d.subs?.[match.t1]||[]).map(p=>p.name);
        const t2Sub=(d.subs?.[match.t2]||[]).map(p=>p.name);
        const xiNames=[...t1Xi,...t2Xi];
        const subNames=[...t1Sub,...t2Sub];
        if(xiNames.length>0){
          // isPlaying maps our squad name → "xi" | "sub" | false using matchName (fuzzy)
          const isPlaying=sqName=>{
            if(xiNames.some(n=>matchName(n,sqName)))return "xi";
            if(subNames.some(n=>matchName(n,sqName)))return "sub";
            return false;
          };
          const toss=d.tossWinner&&d.tossChoice?d.tossWinner+" chose to "+d.tossChoice:"";
          // Prefer backend's xiSource label when present, else infer from booleans
          const src=d.xiSource==="cricbuzz"?"Cricbuzz":d.xiSource==="scorecard"?"Scorecard":(d.xiFromCricbuzz?"Cricbuzz":d.xiFromScorecard?"Scorecard":"Match Info");
          setXiInfo(prev=>({...prev,[cKey]:{isPlaying,count:xiNames.length,subCount:subNames.length,toss,source:src,loaded:true}}));
          setXiFilter(true); // auto-enable filter when XI is available
        } else {
          // XI not available yet (pre-toss). Mark loaded so we show the yellow banner,
          // but DON'T set isPlaying so the button stays clickable for a retry.
          setXiInfo(prev=>({...prev,[cKey]:{isPlaying:null,count:0,toss:"",source:"",loaded:true}}));
        }
      } else {
        setXiInfo(prev=>({...prev,[cKey]:{isPlaying:null,count:0,toss:"",source:"",loaded:true}}));
      }
    }catch(e){
      setXiInfo(prev=>({...prev,[cKey]:{isPlaying:null,count:0,toss:"",source:"",loaded:true}}));
    }
    setLoadingXI(false);
  }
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
  function getAutoFetchIntervalMs(){
    // Standings auto-refresh: based on over count stored in currentOvRef
    const ov=currentOvRef.current||0;
    if(ov<10)return 10*60*1000;  // overs 0-10 → 10 min
    if(ov<15)return 5*60*1000;   // overs 11-15 → 5 min
    return 3*60*1000;            // overs 16-20 → 3 min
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
      const{text,ti,to}=await fetchLive(match,sel.map(p=>p.n),matchIdRef.current,league?.code);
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
            const lm2=SC.find(s=>s.m===league.matchId);
            try{fetch("/api/scores/"+league.code,{method:"POST",headers:{"Content-Type":"application/json"},
              body:JSON.stringify({players:data.players,matchStatus:data.matchStatus||"",score:data.score||"",resultText:data.resultText||"",matchId:data.matchId||matchIdRef.current||null})});}catch{}
            // Auto-save prediction result when match complete
            if(data.resultText&&lm2&&!resultAutoSavedRef.current.has(league.code)){
              const winner=parseWinner(data.resultText,lm2.t1,lm2.t2);
              if(winner){resultAutoSavedRef.current.add(league.code);setMatchResult(league.code,winner);}
            }
          }
        }
      }
      setLastUpd(new Date());
      setErr(""); // clear any previous error on success
      retryRef.current=0;
      // Push points to league — compute fresh from latest pStats, not stale teamTotal
      if(league&&myOwnerName){
        // Recalculate total fresh with the new pStats we just got
        // Use fuzzy match: CricAPI may return "Philip Salt" when squad has "Phil Salt"
        const newPlayers=data?.players||{};
        const newKeys=Object.keys(newPlayers);
        const lN2=n=>n.trim().split(" ").slice(-1)[0].toLowerCase();
        const f3c2=n=>n.trim().toLowerCase().slice(0,3);
        const fuzzy2=n=>{
          if(newPlayers[n]!==undefined)return newPlayers[n];
          // Last name + first-3-letters (swa≠abh prevents Singh false positives)
          const ms2=newKeys.filter(k=>lN2(k)===lN2(n)&&f3c2(k)===f3c2(n));
          return ms2.length===1?newPlayers[ms2[0]]:undefined;
        };
        const freshTotal=sel.reduce((sum,p)=>{
          const{base}=calcPts(fuzzy2(p.n)||fuzzyPStats(p.n));
          return sum+applyMul(base,p.n===cap,p.n===vc);
        },0);
        const upd={...league,teams:league.teams.map(t=>t.ownerName===myOwnerName?{...t,points:freshTotal,lastUpdated:Date.now()}:t)};
        LG.save(upd);setLeague(upd);
        // Season tab is independent — use ⚡ in Season tab to rebuild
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
  /* Auto-refresh league standings on Standings tab */
  const lgRefreshRef=useRef(null);
  const stdCdRef=useRef(null);
  const lgVisCleanupRef=useRef(null);
  useEffect(()=>{
    clearTimeout(autoFetchRef.current);
    if(tab===2&&league){
      // Pull fresh league from server immediately
      LG.refresh(league.code).then(f=>{if(f)setLeague(f);}).catch(()=>{});
      const lm=SC.find(s=>s.m===league.matchId);
      const live=lm?isActuallyLive(lm):false;
      const isDone=lm?isCompleted(lm):false;
      // Load cached scores from DB (already saved by a previous manual fetch)
      fetch("/api/scores/"+league.code).then(r=>r.ok?r.json():null).then(d=>{
        if(d?.players&&Object.keys(d.players).length>0){
          setPStats(d.players);
          if(d.score)currentOvRef.current=parseCurrentOvers(d.score);
          if(d?.matchId)matchIdRef.current=d.matchId;
        }
        // Auto-save prediction result from stored resultText
        if(d?.resultText&&lm&&!resultAutoSavedRef.current.has(league.code)){
          const winner=parseWinner(d.resultText,lm.t1,lm.t2);
          if(winner){resultAutoSavedRef.current.add(league.code);setMatchResult(league.code,winner);}
        }
      }).catch(()=>{});
      // Polling policy:
      //   • Match COMPLETED → no interval at all. Result is final, nothing changes.
      //     Visibility-change still fires one refresh when the user returns (free safety net).
      //   • Pre-match / live → poll every 30s to pick up new joiners and other users' synced scores.
      const interval=isDone?0:30*1000;
      // Single tick — extracted so visibilitychange can call it on tab-return.
      const tickStandings=async()=>{
        // Skip ALL network work when tab is hidden — user isn't looking, so
        // there's no need to burn compute or hit /api/scores. They get fresh
        // data the moment they bring the tab forward (visibilitychange below).
        if(typeof document!=="undefined"&&document.visibilityState!=="visible")return;
        const f=await LG.refresh(league.code);
        if(f)setLeague(f);
        else if(f===null){
          // null = server returned 404 (league deleted) — clear it from all state
          setLeague(null);
          setAllLocalLeagues(prev=>prev.filter(l=>l.code!==league.code));
        }
        // Also refresh full league list so new joiners appear immediately
        api("/api/leagues/all").then(r=>r.ok?r.json():null).then(d=>{if(Array.isArray(d))setAllLocalLeagues(d);}).catch(()=>{});
        fetch("/api/scores/"+league.code).then(r=>r.ok?r.json():null).then(d=>{
          if(d?.players&&Object.keys(d.players).length>0)setPStats(d.players);
          if(d?.resultText&&lm&&!resultAutoSavedRef.current.has(league.code)){
            const winner=parseWinner(d.resultText,lm.t1,lm.t2);
            if(winner){resultAutoSavedRef.current.add(league.code);setMatchResult(league.code,winner);}
          }
        }).catch(()=>{});
      };
      if(interval>0)lgRefreshRef.current=setInterval(tickStandings,interval);
      // When the user returns to the tab, fire one immediate refresh so they
      // see fresh data without waiting up to `interval` ms for the next tick.
      const onVis=()=>{if(document.visibilityState==="visible")tickStandings();};
      document.addEventListener("visibilitychange",onVis);
      lgVisCleanupRef.current=()=>document.removeEventListener("visibilitychange",onVis);
      // Auto CricAPI fetch removed — scores are fetched manually by users only
      // 1-second countdown ticker for upcoming match
      if(lm&&!isStarted(lm)){
        setStdCountdown(secsToStart(lm));
        stdCdRef.current=setInterval(()=>setStdCountdown(secsToStart(lm)),1000);
      } else {
        setStdCountdown(null);
      }
    }
    return()=>{
      if(lgVisCleanupRef.current){lgVisCleanupRef.current();lgVisCleanupRef.current=null;}
      clearInterval(lgRefreshRef.current);clearInterval(stdCdRef.current);clearTimeout(autoFetchRef.current);
    };
  },[tab,league?.code]);

  /* Rebuild season stats from ALL leagues in the DB — runs once per session when Season tab opens */
  // Normalize owner names to Title Case to prevent duplicates like "Texas kings" vs "Texas Kings"
  function normalizeOwner(n){
    return(n||"").trim().split(" ").map(w=>w?w.charAt(0).toUpperCase()+w.slice(1).toLowerCase():"").join(" ");
  }

  async function rebuildSeasonFromAllLeagues(){
    setSeasonLoading(true);setSeasonMsg("");
    try{
      // First pass: ask the server to recompute every league's stored points
      // using current score:CODE (or best-overlap raw_scorecard:* as fallback).
      // This heals any league whose score record got corrupted (e.g. Playing XI
      // lineup with null stats overwriting a real scorecard). Without this step
      // ⚡ just reads the broken cached points and shows everyone tied at 50.
      try{
        const pre=await fetch("/api/leagues/all");
        if(pre.ok){
          const codes=(await pre.json()).map(l=>l.code).filter(Boolean);
          await Promise.all(codes.map(c=>
            fetch(`/api/league/${c}/recompute`,{method:"POST"}).catch(()=>null)
          ));
        }
      }catch{/* non-fatal — fall through to plain read below */}
      const r=await fetch("/api/leagues/all",{cache:"no-store"});
      if(!r.ok)return;
      const allLeagues=await r.json();
      // Build from scratch from DB leagues only.
      // Only preserve manually-overridden entries from existing stats.
      const existing=await loadSeasonStats();
      const manualOverrides={};
      Object.entries(existing.players||{}).forEach(([k,v])=>{
        Object.entries(v.matches||{}).forEach(([mid,m])=>{
          if(m._manualOverride){
            const nk=normalizeOwner(k);
            if(!manualOverrides[nk])manualOverrides[nk]={matches:{}};
            manualOverrides[nk].matches[mid]=m;
          }
        });
      });
      const raw={players:{...manualOverrides},knownMatches:{}};
      let changed=true;

      // Group leagues by matchId — merge all leagues for the same match before ranking.
      // This prevents two leagues for the same match giving different people rank=1.
      const byMatch=new Map();
      allLeagues.forEach(lg=>{
        if(!lg.matchId||!lg.teams?.length)return;
        // Only include matches that have already started — exclude upcoming/future matches
        const lmCheck=SC.find(s=>s.m===lg.matchId);
        if(!lmCheck||!isStarted(lmCheck))return;
        if(!byMatch.has(lg.matchId))byMatch.set(lg.matchId,{teams:new Map(),title:lg.matchTitle||lg.name||("Match "+lg.matchId),leagueCode:lg.code});
        const entry=byMatch.get(lg.matchId);
        // Merge teams — keep highest points per player across all leagues for this match
        lg.teams.forEach(t=>{
          const key=normalizeOwner(t.ownerName);
          const existing=entry.teams.get(key);
          if(!existing||(t.points||0)>(existing.points||0)){
            entry.teams.set(key,{...t,ownerName:key});
          }
        });
      });

      // Now rank each matchId globally across all merged participants
      // (tie-aware: shared rank + pooled prize split).
      byMatch.forEach((entry,matchId)=>{
        const allTeams=[...entry.teams.values()];
        const ranked=allTeams.sort((a,b)=>(b.points||0)-(a.points||0));
        const key=matchId;
        if(!raw.knownMatches[key]){
          raw.knownMatches[key]={title:entry.title,leagueCode:entry.leagueCode,done:true};
          changed=true;
        }
        // Class by chronoMid (true date), NOT raw mid number. Rescheduled ids
        // (sentinel 999 = Apr 19 pre-lock; 48/57/62 numerically < 68 but played
        // after May 03) must use their real era so the pool size matches how many
        // owners owed an entry fee that match. This MUST match the single-match
        // path (updateSeasonStatsFromLeague) or this full-rebuild re-corrupts them.
        const tcForPrize=chronoMid(matchId)>=chronoMid(SEASON_LOCK_MID)?SEASON_TEAM_COUNT:(ranked.length||5);
        const dist=distributePrizesWithTies(ranked,tcForPrize,matchId);
        ranked.forEach((team,i)=>{
          const name=normalizeOwner(team.ownerName);
          if(!raw.players[name])raw.players[name]={matches:{}};
          // Store display name exactly like standings: teamName || ownerName
          raw.players[name].teamName=team.teamName||normalizeOwner(team.ownerName);
          const existingMatch=raw.players[name].matches[key];
          if(existingMatch?._manualOverride)return;
          raw.players[name].matches[key]={
            pts:team.points||0,rank:dist[i].rank,title:entry.title,done:true,
            leagueCode:entry.leagueCode,teamName:team.teamName,joined:true,
            _teamCount:chronoMid(matchId)>=chronoMid(SEASON_LOCK_MID)?SEASON_TEAM_COUNT:undefined,
            _prizeAmt:dist[i].prize,
          };
          changed=true;
        });
      });
      // Re-seed historical April matches (PUB001-015) into both knownMatches
      // AND player.matches. The sync above only walks /api/leagues/all, which
      // never includes the hardcoded HIST_MATCH_LIST seeds. Without this step
      // knownMatches loses those 12 mids → entryFee (= obligated * ENTRY_FEE)
      // skips them → HIST prize money (₹600 total) lands without any matching
      // fees → everyone shows phantom positive profit. mergeHistoricalData is
      // idempotent: it skips any HIST mid already in knownMatches.
      const merged=mergeHistoricalData(raw);
      await saveSeasonStats(merged);
      setSeasonStats(computeSeasonStats(merged));
      setSeasonMsg("✓ Season data updated");
      setTimeout(()=>setSeasonMsg(""),3000);
    }catch(e){setSeasonMsg("Fetch failed. Try again.");}
    finally{setSeasonLoading(false);}
  }

  // Season tab: manual fetch only — no auto-trigger

  useEffect(()=>{
    if(phase!=="live"){clearInterval(liveRef.current);clearInterval(cdRef.current);return;}
    // 1-second ticker — display only (countdown to start). No interval auto-fetch here.
    cdRef.current=setInterval(()=>{
      if(match&&!isStarted(match)){
        setStartSecs(secsToStart(match));
        setLgMatchSecs(secsToStart(match));
      } else if(match&&isStarted(match)&&matchStatus==="Not Started"){
        // Match just flipped to started — fire one immediate fetch
        setMatchStatus("");
        refreshRef.current&&refreshRef.current();
      }
    },1000);
    // Daily auto-fetch at 6 AM ET = 10:00 UTC (EDT, Apr–May IPL season)
    const msUntil6ET=()=>{
      const now=new Date();
      const t=new Date();
      t.setUTCHours(10,0,0,0); // 06:00 ET (EDT = UTC-4)
      if(t<=now)t.setUTCDate(t.getUTCDate()+1);
      return Math.max(0,t-now);
    };
    const dailyTimer=setTimeout(()=>refreshRef.current&&refreshRef.current(),msUntil6ET());
    return()=>{clearInterval(liveRef.current);clearInterval(cdRef.current);clearTimeout(dailyTimer);};
  },[phase,match,matchStatus]);

  /* Public league per-match auto-join */
  async function joinPublicLeague(m){
    if(!m)return;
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
    // Already in?
    const already=lg.teams.find(t=>t.ownerName===owner);
    if(already){setLeague(lg);setMyOwnerName(owner);setTab(2);setLgLoading(false);return;}
    // Determine team to use
    let joinSel=sel,joinCap=cap,joinVc=vc,joinTotal=teamTotal;
    if(isStarted(m)){
      // Match started — must use saved team from DB (team was locked at kickoff)
      const saved=await ST.load(m.m);
      if(!saved||!saved.selected||saved.selected.length!==11){
        setLgErr("Match started. Build & save your XI for this match in the Team tab first, then come back.");
        setLgLoading(false);return;
      }
      joinSel=saved.selected;joinCap=saved.captain;joinVc=saved.vc;
      // Use live pStats if available, otherwise fall back to 4pt baseline
      // Avoids 0-total when joining after match starts but before scores are fetched
      const hasLiveStats=Object.keys(pStats).length>0;
      joinTotal=saved.selected.reduce((s,p)=>{
        const stats=hasLiveStats?fuzzyPStats(p.n):null;
        const{base}=stats&&Object.keys(stats).length>0?calcPts(stats):{base:4};
        return s+applyMul(base,p.n===joinCap,p.n===joinVc);
      },0);
    } else {
      if(joinSel.length!==11||!joinCap||!joinVc){
        setLgErr("Build your 11-player team for this match first.");setLgLoading(false);return;
      }
      // For upcoming matches always use the Playing XI baseline (4pts each + cap/vc bonus)
      // Don't use teamTotal — it can be stale from pStats of a previously viewed match
      joinTotal=joinSel.reduce((s,p)=>s+applyMul(4,p.n===joinCap,p.n===joinVc),0);
    }
    // Handle name collision - append number
    let finalOwner=owner;
    let suffix=2;
    while(lg.teams.find(t=>t.ownerName===finalOwner)){finalOwner=owner+"_"+suffix;suffix++;}
    const entry={ownerName:finalOwner,teamName,captain:joinCap,vc:joinVc,selected:joinSel,points:joinTotal,lastUpdated:Date.now()};
    const updated={...lg,teams:[...lg.teams,entry]};
    try{await LG.save(updated);}catch(e){setLgErr("Could not save to database: "+e.message);setLgLoading(false);return;}
    const freshJoin=await LG.refresh(updated.code).catch(()=>null);
    setLeague(freshJoin||updated);
    setMyOwnerName(finalOwner);
    api("/api/leagues/all").then(r=>r.ok?r.json():null).then(d=>{if(Array.isArray(d))setAllLocalLeagues(d);}).catch(()=>{});
    setTab(2);
    setLgLoading(false);
  }

  /* League actions */
  async function createLeague(){
    if(!lgForm.name.trim()){setLgErr("Enter a league name.");return;}
    if(!lgForm.owner.trim()){setLgErr("Enter your name.");return;}
    if(!match){setLgErr("Select a match first (Tab 1).");return;}
    if(sel.length!==11||!cap||!vc){setLgErr("Build your 11-player team for this match first.");return;}
    setLgLoading(true);setLgErr("");
    const code=genCode();
    const entry={ownerName:lgForm.owner.trim(),teamName,captain:cap,vc,selected:sel,points:teamTotal,lastUpdated:Date.now()};
    const lg={code,name:lgForm.name.trim(),matchId:match.m,matchTitle:match.t1+" vs "+match.t2+" - "+match.d,venue:match.v,createdBy:lgForm.owner.trim(),maxTeams:lgForm.maxTeams,createdAt:Date.now(),teams:[entry]};
    try{await LG.save(lg);}catch(e){setLgErr("Could not save to database: "+e.message);setLgLoading(false);return;}
    setLeague(lg);setMyOwnerName(lgForm.owner.trim());setLgView("home");setTab(2);
    setLgLoading(false);
  }
  async function joinLeague(){
    if(!lgForm.code.trim()){setLgErr("Enter the invite code.");return;}
    if(!lgForm.owner.trim()){setLgErr("Enter your name.");return;}
    if(!match){setLgErr("Select a match first (Tab 1).");return;}
    // Same 11-player guard as createLeague — closes the gap that let a partial team in
    if(sel.length!==11||!cap||!vc){setLgErr("Build your 11-player team (with Captain & Vice Captain) for this match first.");return;}
    setLgLoading(true);setLgErr("");
    const existing=await LG.load(lgForm.code);
    if(!existing){setLgErr("League not found. Use the share link (not just the code) for cross-device joining.");setLgLoading(false);return;}
    if(existing.matchId!==match.m){setLgErr("Code is for a different match: "+existing.matchTitle);setLgLoading(false);return;}
    if(isStarted(match)){setLgErr("Match started - league closed.");setLgLoading(false);return;}
    if(existing.teams.length>=existing.maxTeams){setLgErr("League full ("+existing.maxTeams+"/"+existing.maxTeams+").");setLgLoading(false);return;}
    if(existing.teams.find(t=>t.ownerName.toLowerCase()===lgForm.owner.trim().toLowerCase())){setLgErr(lgForm.owner.trim()+" is already in this league.");setLgLoading(false);return;}
    // Always use 4pt baseline for upcoming match — never trust teamTotal (stale pStats from another match)
    const safeTotal=sel.reduce((s,p)=>s+applyMul(4,p.n===cap,p.n===vc),0);
    const entry={ownerName:lgForm.owner.trim(),teamName,captain:cap,vc,selected:sel,points:safeTotal,lastUpdated:Date.now()};
    const updated={...existing,teams:[...existing.teams,entry]};
    try{await LG.save(updated);}catch(e){setLgErr("Could not save to database: "+e.message);setLgLoading(false);return;}
    const freshJoin=await LG.refresh(updated.code).catch(()=>null);
    setLeague(freshJoin||updated);
    setMyOwnerName(lgForm.owner.trim());setAutoJoinCode("");setLgView("home");setTab(2);
    setLgLoading(false);
  }
  /* Fetch live scores from standings tab — no live-mode needed.
     isAuto=true → called by the auto-refresh timer; skips the cooldown popup */
  async function fetchAndUpdateMyPoints(isAuto=false,lgArg=null){
    const lg=lgArg||league;
    if(!lg)return;
    // Always stamp which card this fetch belongs to before any early return.
    // This ensures messages (cooldown, future-match, errors) show on the correct card.
    setSfMsgCode(lg.code);
    // 60-second cooldown — only applies to MANUAL fetches (auto-fetches bypass it;
    // they are already rate-limited by the interval timer)
    const now=Date.now();
    const secsSince=Math.floor((now-sfLastFetch.current)/1000);
    if(!isAuto&&sfLastFetch.current>0&&secsSince<60){
      setSfMsg("Please try after "+(60-secsSince)+" seconds.");
      setTimeout(()=>setSfMsg(""),3000);return;
    }
    const lm=SC.find(s=>s.m===lg.matchId);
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

    // ── Completed match: serve from stored finalpts — NEVER re-hit CricAPI ──
    // Once final scores are locked (finalpts: DB key), they are the source of truth.
    // Re-fetching from CricAPI for old completed matches returns stale/incomplete data
    // which overwrites correct scores with zeroes. Prevent that entirely.
    if(isCompleted(lm)){
      setSfLoadingCode(lg.code);setSfMsgCode(lg.code);setSfMsg("Loading final scores...");
      try{
        const fpr=await api("/api/finalscores/"+lg.code);
        if(fpr.ok){
          const fp=await fpr.json();
          // Only trust stored finalpts if EVERY team in this league has non-zero points.
          // If any team has 0 it means the data was written incomplete — fall through to CricAPI.
          const allTeamsHavePts=fp&&Array.isArray(fp.teams)&&
            lg.teams.every(t=>fp.teams.find(f=>f.ownerName===t.ownerName)?.points>0);
          if(allTeamsHavePts){
            // Merge stored final scores into the current league object and update UI
            const merged=lg.teams.map(t=>{
              const ft=fp.teams.find(f=>f.ownerName===t.ownerName);
              return ft?{...t,points:ft.points,captain:ft.captain||t.captain,vc:ft.vc||t.vc}:t;
            });
            const upd={...lg,teams:merged};
            await LG.save(upd);
            const fresh=await LG.refresh(lg.code);
            setLeague(fresh||upd);
            // Season tab is independent — use ⚡ in Season tab to rebuild
            api("/api/leagues/all").then(r=>r.ok?r.json():null).then(d=>{if(Array.isArray(d))setAllLocalLeagues(d);}).catch(()=>{});
            const myFt=fp.teams.find(f=>f.ownerName===myOwnerName);
            setSfMsg("✓ Final scores loaded"+(myFt?" · "+myFt.points+" pts":""));
            setTimeout(()=>setSfMsg(""),4000);
            setSfLoadingCode(null);return;
          }
        }
      }catch{}
      // No finalpts in DB yet — fall through to CricAPI fetch to get them for the first time
      setSfMsg("Fetching final scores...");
    }

    // Load saved team — first try personal DB key, then fall back to own entry in league
    let savedTeam=await ST.load(lm.m);
    if(!savedTeam||!savedTeam.selected||savedTeam.selected.length!==11){
      const leagueEntry=lg?.teams?.find(t=>t.ownerName===myOwnerName||t.teamName===teamName);
      if(leagueEntry?.selected?.length===11){
        savedTeam={selected:leagueEntry.selected,captain:leagueEntry.captain,vc:leagueEntry.vc};
      } else {
        setSfMsg("Build & save your XI for this match in the Team tab first.");
        setTimeout(()=>setSfMsg(""),4000);setSfLoadingCode(null);return;
      }
    }

    sfLastFetch.current=Date.now(); // start cooldown timer
    setSfLoadingCode(lg.code);setSfMsgCode(lg.code);setSfMsg("Fetching real-time scores...");
    try{
      // Collect ALL unique player names from ALL league teams so every team's points are recomputed
      // from the single scorecard fetch — not just the current user's 11 players.
      const allLeagueNames=[...new Set((lg?.teams||[]).flatMap(t=>(t.selected||[]).map(p=>p.n)))];
      const fetchNames=allLeagueNames.length>=11?allLeagueNames:savedTeam.selected.map(p=>p.n);
      const{text,ti,to}=await fetchLive(lm,fetchNames,matchIdRef.current,lg?.code);
      setTokens(t=>({in:t.in+ti,out:t.out+to}));
      const data=parseJSON(text);
      if(!data||!data.players){
        setSfMsg("Could not parse scorecard. Try again.");
        setTimeout(()=>setSfMsg(""),3000);setSfLoadingCode(null);return;
      }
      if(data.matchId)matchIdRef.current=data.matchId;
      if(data.score)currentOvRef.current=parseCurrentOvers(data.score); // update overs for auto-interval
      // Rain-abandoned / no-result match — no scorecard will ever exist
      if(data.noResult){
        setSfMsg("🌧 Match abandoned (no result) — no fantasy scores for this match.");
        setTimeout(()=>setSfMsg(""),6000);setSfLoadingCode(null);return;
      }
      // Graceful handling: completed match whose scorecard CricAPI no longer serves
      // In this case check if we already have stored final points — if so, just reassure the user.
      if(data.scorecardUnavailable){
        const myStored=lg.teams.find(t=>t.ownerName===myOwnerName||t.teamName===teamName);
        if(myStored&&(myStored.points||0)>0){
          setSfMsg("✓ Final scores already saved ("+myStored.points+" pts)");
        }else{
          setSfMsg("⚠️ Scorecard no longer available — load scores on match day, not next morning.");
        }
        setTimeout(()=>setSfMsg(""),6000);setSfLoadingCode(null);return;
      }
      // Guard: if no player data returned at all, CricAPI scorecard not ready yet
      const playerKeys=Object.keys(data.players);
      if(playerKeys.length===0){
        setSfMsg("Scorecard not available yet — match may not have started or CricAPI is updating. Try again in a minute.");
        setTimeout(()=>setSfMsg(""),5000);setSfLoadingCode(null);
        sfLastFetch.current=0; // reset cooldown so they can retry sooner
        return;
      }
      // Store pStats locally AND on server so all users see player points
      setPStats(data.players);
      try{fetch("/api/scores/"+lg.code,{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({players:data.players,matchStatus:data.matchStatus||"",score:data.score||"",matchId:data.matchId||matchIdRef.current||null})});}catch{}
      // ── Shared fuzzy name resolver ────────────────────────────────────────────
      // ALL teams (mine + others) use the same matcher: exact → last name + first-3-chars fallback.
      // This handles cases like stored "Raghuvanshi" vs CricAPI "Aryan Raghuvanshi".
      const allKeys=Object.keys(data.players);
      const wsN=n=>n.trim().toLowerCase().split(/\s+/);
      const lN=n=>wsN(n).slice(-1)[0]||"";
      const f3=n=>n.trim().toLowerCase().slice(0,3);
      const f1=n=>n.trim().toLowerCase()[0]||"";
      const fuzz=name=>{
        if(data.players[name])return data.players[name];
        // 1. Last name + first 3 chars
        const ms1=allKeys.filter(k=>lN(k)===lN(name)&&f3(k)===f3(name));
        if(ms1.length===1)return data.players[ms1[0]];
        // 2. Last name + first initial (handles "A Mhatre" ↔ "Ayush Mhatre")
        const ms2=allKeys.filter(k=>lN(k)===lN(name)&&f1(k)===f1(name));
        if(ms2.length===1)return data.players[ms2[0]];
        // 3. All words of squad name in API name (handles "Auqib Nabi" ↔ "Auqib Nabi Dar")
        const myW=wsN(name);
        const ms3=allKeys.filter(k=>myW.every(w=>wsN(k).includes(w)));
        if(ms3.length===1)return data.players[ms3[0]];
        return null;
      };
      // Calculate fresh total with the fetched stats
      const myCap=savedTeam.captain,myVC=savedTeam.vc;
      // Count how many of my players appeared in the scorecard (via fuzzy match)
      const matchedCount=savedTeam.selected.filter(p=>{
        const st=fuzz(p.n);
        return st&&Object.keys(st).length>0&&(st.r>0||st.b>0||st.ov>0||st.w>0||st.ct>0||st.st>0);
      }).length;
      const freshTotal=savedTeam.selected.reduce((sum,p)=>{
        // fuzz returns null if name not matched — fall back to {} so every selected
        // player gets at least the 4pt Playing XI bonus (matches compare/drill-down view)
        const{base}=calcPts(fuzz(p.n)??{});
        return sum+applyMul(base,p.n===myCap,p.n===myVC);
      },0);
      // Update MY entry
      const myEntry=lg.teams.find(t=>t.ownerName===myOwnerName)
                  ||lg.teams.find(t=>t.teamName===teamName);
      const owner=myEntry?.ownerName||myOwnerName;
      if(!myEntry){setSfMsg("Your team wasn't found in this league. Rejoin via League tab.");setSfLoadingCode(null);return;}
      // Recalculate points for ALL teams using shared scorecard data
      const updatedTeams=lg.teams.map(t=>{
        if(t.ownerName===owner){
          // My team — use saved XI with fuzzy name resolution
          return{...t,points:freshTotal,captain:myCap,vc:myVC,selected:savedTeam.selected,lastUpdated:Date.now()};
        }
        // Other teams — recalculate if they have a saved XI
        const theirSel=t.selected||[];
        if(theirSel.length===11){
          const theirTotal=theirSel.reduce((sum,p)=>{
            const{base}=calcPts(fuzz(p.n)??{});
            return sum+applyMul(base,p.n===t.captain,p.n===t.vc);
          },0);
          return{...t,points:theirTotal,lastUpdated:Date.now()};
        }
        return t;
      });
      const upd={...lg,teams:updatedTeams};
      await LG.save(upd);
      // For completed matches — permanently lock the final points so they never go back to zero.
      // Only write finalpts when ALL teams in the league have scored (no zeros) — this prevents
      // incomplete/mismatched scorecard data from corrupting stored final scores.
      if(isCompleted(lm)&&data.matchStatus==="Complete"){
        const allScored=updatedTeams.filter(t=>t.selected?.length===11).every(t=>(t.points||0)>0);
        if(allScored){
          const finalTeams=updatedTeams.map(t=>({ownerName:t.ownerName,teamName:t.teamName,points:t.points||0,captain:t.captain||null,vc:t.vc||null}));
          fetch("/api/finalscores/"+lg.code,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({teams:finalTeams})}).catch(()=>{});
        }
      }
      // Also pull fresh data from storage so we see other players' latest points
      const fresh=await LG.refresh(lg.code);
      setLeague(fresh||upd);
      // Season tab is independent — tap ⚡ in Season tab to rebuild from DB
      // Refresh allLocalLeagues AFTER save so Standings shows updated points immediately
      api("/api/leagues/all").then(r=>r.ok?r.json():null).then(d=>{if(Array.isArray(d))setAllLocalLeagues(d);}).catch(()=>{});
      const matchWarn=matchedCount===0?" ⚠️ 0/11 players scored yet (team may not match today's XI)":(matchedCount<6?" ("+matchedCount+"/11 players active)":"");
      setSfMsg("✓ "+freshTotal+" pts · "+data.matchStatus+matchWarn);
      setTimeout(()=>setSfMsg(""),4000);
    }catch(e){
      const msg=e?.message||"unknown";
      // Show actionable message based on error type
      const isScorecard=msg.toLowerCase().includes("scorecard");
      const isRate=msg.toLowerCase().includes("limit");
      const isNetwork=msg.toLowerCase().includes("fetch")||msg.toLowerCase().includes("network");
      const friendly=isRate?"CricAPI daily limit reached. Try tomorrow."
        :isScorecard?"CricAPI has no scorecard yet — match may be in rain break. Try again in a few mins."
        :isNetwork?"Network error — check connection and try again."
        :"Fetch failed: "+msg.slice(0,60);
      setSfMsg(friendly);
      setTimeout(()=>setSfMsg(""),6000);
    }
    setSfLoadingCode(null);
  }

  async function refreshLeague(){
    if(!league)return;
    setLgLoading(true);
    // Always bypass cache for manual refresh — go straight to storage
    const f=await LG.refresh(league.code);
    if(f)setLeague(f);
    setLgLoading(false);
  }
  async function savePick(code,pick,t1,t2){
    const prev=predMap[code]||{picks:{},result:null};
    const newPick=prev.picks[myOwnerName]===pick?null:pick; // toggle off if clicking same team
    setPredMap(m=>({...m,[code]:{...prev,picks:{...prev.picks,...(newPick?{[myOwnerName]:newPick}:{})},t1:t1||prev.t1,t2:t2||prev.t2}}));
    if(!newPick){
      const updated={...prev.picks};delete updated[myOwnerName];
      setPredMap(m=>({...m,[code]:{...prev,picks:updated}}));
    }
    try{
      const lg=allLocalLeagues.find(l=>l.code===code);
      const matchId=lg?.matchId||"";
      const r=await fetch("/api/pred/"+code,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({ownerName:myOwnerName,pick:newPick,t1,t2,matchId})});
      if(r.ok){const d=await r.json();setPredMap(m=>({...m,[code]:{...(m[code]||{}),picks:d.picks}}));}
    }catch{}
  }
  async function setMatchResult(code,result){
    const prev=predMap[code]||{picks:{},result:null};
    const newResult=prev.result===result?null:result; // toggle off if same
    setPredMap(m=>({...m,[code]:{...prev,result:newResult}}));
    try{await fetch("/api/pred/"+code+"/result",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({result:newResult})});}catch{}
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
    await LG.save(lg);setLeague(lg);setMyOwnerName("PRIME");setLgView("home");setTab(2);setLgLoading(false);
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
        {icon:"📊",label:"Standings",badge:myRank>0?"#"+myRank:null},
        {icon:diagMode?"🔬":"📈",label:diagMode?"Diag":"Season",badge:nPlayers>0?nPlayers+"p":null},
        {icon:"📜",label:"History",badge:null},
        ...(loggedInUser==="ADIPOLYGON"?[{icon:"🕵️",label:"Intel",badge:intelData?"✓":null}]:[]),
      ].map(({icon,label,badge},i)=>{
        const on=tab===i;
        return(
          <button key={i} onClick={()=>{setTab(i);if(i===0){fetch("/api/season-player-pts").then(r=>r.json()).then(d=>{if(d?.totals)setSeasonPlayerPts(d.totals);}).catch(()=>{});}if(i===3){const nt=diagTaps+1;setDiagTaps(nt);if(nt>=5){setDiagMode(m=>!m);setDiagTaps(0);setDiagResults([]);}}else{setDiagMode(false);setDiagTaps(0);}}} style={{flex:1,background:"none",border:"none",padding:"8px 4px 6px",cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:2,position:"relative"}}>
            <div style={{fontSize:18,lineHeight:1,opacity:on?1:0.45}}>{icon}</div>
            <div style={{fontSize:9,fontWeight:on?700:500,color:on?th.accent:th.t3}}>{label}</div>
            {badge&&<div style={{position:"absolute",top:5,right:"50%",transform:"translateX(10px)",background:i===3?"#10B981":i===2?th.accent:"#F87171",color:"#fff",borderRadius:7,padding:"1px 4px",fontSize:7,fontWeight:800,lineHeight:1.4}}>{badge}</div>}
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
      const xiEntry=xiInfo[match.m];
      const t1p=(SQUADS[match.t1]||[]).map(p=>({...p,team:match.t1}));
      const t2p=(SQUADS[match.t2]||[]).map(p=>({...p,team:match.t2}));
      // XI sort: in-XI bubble to top, then unknown, then not-in-XI; ties broken by credit desc.
      // Falls back to credit desc if XI not loaded yet.
      const sortFn=(a,b)=>{
        if(sortBy==="xi"){
          // Sort weight: xi=3, sub=2, unknown=1, not-in-list=0
          const sw=v=>v==="xi"?3:v==="sub"?2:v===false?0:1;
          const sa=xiEntry?.isPlaying?sw(xiEntry.isPlaying(a.n)):1;
          const sb=xiEntry?.isPlaying?sw(xiEntry.isPlaying(b.n)):1;
          if(sa!==sb)return sb-sa;
          return b.c-a.c;
        }
        if(sortBy==="cr")return b.c-a.c;
        if(sortBy==="cr_asc")return a.c-b.c;
        if(sortBy==="pts")return (seasonPlayerPts[b.n]||0)-(seasonPlayerPts[a.n]||0);
        return a.n.localeCompare(b.n);
      };
      const filterRole=(arr)=>roleTab==="ALL"?arr:arr.filter(p=>p.r===roleTab);
      // Filter shows confirmed XI + impact subs (both eligible to play). Hides bench/squad.
      const filterXI=(arr)=>xiFilter&&xiEntry?.isPlaying?arr.filter(p=>{const v=xiEntry.isPlaying(p.n);return v==="xi"||v==="sub";}):arr;
      const left=filterXI(filterRole(t1p)).sort(sortFn);
      const right=filterXI(filterRole(t2p)).sort(sortFn);
      const maxRows=Math.max(left.length,right.length);
      const c1=TC[match.t1]||"#64748b", c2=TC[match.t2]||"#64748b";
      function PlayerCell({player,side}){
        if(!player)return <div style={{flex:1}}/>;
        const inTeam=!!sel.find(p=>p.n===player.n);
        const tC=TC[player.team]||"#64748b";
        const isLeft=side==="left";
        const playing=xiEntry?.isPlaying?.(player.n)??null; // null=unknown, "xi"=in XI, "sub"=impact sub, false=not in either
        return(
          <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:isLeft?"flex-start":"flex-end",padding:"6px 8px",borderBottom:"1px solid "+th.sep,background:inTeam?tC+"14":th.card,position:"relative",minWidth:0,opacity:playing===false?0.45:1}}>
            <div style={{display:"flex",alignItems:"center",gap:5,width:"100%",flexDirection:isLeft?"row":"row-reverse"}}>
              {/* Role badge */}
              <div style={{fontSize:8,fontWeight:700,color:RC[player.r],background:RC[player.r]+"18",borderRadius:3,padding:"1px 4px",flexShrink:0}}>{player.r}</div>
              {/* Playing status dot — green=XI, amber=impact sub. Bordered for crisp edge (no glow). */}
              {playing==="xi"&&<div title="In Playing XI" style={{width:8,height:8,borderRadius:"50%",background:"#22c55e",border:"1.5px solid #14532d",flexShrink:0,boxSizing:"border-box"}}/>}
              {playing==="sub"&&<div title="Impact Substitute" style={{width:8,height:8,borderRadius:"50%",background:"#f59e0b",border:"1.5px solid #78350f",flexShrink:0,boxSizing:"border-box"}}/>}
              {/* Name */}
              <div style={{fontSize:10,fontWeight:600,color:th.t1,lineHeight:1.3,flex:1,textAlign:isLeft?"left":"right"}}>{player.n}{player.os?" 🌍":""}</div>
            </div>
            <div style={{display:"flex",alignItems:"center",marginTop:3,width:"100%"}}>
              {isLeft?(<>
                {/* Left: button + cr */}
                <button onClick={e=>{e.stopPropagation();toggle(player);}} disabled={locked&&!inTeam} style={{width:20,height:20,borderRadius:"50%",border:"2px solid "+(inTeam?tC:th.t3),background:inTeam?tC:"transparent",color:inTeam?"#fff":th.t3,fontSize:13,fontWeight:900,display:"flex",alignItems:"center",justifyContent:"center",cursor:locked&&!inTeam?"default":"pointer",flexShrink:0,padding:0,lineHeight:1}}>{inTeam?"✓":"+"}</button>
                <div style={{fontSize:10,fontWeight:700,color:tC,marginLeft:5}}>{player.c}cr</div>
                {/* Pts floats to right edge (near center split) */}
                <div style={{marginLeft:"auto",fontSize:9,fontWeight:800,color:sortBy==="pts"?th.accent:th.t2,minWidth:24,textAlign:"right"}}>{seasonPlayerPts[player.n]>0?seasonPlayerPts[player.n]+"p":""}</div>
              </>):(<>
                {/* Pts floats to left edge (near center split) */}
                <div style={{marginRight:"auto",fontSize:9,fontWeight:800,color:sortBy==="pts"?th.accent:th.t2,minWidth:24,textAlign:"left"}}>{seasonPlayerPts[player.n]>0?seasonPlayerPts[player.n]+"p":""}</div>
                {/* Right: cr + button */}
                <div style={{fontSize:10,fontWeight:700,color:tC,marginRight:5}}>{player.c}cr</div>
                <button onClick={e=>{e.stopPropagation();toggle(player);}} disabled={locked&&!inTeam} style={{width:20,height:20,borderRadius:"50%",border:"2px solid "+(inTeam?tC:th.t3),background:inTeam?tC:"transparent",color:inTeam?"#fff":th.t3,fontSize:13,fontWeight:900,display:"flex",alignItems:"center",justifyContent:"center",cursor:locked&&!inTeam?"default":"pointer",flexShrink:0,padding:0,lineHeight:1}}>{inTeam?"✓":"+"}</button>
              </>)}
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

            </div>
          </div>
          {/* Role tabs + XI button */}
          <div style={{background:th.card,borderBottom:"1px solid "+th.sep,flexShrink:0}}>
            {/* Row 1: role tabs + XI */}
            <div style={{display:"flex",padding:"6px 10px",gap:4,overflowX:"auto"}}>
              {["ALL","WK","BAT","AR","BWL"].map(r=>{
                const on=roleTab===r;const cnt=r==="ALL"?sel.length:(rc[r]||0);
                const ac=r==="ALL"?th.accent:RC[r];
                return <button key={r} onClick={()=>setRoleTab(r)} style={{background:on?ac+"22":"transparent",border:"1px solid "+(on?ac+"70":th.brd),borderRadius:20,padding:"4px 10px",fontSize:11,fontWeight:on?700:500,color:on?ac:th.t2,cursor:"pointer",flexShrink:0}}>
                  {r==="ALL"?"ALL":r}{r!=="ALL"&&` (${cnt})`}
                </button>;
              })}
              <div style={{flex:1}}/>
              {/* Playing XI button */}
              {/* Button is only locked when we already have XI data — pre-toss attempts
                  return loaded:true with no isPlaying, and must remain re-clickable. */}
              <button onClick={fetchXI} disabled={loadingXI||!!xiEntry?.isPlaying} style={{background:xiEntry?.count>0?(xiFilter?"#22c55e22":"rgba(34,197,94,0.08)"):"transparent",border:"1px solid "+(xiEntry?.count>0?"#22c55e50":th.brd),borderRadius:20,padding:"3px 8px",fontSize:10,fontWeight:600,color:xiEntry?.count>0?"#22c55e":th.t2,cursor:loadingXI||xiEntry?.isPlaying?"default":"pointer",flexShrink:0,display:"flex",alignItems:"center",gap:3}}>
                {"🏏"}{loadingXI?"⏳":xiEntry?.count>0?(xiFilter?" XI only":" XI"):xiEntry?.loaded?" Retry":" XI"}
              </button>
              {xiEntry?.count>0&&<button onClick={()=>setXiFilter(f=>!f)} style={{background:xiFilter?"#22c55e22":"transparent",border:"1px solid "+(xiFilter?"#22c55e50":th.brd),borderRadius:20,padding:"3px 8px",fontSize:10,fontWeight:600,color:xiFilter?"#22c55e":th.t2,cursor:"pointer",flexShrink:0}}>
                {xiFilter?"All":"Filter"}
              </button>}
            </div>
            {/* Row 2: Sort by */}
            <div style={{display:"flex",alignItems:"center",padding:"4px 10px 6px",gap:4,borderTop:"1px solid "+th.sep}}>
              <span style={{fontSize:9,fontWeight:700,color:th.t3,textTransform:"uppercase",letterSpacing:"0.5px",flexShrink:0,marginRight:2}}>Sort by</span>
              {[["xi","🏏 XI"],["pts","Pts ▼"],["cr","Cr ▼"],["cr_asc","Cr ▲"],["name","A-Z"]].map(([v,l])=>{
                // XI sort only meaningful when XI is loaded — dim the button otherwise
                const xiDisabled=v==="xi"&&!xiEntry?.isPlaying;
                return <button key={v} onClick={()=>!xiDisabled&&setSortBy(v)} style={{background:sortBy===v?th.accentBg:"transparent",color:sortBy===v?th.accent:(xiDisabled?th.t3+"60":th.t3),border:"1px solid "+(sortBy===v?th.accent+"40":th.brd),borderRadius:12,padding:"3px 9px",fontSize:10,fontWeight:sortBy===v?700:500,cursor:xiDisabled?"default":"pointer",flexShrink:0,opacity:xiDisabled?0.5:1}}>{l}</button>;
              })}
            </div>
          </div>
          {/* Toss / XI source banner */}
          {xiEntry?.loaded&&xiEntry.count===0&&<div style={{background:"rgba(252,211,77,0.08)",borderBottom:"1px solid rgba(252,211,77,0.12)",padding:"4px 14px",textAlign:"center",fontSize:10,color:th.warn,flexShrink:0}}>Playing XI not announced yet — showing full squads. Tap 🏏 XI after toss to filter.</div>}
          {xiEntry?.count>0&&<div style={{background:"rgba(34,197,94,0.07)",borderBottom:"1px solid rgba(34,197,94,0.12)",padding:"4px 14px",fontSize:10,color:"#22c55e",flexShrink:0,display:"flex",alignItems:"center",gap:6}}>
            <span style={{fontWeight:700}}>🏏 Playing XI loaded</span>
            {xiEntry.subCount>0&&<span style={{color:"#f59e0b",fontWeight:600}}>+ {xiEntry.subCount} subs</span>}
            {xiEntry.toss&&<span style={{color:th.t2}}>· {xiEntry.toss}</span>}
            <span style={{marginLeft:"auto",color:th.t3}}>via {xiEntry.source}</span>
          </div>}
          {/* Two-column team header */}
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",background:"#0D1117",borderBottom:"1px solid "+th.sep,flexShrink:0}}>
            <div style={{padding:"6px 10px",borderRight:"1px solid "+th.sep,display:"flex",alignItems:"center",gap:6}}>
              <TeamLogo team={match.t1} size={22}/>
              <span style={{fontSize:12,fontWeight:700,color:c1}}>{match.t1}</span>
              <span style={{fontSize:10,color:th.t3,marginLeft:"auto"}}>{left.length} players</span>
            </div>
            <div style={{padding:"6px 10px",display:"flex",alignItems:"center",gap:6}}>
              <TeamLogo team={match.t2} size={22}/>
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
                <button onClick={()=>saveTeam(true)} style={{...s.btnOut(saveMsg?th.success:th.accent,{flex:2,padding:"6px"}),color:saveMsg?th.success:th.accent}}>{saveMsg||"Save"}</button>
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
                <div style={{fontSize:28,fontWeight:900,color:"#00FF87",lineHeight:1,textShadow:"0 0 12px rgba(0,255,135,0.5)"}}>{teamTotal}</div>
                <div style={{fontSize:9,color:"#00FF87",fontWeight:700,textTransform:"uppercase",opacity:0.85}}>Total pts</div>
                <div style={{fontSize:10,color:"#484F58",marginTop:2}}>{teamName}</div>
              </div>
            </div>
            {!locked
              ?<button onClick={()=>setPhase("pick")} style={{marginTop:8,width:"100%",background:"rgba(99,102,241,0.15)",color:"#818CF8",border:"1px solid rgba(99,102,241,0.35)",borderRadius:7,padding:"7px",fontSize:11,cursor:"pointer",fontWeight:600}}>✏️ Edit team · locks at {dispT(match)} IST</button>
              :<div style={{marginTop:8,textAlign:"center",fontSize:10,color:"rgba(248,113,113,0.5)",padding:"5px 0"}}>Team locked · match started</div>
            }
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
        {s.hdr("IPL Fantasy 2026",SC.filter(x=>x.hh!==15).length+" evening matches · Dream11 scoring rules",null,s.nightBtn())}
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
        <div style={{padding:"8px 14px 4px"}}><span style={{fontSize:11,color:th.t3}}>{league&&myOwnerName?"Tap your active match to view your team — or pick a future match":"Tap a match to build your team"}</span></div>
        {(()=>{
          const allMatches=SC.filter(s2=>s2.hh!==15).slice().sort((a,b)=>startUTC(a).getTime()-startUTC(b).getTime());
          const completedCount=allMatches.filter(s2=>isCompleted(s2)).length;
          return <>
            {completedCount>0&&<div onClick={()=>setShowCompleted(v=>!v)} style={{display:"flex",alignItems:"center",justifyContent:"center",gap:6,padding:"8px 14px",margin:"4px 14px 0",background:th.card,border:"1px dashed "+th.brd,borderRadius:8,cursor:"pointer"}}>
              <span style={{fontSize:11,color:th.t3,fontWeight:600}}>{showCompleted?"Hide":"Show"} {completedCount} completed match{completedCount===1?"":"es"}</span>
              <span style={{fontSize:11,color:th.t3}}>{showCompleted?"▲":"▼"}</span>
            </div>}
          </>;
        })()}
        {SC.filter(s2=>s2.hh!==15).slice().sort((a,b)=>startUTC(a).getTime()-startUTC(b).getTime()).filter(s2=>showCompleted||!isCompleted(s2)).map((s2,idx)=>{
          const today=s2.d===getTodayStr();
          const live2=isActuallyLive(s2),done=isCompleted(s2),saved=savedIds.includes(s2.m);
          const isMyLeague=league?.matchId===s2.m&&league.teams?.some(t=>t.ownerName===myOwnerName);
          const c1=TC[s2.t1]||"#64748b",c2=TC[s2.t2]||"#64748b";
          return <div key={s2.m} onClick={()=>openMatch(s2)} style={{display:"flex",alignItems:"center",gap:10,padding:"9px 14px",cursor:"pointer",borderBottom:"1px solid "+th.sep,background:isMyLeague?th.accentBg:today&&!done?th.accentBg:done?"transparent":"transparent",opacity:done?0.5:1}}>
            <div style={{width:26,height:26,borderRadius:7,background:th.card,border:"1px solid "+th.brd,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:700,color:done?th.t3:th.t3,flexShrink:0}}>{idx+1}</div>
            <div style={{flex:1,minWidth:0}}>
              <div style={{display:"flex",alignItems:"center",gap:4,flexWrap:"wrap"}}>
                <TeamLogo team={s2.t1} size={18} style={{opacity:done?0.4:1}}/>
                <span style={{fontWeight:700,fontSize:13,color:done?th.t3:c1}}>{s2.t1}</span>
                <span style={{color:th.t3,fontSize:11}}>vs</span>
                <TeamLogo team={s2.t2} size={18} style={{opacity:done?0.4:1}}/>
                <span style={{fontWeight:700,fontSize:13,color:done?th.t3:c2}}>{s2.t2}</span>
                {done&&<span style={{background:th.pill,color:th.t3,borderRadius:3,padding:"1px 5px",fontSize:9,fontWeight:600}}>DONE</span>}
                {!done&&today&&<span style={{background:th.accent,color:"#fff",borderRadius:3,padding:"1px 5px",fontSize:9,fontWeight:700}}>TODAY</span>}
                {!done&&live2&&<span style={{background:th.successBg,color:th.success,borderRadius:3,padding:"1px 5px",fontSize:9,fontWeight:700}}>LIVE</span>}
                {isMyLeague&&<span style={{background:th.accent,color:"#fff",borderRadius:3,padding:"1px 5px",fontSize:9,fontWeight:700}}>My Team ›</span>}
                {!isMyLeague&&saved&&<span style={{background:th.accentBg,color:th.accent,borderRadius:3,padding:"1px 5px",fontSize:9,fontWeight:600}}>Saved</span>}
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
    const liveNow2=isActuallyLive(lm),done2=isCompleted(lm);
    const rankGradients3=["linear-gradient(135deg,#FFD700,#FFA500)","linear-gradient(135deg,#C0C0C0,#A0A0A0)","linear-gradient(135deg,#CD7F32,#A0522D)"];
    return(
      <div style={{minHeight:"100vh",background:th.bg,paddingBottom:72}}>
        {s.hdr("Match Centre",lm.t1+" vs "+lm.t2,null,s.nightBtn())}
        {/* Match banner */}
        <div style={{background:"#0D1117",padding:"14px 16px 12px"}}>
          <div style={{display:"grid",gridTemplateColumns:"1fr auto 1fr",alignItems:"center",gap:10,marginBottom:10}}>
            <div>
              <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}><TeamLogo team={lm.t1} size={32}/></div>
              <div style={{fontSize:22,fontWeight:900,color:c1}}>{lm.t1}</div>
              <div style={{fontSize:10,color:"#8B949E",marginTop:2}}>{(SQUADS[lm.t1]||[]).length} in squad</div>
            </div>
            <div style={{textAlign:"center",padding:"6px 12px",background:"rgba(255,255,255,0.04)",borderRadius:8}}>
              <div style={{fontSize:10,color:"#8B949E",marginBottom:2}}>{lm.d}</div>
              <div style={{fontSize:13,fontWeight:800,color:"#8B949E"}}>VS</div>
              <div style={{fontSize:10,color:"#8B949E",marginTop:2}}>{dispT(lm)} IST</div>
            </div>
            <div style={{textAlign:"right"}}>
              <div style={{display:"flex",alignItems:"center",justifyContent:"flex-end",gap:8,marginBottom:4}}><TeamLogo team={lm.t2} size={32}/></div>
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
    const todayMatches=SC.filter(s=>s.d===todayStr&&s.hh!==15); // all today's matches (completed or live), 3:30 excluded
    const liveNow=SC.filter(s=>isActuallyLive(s)&&s.hh!==15);
    // Defensive sort by actual start time. SC is hand-curated in date order,
    // but sort here belt-and-braces in case future fixtures are appended out of order.
    const upcoming=SC
      .filter(s=>!isCompleted(s)&&!isStarted(s)&&s.d!==todayStr&&s.hh!==15)
      .sort((a,b)=>startUTC(a).getTime()-startUTC(b).getTime());
    // Today first (completed + live), then upcoming — deduplicated by match id.
    // Also dedupe rescheduled fixtures: same teams + same venue within 14 days
    // means one is a rescheduling of the other (e.g. m:38 Apr 29 PBKS vs RR
    // replaced by m:67 Apr 28 PBKS vs RR, both at MYS Chandigarh). Real home/
    // away pairs play at different venues, so they survive this filter.
    const seen=new Set(),pairSeen=new Map();
    const joinableMatches=[...todayMatches,...liveNow,...upcoming].filter(m=>{
      if(seen.has(m.m))return false;seen.add(m.m);
      const key=[m.t1,m.t2].sort().join("-")+"@"+(m.v||"");
      const t=startUTC(m).getTime(),prev=pairSeen.get(key);
      if(prev!==undefined&&Math.abs(t-prev)<14*86400000)return false;
      pairSeen.set(key,t);return true;
    }).slice(0,15);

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

        {/* Upcoming / live matches — one-click join */}
        <div style={{padding:"10px 14px 4px"}}><span style={{fontSize:11,color:th.t3,fontWeight:600}}>TAP TO JOIN MATCH LEAGUE</span></div>
        {joinableMatches.map(m=>{
          const c1=TC[m.t1]||"#64748b",c2=TC[m.t2]||"#64748b";
          const live2=isActuallyLive(m),today=m.d===getTodayStr();
          // Match against ANY known identity for this user — username, current
          // ownerName, and saved team name — all case-insensitive. Fixes the
          // "Join Live" appearing for already-joined users when their stored
          // myOwnerName drifted from how the league entry was saved.
          const _ids=[myOwnerName,loggedInUser,teamName].filter(Boolean).map(s=>String(s).toLowerCase().trim());
          const matchUser=t=>t?.ownerName&&_ids.includes(String(t.ownerName).toLowerCase().trim());
          const alreadyIn=_ids.length>0&&(
            (league&&league.matchId===m.m&&league.teams?.some(matchUser))||
            (allLocalLeagues.some(l=>l.matchId===m.m&&l.teams?.some(matchUser)))
          );
          const teamReady=match&&match.m===m.m&&sel.length===11&&cap&&vc;
          return(
            <div key={m.m} style={{...s.card({margin:"0 14px 8px",padding:"12px 14px",border:alreadyIn?"1px solid "+th.accent+"50":"1px solid "+th.brd})}}>
              <div style={{display:"flex",alignItems:"center",gap:10}}>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{display:"flex",alignItems:"center",gap:5,flexWrap:"wrap",marginBottom:3}}>
                    <TeamLogo team={m.t1} size={18}/>
                    <span style={{fontWeight:700,fontSize:13,color:c1}}>{m.t1}</span>
                    <span style={{color:th.t3,fontSize:11}}>vs</span>
                    <TeamLogo team={m.t2} size={18}/>
                    <span style={{fontWeight:700,fontSize:13,color:c2}}>{m.t2}</span>
                    {live2&&<span style={{background:th.successBg,color:th.success,borderRadius:3,padding:"1px 5px",fontSize:9,fontWeight:700}}>LIVE</span>}
                    {isCompleted(m)&&<span style={{background:"rgba(139,92,246,0.12)",color:"#A78BFA",borderRadius:3,padding:"1px 5px",fontSize:9,fontWeight:700}}>DONE</span>}
                    {today&&!live2&&!isCompleted(m)&&<span style={{background:th.accent,color:"#fff",borderRadius:3,padding:"1px 5px",fontSize:9,fontWeight:700}}>TODAY</span>}
                  </div>
                  <div style={{fontSize:10,color:th.t3}}>{m.d} · {dispT(m)} IST</div>
                </div>
                {alreadyIn?(
                  <button onClick={()=>setTab(2)} style={s.btn(th.accent,{padding:"7px 12px",fontSize:11,flexShrink:0})}>View</button>
                ):!isCompleted(m)?(
                  <button
                    onClick={()=>{
                      // For started matches — joinPublicLeague uses saved DB team
                      if(!isStarted(m)&&(!match||match.m!==m.m)){
                        setErr("Select this match in the Team tab first and build your XI.");return;
                      }
                      joinPublicLeague(m);
                    }}
                    style={{...s.btn(live2?"#10B981":th.accent,{padding:"7px 12px",fontSize:11,flexShrink:0,opacity:isStarted(m)||teamReady?1:0.45})}}>
                    {live2?"Join Live":"Join"}
                  </button>
                ):(
                  <button onClick={()=>{
                    const code=pubLeagueCode(m.m);
                    setExpandedLeagues(prev=>{const next=new Set(prev);next.add(code);return next;});
                    setTab(2);
                  }} style={s.btn(th.accent,{padding:"7px 12px",fontSize:11,flexShrink:0,opacity:0.75})}>View</button>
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

      /* ── Dream11-style pitch view (own team only) ── */
      if(isOwnTeam){
        const pvMatch=SC.find(s=>s.m===league?.matchId);
        const matchTeams=pvMatch?[pvMatch.t1,pvMatch.t2]:[];
        const started=pvMatch?isStarted(pvMatch):false;
        const grouped={WK:[],BAT:[],AR:[],BWL:[]};
        (previewTeam.selected||[]).forEach(pl=>{(grouped[pl.r]||grouped.BAT).push(pl);});
        const pvCap=previewTeam.captain,pvVC=previewTeam.vc;
        const totalPts=(previewTeam.selected||[]).reduce((s,p)=>{const{total}=getPts(p.n);return s+(total||0);},0);
        const renderPlayer=(pl)=>{
          const isCap=pl.n===pvCap,isVC=pl.n===pvVC;
          const tC=TC[pl.team]||"#64748b";
          const inMatch=matchTeams.length===0||matchTeams.includes(pl.team);
          const{total}=getPts(pl.n);
          // shorten name: "V. Suryakumar" style — first initial + last word
          const parts=pl.n.split(" ");
          const shortN=parts.length>1?parts[0][0]+". "+parts.slice(1).join(" "):pl.n;
          return(
            <div key={pl.n} style={{display:"flex",flexDirection:"column",alignItems:"center",gap:2,minWidth:62,maxWidth:88,position:"relative"}}>
              {/* Top-right badge: C / VC / ✈ */}
              <div style={{position:"absolute",top:-2,right:-2,display:"flex",flexDirection:"column",gap:2,alignItems:"flex-end"}}>
                {!inMatch&&<span style={{fontSize:11,lineHeight:1}} title="Team not in this match">✈</span>}
                {isCap&&<span style={{background:"#FBBF24",color:"#000",borderRadius:"50%",width:16,height:16,display:"flex",alignItems:"center",justifyContent:"center",fontSize:9,fontWeight:900}}>C</span>}
                {isVC&&<span style={{background:"#fff",color:"#000",borderRadius:"50%",width:16,height:16,display:"flex",alignItems:"center",justifyContent:"center",fontSize:8,fontWeight:900}}>VC</span>}
              </div>
              {/* Team badge */}
              <div style={{background:tC,color:"#fff",fontSize:8,fontWeight:800,padding:"1px 5px",borderRadius:3,letterSpacing:"0.3px"}}>{pl.team}</div>
              {/* Avatar */}
              <div style={{width:34,height:34,borderRadius:"50%",background:"#1f2937",border:"2px solid "+tC,display:"flex",alignItems:"center",justifyContent:"center",boxShadow:"0 2px 4px rgba(0,0,0,0.3)",overflow:"hidden"}}>
                {faceMap[pl.n]
                  ?<img src={`https://www.cricbuzz.com/a/img/v1/192x192/i1/c${faceMap[pl.n]}/.jpg`} alt="" style={{width:"100%",height:"100%",objectFit:"cover"}} onError={(e)=>{e.target.style.display="none";}}/>
                  :<RoleIcon role={pl.r} size={16}/>}
              </div>
              {/* Name pill */}
              <div style={{background:"rgba(0,0,0,0.78)",color:"#fff",fontSize:9.5,fontWeight:600,padding:"2px 7px",borderRadius:10,maxWidth:"100%",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",textAlign:"center"}}>{shortN}</div>
              {/* Points or credits */}
              <div style={{fontSize:9.5,fontWeight:700,color:started?"#FBBF24":"rgba(255,255,255,0.65)",lineHeight:1}}>
                {started?(total!=null?total+" pts":"-"):pl.c+" Cr"}
              </div>
            </div>
          );
        };
        const sectionLabel=(ico,txt)=>(
          <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:5,margin:"4px 0 2px"}}>
            <span style={{fontSize:11}}>{ico}</span>
            <span style={{color:"#fff",fontSize:10,fontWeight:700,letterSpacing:"1px"}}>{txt}</span>
          </div>
        );
        return(
          <div style={{minHeight:"100vh",background:th.bg,paddingBottom:72}}>
            {s.hdr(previewTeam.teamName,"by "+previewTeam.ownerName+(started?" - "+previewTeam.points+" pts":""),()=>setPreviewTeam(null))}
            {/* Match header strip */}
            {pvMatch&&<div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"8px 14px",background:"rgba(0,0,0,0.4)"}}>
              <div style={{display:"flex",alignItems:"center",gap:8}}>
                <span style={{background:TC[pvMatch.t1]||"#64748b",color:"#fff",fontSize:10,fontWeight:800,padding:"2px 7px",borderRadius:4}}>{pvMatch.t1}</span>
                <span style={{color:"#fff",fontSize:11,opacity:0.7}}>vs</span>
                <span style={{background:TC[pvMatch.t2]||"#64748b",color:"#fff",fontSize:10,fontWeight:800,padding:"2px 7px",borderRadius:4}}>{pvMatch.t2}</span>
              </div>
              <div style={{color:"#fff",fontSize:12,fontWeight:700}}>Points: <span style={{color:"#FBBF24"}}>{totalPts} pts</span></div>
            </div>}
            {/* Cricket pitch */}
            <div style={{
              background:"radial-gradient(ellipse 70% 90% at center, #2d7a3a 0%, #1f5a28 60%, #16401d 100%)",
              minHeight:"calc(100vh - 180px)",
              padding:"8px 8px 14px",
              position:"relative"
            }}>
              {/* Pitch outline */}
              <div style={{position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",width:"45%",height:"82%",border:"2px dashed rgba(255,255,255,0.18)",borderRadius:"50%",pointerEvents:"none"}}/>
              {/* Sections */}
              {[["WK","🧤","WICKET-KEEPERS"],["BAT","🏏","BATTERS"],["AR","⚡","ALL ROUNDERS"],["BWL","🎯","BOWLERS"]].map(([key,ico,lbl])=>{
                const players=grouped[key]||[];
                if(players.length===0)return null;
                return(
                  <div key={key} style={{position:"relative",zIndex:1}}>
                    {sectionLabel(ico,lbl)}
                    <div style={{display:"flex",justifyContent:"space-around",alignItems:"flex-start",flexWrap:"wrap",gap:6,padding:"2px 4px"}}>
                      {players.map(renderPlayer)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      }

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
                    <div style={{fontSize:12,fontWeight:700,color:th.warn}}>{theirs||"-"}</div>
                    {same?<div style={{fontSize:9,color:th.success,marginTop:1}}>Same as yours</div>:<div style={{fontSize:10,color:th.t2,marginTop:1}}>Yours: {mine||"-"}</div>}
                  </div>
                ))}
              </div>
            </div>
            {uniqueToThem.length>0&&<div style={{padding:"7px 12px",borderBottom:uniqueToMe.length>0?"1px solid "+th.sep:"none"}}>
              <div style={{fontSize:10,color:"#F87171",fontWeight:600,marginBottom:4}}>Their edge ({uniqueToThem.length})</div>
              <div style={{display:"flex",flexWrap:"wrap",gap:4}}>{uniqueToThem.map(n=><span key={n} style={{background:"rgba(248,113,113,0.07)",color:th.t1,border:"1px solid rgba(248,113,113,0.15)",borderRadius:5,padding:"2px 7px",fontSize:11}}>{n}</span>)}</div>
            </div>}
            {uniqueToMe.length>0&&<div style={{padding:"7px 12px"}}>
              <div style={{fontSize:10,color:th.accent,fontWeight:600,marginBottom:4}}>Your edge ({uniqueToMe.length})</div>
              <div style={{display:"flex",flexWrap:"wrap",gap:4}}>{uniqueToMe.map(n=><span key={n} style={{background:th.accentBg,color:th.t1,border:"1px solid "+th.accent+"20",borderRadius:5,padding:"2px 7px",fontSize:11}}>{n}</span>)}</div>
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


    /* ── Team comparison view — Dream11 style ── */
    if(compareTeams){
      const{teamA,teamB,lgCode}=compareTeams;
      const sA=new Set((teamA.selected||[]).map(p=>p.n));
      const sB=new Set((teamB.selected||[]).map(p=>p.n));
      const hasPts=Object.keys(pStats).length>0;
      function getP(name,cap,vc){const{base}=calcPts(fuzzyPStats(name));return applyMul(base,name===cap,name===vc);}
      function getBase(name){return calcPts(fuzzyPStats(name)).base;}

      // Totals
      const totA=hasPts?(teamA.selected||[]).reduce((s,p)=>s+getP(p.n,teamA.captain,teamA.vc),0):teamA.points;
      const totB=hasPts?(teamB.selected||[]).reduce((s,p)=>s+getP(p.n,teamB.captain,teamB.vc),0):teamB.points;
      const diff=Math.abs(totA-totB);const aWins=totA>=totB;

      // Categorise players
      const onlyA=[...(teamA.selected||[])].filter(p=>!sB.has(p.n));
      const onlyB=[...(teamB.selected||[])].filter(p=>!sA.has(p.n));
      const common=[...(teamA.selected||[])].filter(p=>sB.has(p.n));
      const commonDiffCap=common.filter(p=>{
        const isCapA=p.n===teamA.captain,isVCA=p.n===teamA.vc;
        const isCapB=p.n===teamB.captain,isVCB=p.n===teamB.vc;
        return isCapA!==isCapB||isVCA!==isVCB;
      });
      const commonSame=common.filter(p=>{
        return (p.n===teamA.captain)===(p.n===teamB.captain)&&(p.n===teamA.vc)===(p.n===teamB.vc);
      });

      // Sort unique players by pts desc and zip into pairs
      const srtA=hasPts?[...onlyA].sort((a,b)=>getP(b.n,teamA.captain,teamA.vc)-getP(a.n,teamA.captain,teamA.vc)):onlyA;
      const srtB=hasPts?[...onlyB].sort((a,b)=>getP(b.n,teamB.captain,teamB.vc)-getP(a.n,teamB.captain,teamB.vc)):onlyB;
      const diffPairs=Array.from({length:Math.max(srtA.length,srtB.length)}).map((_,i)=>({a:srtA[i]||null,b:srtB[i]||null}));

      // Sub-totals
      const diffPtsA=hasPts?srtA.reduce((s,p)=>s+getP(p.n,teamA.captain,teamA.vc),0):null;
      const diffPtsB=hasPts?srtB.reduce((s,p)=>s+getP(p.n,teamB.captain,teamB.vc),0):null;
      const capPtsA=hasPts?commonDiffCap.reduce((s,p)=>s+getP(p.n,teamA.captain,teamA.vc),0):null;
      const capPtsB=hasPts?commonDiffCap.reduce((s,p)=>s+getP(p.n,teamB.captain,teamB.vc),0):null;
      const commonPts=hasPts?commonSame.reduce((s,p)=>s+getP(p.n,teamA.captain,teamA.vc),0):null;

      // Ranks
      const cmpLg=[...(allLocalLeagues||[])].find(l=>l.code===lgCode)||league;
      const cmpRanked=[...(cmpLg?.teams||[])].sort((a,b)=>b.points-a.points);
      const rankA=cmpRanked.findIndex(t=>t.ownerName===teamA.ownerName)+1;
      const rankB=cmpRanked.findIndex(t=>t.ownerName===teamB.ownerName)+1;

      // ── Face-off row (left player | pts gap | right player) ──
      function FaceRow({pa,pb}){
        const ptsA=pa&&hasPts?getP(pa.n,teamA.captain,teamA.vc):null;
        const ptsB=pb&&hasPts?getP(pb.n,teamB.captain,teamB.vc):null;
        const baseA=pa&&hasPts?getBase(pa.n):null;
        const baseB=pb&&hasPts?getBase(pb.n):null;
        const logA=pa&&hasPts?(calcPts(fuzzyPStats(pa.n)).log||[]).filter(e=>e.l!=="XI"):[];
        const logB=pb&&hasPts?(calcPts(fuzzyPStats(pb.n)).log||[]).filter(e=>e.l!=="XI"):[];
        const isCapA=pa&&pa.n===teamA.captain,isVCA=pa&&pa.n===teamA.vc;
        const isCapB=pb&&pb.n===teamB.captain,isVCB=pb&&pb.n===teamB.vc;
        const tCA=pa?TC[pa.team]||"#64748b":"transparent";
        const tCB=pb?TC[pb.team]||"#64748b":"transparent";
        const Cap=({c,v})=>c?<span style={{background:th.warn,color:"#000",borderRadius:"50%",width:15,height:15,display:"inline-flex",alignItems:"center",justifyContent:"center",fontSize:7,fontWeight:900,flexShrink:0,lineHeight:1}}>C</span>:v?<span style={{background:"rgba(252,211,77,0.15)",color:th.warn,border:"1px solid "+th.warn+"50",borderRadius:"50%",width:15,height:15,display:"inline-flex",alignItems:"center",justifyContent:"center",fontSize:7,fontWeight:800,flexShrink:0,lineHeight:1}}>VC</span>:null;
        const hasChips=logA.length>0||logB.length>0;
        const Chip=({e})=>{
          const pc=e.p>0?th.success:e.p<0?"#F87171":th.t3;
          return <span style={{background:e.p>0?"rgba(45,212,191,0.07)":e.p<0?"rgba(248,113,113,0.07)":"rgba(255,255,255,0.04)",border:"1px solid "+(e.p>0?th.success+"25":e.p<0?"rgba(248,113,113,0.25)":th.brd),borderRadius:3,padding:"1px 4px",fontSize:8,fontWeight:700,color:pc,whiteSpace:"nowrap"}}>{e.p>0?"+":""}{e.p} {e.l}</span>;
        };
        return(
          <React.Fragment>
          <div style={{display:"flex",alignItems:"center",borderBottom:hasChips?"none":"1px solid "+th.sep,minHeight:54,background:th.card}}>
            {/* Left player */}
            <div style={{flex:1,padding:"7px 6px 7px 12px",minWidth:0,borderLeft:"3px solid "+tCA}}>
              {pa&&<>
                <div style={{display:"flex",alignItems:"center",gap:4}}>
                  <Cap c={isCapA} v={isVCA}/>
                  <span style={{fontSize:12,fontWeight:700,color:th.t1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{pa.n}</span>
                </div>
                <div style={{fontSize:10,marginTop:2}}><span style={{color:tCA,fontWeight:600}}>{pa.team}</span> · <span style={{color:th.t3}}>{pa.r}</span></div>
              </>}
            </div>
            {/* Points in centre */}
            <div style={{display:"flex",alignItems:"center",flexShrink:0,padding:"0 4px"}}>
              <div style={{textAlign:"right",minWidth:38}}>
                {ptsA!==null?<>
                  <div style={{fontSize:17,fontWeight:900,color:isCapA?th.warn:"#E6EDF3",lineHeight:1}}>{ptsA}</div>
                  {(isCapA||isVCA)&&<div style={{fontSize:8,color:th.t3}}>×{isCapA?2:1.5} {baseA}</div>}
                </>:pa?<div style={{fontSize:11,color:th.t3}}>-</div>:<div/>}
              </div>
              <div style={{width:1,background:th.sep,height:32,margin:"0 6px"}}/>
              <div style={{textAlign:"left",minWidth:38}}>
                {ptsB!==null?<>
                  <div style={{fontSize:17,fontWeight:900,color:isCapB?th.warn:"#E6EDF3",lineHeight:1}}>{ptsB}</div>
                  {(isCapB||isVCB)&&<div style={{fontSize:8,color:th.t3}}>×{isCapB?2:1.5} {baseB}</div>}
                </>:pb?<div style={{fontSize:11,color:th.t3}}>-</div>:<div/>}
              </div>
            </div>
            {/* Right player */}
            <div style={{flex:1,padding:"7px 12px 7px 6px",minWidth:0,textAlign:"right",borderRight:"3px solid "+tCB}}>
              {pb&&<>
                <div style={{display:"flex",alignItems:"center",justifyContent:"flex-end",gap:4}}>
                  <span style={{fontSize:12,fontWeight:700,color:th.t1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{pb.n}</span>
                  <Cap c={isCapB} v={isVCB}/>
                </div>
                <div style={{fontSize:10,marginTop:2}}><span style={{color:tCB,fontWeight:600}}>{pb.team}</span> · <span style={{color:th.t3}}>{pb.r}</span></div>
              </>}
            </div>
          </div>
          {/* Breakdown chips row — left side | divider | right side */}
          {hasChips&&(
            <div style={{display:"flex",borderBottom:"1px solid "+th.sep,background:th.card}}>
              <div style={{flex:1,padding:"3px 6px 5px 12px",display:"flex",flexWrap:"wrap",gap:2,borderLeft:"3px solid "+tCA}}>
                {logA.map((e,j)=><Chip key={j} e={e}/>)}
              </div>
              <div style={{width:1,background:th.sep,flexShrink:0}}/>
              <div style={{flex:1,padding:"3px 12px 5px 6px",display:"flex",flexWrap:"wrap",gap:2,justifyContent:"flex-end",borderRight:"3px solid "+tCB}}>
                {logB.map((e,j)=><Chip key={j} e={e}/>)}
              </div>
            </div>
          )}
          </React.Fragment>
        );
      }

      function SecHdr({title,subtitle,subColor}){
        return(
          <div style={{padding:"12px 14px 6px",textAlign:"center",borderTop:"1px solid "+th.sep,background:th.bg}}>
            <div style={{fontSize:13,fontWeight:800,color:th.t1}}>{title}</div>
            {subtitle&&<div style={{fontSize:11,color:subColor||th.t3,marginTop:3}}>{subtitle}</div>}
          </div>
        );
      }

      return(
        <div style={{minHeight:"100vh",background:th.bg,paddingBottom:72}}>
          {s.hdr("Compare Teams",null,()=>setCompareTeams(null))}

          {/* Profile banner */}
          <div style={{background:"#0D1117",padding:"14px 14px 10px"}}>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:12}}>
              {/* A — left */}
              <div>
                <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}>
                  <div style={{width:38,height:38,borderRadius:"50%",background:th.accent+"28",border:"2px solid "+th.accent+"55",display:"flex",alignItems:"center",justifyContent:"center",fontSize:15,fontWeight:900,color:th.accent,flexShrink:0}}>
                    {(teamA.ownerName||"?").charAt(0)}
                  </div>
                  <div style={{minWidth:0}}>
                    <div style={{fontSize:13,fontWeight:800,color:th.t1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{teamA.ownerName}</div>
                    <div style={{fontSize:10,color:th.t3,background:"rgba(255,255,255,0.05)",borderRadius:4,padding:"1px 6px",display:"inline-block",marginTop:2}}>{teamA.teamName||"Team"}</div>
                  </div>
                </div>
                {rankA>0&&<div style={{fontSize:11,fontWeight:700,color:aWins?th.accent:th.t3}}>#{rankA}</div>}
              </div>
              {/* B — right */}
              <div style={{textAlign:"right"}}>
                <div style={{display:"flex",alignItems:"center",justifyContent:"flex-end",gap:8,marginBottom:4}}>
                  <div style={{minWidth:0}}>
                    <div style={{fontSize:13,fontWeight:800,color:th.t1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{teamB.ownerName}</div>
                    <div style={{fontSize:10,color:th.t3,background:"rgba(255,255,255,0.05)",borderRadius:4,padding:"1px 6px",display:"inline-block",marginTop:2}}>{teamB.teamName||"Team"}</div>
                  </div>
                  <div style={{width:38,height:38,borderRadius:"50%",background:th.success+"28",border:"2px solid "+th.success+"55",display:"flex",alignItems:"center",justifyContent:"center",fontSize:15,fontWeight:900,color:th.success,flexShrink:0}}>
                    {(teamB.ownerName||"?").charAt(0)}
                  </div>
                </div>
                {rankB>0&&<div style={{fontSize:11,fontWeight:700,color:!aWins?th.success:th.t3}}>#{rankB}</div>}
              </div>
            </div>
            {/* Total points */}
            <div style={{textAlign:"center",borderTop:"1px solid rgba(255,255,255,0.06)",paddingTop:10}}>
              <div style={{fontSize:10,color:"#8B949E",marginBottom:6,textTransform:"uppercase",letterSpacing:"1px"}}>Total Points</div>
              <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
                <span style={{fontSize:32,fontWeight:900,color:aWins?th.accent:"#8B949E",lineHeight:1}}>{totA}</span>
                <span style={{fontSize:20,color:"#484F58",fontWeight:300,lineHeight:1}}>/</span>
                <span style={{fontSize:32,fontWeight:900,color:!aWins?th.success:"#8B949E",lineHeight:1}}>{totB}</span>
              </div>
              {diff>0&&<div style={{fontSize:12,fontWeight:700,color:aWins?"#F87171":th.success,marginTop:6}}>
                {aWins?"You are winning by "+diff+" pts":teamB.ownerName+" is winning by "+diff+" pts"}
              </div>}
              {!hasPts&&<div style={{fontSize:10,color:th.t3,marginTop:6}}>Load scores to see per-player breakdown ↓</div>}
            </div>
          </div>

          {/* Different Players */}
          {(onlyA.length>0||onlyB.length>0)&&<>
            <SecHdr
              title="Different Players"
              subtitle={diffPtsA!==null&&diffPtsB!==null&&diffPtsA!==diffPtsB?(diffPtsA>diffPtsB?"Your":"Opponent's")+" players scored "+Math.abs(diffPtsA-diffPtsB)+" pts more":null}
              subColor={diffPtsA!==null&&diffPtsB!==null?(diffPtsA>diffPtsB?th.accent:"#F87171"):null}
            />
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",padding:"2px 12px 4px",background:th.bg}}>
              <div style={{fontSize:9,fontWeight:700,color:th.t3}}>{teamA.ownerName}</div>
              <div style={{fontSize:9,fontWeight:700,color:th.t3,textAlign:"right"}}>{teamB.ownerName}</div>
            </div>
            {diffPairs.map(({a,b},i)=><FaceRow key={i} pa={a} pb={b}/>)}
          </>}

          {/* Common with different C/VC */}
          {commonDiffCap.length>0&&<>
            <SecHdr
              title="Common Players · Different C/VC"
              subtitle={capPtsA!==null&&capPtsB!==null&&capPtsA!==capPtsB?(capPtsA>capPtsB?"Your":"Opponent's")+" players scored "+Math.abs(capPtsA-capPtsB)+" pts more":null}
              subColor={capPtsA!==null&&capPtsB!==null?(capPtsA>capPtsB?th.accent:"#F87171"):null}
            />
            {commonDiffCap.map((p,i)=>{
              const pB=(teamB.selected||[]).find(q=>q.n===p.n)||p;
              return <FaceRow key={i} pa={p} pb={pB}/>;
            })}
          </>}

          {/* Common players — same C/VC */}
          {commonSame.length>0&&<>
            <SecHdr
              title={"Common Players · "+commonSame.length+" players"}
              subtitle={commonPts!==null?commonPts+" pts (same for both)":null}
            />
            {commonSame.map(p=>{
              const tC=TC[p.team]||"#64748b";
              const isCap=p.n===teamA.captain,isVC=p.n===teamA.vc;
              const pts=hasPts?getP(p.n,teamA.captain,teamA.vc):null;
              const base=hasPts?getBase(p.n):null;
              return(
                <div key={p.n} style={{display:"flex",alignItems:"center",gap:10,padding:"9px 14px",borderBottom:"1px solid "+th.sep,background:th.card,position:"relative"}}>
                  <div style={{position:"absolute",left:0,top:0,bottom:0,width:3,background:tC,borderRadius:"2px 0 0 2px"}}/>
                  <div style={{width:28,height:28,borderRadius:"50%",background:tC+"18",border:"1.5px solid "+tC+"35",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,marginLeft:5}}><RoleIcon role={p.r} size={12}/></div>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{display:"flex",alignItems:"center",gap:4}}>
                      <span style={{fontSize:12,fontWeight:600,color:th.t1}}>{p.n}</span>
                      {isCap&&<span style={{background:th.warn,color:"#000",borderRadius:3,padding:"1px 5px",fontSize:8,fontWeight:900}}>C</span>}
                      {isVC&&<span style={{background:th.warnBg,color:th.warn,border:"1px solid "+th.warn+"50",borderRadius:3,padding:"1px 5px",fontSize:8,fontWeight:800}}>VC</span>}
                    </div>
                    <div style={{fontSize:10,marginTop:1}}><span style={{color:tC,fontWeight:600}}>{p.team}</span> · <span style={{color:th.t3}}>{p.r}</span></div>
                  </div>
                  {pts!==null&&<div style={{textAlign:"right",flexShrink:0}}>
                    <div style={{fontSize:18,fontWeight:800,color:isCap?th.warn:th.success,lineHeight:1}}>{pts}</div>
                    {(isCap||isVC)&&<div style={{fontSize:8,color:th.t3}}>×{isCap?2:1.5} {base}</div>}
                  </div>}
                </div>
              );
            })}
          </>}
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
      // Only use pStats when it was fetched for the same league (prevent score bleed from different match)
      const hasPStats=Object.keys(pStats).length>0;
      // Fuzzy name match: Cricbuzz may return "P Singh" for "Prabhsimran Singh"
      // Build a lookup map: normalized last name → pStats key
      const pStatsKeys=Object.keys(pStats);
      const lastName=n=>(typeof n==="string"?n.trim().split(" ").slice(-1)[0].toLowerCase():"");
      const first3=n=>(typeof n==="string"?n.trim().toLowerCase().slice(0,3):"");
      function fuzzyFindStats(playerName){
        if(!playerName||typeof playerName!=="string")return {};
        if(pStats[playerName]!==undefined)return pStats[playerName]??{};
        // Match on last name + first-3-letters (swa≠abh prevents Singh false positives)
        const last=lastName(playerName),f3=first3(playerName);
        if(!last&&!f3)return {};
        const matches=pStatsKeys.filter(k=>lastName(k)===last&&first3(k)===f3);
        if(matches.length===1)return pStats[matches[0]]??{};
        // Not found → return empty object so calcPts gives 4pts (Playing XI baseline), never '-'
        return {};
      }
      const getPlayerPts=function(playerName){
        // Always compute points: real stats if available, baseline (4 = Playing XI floor) otherwise
        const stats_raw=hasPStats?fuzzyFindStats(playerName):{};
        const stats=calcPts(stats_raw||{});
        const isCp=playerName===drillTeam.captain;
        const isVc=playerName===drillTeam.vc;
        return{total:applyMul(stats.base,isCp,isVc),base:stats.base,log:stats.log||[],hasData:hasPStats&&stats_raw!=null&&Object.keys(stats_raw).length>0};
      };
      const players=(drillTeam.selected||[]).filter(p=>p&&typeof p==="object");
      const sorted=[...players].sort((a,b)=>{
        const pa=getPlayerPts(a.n),pb=getPlayerPts(b.n);
        if(pa.total!==null&&pb.total!==null)return pb.total-pa.total;
        return (b.c||0)-(a.c||0);
      });
      const totalPts=players.length>0?players.reduce((s,p)=>s+(getPlayerPts(p.n).total||0),0):(drillTeam.points||0);

      /* ── Dream11-style pitch view (own team only) ── */
      if(isMe){
        const pvMatch=lMatch;
        const matchTeams=pvMatch?[pvMatch.t1,pvMatch.t2]:[];
        const started=pvMatch?isStarted(pvMatch):false;
        const pvCap=drillTeam.captain,pvVC=drillTeam.vc;
        const grouped={WK:[],BAT:[],AR:[],BWL:[]};
        players.forEach(pl=>{(grouped[pl.r]||grouped.BAT).push(pl);});
        const renderPlayer=(pl)=>{
          const isCap=pl.n===pvCap,isVC=pl.n===pvVC;
          const tC=TC[pl.team]||"#64748b";
          const inMatch=matchTeams.length===0||matchTeams.includes(pl.team);
          const{total}=getPlayerPts(pl.n);
          const parts=pl.n.split(" ");
          const shortN=parts.length>1?parts[0][0]+". "+parts.slice(1).join(" "):pl.n;
          return(
            <div key={pl.n} style={{flex:"0 0 auto",width:78,display:"flex",flexDirection:"column",alignItems:"center",gap:2,position:"relative"}}>
              {/* Top-right badge column */}
              <div style={{position:"absolute",top:14,right:6,display:"flex",flexDirection:"column",gap:3,alignItems:"center",zIndex:2}}>
                {!inMatch&&<span style={{fontSize:12,lineHeight:1,filter:"drop-shadow(0 1px 2px rgba(0,0,0,0.6))"}} title="Team not in this match">✈</span>}
                {isCap&&<span style={{background:"#FBBF24",color:"#000",borderRadius:"50%",width:17,height:17,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:900,boxShadow:"0 1px 3px rgba(0,0,0,0.5)"}}>C</span>}
                {isVC&&<span style={{background:"#fff",color:"#000",borderRadius:"50%",width:17,height:17,display:"flex",alignItems:"center",justifyContent:"center",fontSize:8,fontWeight:900,boxShadow:"0 1px 3px rgba(0,0,0,0.5)"}}>VC</span>}
              </div>
              {/* Team badge */}
              <div style={{background:tC,color:"#fff",fontSize:8,fontWeight:800,padding:"1px 6px",borderRadius:3,letterSpacing:"0.3px"}}>{pl.team}</div>
              {/* Avatar */}
              <div style={{width:42,height:42,borderRadius:"50%",background:"#1f2937",border:"2px solid "+tC,display:"flex",alignItems:"center",justifyContent:"center",boxShadow:"0 2px 6px rgba(0,0,0,0.4)",overflow:"hidden"}}>
                {faceMap[pl.n]
                  ?<img src={`https://www.cricbuzz.com/a/img/v1/192x192/i1/c${faceMap[pl.n]}/.jpg`} alt="" style={{width:"100%",height:"100%",objectFit:"cover"}} onError={(e)=>{e.target.style.display="none";}}/>
                  :<RoleIcon role={pl.r} size={20}/>}
              </div>
              {/* Name pill */}
              <div style={{background:"rgba(0,0,0,0.78)",color:"#fff",fontSize:9.5,fontWeight:600,padding:"2px 7px",borderRadius:10,maxWidth:"100%",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",textAlign:"center"}}>{shortN}</div>
              {/* Points: shows baseline (4/8/6) pre-match, real after */}
              <div style={{fontSize:10,fontWeight:800,color:hasPStats?"#FBBF24":"rgba(255,255,255,0.7)",lineHeight:1,textShadow:"0 1px 2px rgba(0,0,0,0.6)"}}>{total} pts</div>
            </div>
          );
        };
        const sectionLabel=(ico,txt)=>(
          <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:6,margin:"6px 0 4px"}}>
            <span style={{fontSize:11}}>{ico}</span>
            <span style={{color:"#fff",fontSize:9.5,fontWeight:700,letterSpacing:"1.2px"}}>{txt}</span>
          </div>
        );
        return(
          <div style={{minHeight:"100vh",background:"#0e3a18",paddingBottom:72,display:"flex",flexDirection:"column"}}>
            {s.hdr(drillTeam.teamName,"by "+drillTeam.ownerName+" · "+totalPts+" pts",()=>setDrillTeam(null))}
            {pvMatch&&<div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"8px 14px",background:"rgba(0,0,0,0.4)"}}>
              <div style={{display:"flex",alignItems:"center",gap:8}}>
                <span style={{background:TC[pvMatch.t1]||"#64748b",color:"#fff",fontSize:10,fontWeight:800,padding:"2px 7px",borderRadius:4}}>{pvMatch.t1}</span>
                <span style={{color:"#fff",fontSize:11,opacity:0.7}}>vs</span>
                <span style={{background:TC[pvMatch.t2]||"#64748b",color:"#fff",fontSize:10,fontWeight:800,padding:"2px 7px",borderRadius:4}}>{pvMatch.t2}</span>
              </div>
              <div style={{color:"#fff",fontSize:12,fontWeight:700}}>Points: <span style={{color:"#FBBF24"}}>{totalPts} pts</span></div>
            </div>}
            <div style={{
              background:"radial-gradient(ellipse 80% 100% at center, #2d7a3a 0%, #1f5a28 55%, #16401d 100%)",
              flex:1,
              minHeight:"calc(100vh - 180px)",
              padding:"4px 0 12px",
              position:"relative",
              overflow:"hidden",
              display:"flex",
              flexDirection:"column",
              justifyContent:"space-around"
            }}>
              {/* Pitch oval outline */}
              <div style={{position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",width:"82%",height:"94%",border:"2px dashed rgba(255,255,255,0.18)",borderRadius:"50%",pointerEvents:"none"}}/>
              {/* Center pitch strip */}
              <div style={{position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",width:"13%",height:"50%",background:"rgba(184,134,68,0.14)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:4,pointerEvents:"none"}}/>
              {[["WK","🧤","WICKET-KEEPERS"],["BAT","🏏","BATTERS"],["AR","⚡","ALL ROUNDERS"],["BWL","🎯","BOWLERS"]].map(([key,ico,lbl])=>{
                const rowPlayers=grouped[key]||[];
                if(rowPlayers.length===0)return null;
                // Inset rows by player count: more players → less side padding (fills the curve)
                const sidePad=rowPlayers.length>=4?"2%":rowPlayers.length===3?"6%":rowPlayers.length===2?"22%":"38%";
                return(
                  <div key={key} style={{position:"relative",zIndex:1}}>
                    {sectionLabel(ico,lbl)}
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",flexWrap:"nowrap",gap:0,padding:`0 ${sidePad}`}}>
                      {rowPlayers.map(renderPlayer)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      }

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
                <React.Fragment key={player.n}>
                <div style={{display:"flex",alignItems:"center",gap:10,padding:"9px 14px",borderBottom:"1px solid "+th.sep,background:isCap?th.warnBg:th.card,position:"relative"}}>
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
                {/* Points breakdown chips — show when scores loaded and player has meaningful data */}
                {total!==null&&getPlayerPts(player.n).log.filter(e=>e.l!=="XI").length>0&&(
                  <div style={{display:"flex",flexWrap:"wrap",gap:3,padding:"4px 14px 8px",borderBottom:"1px solid "+th.sep,background:th.card}}>
                    {getPlayerPts(player.n).log.map((e,j)=>{
                      const pc=e.p>0?th.success:e.p<0?"#F87171":th.t3;
                      const bg=e.p>0?"rgba(45,212,191,0.07)":e.p<0?"rgba(248,113,113,0.07)":"rgba(255,255,255,0.04)";
                      return(
                        <span key={j} style={{background:bg,border:"1px solid "+(e.p>0?th.success+"25":e.p<0?"rgba(248,113,113,0.25)":th.brd),
                          borderRadius:4,padding:"1px 5px",fontSize:9,fontWeight:700,
                          color:pc,whiteSpace:"nowrap"}}>
                          {e.p>0?"+":""}{e.p} {e.l}
                        </span>
                      );
                    })}
                  </div>
                )}
                </React.Fragment>
              );
            })}
          </div>
          <div style={{padding:"10px 14px 14px",background:th.card,borderTop:"1px solid "+th.sep,textAlign:"center"}}>
            <div style={{fontSize:13,color:th.t2}}>Total: <b style={{color:isMe?th.accent:th.success,fontSize:18}}>{hasPStats?sorted.reduce((s,p)=>s+(getPlayerPts(p.n).total||0),0):drillTeam.points}</b> pts</div>
          </div>
        </div>
      );
    }

    /* ── All-leagues standings with collapse/expand ── */
    if(allLocalLeagues.length===0&&!league){
      return(
        <div style={{minHeight:"100vh",background:th.bg,paddingBottom:72,display:"flex",flexDirection:"column"}}>
          {s.hdr("Standings","All Leagues",null,s.nightBtn())}
          <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"32px 24px",textAlign:"center"}}>
            <div style={{fontSize:48,marginBottom:16}}>📊</div>
            <div style={{fontSize:16,fontWeight:700,color:th.t1,marginBottom:8}}>No leagues yet</div>
            <div style={{fontSize:13,color:th.t2,marginBottom:20}}>Build a team and join a league in the League tab.</div>
            <button onClick={()=>setTab(1)} style={s.btn(th.accent,{padding:"11px 24px"})}>Go to Leagues</button>
          </div>
        </div>
      );
    }

    // Merge allLocalLeagues with the active league (active league has full team data incl. selected[])
    const mergedLeagues=(()=>{
      const byCode=new Map((allLocalLeagues||[]).map(l=>[l.code,l]));
      // Always override active league with fresh league state (refreshed on tab open + every 10s)
      if(league) byCode.set(league.code,league);
      return [...byCode.values()];
    })();

    // Sort: live (most relevant — match is on now) → future (soonest first)
    //       → past (newest completed first). Putting live at the top means a
    //       league that goes live during the day stays pinned at the top of
    //       Standings instead of dropping into the middle between upcoming
    //       and finished leagues.
    const sortedStandings=[...mergedLeagues].sort((a,b)=>{
      const aM=SC.find(s=>s.m===a.matchId),bM=SC.find(s=>s.m===b.matchId);
      const aLive=aM?isActuallyLive(aM):false,bLive=bM?isActuallyLive(bM):false;
      const aDone=aM?isCompleted(aM):false,bDone=bM?isCompleted(bM):false;
      const aFuture=!aLive&&!aDone,bFuture=!bLive&&!bDone;
      // 1. Live first
      if(aLive&&!bLive)return -1;
      if(!aLive&&bLive)return 1;
      // 2. Future next (soonest first)
      if(aFuture&&!bFuture)return -1;
      if(!aFuture&&bFuture)return 1;
      if(aFuture&&bFuture){
        const aStart=aM?startUTC(aM).getTime():Infinity;
        const bStart=bM?startUTC(bM).getTime():Infinity;
        return aStart-bStart;
      }
      // 3. Past last (newest completed first)
      return (b.createdAt||0)-(a.createdAt||0);
    });

    const rankG=["linear-gradient(135deg,#FFD700,#FFA500)","linear-gradient(135deg,#C0C0C0,#A0A0A0)","linear-gradient(135deg,#CD7F32,#A0522D)"];
    const rankC=["#FCD34D","#9CA3AF","#CD7F32"];

    return(
      <div style={{minHeight:"100vh",background:th.bg,paddingBottom:80}}>
        {lgLoading&&<Overlay msg="Refreshing..."/>}
        {s.hdr("Standings","All Leagues",null,
          <div style={{display:"flex",gap:6,alignItems:"center"}}>
            {loggedInUser==="ADIPOLYGON"&&league&&(
              <button onClick={async()=>{
                setLgLoading(true);
                try{
                  await LG.save(league);
                  const fresh=await LG.refresh(league.code);
                  if(fresh)setLeague(fresh);
                  setSfMsg("✓ League synced to DB — "+league.teams.length+" teams saved");
                }catch(e){setSfMsg("Sync failed: "+e.message);}
                setTimeout(()=>setSfMsg(""),4000);
                setLgLoading(false);
              }} style={{background:"rgba(45,212,191,0.12)",border:"1px solid rgba(45,212,191,0.3)",borderRadius:8,padding:"5px 10px",color:th.success,fontSize:11,cursor:"pointer",fontWeight:700,flexShrink:0}}>
                💾 Sync DB
              </button>
            )}
            {s.nightBtn()}
          </div>
        )}

        {/* Banner: there is a LIVE match right now but user's active league is not for it */}
        {(()=>{
          const liveMatch=SC.find(m=>isActuallyLive(m));
          if(!liveMatch)return null;
          const hasLiveLeague=sortedStandings.some(lg=>lg.matchId===liveMatch.m&&league?.code===lg.code);
          if(hasLiveLeague)return null;
          const inAnyLeague=sortedStandings.some(lg=>lg.matchId===liveMatch.m);
          return(
            <div onClick={()=>setTab(1)} style={{margin:"0 14px 10px",padding:"12px 14px",background:"rgba(16,185,129,0.08)",border:"1.5px solid rgba(16,185,129,0.35)",borderRadius:12,cursor:"pointer",display:"flex",alignItems:"center",gap:10}}>
              <span style={{fontSize:20}}>🟢</span>
              <div style={{flex:1}}>
                <div style={{fontWeight:700,fontSize:13,color:"#10B981"}}>{liveMatch.t1} vs {liveMatch.t2} is LIVE now</div>
                <div style={{fontSize:11,color:th.t2,marginTop:2}}>{inAnyLeague?"Tap to switch to your live league →":"No league for this match yet — tap to join one →"}</div>
              </div>
              <span style={{color:"#10B981",fontSize:18}}>›</span>
            </div>
          );
        })()}

        {sortedStandings.map(lg=>{
          const isActive=league?.code===lg.code;
          const fullLg=isActive?league:null;
          const lgMatch=SC.find(s=>s.m===lg.matchId);
          // If match has dropped off the live schedule, infer done/started from whether teams have scores
          const teamsHavePts=(lg.teams||[]).some(t=>(t.points||0)>0);
          const isLive=lgMatch?isActuallyLive(lgMatch):false;
          const isDone=lgMatch?isCompleted(lgMatch):teamsHavePts;
          const lStarted=lgMatch?isStarted(lgMatch):teamsHavePts;
          const isDoneToday=isDone&&lgMatch&&lgMatch.d===getTodayStr();
          const isExpanded=expandedLeagues.has(lg.code);
          const teams=[...(lg.teams||[])].sort((a,b)=>b.points-a.points);
          const myRankInThis=teams.findIndex(t=>t.ownerName===myOwnerName)+1;
          const spotsLeft=fullLg?Math.max(0,(fullLg.maxTeams||lg.maxTeams||10)-teams.length):0;
          const toggleExpand=(e)=>{e.stopPropagation();setExpandedLeagues(prev=>{const n=new Set(prev);n.has(lg.code)?n.delete(lg.code):n.add(lg.code);return n;});};

          return(
            <div key={lg.code} style={{margin:"0 14px 10px"}}>
              {/* ─── Card header (always visible) ─── */}
              <div onClick={toggleExpand} style={{...s.card({padding:"12px 14px",cursor:"pointer",
                border:"1.5px solid "+(isLive?"rgba(45,212,191,0.35)":isActive?th.accent+"50":isDone?"rgba(139,92,246,0.2)":th.brd),
                background:isLive?"rgba(45,212,191,0.04)":isActive?th.accentBg:"transparent",
                borderRadius:isExpanded?"12px 12px 0 0":12})}}>
                <div style={{display:"flex",alignItems:"center",gap:10}}>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{display:"flex",alignItems:"center",gap:4,flexWrap:"wrap",marginBottom:3}}>
                      {isActive&&!isDone&&!isLive&&<span style={{fontSize:8,background:th.accent,color:"#fff",borderRadius:3,padding:"1px 5px",fontWeight:700}}>ACTIVE</span>}
                      {isLive&&<span style={{fontSize:8,background:th.successBg,color:th.success,borderRadius:3,padding:"1px 5px",fontWeight:700}}>🟢 LIVE</span>}
                      {isDone&&<span style={{fontSize:8,background:"rgba(139,92,246,0.15)",color:"#A78BFA",borderRadius:3,padding:"1px 5px",fontWeight:700}}>DONE</span>}
                      {!isLive&&!isDone&&lgMatch&&<span style={{fontSize:8,background:th.card2,color:th.t3,borderRadius:3,padding:"1px 5px",fontWeight:600}}>UPCOMING</span>}
                    </div>
                    <div style={{fontSize:13,fontWeight:700,color:th.t1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{lg.name||lg.code}</div>
                    <div style={{fontSize:10,color:th.t2,marginTop:1,display:"flex",alignItems:"center",gap:4,flexWrap:"wrap"}}>
                      {lgMatch?<><TeamLogo team={lgMatch.t1} size={14}/><span>{lgMatch.t1}</span><span>vs</span><TeamLogo team={lgMatch.t2} size={14}/><span>{lgMatch.t2}</span></>:<span>{lg.matchTitle||lg.code}</span>}
                      <span>· {teams.length} teams</span>
                      {myRankInThis>0&&<span style={{color:th.accent,fontWeight:600}}>· #{myRankInThis} rank</span>}
                    </div>
                    {teams[0]?.points>0&&<div style={{fontSize:9,color:"#FCD34D",marginTop:2}}>🏆 {teams[0].teamName||teams[0].ownerName} · {teams[0].points}pts</div>}
                  </div>
                  <div style={{display:"flex",alignItems:"center",gap:6,flexShrink:0}}>
                    {isActive&&isLive&&<button onClick={e=>{e.stopPropagation();refreshLeague();}} style={{background:"rgba(45,212,191,0.1)",border:"1px solid rgba(45,212,191,0.25)",borderRadius:6,padding:"3px 8px",color:th.success,fontSize:12,cursor:"pointer",fontWeight:700}}>↻</button>}
                    {loggedInUser==="ADIPOLYGON"&&(
                      deletingCode===lg.code
                        ?<>
                          <button onClick={async e=>{e.stopPropagation();
                            await api("/api/league/"+lg.code,{method:"DELETE"}).catch(()=>{});
                            setDeletingCode(null);
                            lsDel("ipl_lg_"+lg.code);
                            delete LR[lg.code];
                            setAllLocalLeagues(prev=>prev.filter(s=>s.code!==lg.code));
                            if(league?.code===lg.code)setLeague(null);
                          }} style={{background:"#DC2626",border:"none",borderRadius:6,padding:"3px 8px",color:"#fff",fontSize:11,cursor:"pointer",fontWeight:700}}>Yes, delete</button>
                          <button onClick={e=>{e.stopPropagation();setDeletingCode(null);}} style={{background:th.card2,border:"1px solid "+th.brd,borderRadius:6,padding:"3px 8px",color:th.t2,fontSize:11,cursor:"pointer"}}>Cancel</button>
                        </>
                        :<button onClick={e=>{e.stopPropagation();setDeletingCode(lg.code);}} style={{background:"rgba(220,38,38,0.1)",border:"1px solid rgba(220,38,38,0.3)",borderRadius:6,padding:"3px 7px",color:"#F87171",fontSize:13,cursor:"pointer"}} title="Delete league">🗑</button>
                    )}
                    <span style={{fontSize:13,color:th.t3,userSelect:"none"}}>{isExpanded?"▲":"▼"}</span>
                  </div>
                </div>
              </div>

              {/* ─── Expanded content ─── */}
              {isExpanded&&(
                <div style={{border:"1.5px solid "+(isLive?"rgba(45,212,191,0.35)":isActive?th.accent+"50":isDone?"rgba(139,92,246,0.2)":th.brd),borderTop:"1px solid "+th.sep,borderRadius:"0 0 12px 12px",overflow:"hidden"}}>
                  {/* Status strip — only for active league */}
                  {isActive&&fullLg&&lgMatch&&(
                    <div style={{background:th.card,padding:"6px 14px",display:"flex",gap:0,borderBottom:"1px solid "+th.sep}}>
                      {[[fullLg.teams.length,"Teams"],[lStarted?isDone?"Done":"Locked":"Open","Status"],[lgMatch?dispT(lgMatch):"","Kickoff"],[lgMatch?lgMatch.d:"","Date"]].map(([v,l])=>(
                        <div key={l} style={{flex:1,textAlign:"center"}}>
                          <div style={{fontSize:11,fontWeight:700,color:l==="Status"&&lStarted&&!isDone?"#F87171":l==="Status"&&isDone?"#A78BFA":l==="Status"?th.success:th.t1}}>{v}</div>
                          <div style={{fontSize:8,color:th.t3}}>{l}</div>
                        </div>
                      ))}
                    </div>
                  )}
                  {/* Countdown — only for active upcoming */}
                  {isActive&&lgMatch&&!lStarted&&stdCountdown!==null&&stdCountdown>0&&(
                    <div style={{background:"rgba(252,211,77,0.06)",borderBottom:"1px solid rgba(252,211,77,0.12)",padding:"7px 14px",display:"flex",alignItems:"center",gap:10}}>
                      <div style={{flex:1}}>
                        <div style={{fontSize:9,color:th.warn,fontWeight:700,textTransform:"uppercase",letterSpacing:"1px",marginBottom:2}}>Starts in</div>
                        <div style={{fontFamily:"'DM Mono',monospace",fontSize:18,fontWeight:800,color:th.warn,letterSpacing:"2px",lineHeight:1}}>
                          {stdCountdown>3600
                            ?Math.floor(stdCountdown/3600)+"h "+String(Math.floor((stdCountdown%3600)/60)).padStart(2,"0")+"m"
                            :String(Math.floor(stdCountdown/60)).padStart(2,"0")+":"+String(stdCountdown%60).padStart(2,"0")}
                        </div>
                      </div>
                      <div style={{textAlign:"right",display:"flex",alignItems:"center",justifyContent:"flex-end",gap:4}}>
                        <TeamLogo team={lgMatch.t1} size={16}/><span style={{fontSize:10,color:th.t2,fontWeight:600}}>{lgMatch.t1}</span>
                        <span style={{fontSize:10,color:th.t3}}>vs</span>
                        <TeamLogo team={lgMatch.t2} size={16}/><span style={{fontSize:10,color:th.t2,fontWeight:600}}>{lgMatch.t2}</span>
                      </div>
                    </div>
                  )}
                  {/* ── Insights ticker — live or up to 5h after match ── */}
                  {(()=>{
                    const matchStart=lgMatch?startUTC(lgMatch).getTime():0;
                    const showTicker=lgMatch&&lg.matchId===league?.matchId&&(isLive||(isDone&&Date.now()<matchStart+5*3600*1000));
                    if(!showTicker)return null;
                    if(Object.keys(pStats).length===0)return null;
                    const items=genInsights(teams,pStats);
                    if(items.length===0)return null;
                    const dur=Math.max(20,items.length*6);
                    return(
                      <div style={{overflow:"hidden",background:"rgba(99,102,241,0.05)",borderBottom:"1px solid rgba(99,102,241,0.12)",height:30,display:"flex",alignItems:"center"}}>
                        <div style={{flex:1,overflow:"hidden",position:"relative"}}>
                          <div style={{display:"inline-flex",alignItems:"center",whiteSpace:"nowrap",
                            animation:`tickerScroll ${dur}s linear infinite`,willChange:"transform"}}>
                            {[...items,...items].map((msg,i)=>(
                              <span key={i} style={{display:"inline-flex",alignItems:"center",marginRight:32}}>
                                <span style={{fontSize:11,fontWeight:600,color:"#C4B5FD"}}>{msg}</span>
                                <span style={{color:"rgba(99,102,241,0.35)",marginLeft:28,fontSize:12}}>◆</span>
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                  {/* Live status strip */}
                  {lgMatch&&isLive&&(
                    <div style={{background:"rgba(45,212,191,0.06)",borderBottom:"1px solid rgba(45,212,191,0.12)",padding:"6px 14px",display:"flex",alignItems:"center",gap:8}}>
                      <div style={{width:6,height:6,borderRadius:"50%",background:th.success,boxShadow:"0 0 6px "+th.success}}/>
                      <div style={{fontSize:10,color:th.success,fontWeight:600}}>Live · standings refresh as scores come in</div>
                    </div>
                  )}
                  {/* Match done strip */}
                  {lgMatch&&isDone&&(
                    <div style={{background:"rgba(139,92,246,0.06)",borderBottom:"1px solid rgba(139,92,246,0.12)",padding:"6px 14px"}}>
                      <div style={{fontSize:10,color:"#A78BFA",fontWeight:600}}>Match complete · final points</div>
                    </div>
                  )}
                  {/* sfMsg — only for active; green=success, yellow=warning, red=error */}
                  {isActive&&sfMsg&&!lStarted&&<div style={{margin:"6px 14px 0",padding:"6px 10px",background:sfMsg.startsWith("✓")?th.successBg:sfMsg.includes("⚠")||sfMsg.includes("Scorecard")?"rgba(245,158,11,0.07)":"rgba(248,113,113,0.07)",border:"1px solid "+(sfMsg.startsWith("✓")?th.success+"30":sfMsg.includes("⚠")||sfMsg.includes("Scorecard")?"rgba(245,158,11,0.25)":"rgba(248,113,113,0.2)"),borderRadius:7,fontSize:10,color:sfMsg.startsWith("✓")?th.success:sfMsg.includes("⚠")||sfMsg.includes("Scorecard")?"#F59E0B":"#F87171",fontWeight:600,textAlign:"center"}}>{sfMsg}</div>}
                  {/* ── Prediction section ── */}
                  {(()=>{
                    const pred=predMap[lg.code]||{picks:{},result:null};
                    const myPick=pred.picks[myOwnerName];
                    const result=pred.result;
                    const pickEntries=Object.entries(pred.picks||{});
                    const hasAnyPick=pickEntries.length>0;
                    const revealPicks=lStarted||isDone||!lgMatch;
                    const t1=lgMatch?.t1||pred.t1;
                    const t2=lgMatch?.t2||pred.t2;
                    if(!t1&&!t2&&!hasAnyPick)return null;
                    return(
                      <div style={{borderTop:"1px solid "+th.sep,padding:"8px 14px 10px"}}>
                        <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:7}}>
                          <span style={{fontSize:9,fontWeight:800,color:th.t3,textTransform:"uppercase",letterSpacing:"0.6px"}}>Match Prediction</span>
                          {result&&<span style={{fontSize:9,fontWeight:700,color:th.success,background:th.successBg,padding:"1px 6px",borderRadius:10}}>Winner: {result}</span>}
                          {result&&myOwnerName==="ADIPOLYGON"&&(
                            <button onClick={()=>{resultAutoSavedRef.current.delete(lg.code);setMatchResult(lg.code,null);}} style={{marginLeft:"auto",padding:"1px 6px",borderRadius:5,border:"1px solid rgba(248,113,113,0.3)",background:"transparent",color:"#F87171",fontSize:8,cursor:"pointer"}}>✕ clear</button>
                          )}
                        </div>
                        {/* Before lock: show pick buttons */}
                        {!revealPicks&&t1&&t2&&(
                          <div style={{display:"flex",gap:6}}>
                            {[t1,t2].map(tm=>{
                              const isPicked=myPick===tm;
                              const tC=TC[tm]||th.accent;
                              return(
                                <button key={tm} onClick={()=>savePick(lg.code,tm,t1,t2)}
                                  style={{flex:1,padding:"8px 4px",borderRadius:9,
                                    border:"1.5px solid "+(isPicked?tC:th.brd),
                                    background:isPicked?tC+"22":"transparent",
                                    color:isPicked?tC:th.t2,fontSize:12,fontWeight:isPicked?800:600,
                                    cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:5,transition:"all 0.15s"}}>
                                  <TeamLogo team={tm} size={14}/>
                                  {tm}
                                  {isPicked&&<span style={{fontSize:10}}>✓</span>}
                                </button>
                              );
                            })}
                            <div style={{fontSize:9,color:th.t3,alignSelf:"center",flexShrink:0,paddingLeft:2}}>{pickEntries.length}/{teams.length}</div>
                          </div>
                        )}
                        {/* Before lock: show my pick as confirmation if already picked */}
                        {!revealPicks&&myPick&&<div style={{marginTop:5,fontSize:10,color:TC[myPick]||th.accent,fontWeight:700}}>Your pick: {myPick} ✓ · {pickEntries.length} of {teams.length} picked</div>}
                        {/* After lock: reveal all picks */}
                        {revealPicks&&(
                          <div style={{display:"flex",flexWrap:"wrap",gap:5}}>
                            {pickEntries.length===0&&<span style={{fontSize:10,color:th.t3}}>No predictions made</span>}
                            {pickEntries.map(([name,pick])=>{
                              const correct=result?pick===result:null;
                              const tC=TC[pick]||th.accent;
                              const isMe=name===myOwnerName;
                              return(
                                <div key={name} style={{
                                  display:"flex",alignItems:"center",gap:4,
                                  padding:"3px 9px",borderRadius:20,
                                  background:correct===true?th.successBg:correct===false?"rgba(248,113,113,0.1)":th.card2,
                                  border:"1.5px solid "+(correct===true?th.success+"50":correct===false?"rgba(248,113,113,0.35)":isMe?th.accent+"50":th.brd)}}>
                                  <span style={{fontSize:9,fontWeight:isMe?800:600,color:isMe?th.accent:th.t2}}>{name}</span>
                                  <span style={{fontSize:9,fontWeight:800,color:tC}}>→{pick}</span>
                                  {correct===true&&<span style={{fontSize:10,color:th.success}}>✓</span>}
                                  {correct===false&&<span style={{fontSize:10,color:"#F87171"}}>✗</span>}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                  {/* Leaderboard */}
                  <div style={{padding:"6px 14px 8px"}}>
                    {teams.map((team,i)=>{
                      const isMe=team.ownerName===myOwnerName;
                      const rc2=rankC[i]||th.t3;
                      // Live-recompute the row total when match is in progress and we have
                      // pStats loaded for THIS league. Stored team.points only updates when
                      // someone hits "Fetch Live Points" — without this, other teams freeze
                      // at their join-time baseline (e.g. THAM's 50pts during PUB068).
                      const livePts=(()=>{
                        const stored=team.points||0;
                        if(!isLive)return stored;
                        if(lg.code!==league?.code)return stored;
                        if(!team.selected||team.selected.length===0)return stored;
                        if(Object.keys(pStats).length===0)return stored;
                        const computed=team.selected.reduce((s,p)=>{
                          const stats=fuzzyPStats(p.n);
                          const{base}=(stats&&Object.keys(stats).length>0)?calcPts(stats):{base:4};
                          return s+applyMul(base,p.n===team.captain,p.n===team.vc);
                        },0);
                        return Math.max(computed,stored); // never show less than what's stored
                      })();
                      const isWinner=i===0&&isDone&&livePts>0;
                      const canClick=isMe||(lStarted||isDone);
                      function handleTeamClick(){
                        if(isMe){
                          setDrillTeam({...team,_leagueCode:lg.code});
                          // Always fetch stored scores for THIS league — pStats may be stale from a different league
                          fetch("/api/scores/"+lg.code).then(r=>r.ok?r.json():null).then(d=>{setPStats(d?.players||{});}).catch(()=>setPStats({}));
                        }
                        else if(lStarted||isDone){
                          const myTeam=teams.find(t=>t.ownerName===myOwnerName);
                          if(myTeam){
                            setCompareTeams({teamA:myTeam,teamB:team,lgCode:lg.code});
                            fetch("/api/scores/"+lg.code).then(r=>r.ok?r.json():null).then(d=>{setPStats(d?.players||{});}).catch(()=>setPStats({}));
                          } else setDrillTeam({...team,_leagueCode:lg.code});
                        }
                      }
                      return(
                        <div key={team.ownerName+i}
                          onClick={canClick?handleTeamClick:undefined}
                          style={{display:"flex",alignItems:"center",gap:8,padding:"8px 10px",marginBottom:4,
                            background:isMe?th.accentBg:th.card,borderRadius:10,
                            border:"1.5px solid "+(isMe?th.accent+"50":isWinner?"rgba(255,215,0,0.25)":th.brd),
                            cursor:canClick?"pointer":"default",position:"relative",overflow:"hidden"}}>
                          {i<3&&<div style={{position:"absolute",left:0,top:0,bottom:0,width:3,background:rankG[i],opacity:0.9}}/>}
                          <div style={{width:22,height:22,borderRadius:"50%",flexShrink:0,background:i<3?rankG[i]:th.card2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:9,fontWeight:800,color:i<3?"#1a1a1a":th.t3,marginLeft:4}}>
                            {isWinner?"🏆":i+1}
                          </div>
                          <div style={{flex:1,minWidth:0}}>
                            <div style={{fontSize:11,fontWeight:700,color:th.t1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>
                              {team.teamName||team.ownerName}
                              {isMe&&<span style={{background:th.accent,color:"#fff",borderRadius:3,padding:"0 4px",fontSize:7,fontWeight:800,marginLeft:5}}>YOU</span>}
                            </div>
                            <div style={{fontSize:9,color:th.t3,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>
                              {team.ownerName}
                              {(()=>{
                                const reveal=isMe||lStarted||isDone;
                                if(reveal&&(team.captain||team.vc))return(<>
                                  {team.captain&&<span> · <span style={{color:th.warn,fontWeight:700}}>C: {team.captain.split(" ").pop()}</span></span>}
                                  {team.vc&&<span> · <span style={{color:"#60A5FA",fontWeight:700}}>VC: {team.vc.split(" ").pop()}</span></span>}
                                </>);
                                if(!reveal&&(team.selected||[]).length>0)return <span style={{color:th.t3,opacity:0.6}}> · 🔒 hidden</span>;
                                return null;
                              })()}
                            </div>
                          </div>
                          <div style={{textAlign:"right",flexShrink:0}}>
                            <div style={{fontSize:18,fontWeight:900,color:isWinner?"#FFD700":isMe?th.accent:th.success,lineHeight:1}}>{livePts}</div>
                            <div style={{fontSize:8,color:th.t3}}>pts</div>
                          </div>
                          {canClick&&!(loggedInUser==="ADIPOLYGON"&&!isMe)&&<span style={{color:th.t3,fontSize:13,flexShrink:0}}>›</span>}
                          {!canClick&&(team.selected||[]).length>0&&<span style={{fontSize:8,color:th.t3,flexShrink:0}}>🔒</span>}
                          {loggedInUser==="ADIPOLYGON"&&!isMe&&(
                            <button onClick={async e=>{
                              e.stopPropagation();
                              if(!window.confirm("Remove "+team.ownerName+" from this league?"))return;
                              try{
                                await api("/api/league/"+lg.code+"/team/"+encodeURIComponent(team.ownerName),{method:"DELETE"});
                                const updatedTeams=(fullLg?.teams||lg.teams||[]).filter(t=>t.ownerName!==team.ownerName);
                                const updatedLg={...(fullLg||lg),teams:updatedTeams};
                                setLeague(updatedLg);
                                setAllLocalLeagues(prev=>prev.map(l=>l.code===lg.code?updatedLg:l));
                                LR[lg.code]=updatedLg;
                              }catch{alert("Delete failed — try again.");}
                            }} style={{
                              background:"rgba(248,113,113,0.1)",border:"1px solid rgba(248,113,113,0.25)",
                              borderRadius:6,padding:"2px 7px",color:"#F87171",fontSize:11,
                              cursor:"pointer",flexShrink:0,fontWeight:600,lineHeight:1.5
                            }}>✕</button>
                          )}
                          {loggedInUser==="ADIPOLYGON"&&isMe&&canClick&&<span style={{color:th.t3,fontSize:13,flexShrink:0}}>›</span>}
                        </div>
                      );
                    })}
                    {isActive&&spotsLeft>0&&fullLg?.maxTeams<500&&Array.from({length:Math.min(2,spotsLeft)}).map((_,i)=>(
                      <div key={"e"+i} style={{padding:"8px 10px",marginBottom:4,borderRadius:10,border:"1.5px dashed "+th.brd,opacity:0.3,display:"flex",alignItems:"center",gap:8}}>
                        <div style={{width:22,height:22,borderRadius:"50%",background:th.card2,flexShrink:0}}/>
                        <div style={{fontSize:10,color:th.t3,fontStyle:"italic"}}>Waiting for player...</div>
                      </div>
                    ))}
                  </div>
                  {/* Footer — fetch button for any expanded league (manual only) */}
                  {isExpanded&&(
                    <div style={{padding:"8px 14px 12px",background:th.card,borderTop:"1px solid "+th.sep}}>
                      <button onClick={async()=>{
                        if(sfLoadingCode)return; // another league already fetching — ignore tap
                        if(isActive&&fullLg){fetchAndUpdateMyPoints(false);return;}
                        setSfLoadingCode(lg.code);setSfMsgCode(lg.code);setSfMsg("Loading league...");
                        const loaded=await LG.load(lg.code);
                        if(!loaded){setSfMsg("Could not load league.");setSfLoadingCode(null);return;}
                        setLeague(loaded);
                        fetchAndUpdateMyPoints(false,loaded);
                      }} disabled={!!sfLoadingCode}
                        style={{...s.btn(sfLoadingCode===lg.code?"#374151":isLive?th.success:"#6366F1",{width:"100%",padding:"10px",fontSize:12,marginBottom:sfMsg?4:6,opacity:sfLoadingCode===lg.code?0.7:1})}}>
                        {sfLoadingCode===lg.code?"🔄 Fetching scores...":isLive?"⚡ Fetch Live Points":"📊 Load Final Scores"}
                      </button>
                      {sfMsg&&sfMsgCode===lg.code&&<div style={{fontSize:11,color:sfMsg.startsWith("✓")?"#10B981":sfMsg.startsWith("⚠")||sfMsg.includes("Scorecard")||sfMsg.includes("0/")?"#F59E0B":"#F87171",textAlign:"center",padding:"2px 0 4px",fontWeight:600}}>{sfMsg}</div>}
                      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
                        <button onClick={()=>copyText(getShareLink(fullLg),"lf2")} style={{...s.btnOut(copied==="lf2"?th.success:th.accent,{padding:"7px",fontSize:10}),color:copied==="lf2"?th.success:th.accent}}>{copied==="lf2"?"✓ Copied!":"Share Link"}</button>
                        {myOwnerName&&<button onClick={()=>{try{const base=window.location.href.split("?")[0];copyText(base+"?join="+fullLg.code+"&owner="+encodeURIComponent(myOwnerName),"pwa");}catch{}}}
                          style={{...s.btnOut(copied==="pwa"?"#10B981":th.t3,{padding:"7px",fontSize:10}),color:copied==="pwa"?"#10B981":th.t3}}>{copied==="pwa"?"✓ Copied!":"📱 Home Screen"}</button>}
                      </div>
                    </div>
                  )}
                  {/* League code strip for active */}
                  {isActive&&fullLg&&(
                    <div style={{padding:"6px 14px 10px",display:"flex",alignItems:"center",justifyContent:"space-between",gap:8}}>
                      <span style={{fontFamily:"'DM Mono',monospace",fontSize:14,fontWeight:800,color:th.t2,letterSpacing:"3px"}}>{fullLg.code}</span>
                      <button onClick={()=>copyText(getShareLink(fullLg),"lkb")} style={{background:th.card2,border:"none",borderRadius:6,padding:"4px 10px",color:copied==="lkb"?th.success:th.t3,fontSize:10,fontWeight:600,cursor:"pointer"}}>{copied==="lkb"?"Copied!":"Share"}</button>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}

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
      pCount>0?`${pCount} players · top: ${Object.keys(pStats)[0]}`:"Tap ⚡ Fetch on any league card to load scores");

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

    /* Player history drill-down */
    if(viewingPlayer){
      const p=players[viewingPlayer];
      if(!p)return null;
      const history=matchIds.map(mid=>{
        const m=p.matches?.[mid];
        const km=knownMatches[mid];
        if(!m||m.joined===false)return{mid,title:km?.title||"Match "+mid,pts:0,rank:null,joined:false,_manualOverride:false};
        return{mid,title:km?.title||m.title||"Match "+mid,pts:m.pts||0,rank:m.rank,joined:true,done:m.done,captain:m.captain,vc:m.vc,_manualOverride:m._manualOverride||false};
      });
      const recentTeamName=p.teamName||viewingPlayer;
      return(
        <div style={{minHeight:"100vh",background:th.bg,paddingBottom:72}}>
          {s.hdr(recentTeamName,viewingPlayer+" · Season history",()=>setViewingPlayer(null),
            loggedInUser==="ADIPOLYGON"
              ?<button onClick={()=>{if(window.confirm("Remove "+viewingPlayer+" from season stats? They can rejoin by playing again.")){deleteSeasonPlayer(viewingPlayer);}}} style={{background:"transparent",border:"1px solid rgba(248,113,113,0.25)",borderRadius:7,padding:"4px 9px",color:"rgba(248,113,113,0.6)",fontSize:11,cursor:"pointer",flexShrink:0}}>Remove</button>
              :s.nightBtn()
          )}
          {/* Player summary */}
          <div style={{padding:"10px 14px"}}>
            <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:6,marginBottom:6}}>
              {[["Total",p.total||0,th.success],["Wins",p.wins||0,th.warn],["Top 3",p.top3||0,th.accent],["Misses",p.misses||0,"#F87171"]].map(([l,v,cl])=>(
                <div key={l} style={{...s.card({padding:"9px 6px",textAlign:"center"})}}>
                  <div style={{fontSize:18,fontWeight:800,color:cl,lineHeight:1}}>{v}</div>
                  <div style={{fontSize:9,color:th.t3,marginTop:2}}>{l}</div>
                </div>
              ))}
            </div>
            {(()=>{
              const km=seasonStats.knownMatches||{};
              let total=0,correct=0;
              Object.values(km).forEach(info=>{
                const lc=info?.leagueCode;
                const pd=predMap[lc];
                if(!pd||!pd.result)return;
                if(!(viewingPlayer in (pd.picks||{})))return;
                total++;
                if(pd.picks[viewingPlayer]===pd.result)correct++;
              });
              if(total===0)return null;
              const pct=Math.round((correct/total)*100);
              const color=pct>=60?th.success:pct>=40?th.warn:"#F87171";
              return(
                <div style={{...s.card({padding:"8px 12px",marginBottom:8,display:"flex",alignItems:"center",gap:10})}}>
                  <span style={{fontSize:14}}>🎯</span>
                  <div style={{flex:1}}>
                    <div style={{fontSize:11,fontWeight:700,color:th.t1}}>Match Predictions</div>
                    <div style={{fontSize:9,color:th.t3,marginTop:1}}>{correct} correct out of {total} picks</div>
                  </div>
                  <div style={{textAlign:"right"}}>
                    <div style={{fontSize:18,fontWeight:800,color,lineHeight:1}}>{pct}%</div>
                    <div style={{fontSize:9,color:th.t3}}>{correct}/{total}</div>
                  </div>
                </div>
              );
            })()}
            {seasonAdmin&&<div style={{marginBottom:10,padding:"7px 10px",background:"rgba(248,113,113,0.07)",border:"1px solid rgba(248,113,113,0.2)",borderRadius:8,fontSize:10,color:"#F87171",fontWeight:600}}>⚙ Admin mode · tap rank/pts to edit · ✕ to remove entry</div>}
            {/* Match-by-match history */}
            {history.map(h=>{
              const rankColor=h.rank===1?th.warn:h.rank===2?"#9CA3AF":h.rank===3?"#CD7F32":th.t2;
              return(
                <div key={h.mid} style={{...s.card({padding:"10px 12px",marginBottom:6,opacity:h.joined?1:0.45})}}>
                  <div style={{display:"flex",alignItems:"center",gap:10}}>
                    {/* Rank circle — tappable in admin mode */}
                    <div onClick={seasonAdmin&&h.joined?()=>{const v=window.prompt("New rank for this match:",String(h.rank||""));if(v!==null&&!isNaN(+v)&&+v>0)editPlayerMatchRank(viewingPlayer,h.mid,+v);}:undefined}
                      style={{width:32,height:32,borderRadius:"50%",border:"2px solid "+(h.joined?rankColor:th.brd),display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,cursor:seasonAdmin&&h.joined?"pointer":"default"}}>
                      {h.joined&&h.rank?<span style={{fontSize:11,fontWeight:800,color:rankColor}}>#{h.rank}</span>:<span style={{fontSize:11,color:th.t3}}>-</span>}
                    </div>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{fontSize:12,fontWeight:600,color:th.t1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",display:"flex",alignItems:"center",gap:4}}>
                        <span style={{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",flex:1}}>{h.title}</span>
                        {h._manualOverride&&<span title="Manually locked — auto-refresh won't overwrite" style={{fontSize:9,color:"#FBBF24",flexShrink:0}}>🔒</span>}
                      </div>
                      {h.joined&&(h.teamName||h.captain)&&<div style={{fontSize:10,color:th.t2,marginTop:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{h.teamName&&<span style={{fontWeight:600,color:th.t1}}>{h.teamName}</span>}{h.captain&&<span> · C: {h.captain} · VC: {h.vc}</span>}</div>}
                      {!h.joined&&<div style={{fontSize:10,color:"#F87171",marginTop:1}}>Did not join</div>}
                    </div>
                    {/* Pts — tappable in admin mode */}
                    <div onClick={seasonAdmin&&h.joined?()=>{const v=window.prompt("New points for this entry:",String(h.pts));if(v!==null&&!isNaN(+v))editPlayerMatchPts(viewingPlayer,h.mid,+v);}:undefined}
                      style={{textAlign:"right",flexShrink:0,cursor:seasonAdmin&&h.joined?"pointer":"default",padding:seasonAdmin&&h.joined?"2px 6px":"0",border:seasonAdmin&&h.joined?"1px solid "+th.success+"40":"none",borderRadius:6}}>
                      <div style={{fontSize:18,fontWeight:800,color:h.joined?th.success:th.t3,lineHeight:1}}>{h.joined?h.pts:"-"}</div>
                      <div style={{fontSize:9,color:th.t3}}>pts</div>
                    </div>
                    {/* Delete this player's entry — ADIPOLYGON always, others need admin mode */}
                    {loggedInUser==="ADIPOLYGON"&&h.joined&&<button onClick={()=>{if(window.confirm("Remove this match entry for "+viewingPlayer+"?"))deletePlayerMatch(viewingPlayer,h.mid);}} style={{background:"transparent",border:"none",color:"rgba(248,113,113,0.6)",fontSize:16,cursor:"pointer",padding:"2px 4px",flexShrink:0,lineHeight:1}}>✕</button>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // Sort season table by profit desc, then by total pts desc
    const rankedByProfit=Object.entries(players).sort((a,b)=>{
      const pd=(b[1].profit||0)-(a[1].profit||0);
      return pd!==0?pd:(b[1].total||0)-(a[1].total||0);
    });

    /* Main season view */
    return(
      <div style={{minHeight:"100vh",background:th.bg,paddingBottom:72}}>
        {s.hdr("IPL 2026 Season","Cumulative standings · all matches",null,
          <div style={{display:"flex",gap:6,alignItems:"center"}}>
            {loggedInUser==="ADIPOLYGON"&&<button onClick={()=>setSeasonAdmin(a=>!a)} style={{background:seasonAdmin?"rgba(248,113,113,0.15)":"rgba(255,255,255,0.07)",border:"1px solid "+(seasonAdmin?"rgba(248,113,113,0.3)":"rgba(255,255,255,0.12)"),borderRadius:8,padding:"5px 9px",color:seasonAdmin?"#F87171":"#8B949E",fontSize:12,cursor:"pointer",fontWeight:700,flexShrink:0}}>{seasonAdmin?"Exit Admin":"⚙"}</button>}
            {loggedInUser==="ADIPOLYGON"&&<button onClick={doDriveBackup} disabled={backupLoading} title="Backup to Google Drive" style={{background:backupLoading?"#374151":"rgba(255,255,255,0.07)",border:"1px solid rgba(255,255,255,0.12)",borderRadius:8,padding:"5px 9px",color:backupLoading?th.t3:"#8B949E",fontSize:12,cursor:backupLoading?"default":"pointer",fontWeight:700,flexShrink:0,opacity:backupLoading?0.7:1}}>
              {backupLoading?"⏳":"☁"}
            </button>}
            <button onClick={()=>rebuildSeasonFromAllLeagues()} disabled={seasonLoading}
              style={{background:seasonLoading?"#374151":th.successBg,border:"1px solid "+(seasonLoading?"#374151":th.success+"40"),borderRadius:8,padding:"5px 9px",color:seasonLoading?th.t3:th.success,fontSize:12,cursor:seasonLoading?"default":"pointer",fontWeight:700,flexShrink:0,opacity:seasonLoading?0.7:1}}>
              {seasonLoading?"⏳":"⚡"}
            </button>
            {s.nightBtn()}
          </div>
        )}

        {/* Projected season winner — show team name, gradient + shadow polish, recomputed every 6h */}
        {winForecast&&winForecast.leader&&(()=>{
          const pct=Math.round((winForecast.winPct||0)*100);
          /* Look up the leader's team name from the standings; fall back to owner name. */
          const leaderTeamName=players[winForecast.leader]?.teamName||winForecast.leader;
          const isMe=winForecast.leader===myOwnerName;
          return(
            <div style={{margin:"10px 14px 6px",padding:"12px 14px",borderRadius:12,
              background:"linear-gradient(135deg, "+th.accentBg+" 0%, "+th.successBg+" 100%)",
              border:"1px solid "+th.accent+"30",
              boxShadow:"0 4px 16px -4px "+th.accent+"30, 0 2px 6px -2px rgba(0,0,0,0.08)",
              display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,
              position:"relative",overflow:"hidden"}}>
              {/* subtle accent stripe on left edge */}
              <div style={{position:"absolute",left:0,top:0,bottom:0,width:3,background:"linear-gradient(180deg,"+th.accent+","+th.success+")"}}/>
              <div style={{minWidth:0,flex:1,paddingLeft:6}}>
                <div style={{fontSize:9,fontWeight:700,color:th.accent,letterSpacing:"0.7px",textTransform:"uppercase",display:"flex",alignItems:"center",gap:5}}>
                  <span>🏆 Win probability</span>
                  <span style={{color:th.t3,fontWeight:600}}>· {winForecast.remaining||0} games to go</span>
                </div>
                <div style={{fontSize:15,fontWeight:800,color:th.t1,marginTop:3,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",letterSpacing:"-0.2px"}}>
                  {leaderTeamName}
                  {isMe&&<span style={{marginLeft:6,fontSize:8,fontWeight:800,color:th.accent,background:th.accentBg,border:"1px solid "+th.accent+"40",borderRadius:4,padding:"1px 5px",verticalAlign:"middle",letterSpacing:"0.5px"}}>YOU</span>}
                </div>
              </div>
              <div style={{fontSize:24,fontWeight:900,color:th.t1,letterSpacing:"-0.8px",flexShrink:0,textShadow:"0 1px 2px rgba(0,0,0,0.06)"}}>
                {pct}<span style={{fontSize:14,color:th.t3,fontWeight:700,marginLeft:1}}>%</span>
              </div>
            </div>
          );
        })()}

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

        {seasonMsg&&<div style={{margin:"4px 14px 0",padding:"7px 12px",background:seasonMsg.startsWith("✓")?th.successBg:"rgba(248,113,113,0.07)",border:"1px solid "+(seasonMsg.startsWith("✓")?th.success+"30":"rgba(248,113,113,0.2)"),borderRadius:8,fontSize:11,color:seasonMsg.startsWith("✓")?th.success:"#F87171",fontWeight:600,textAlign:"center"}}>{seasonMsg}</div>}
        {backupMsg&&<div style={{margin:"4px 14px 0",padding:"7px 12px",background:backupMsg.startsWith("✓")?th.successBg:"rgba(248,113,113,0.07)",border:"1px solid "+(backupMsg.startsWith("✓")?th.success+"30":"rgba(248,113,113,0.2)"),borderRadius:8,fontSize:11,color:backupMsg.startsWith("✓")?th.success:"#F87171",fontWeight:600,textAlign:"center"}}>☁ {backupMsg}</div>}
        {rankedByProfit.length===0&&(
          <div style={{padding:"48px 24px",textAlign:"center"}}>
            <div style={{fontSize:40,marginBottom:12}}>📈</div>
            <div style={{fontSize:15,fontWeight:700,color:th.t1,marginBottom:6}}>No season data yet</div>
            <div style={{fontSize:12,color:th.t2}}>Join a league in the League tab. After each match, your points will be tracked here automatically.</div>
          </div>
        )}

        {rankedByProfit.length>0&&<>
          {/* Prize legend — locked at SEASON_TEAM_COUNT (6).
              League stage: ₹10 entry, prize 30/15/10/5/0/0 (₹60 pool).
              Playoffs (Q1/Elim/Q2/Final): ₹20 entry, prize 60/30/20/10/0/0 (₹120 pool). */}
          {(()=>{
            const leaguePrizes=getPrizeStructure(SEASON_TEAM_COUNT);
            const playoffPrizes=getPrizeStructure(SEASON_TEAM_COUNT,PLAYOFF_MID_MIN);
            const lTotal=leaguePrizes.reduce((a,b)=>a+b,0);
            const pTotal=playoffPrizes.reduce((a,b)=>a+b,0);
            const row=(label,fee,prizes,total)=>(
              <div style={{marginTop:6}}>
                <div style={{fontSize:9,color:th.t3,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.5px",marginBottom:3}}>{label} · Entry ₹{fee} · Pool ₹{total}</div>
                <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
                  {prizes.map((v,i)=>(
                    <span key={i} style={{fontSize:10,color:v===0?th.t3:i===0?th.warn:i===1?"#9CA3AF":i===2?"#CD7F32":th.t2,fontWeight:600}}>
                      #{i+1} ₹{v}
                    </span>
                  ))}
                </div>
              </div>
            );
            return(
              <div style={{margin:"10px 14px 0",padding:"8px 12px",background:th.card2,borderRadius:8,border:"1px solid "+th.brd}}>
                {row(`League stage · ${SEASON_TEAM_COUNT} players`,ENTRY_FEE,leaguePrizes,lTotal)}
                {row(`Playoffs · ${SEASON_TEAM_COUNT} players`,PLAYOFF_ENTRY_FEE,playoffPrizes,pTotal)}
                <div style={{fontSize:9,color:th.t3,marginTop:6,fontStyle:"italic"}}>No-show? Still owe that match's entry fee — goes to the winner pool.</div>
              </div>
            );
          })()}

          {/* Daily Position Matrix */}
          {(()=>{
            const km=seasonStats.knownMatches||{};
            const dateMap={};
            
            const MONTHS={Jan:1,Feb:2,Mar:3,Apr:4,May:5,Jun:6,Jul:7,Aug:8,Sep:9,Oct:10,Nov:11,Dec:12};
            const SEASON_YEAR=2026;
            for(const[mid,info]of Object.entries(km)){
              let date=null;
              const midNum=Number(mid);
              const scEntry=SC.find(s=>s.m===midNum);
              if(scEntry&&scEntry.d){
                const parts=String(scEntry.d).trim().split(/\s+/);
                const mo=MONTHS[parts[0]];
                const dd=parseInt(parts[1],10);
                if(mo&&dd){
                  date=SEASON_YEAR+"-"+String(mo).padStart(2,"0")+"-"+String(dd).padStart(2,"0");
                }
              }
              if(!date){
                for(const[,playerObj]of Object.entries(seasonStats.players||{})){
                  const matchData=playerObj.matches?.[mid];
                  if(matchData&&matchData.updatedAt){
                    const d=new Date(matchData.updatedAt);
                    date=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
                    break;
                  }
                }
              }
              if(!date)date="?";
              if(!dateMap[date])dateMap[date]=[];
              dateMap[date].push(midNum);
            }
            
            const dates=Object.keys(dateMap).sort((a,b)=>{
              if(a==="?")return 1;
              if(b==="?")return-1;
              return a.localeCompare(b);
            });
            
            if(dates.length===0)return null;
            
            const getRankForDate=(playerName,date)=>{
              const mids=dateMap[date]||[];
              let bestRank=null;
              let count=0;
              for(const mid of mids){
                const m=seasonStats.players?.[playerName]?.matches?.[mid];
                if(!m||m.joined===false)continue;
                count++;
                if(m.rank!==undefined&&(bestRank===null||m.rank<bestRank)){
                  bestRank=m.rank;
                }
              }
              return{rank:bestRank,count};
            };
            
            return(
              <div style={{margin:"10px 14px 0",padding:"10px 12px",background:th.card2,borderRadius:8,border:"1px solid "+th.brd}}>
                <div style={{fontSize:9,color:th.t3,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.5px",marginBottom:7}}>Daily Position by Player</div>
                <div style={{overflowX:"auto"}}>
                  <div style={{display:"grid",gridTemplateColumns:"70px "+dates.map(()=>"26px").join(" "),gap:"2px 4px",minWidth:"fit-content"}}>
                    {/* Header row */}
                    <div style={{fontSize:9,color:th.t3,fontWeight:700,textTransform:"uppercase",gridColumn:1,borderBottom:"1px solid "+th.sep,paddingBottom:4}}>Player</div>
                    {dates.map((date,idx)=>{
                      let displayDate=date;
                      if(date!=="?"){
                        const parts=date.split("-");
                        if(parts.length===3){
                          displayDate=parseInt(parts[1],10)+"/"+parseInt(parts[2],10);
                        }
                      }
                      return(
                        <div key={idx} style={{fontSize:9,color:th.t3,fontWeight:700,textAlign:"center",textTransform:"uppercase",borderBottom:"1px solid "+th.sep,paddingBottom:4,minWidth:26}}>
                          {displayDate}
                        </div>
                      );
                    })}
                    
                    {/* Data rows */}
                    {rankedByProfit.map(([name,playerObj])=>{
                      const isMyRow=name===myOwnerName;
                      return(
                        <React.Fragment key={name}>
                          <div style={{position:"sticky",left:0,background:isMyRow?th.accent+"10":th.card2,zIndex:1,fontSize:10,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",fontWeight:isMyRow?700:400,color:th.t1,paddingRight:6,display:"flex",alignItems:"center"}}>
                            {playerObj.teamName||name}
                          </div>
                          {dates.map((date,idx)=>{
                            const{rank,count}=getRankForDate(name,date);
                            let cellColor=th.t3;
                            let cellBg="transparent";
                            let cellWeight=400;
                            
                            if(rank===null){
                              cellColor=th.t3;
                            }else if(rank===1){
                              cellColor=th.warn;
                              cellBg=th.warn+"15";
                              cellWeight=700;
                            }else if(rank===2){
                              cellColor="#9CA3AF";
                              cellBg="#9CA3AF15";
                              cellWeight=700;
                            }else if(rank===3){
                              cellColor="#9CA3AF";
                              cellBg="#9CA3AF15";
                              cellWeight=700;
                            }else{
                              cellColor=th.t2;
                            }
                            
                            const cellContent=rank===null?"—":rank+(count>1?"×"+count:"");
                            
                            return(
                              <div key={idx} style={{fontSize:11,fontWeight:cellWeight,color:cellColor,background:cellBg,width:26,height:22,display:"flex",alignItems:"center",justifyContent:"center",borderRadius:3,textAlign:"center",position:"relative"}}>
                                {cellContent}
                              </div>
                            );
                          })}
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Compact season table */}
          <div style={{margin:"10px 14px 0",borderRadius:10,border:"1px solid "+th.brd,overflow:"hidden"}}>
            {/* Table header */}
            <div style={{display:"grid",gridTemplateColumns:"22px 1fr 28px 40px 24px 38px 38px 50px",background:th.card2,borderBottom:"1px solid "+th.brd,padding:"6px 10px",gap:2,alignItems:"center"}}>
              {["#","Team","MP","Pts","1st","Won","Fee","Profit"].map((h,i)=>(
                <div key={h} style={{fontSize:8,color:th.t3,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.3px",textAlign:i===1?"left":"center"}}>{h}</div>
              ))}
            </div>
            {/* Table rows */}
            {rankedByProfit.map(([name,p],i)=>{
              const isMe=name===myOwnerName;
              const rankColor=i===0?th.warn:i===1?"#9CA3AF":i===2?"#CD7F32":th.t3;
              const profitColor=(p.profit||0)>0?th.success:(p.profit||0)<0?"#F87171":th.t3;
              const profitStr=(p.profit||0)>=0?"+₹"+(p.profit||0):"-₹"+Math.abs(p.profit||0);
              const bg=isMe?th.accent+"12":"transparent";
              const borderBottom=i<rankedByProfit.length-1?"1px solid "+th.brd:"none";
              return(
                <div key={name} onClick={()=>setViewingPlayer(name)} style={{display:"grid",gridTemplateColumns:"22px 1fr 28px 40px 24px 38px 38px 50px",padding:"9px 10px",gap:2,alignItems:"center",background:bg,borderBottom,cursor:"pointer"}}>
                  {/* Rank */}
                  <div style={{fontSize:10,fontWeight:800,color:rankColor,textAlign:"center"}}>{i+1}</div>
                  {/* Team name */}
                  <div style={{minWidth:0}}>
                    <div style={{display:"flex",alignItems:"center",gap:4}}>
                      {/* Show teamName from most recent match entry, fallback to ownerName */}
                      <span style={{fontSize:11,fontWeight:700,color:th.t1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>
                        {p.teamName||name}
                      </span>
                      {isMe&&<span style={{background:th.accent,color:"#fff",borderRadius:3,padding:"0px 3px",fontSize:7,fontWeight:700,flexShrink:0}}>YOU</span>}
                    </div>
                    <div style={{fontSize:9,color:th.t3,marginTop:1}}>{(p.teamName&&p.teamName!==name)?name+" · ":""}{p.wins||0}🥇 · {p.played||0} played</div>
                  </div>
                  {/* MP */}
                  <div style={{fontSize:11,fontWeight:600,color:th.t2,textAlign:"center"}}>{p.played||0}</div>
                  {/* Pts */}
                  <div style={{fontSize:11,fontWeight:700,color:th.success,textAlign:"center"}}>{p.total||0}</div>
                  {/* 1st */}
                  <div style={{fontSize:11,fontWeight:700,color:th.warn,textAlign:"center"}}>{p.wins||0}</div>
                  {/* Won */}
                  <div style={{fontSize:11,fontWeight:600,color:th.t1,textAlign:"center"}}>₹{p.winAmount||0}</div>
                  {/* Fee */}
                  <div style={{fontSize:11,color:th.t3,textAlign:"center"}}>₹{p.entryFee||0}</div>
                  {/* Profit */}
                  <div style={{fontSize:12,fontWeight:800,color:profitColor,textAlign:"center"}}>{profitStr}</div>
                </div>
              );
            })}
          </div>

          {/* ── Form per match — season-long avg vs last 10 matches, clean two-row card per player ── */}
          {(()=>{
            const profitRows=rankedByProfit.map(([name,p])=>({
              name,teamName:p.teamName||name,isMe:name===myOwnerName,
              seasonAvg:p.seasonAvg||0,recent10Avg:p.recent10Avg||0,
              played:p.played||0,recent10Count:p.recent10Count||0,
            })).filter(r=>r.played>0).sort((a,b)=>b.seasonAvg-a.seasonAvg);
            if(!profitRows.length)return null;
            const maxAbs=Math.max(...profitRows.map(r=>Math.max(Math.abs(r.seasonAvg),Math.abs(r.recent10Avg))),1);
            const fmt=v=>(v>=0?"+":"")+(Math.abs(v)<10?v.toFixed(1).replace(/\.0$/,""):Math.round(v));
            return(
              <div style={{margin:"12px 14px 4px"}}>
                <div style={{borderRadius:12,border:"1px solid "+th.brd,overflow:"hidden"}}>
                  {/* Header */}
                  <div style={{padding:"11px 14px",borderBottom:"1px solid "+th.brd,background:th.card2}}>
                    <div style={{fontSize:11,fontWeight:800,color:th.t1,letterSpacing:"0.3px"}}>Form per Match</div>
                    <div style={{fontSize:9,color:th.t3,marginTop:2,fontWeight:500}}>₹ profit per match · Season vs last 10</div>
                  </div>
                  {/* Player rows */}
                  {profitRows.map((r,i)=>{
                    const delta=r.recent10Avg-r.seasonAvg;
                    const hasTrend=r.recent10Count>=3&&Math.abs(delta)>=0.5;
                    const arrow=hasTrend?(delta>0?"↗":"↘"):"→";
                    const trendColor=!hasTrend?th.t3:delta>0?th.success:"#F87171";
                    const trendBg=!hasTrend?th.pill:delta>0?th.successBg:"rgba(248,113,113,0.1)";
                    const seasonPct=Math.abs(r.seasonAvg/maxAbs)*100;
                    const recentPct=Math.abs(r.recent10Avg/maxAbs)*100;
                    const seasonColor=r.seasonAvg>=0?th.success:"#F87171";
                    const recentColor=r.recent10Avg>=0?th.success:"#F87171";
                    return(
                      <div key={r.name} style={{padding:"11px 14px",borderBottom:i<profitRows.length-1?"1px solid "+th.sep+"60":"none",background:r.isMe?th.accentBg+"30":"transparent"}}>
                        {/* Top row: team name + trend pill */}
                        <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:9}}>
                          <div style={{flex:1,minWidth:0,display:"flex",alignItems:"center",gap:6}}>
                            <span style={{fontSize:13,fontWeight:700,color:r.isMe?th.accent:th.t1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",letterSpacing:"-0.1px"}}>{r.teamName}</span>
                            {r.isMe&&<span style={{background:th.accent,color:"#fff",borderRadius:4,padding:"1px 5px",fontSize:8,fontWeight:800,flexShrink:0,letterSpacing:"0.5px"}}>YOU</span>}
                          </div>
                          <div style={{flexShrink:0,padding:"3px 9px",borderRadius:12,background:trendBg,display:"flex",alignItems:"center",gap:4}}>
                            <span style={{fontSize:11,fontWeight:800,color:trendColor,lineHeight:1}}>{arrow}</span>
                            <span style={{fontSize:10,fontWeight:700,color:trendColor,letterSpacing:"-0.1px"}}>
                              {hasTrend?"₹"+fmt(delta):"flat"}
                            </span>
                          </div>
                        </div>
                        {/* Two metric bars stacked, each with label / value / horizontal bar */}
                        <div style={{display:"flex",flexDirection:"column",gap:6}}>
                          {/* Season */}
                          <div style={{display:"grid",gridTemplateColumns:"50px 56px 1fr",gap:8,alignItems:"center"}}>
                            <span style={{fontSize:9,fontWeight:600,color:th.t3,letterSpacing:"0.3px",textTransform:"uppercase"}}>Season</span>
                            <span style={{fontSize:11,fontWeight:700,color:seasonColor,textAlign:"right",fontFamily:"'DM Mono',monospace"}}>₹{fmt(r.seasonAvg)}</span>
                            <div style={{position:"relative",height:6,background:th.pill,borderRadius:3,overflow:"hidden"}}>
                              <div style={{position:"absolute",top:0,bottom:0,left:0,width:seasonPct+"%",background:seasonColor+"99",borderRadius:3}}/>
                            </div>
                          </div>
                          {/* Last 10 */}
                          <div style={{display:"grid",gridTemplateColumns:"50px 56px 1fr",gap:8,alignItems:"center"}}>
                            <span style={{fontSize:9,fontWeight:600,color:th.t3,letterSpacing:"0.3px",textTransform:"uppercase"}}>Last 10</span>
                            <span style={{fontSize:11,fontWeight:700,color:recentColor,textAlign:"right",fontFamily:"'DM Mono',monospace"}}>₹{fmt(r.recent10Avg)}</span>
                            <div style={{position:"relative",height:6,background:th.pill,borderRadius:3,overflow:"hidden"}}>
                              <div style={{position:"absolute",top:0,bottom:0,left:0,width:recentPct+"%",background:recentColor,borderRadius:3}}/>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Matches tracked label */}
          <div style={{padding:"10px 14px 2px"}}>
            <span style={{fontSize:10,color:th.t3,fontWeight:600}}>{totalMatches} MATCH{totalMatches!==1?"ES":""} TRACKED · TAP ROW FOR HISTORY</span>
          </div>

          {/* Prediction Accuracy bar chart */}
          {(()=>{
            const km=seasonStats.knownMatches||{};
            const acc={}; // {ownerName:{correct,total}}
            Object.values(km).forEach(info=>{
              const pd=predMap[info?.leagueCode];
              if(!pd||!pd.result)return;
              Object.entries(pd.picks||{}).forEach(([owner,pick])=>{
                if(!acc[owner])acc[owner]={correct:0,total:0};
                acc[owner].total++;
                if(pick===pd.result)acc[owner].correct++;
              });
            });
            const rows=Object.entries(acc).sort((a,b)=>{
              const pa=a[1].total?a[1].correct/a[1].total:0;
              const pb=b[1].total?b[1].correct/b[1].total:0;
              return pb-pa||b[1].total-a[1].total;
            });
            if(!rows.length)return null;
            return(
              <div style={{margin:"6px 14px 0",borderRadius:10,border:"1px solid rgba(22,163,74,0.25)",overflow:"hidden"}}>
                <div style={{background:th.card2,padding:"7px 12px 5px",borderBottom:"1px solid "+th.brd,display:"flex",alignItems:"center",gap:6}}>
                  <span style={{fontSize:9,fontWeight:700,color:"#16a34a",textTransform:"uppercase",letterSpacing:"0.5px"}}>🎯 Prediction Accuracy</span>
                </div>
                {rows.map(([name,{correct,total}],i)=>{
                  const isMe=name===myOwnerName;
                  const pct=total?Math.round((correct/total)*100):0;
                  return(
                    <div key={name} style={{display:"flex",alignItems:"center",gap:10,padding:"7px 12px",borderBottom:i<rows.length-1?"1px solid "+th.brd:"none",background:isMe?"rgba(22,163,74,0.07)":"transparent"}}>
                      <div style={{width:64,fontSize:10,fontWeight:isMe?700:500,color:isMe?th.t1:th.t2,flexShrink:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{name.charAt(0).toUpperCase()+name.slice(1).toLowerCase()}</div>
                      <div style={{flex:1,height:12,background:"rgba(255,255,255,0.04)",border:"1px solid rgba(22,163,74,0.15)",borderRadius:6,overflow:"hidden"}}>
                        <div style={{height:"100%",width:pct+"%",background:"linear-gradient(90deg, #16a34a, #15803d)",borderRadius:6,boxShadow:"inset 0 1px 0 rgba(255,255,255,0.15)",transition:"width 0.4s"}}/>
                      </div>
                      <div style={{fontSize:10,fontWeight:700,color:"#16a34a",flexShrink:0,minWidth:28,textAlign:"right"}}>{pct}%</div>
                      <div style={{fontSize:9,color:th.t3,flexShrink:0,minWidth:24,textAlign:"right"}}>{correct}/{total}</div>
                    </div>
                  );
                })}
              </div>
            );
          })()}

          {/* Bar charts: Top 3 · Zeroes */}
          {rankedByProfit.length>0&&(()=>{
            const charts=[
              {label:"Top 3 Finishes",key:"top3",color:th.accent},
              {label:"Most Zeroes",key:"zeros",color:"#F87171"},
            ];
            return charts.map(({label,key,color})=>{
              const vals=rankedByProfit.map(([name,p])=>({name,v:p[key]||0}));
              const maxV=Math.max(...vals.map(x=>x.v),1);
              return(
                <div key={key} style={{margin:"6px 14px 0",borderRadius:10,border:"1px solid "+th.brd,overflow:"hidden"}}>
                  <div style={{background:th.card2,padding:"7px 12px 5px",borderBottom:"1px solid "+th.brd}}>
                    <span style={{fontSize:9,fontWeight:700,color:color,textTransform:"uppercase",letterSpacing:"0.5px"}}>{label}</span>
                  </div>
                  {vals.map(({name,v},i)=>{
                    const isMe=name===myOwnerName;
                    const pct=maxV>0?Math.max(4,Math.round((v/maxV)*100)):4;
                    return(
                      <div key={name} style={{display:"flex",alignItems:"center",gap:10,padding:"7px 12px",borderBottom:i<vals.length-1?"1px solid "+th.brd:"none",background:isMe?color+"08":"transparent"}}>
                        <div style={{width:64,fontSize:10,fontWeight:isMe?700:500,color:isMe?th.t1:th.t2,flexShrink:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{name}</div>
                        <div style={{flex:1,height:10,background:th.card2,borderRadius:5,overflow:"hidden"}}>
                          <div style={{height:"100%",width:pct+"%",background:color,borderRadius:5,opacity:isMe?1:0.6,transition:"width 0.4s"}}/>
                        </div>
                        <div style={{width:18,textAlign:"right",fontSize:12,fontWeight:800,color:color,flexShrink:0}}>{v}</div>
                      </div>
                    );
                  })}
                </div>
              );
            });
          })()}
          {/* Admin: tracked matches list + Clear All */}
          {seasonAdmin&&matchIds.length>0&&(
            <div style={{margin:"12px 14px 4px",borderRadius:10,border:"1px solid rgba(248,113,113,0.25)",overflow:"hidden"}}>
              <div style={{background:"rgba(248,113,113,0.08)",padding:"8px 12px",borderBottom:"1px solid rgba(248,113,113,0.2)",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                <span style={{fontSize:10,fontWeight:700,color:"#F87171",textTransform:"uppercase",letterSpacing:"0.5px"}}>Admin · {matchIds.length} Tracked Match{matchIds.length!==1?"es":""}</span>
                <button onClick={()=>{if(window.confirm("⚠ Clear ALL season data for all players? This cannot be undone."))clearAllSeasonData();}} style={{background:"rgba(248,113,113,0.15)",border:"1px solid rgba(248,113,113,0.35)",borderRadius:6,padding:"3px 10px",color:"#F87171",fontSize:10,fontWeight:700,cursor:"pointer"}}>Clear All Data</button>
              </div>
              {matchIds.map(mid=>{
                const km=knownMatches[mid];
                return(
                  <div key={mid} style={{display:"flex",alignItems:"center",gap:10,padding:"9px 12px",borderBottom:"1px solid "+th.sep,background:th.card}}>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{fontSize:11,fontWeight:600,color:th.t1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{km?.title||"Match "+mid}</div>
                      <div style={{fontSize:9,color:th.t3,marginTop:1}}>ID {mid} · {km?.leagueCode||"?"}</div>
                    </div>
                    <button onClick={()=>{if(window.confirm("Remove match '"+( km?.title||mid)+"' from ALL players?"))deleteSeasonMatch(mid);}} style={{background:"transparent",border:"1px solid rgba(248,113,113,0.3)",borderRadius:6,padding:"3px 9px",color:"#F87171",fontSize:10,cursor:"pointer",fontWeight:700,flexShrink:0}}>✕ Remove</button>
                  </div>
                );
              })}
            </div>
          )}
          {seasonAdmin&&matchIds.length===0&&<div style={{margin:"12px 14px 4px",padding:"10px 14px",background:"rgba(248,113,113,0.06)",border:"1px solid rgba(248,113,113,0.15)",borderRadius:10,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <span style={{fontSize:11,color:"#F87171"}}>No matches tracked yet</span>
            <button onClick={()=>{if(window.confirm("Clear all player data?"))clearAllSeasonData();}} style={{background:"rgba(248,113,113,0.15)",border:"1px solid rgba(248,113,113,0.35)",borderRadius:6,padding:"3px 10px",color:"#F87171",fontSize:10,fontWeight:700,cursor:"pointer"}}>Clear All Data</button>
          </div>}
        </>}

        {/* Hall of Fame and tournament history live in the History tab now */}
      </div>
    );
  }

  /* ─────────────── TAB 5: History ─────────────── */
  /* Hall of Fame, all-time medal tally, insight cards, and tournament timeline. */
  function renderHistoryTab(){
    /* compute medal tallies */
    const hofM={};
    HALL_OF_FAME.forEach(({winner,runnerUp,third})=>{
      [[winner,'g'],[runnerUp,'s'],[third,'b']].forEach(([nm,k])=>{
        const n=nm?.trim();if(!n)return;
        if(!hofM[n])hofM[n]={g:0,s:0,b:0};
        hofM[n][k]++;
      });
    });
    const hofR=Object.entries(hofM)
      .map(([name,m])=>({name,...m,tot:m.g+m.s+m.b}))
      .sort((a,b)=>b.g-a.g||b.s-a.s||b.b-a.b);
    const maxTot=Math.max(...hofR.map(p=>p.tot),1);
    const defending=HALL_OF_FAME[HALL_OF_FAME.length-1]?.winner;
    /* back-to-back winners */
    const b2b=[];
    HALL_OF_FAME.forEach((h,i)=>{if(i>0&&HALL_OF_FAME[i-1].winner===h.winner)b2b.push(h.winner);});
    const uniqueB2b=[...new Set(b2b)];
    /* goat = most gold; never bronze */
    const goat=hofR[0];
    /* heartbreaker = most podiums with 0 gold */
    const hb=hofR.filter(p=>p.g===0).sort((a,b)=>b.tot-a.tot)[0];
    /* insights cards */
    const cards=[
      {icon:"👑",label:"The GOAT",name:goat?.name,desc:`${goat?.g} golds · ${goat?.b===0?"never finished 3rd":goat?.b+"× 3rd"} in ${HALL_OF_FAME.length} editions`},
      {icon:"🛡️",label:"Defending Champ",name:defending,desc:`${HALL_OF_FAME[HALL_OF_FAME.length-1]?.year} winner`},
      {icon:"⚡",label:"Back-to-Back Club",name:uniqueB2b.join(", "),desc:`Won consecutive tournaments`},
      {icon:"💔",label:"The Heartbreaker",name:hb?.name,desc:`${hb?.tot} podiums · ${hb?.g===0?"still hunting first gold":""}`.trim()},
    ];
    return(
      <div style={{minHeight:"100vh",background:th.bg,paddingBottom:72}}>
        <style>{GFONT}</style>
        {/* Page header */}
        <div style={{padding:"14px 14px 6px"}}>
          <div style={{fontSize:18,fontWeight:800,color:th.t1,letterSpacing:"-0.3px"}}>History</div>
          <div style={{fontSize:11,color:th.t3,marginTop:2}}>Hall of Fame · all-time medals · tournament timeline</div>
        </div>

        <div style={{margin:"6px 14px 8px"}}>
          <div style={{borderRadius:10,border:"1px solid "+th.brd,overflow:"hidden"}}>
            {/* Header */}
            <div style={{background:"linear-gradient(135deg,"+th.warnBg+",transparent)",padding:"10px 14px",borderBottom:"1px solid "+th.brd,display:"flex",alignItems:"center",gap:8}}>
              <span style={{fontSize:18,lineHeight:1}}>🏆</span>
              <div style={{flex:1}}>
                <div style={{fontSize:12,fontWeight:800,color:th.warn,letterSpacing:"0.3px"}}>Hall of Fame</div>
                <div style={{fontSize:9,color:th.t3,marginTop:1,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.4px"}}>Since {HALL_OF_FAME[0]?.year.split(" ")[0]} · {HALL_OF_FAME.length} tournaments · {hofR.length} legends</div>
              </div>
              <div style={{background:th.warnBg,border:"1px solid "+th.warn+"40",borderRadius:7,padding:"4px 9px",textAlign:"center",flexShrink:0}}>
                <div style={{fontSize:7,fontWeight:800,color:th.warn,textTransform:"uppercase",letterSpacing:"0.5px"}}>Defending</div>
                <div style={{fontSize:11,fontWeight:800,color:th.warn}}>{defending}</div>
              </div>
            </div>

            {/* ① Medal Tally */}
            <div style={{padding:"10px 12px 6px",borderBottom:"1px solid "+th.brd}}>
              <div style={{fontSize:8,fontWeight:800,color:th.t3,textTransform:"uppercase",letterSpacing:"0.6px",marginBottom:8}}>All-time medal tally</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 22px 22px 22px 80px",gap:4,alignItems:"center",marginBottom:5,paddingBottom:4,borderBottom:"1px solid "+th.sep}}>
                {["Legend","🥇","🥈","🥉","Podiums"].map((h,i)=>(
                  <div key={h} style={{fontSize:8,color:th.t3,fontWeight:700,textAlign:i===0?"left":"center"}}>{h}</div>
                ))}
              </div>
              {hofR.map((p,i)=>{
                const pct=Math.max(6,Math.round((p.tot/maxTot)*100));
                const barColor=i===0?th.warn:i===1?"rgba(156,163,175,0.8)":i===2?"rgba(205,127,50,0.8)":th.accent+"80";
                const nameColor=i===0?th.warn:p.g===0?"#F87171":th.t1;
                return(
                  <div key={p.name} style={{display:"grid",gridTemplateColumns:"1fr 22px 22px 22px 80px",gap:4,alignItems:"center",padding:"5px 0",borderBottom:i<hofR.length-1?"1px solid "+th.sep+"50":"none"}}>
                    <div style={{display:"flex",alignItems:"center",gap:4}}>
                      {i===0&&<span style={{fontSize:9}}>👑</span>}
                      {p.g===0&&p.tot>0&&<span style={{fontSize:9}}>💔</span>}
                      <span style={{fontSize:11,fontWeight:i<3?700:500,color:nameColor,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{p.name}</span>
                    </div>
                    <div style={{fontSize:12,fontWeight:800,color:th.warn,textAlign:"center"}}>{p.g||"–"}</div>
                    <div style={{fontSize:11,fontWeight:600,color:"#9CA3AF",textAlign:"center"}}>{p.s||"–"}</div>
                    <div style={{fontSize:11,color:"#CD7F32",textAlign:"center"}}>{p.b||"–"}</div>
                    <div>
                      <div style={{height:5,background:th.card2,borderRadius:3,overflow:"hidden",marginBottom:2}}>
                        <div style={{height:"100%",width:pct+"%",background:barColor,borderRadius:3,transition:"width 0.4s"}}/>
                      </div>
                      <div style={{fontSize:8,color:th.t3}}>{p.tot} podium{p.tot!==1?"s":""}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* ② Insight Cards */}
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"1px",borderBottom:"1px solid "+th.brd,background:th.brd}}>
              {cards.map(({icon,label,name,desc})=>(
                <div key={label} style={{background:th.card,padding:"10px 11px"}}>
                  <div style={{display:"flex",alignItems:"center",gap:5,marginBottom:5}}>
                    <span style={{fontSize:15,lineHeight:1}}>{icon}</span>
                    <span style={{fontSize:8,fontWeight:800,color:th.t3,textTransform:"uppercase",letterSpacing:"0.4px"}}>{label}</span>
                  </div>
                  <div style={{fontSize:12,fontWeight:800,color:th.t1,marginBottom:2}}>{name}</div>
                  <div style={{fontSize:9,color:th.t3,lineHeight:1.4}}>{desc}</div>
                </div>
              ))}
            </div>

            {/* ③ Tournament Timeline — most recent first */}
            <div style={{padding:"8px 0 0"}}>
              <div style={{padding:"0 14px 6px"}}>
                <span style={{fontSize:8,fontWeight:800,color:th.t3,textTransform:"uppercase",letterSpacing:"0.6px"}}>Tournament history</span>
              </div>
              {/* IPL 2026 — in progress (always shown at top of timeline) */}
              <div style={{display:"flex",alignItems:"center",gap:8,padding:"7px 14px",borderTop:"1px solid "+th.sep,background:"rgba(99,102,241,0.04)"}}>
                <div style={{width:68,flexShrink:0}}>
                  <div style={{fontSize:9,fontWeight:800,color:th.accent,textTransform:"uppercase",letterSpacing:"0.3px"}}>2026 IPL</div>
                </div>
                <div style={{flex:1}}>
                  <span style={{fontSize:10,color:th.accent,fontWeight:600}}>🏏 Season in progress…</span>
                </div>
                <div style={{fontSize:7,fontWeight:800,color:th.accent,background:"rgba(99,102,241,0.12)",border:"1px solid rgba(99,102,241,0.3)",borderRadius:4,padding:"2px 5px",flexShrink:0}}>LIVE</div>
              </div>
              {[...HALL_OF_FAME].reverse().map((h,i)=>{
                const isLatest=i===0;
                const isB2b=b2b.includes(h.winner)&&(()=>{const idx=HALL_OF_FAME.indexOf(HALL_OF_FAME.find(f=>f.year===h.year));return idx>0&&HALL_OF_FAME[idx-1].winner===h.winner;})();
                return(
                  <div key={h.year} style={{display:"flex",alignItems:"center",gap:8,padding:"7px 14px",borderTop:"1px solid "+th.sep,background:isLatest?th.warnBg:"transparent"}}>
                    <div style={{width:68,flexShrink:0}}>
                      <div style={{fontSize:9,fontWeight:800,color:isLatest?th.warn:th.t3,textTransform:"uppercase",letterSpacing:"0.3px"}}>{h.year}</div>
                      {isLatest&&<div style={{fontSize:7,fontWeight:700,color:th.warn,opacity:0.7}}>LATEST</div>}
                    </div>
                    <div style={{flex:1,display:"flex",gap:10,alignItems:"center",flexWrap:"wrap"}}>
                      <span style={{fontSize:11,fontWeight:800,color:th.warn}}>🥇 {h.winner}</span>
                      {h.runnerUp&&<span style={{fontSize:10,color:"#9CA3AF"}}>🥈 {h.runnerUp}</span>}
                      {h.third&&<span style={{fontSize:10,color:"#CD7F32"}}>🥉 {h.third}</span>}
                    </div>
                    {isB2b&&<div style={{fontSize:7,fontWeight:800,color:"#00FF87",background:"rgba(0,255,135,0.1)",border:"1px solid rgba(0,255,135,0.25)",borderRadius:4,padding:"2px 5px",flexShrink:0}}>B2B</div>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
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
    const isForgot=loginForm.mode==="forgot";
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
        hasBooted.current=false;
        const prefs=await ST.loadAllPrefs();
        const lgCode=prefs?.activeLeagueCode||null;
        if(lgCode){const lg=await LG.load(lgCode);if(lg){setLeague(lg);}}
        const ids=await ST.listMatchIds();
        if(ids.length)setSavedIds(ids);
        ST.migrateLocal().catch(()=>{});
        // Load shared season stats — boot() bailed early before login, so this
        // is the first chance to fetch them. Without this, the Season tab is
        // empty until the user manually refreshes.
        try{
          const rawStats=await loadSeasonStats();
          setSeasonStats(computeSeasonStats(rawStats));
          const spr=await fetch("/api/season-player-pts");
          if(spr.ok){const spd=await spr.json();if(spd?.totals)setSeasonPlayerPts(spd.totals);}
        }catch{}
        hasBooted.current=true;
      }catch(e){setLoginForm(f=>({...f,loading:false,err:"Network error — try again"}));}
    }
    async function doReset(){
      const u=loginForm.username.trim().toUpperCase();
      const p=loginForm.password.trim();
      const k=(loginForm.adminKey||"").trim();
      if(!u||!p||!k){setLoginForm(f=>({...f,err:"Please fill in all fields"}));return;}
      setLoginForm(f=>({...f,loading:true,err:""}));
      try{
        const r=await api("/api/auth/reset-password",{method:"POST",body:JSON.stringify({username:u,newPassword:p,adminKey:k})});
        const d=await r.json();
        if(!r.ok){setLoginForm(f=>({...f,loading:false,err:d.error||"Reset failed"}));return;}
        setLoginForm(f=>({...f,mode:"login",loading:false,err:"",password:"",adminKey:""}));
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
            {!isForgot&&<div style={{display:"flex",background:th.card2,borderRadius:10,padding:2,marginBottom:20}}>
              {["login","register"].map(m=>(
                <button key={m} onClick={()=>setLoginForm(f=>({...f,mode:m,err:""}))}
                  style={{flex:1,padding:"8px",border:"none",borderRadius:8,fontSize:12,fontWeight:700,cursor:"pointer",
                    background:loginForm.mode===m?th.accent:"transparent",color:loginForm.mode===m?"#fff":th.t2,transition:"all 0.15s"}}>
                  {m==="login"?"Sign In":"Register"}
                </button>
              ))}
            </div>}
            {isForgot&&<div style={{display:"flex",alignItems:"center",gap:8,marginBottom:18}}>
              <button onClick={()=>setLoginForm(f=>({...f,mode:"login",err:"",adminKey:""}))} style={{background:"transparent",border:"none",color:th.accent,fontSize:13,cursor:"pointer",padding:0}}>← Back</button>
              <span style={{fontSize:13,fontWeight:700,color:th.t1}}>Reset Password</span>
            </div>}
            {loginForm.err&&<div style={{background:"rgba(248,113,113,0.1)",border:"1px solid rgba(248,113,113,0.3)",borderRadius:8,padding:"8px 12px",color:"#F87171",fontSize:12,marginBottom:14}}>{loginForm.err}</div>}
            <div style={{marginBottom:12}}>
              <div style={{fontSize:10,fontWeight:700,color:th.t3,textTransform:"uppercase",letterSpacing:"0.5px",marginBottom:5}}>Your Name</div>
              <input value={loginForm.username} onChange={e=>setLoginForm(f=>({...f,username:e.target.value.toUpperCase()}))}
                onKeyDown={e=>e.key==="Enter"&&(isForgot?doReset():doAuth())}
                placeholder="e.g. VIMAL"
                style={{width:"100%",background:th.card2,border:"1px solid "+th.brd,borderRadius:10,padding:"11px 13px",color:th.t1,fontSize:14,fontWeight:700,boxSizing:"border-box",outline:"none",letterSpacing:"1px"}}/>
            </div>
            <div style={{marginBottom:isForgot?12:20}}>
              <div style={{fontSize:10,fontWeight:700,color:th.t3,textTransform:"uppercase",letterSpacing:"0.5px",marginBottom:5}}>{isForgot?"New Password":"Password"}</div>
              <input type="password" value={loginForm.password} onChange={e=>setLoginForm(f=>({...f,password:e.target.value}))}
                onKeyDown={e=>e.key==="Enter"&&(isForgot?doReset():doAuth())}
                placeholder={isForgot?"Enter new password":"Enter password"}
                style={{width:"100%",background:th.card2,border:"1px solid "+th.brd,borderRadius:10,padding:"11px 13px",color:th.t1,fontSize:13,boxSizing:"border-box",outline:"none"}}/>
            </div>
            {isForgot&&<div style={{marginBottom:20}}>
              <div style={{fontSize:10,fontWeight:700,color:th.t3,textTransform:"uppercase",letterSpacing:"0.5px",marginBottom:5}}>Admin Reset Code</div>
              <input type="password" value={loginForm.adminKey||""} onChange={e=>setLoginForm(f=>({...f,adminKey:e.target.value}))}
                onKeyDown={e=>e.key==="Enter"&&doReset()}
                placeholder="Get this from the group admin"
                style={{width:"100%",background:th.card2,border:"1px solid "+th.brd,borderRadius:10,padding:"11px 13px",color:th.t1,fontSize:13,boxSizing:"border-box",outline:"none"}}/>
            </div>}
            <button onClick={isForgot?doReset:doAuth} disabled={loginForm.loading}
              style={{width:"100%",background:isForgot?"#7C3AED":th.accent,color:"#fff",border:"none",borderRadius:12,padding:"13px",fontSize:14,fontWeight:800,cursor:loginForm.loading?"not-allowed":"pointer",opacity:loginForm.loading?0.7:1}}>
              {loginForm.loading?"Please wait...":(isForgot?"Reset Password →":isReg?"Create Account →":"Sign In →")}
            </button>
            {isReg&&<div style={{fontSize:10,color:th.t3,marginTop:12,textAlign:"center",lineHeight:1.5}}>
              This creates your account for the squad's fantasy league. Use a name your friends will recognise.
            </div>}
            {!isForgot&&loginForm.mode==="login"&&<div style={{textAlign:"center",marginTop:14}}>
              <button onClick={()=>setLoginForm(f=>({...f,mode:"forgot",err:"",password:"",adminKey:""}))}
                style={{background:"transparent",border:"none",color:th.t3,fontSize:11,cursor:"pointer",textDecoration:"underline"}}>
                Forgot password?
              </button>
            </div>}
          </div>
        </div>
      </div>
    );
  }

  /* ── INTEL TAB (ADIPOLYGON ONLY) ── */
  function renderIntelTab(){
    if(loggedInUser!=="ADIPOLYGON")return null;
    const matchLabel=match?(match.t1+" vs "+match.t2+" · "+match.d):"No match selected";

    async function fetchIntel(){
      if(intelLoading)return;
      if(!match){setIntelMsg("Select a match in the Team tab first.");return;}
      setIntelLoading(true);setIntelMsg("");
      try{
        // Step 1: get toss/XI from CricAPI matchinfo (cached in server)
        let tossInfo="";let xiInfo2="";
        try{
          const mr=await fetch("/api/cricapi/matchinfo?t1="+encodeURIComponent(match.t1)+"&t2="+encodeURIComponent(match.t2)+"&mid="+match.m);
          if(mr.ok){
            const md=await mr.json();
            if(md.tossWinner)tossInfo=md.tossWinner+" chose to "+md.tossChoice;
            if(md.players&&Object.keys(md.players).length>0){
              xiInfo2=Object.entries(md.players).map(([team,players])=>
                team+": "+players.map(p=>p.name).join(", ")
              ).join(" | ");
            }
          }
        }catch{}

        // Step 2: single Anthropic call with web_search for all 7 sections
        const venue=match.v||"";
        // Extract player names from XI for targeted matchup research
        const xiPlayers={t1:[],t2:[]};
        if(xiInfo2){
          xiInfo2.split("|").forEach(part=>{
            const [teamRaw,...rest]=part.split(":");
            const team=teamRaw?.trim();
            const players=(rest.join(":")).split(",").map(n=>n.trim()).filter(Boolean);
            if(team?.toLowerCase().includes(match.t1.toLowerCase().split(" ")[0].toLowerCase()))xiPlayers.t1=players;
            else xiPlayers.t2=players;
          });
        }
        const matchupHint=xiPlayers.t1.length&&xiPlayers.t2.length
          // XI already confirmed — use exact names, skip squad search
          ? `PLAYING XI CONFIRMED. ${match.t1} XI: ${xiPlayers.t1.slice(0,8).join(", ")}. ${match.t2} XI: ${xiPlayers.t2.slice(0,8).join(", ")}. Using these confirmed players, identify 4-5 key batter-vs-bowler matchups (2 from each side). Then find their IPL 2025 season head-to-head stats.`
          // No XI yet — tell Grok to search 2026 squad first, then 2025 H2H
          : `STEP 1: Web-search the official IPL 2026 registered squad (not 2025) for both teams — use queries like "${match.t1} IPL 2026 squad auction" and "${match.t2} IPL 2026 squad auction". STEP 2: From those 2026 squad members, pick 4-5 likely starting players per side (top-order batters + key bowlers). STEP 3: For each of the 4-5 chosen batter-vs-bowler matchups (2 from each side), search their IPL 2025 season head-to-head stats.`;

        const prompt=`You are a cricket intelligence analyst. Research and provide a match preview for ${match.t1} vs ${match.t2} at ${venue} on ${match.d} for IPL 2026.

${tossInfo?"Toss result: "+tossInfo:""}
${xiInfo2?"Playing XI from scorecard: "+xiInfo2:""}

Using web search, find and provide ALL of the following in a structured JSON format. Return ONLY valid JSON, no markdown:

For playerMatchups: ${matchupHint} For each matchup search their IPL 2025 season head-to-head: balls faced, runs scored, dismissals, strike rate. State clearly who holds the edge and why. Assign each matchup a criticality score 1-10 based on: how likely these two players will actually face each other in a decisive moment, how influential the result could be on the match outcome, and how high-stakes the H2H history is. Return matchups sorted by criticality DESCENDING (most critical first).

{
  "pitchReport": "2-3 sentence summary of current pitch conditions",
  "toss": "${tossInfo||"Search for toss result if available"}",
  "playingXI": {
    "${match.t1}": ["player1","player2",...],
    "${match.t2}": ["player1","player2",...]
  },
  "pitchCharacteristics": "soil type, typical behavior, spin vs pace, dew factor",
  "lastMatchAtVenue": "last IPL match at ${venue}: teams, scores, result, key performers",
  "playerMatchups": [
    {"batter":"Name","batterTeam":"${match.t1}","bowler":"Name","bowlerTeam":"${match.t2}","balls":0,"runs":0,"dismissals":0,"sr":0.0,"edge":"Batter|Bowler|Even","edgeNote":"one-line reason with IPL 2025 stats","criticality":10},
    {"batter":"Name","batterTeam":"${match.t2}","bowler":"Name","bowlerTeam":"${match.t1}","balls":0,"runs":0,"dismissals":0,"sr":0.0,"edge":"Batter|Bowler|Even","edgeNote":"one-line reason with IPL 2025 stats","criticality":8},
    {"batter":"Name","batterTeam":"${match.t1}","bowler":"Name","bowlerTeam":"${match.t2}","balls":0,"runs":0,"dismissals":0,"sr":0.0,"edge":"Batter|Bowler|Even","edgeNote":"one-line reason with IPL 2025 stats","criticality":7},
    {"batter":"Name","batterTeam":"${match.t2}","bowler":"Name","bowlerTeam":"${match.t1}","balls":0,"runs":0,"dismissals":0,"sr":0.0,"edge":"Batter|Bowler|Even","edgeNote":"one-line reason with IPL 2025 stats","criticality":6}
  ],
  "weather": "temperature, humidity, rain chance, dew forecast for match time"
}`;

        // Use xAI Grok via /api/intel — key stays server-side
        const r=await fetch("/api/intel",{
          method:"POST",
          credentials:"include",
          headers:{"Content-Type":"application/json"},
          body:JSON.stringify({prompt,match:{t1:match.t1,t2:match.t2,d:match.d,v:match.v}})
        });
        if(!r.ok){const e=await r.json().catch(()=>({}));throw new Error(e.error||"Intel API error "+r.status);}
        const resp=await r.json();

        // /api/intel returns {text: string}
        const text=resp.text||"";

        // Parse JSON from response
        const clean=text.replace(/```json|```/g,"").trim();
        const start=clean.indexOf("{");
        const end=clean.lastIndexOf("}");
        if(start===-1||end===-1)throw new Error("Could not parse response");
        const data=JSON.parse(clean.slice(start,end+1));
        setIntelData(data);
        setIntelMatch(matchLabel);
        setIntelMsg("✓ Fetched");
        setTimeout(()=>setIntelMsg(""),3000);
      }catch(e){
        setIntelMsg("Fetch failed: "+e.message);
      }
      setIntelLoading(false);
    }

    async function fetchMetrics(){
      if(metricsLoading)return;
      setMetricsLoading(true);
      try{
        const r=await fetch("/api/intel/metrics",{credentials:"include"});
        if(r.ok)setApiMetrics(await r.json());
      }catch{}
      setMetricsLoading(false);
    }

    const Section=({title,icon,children})=>(
      <div style={{margin:"8px 14px 0",borderRadius:12,border:"1px solid "+th.brd,overflow:"hidden"}}>
        <div style={{background:th.card2,padding:"8px 12px",borderBottom:"1px solid "+th.sep,display:"flex",alignItems:"center",gap:6}}>
          <span style={{fontSize:13}}>{icon}</span>
          <span style={{fontSize:10,fontWeight:700,color:th.t2,textTransform:"uppercase",letterSpacing:"0.5px"}}>{title}</span>
        </div>
        <div style={{padding:"10px 12px",background:th.card,fontSize:12,color:th.t1,lineHeight:1.6}}>{children}</div>
      </div>
    );

    // Friendly labels for route keys
    const ROUTE_LABELS={cricapi:"CricAPI",intel:"Intel (xAI/Grok)",league:"League",auth:"Auth",user:"User",messages:"Messages",health:"Health",admin:"Admin"};

    return(
      <div style={{minHeight:"100vh",background:th.bg,paddingBottom:80}}>
        {s.hdr("Match Intel","ADIPOLYGON · Private",null,s.nightBtn())}

        {/* ── API Call Metrics ── */}
        <div style={{margin:"8px 14px 0",borderRadius:12,border:"1px solid "+th.brd,overflow:"hidden"}}>
          <div style={{background:th.card2,padding:"8px 12px",borderBottom:"1px solid "+th.sep,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
            <div style={{display:"flex",alignItems:"center",gap:6}}>
              <span style={{fontSize:13}}>📊</span>
              <span style={{fontSize:10,fontWeight:700,color:th.t2,textTransform:"uppercase",letterSpacing:"0.5px"}}>API Calls Today</span>
              {apiMetrics&&<span style={{fontSize:9,color:th.t3,marginLeft:4}}>({apiMetrics.date} IST)</span>}
            </div>
            <button onClick={fetchMetrics} disabled={metricsLoading}
              style={{background:"transparent",border:"1px solid "+th.brd,borderRadius:6,padding:"3px 9px",
                color:metricsLoading?th.t3:th.t2,fontSize:11,cursor:metricsLoading?"default":"pointer",fontWeight:600}}>
              {metricsLoading?"...":"↻ Refresh"}
            </button>
          </div>
          <div style={{background:th.card,padding:"10px 12px"}}>
            {!apiMetrics?(
              <div style={{fontSize:11,color:th.t3,textAlign:"center",padding:"6px 0"}}>
                Press Refresh to load today's call counts
              </div>
            ):(
              <>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"6px 10px"}}>
                  {Object.entries(apiMetrics.counts).sort((a,b)=>b[1]-a[1]).map(([k,v])=>(
                    <div key={k} style={{display:"flex",alignItems:"center",justifyContent:"space-between",
                      background:th.card2,borderRadius:7,padding:"5px 9px",border:"1px solid "+th.sep}}>
                      <span style={{fontSize:11,color:th.t2,fontWeight:500}}>{ROUTE_LABELS[k]||k}</span>
                      <span style={{fontSize:13,fontWeight:800,color:th.t1,marginLeft:8}}>{v}</span>
                    </div>
                  ))}
                </div>
                <div style={{marginTop:8,padding:"6px 9px",background:th.accentBg,borderRadius:7,
                  border:"1px solid "+th.accent+"30",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                  <span style={{fontSize:11,fontWeight:600,color:th.accent}}>Total requests</span>
                  <span style={{fontSize:15,fontWeight:900,color:th.accent}}>{apiMetrics.total}</span>
                </div>
                {apiMetrics.providers&&(()=>{
                  const CB_MONTHLY_USD=10, CB_MONTHLY_QUOTA=20000;
                  const CA_MONTHLY_USD=5,  CA_DAILY_QUOTA=1000;
                  const cbDay=apiMetrics.providers.cb||0;
                  const caDay=apiMetrics.providers.cricapi||0;
                  const cbFail=apiMetrics.providers.cb_fail||0;
                  const dbHits=apiMetrics.providers.db||0;
                  const stubHits=apiMetrics.providers.stub||0;
                  const cbMonth=apiMetrics.providersMonth?.cb||0;
                  const caMonth=apiMetrics.providersMonth?.cricapi||0;
                  const cbPct=Math.min(100,Math.round(cbMonth*100/CB_MONTHLY_QUOTA));
                  const caPct=Math.min(100,Math.round(caDay*100/CA_DAILY_QUOTA));
                  const Bar=({pct,color})=>(
                    <div style={{height:6,background:th.sep,borderRadius:3,overflow:"hidden",marginTop:3}}>
                      <div style={{width:pct+"%",height:"100%",background:color,transition:"width .4s"}}/>
                    </div>
                  );
                  return(
                    <div style={{marginTop:10,padding:"10px 11px",background:th.card2,borderRadius:8,border:"1px solid "+th.sep}}>
                      <div style={{fontSize:10,fontWeight:700,color:th.t2,textTransform:"uppercase",letterSpacing:"0.5px",marginBottom:8}}>
                        Score Provider Cost & Quota
                      </div>

                      {/* Cricbuzz row — monthly quota (20K/mo plan) */}
                      <div style={{marginBottom:10}}>
                        <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline"}}>
                          <span style={{fontSize:12,fontWeight:700,color:th.success}}>Cricbuzz <span style={{fontSize:9,color:th.t3,fontWeight:500}}>· primary</span></span>
                          <span style={{fontSize:11,color:th.t1,fontWeight:700}}>${CB_MONTHLY_USD.toFixed(2)}/mo flat</span>
                        </div>
                        <Bar pct={cbPct} color={cbPct>85?"#F87171":cbPct>60?th.warn:th.success}/>
                        <div style={{display:"flex",justifyContent:"space-between",marginTop:3,fontSize:10,color:th.t2}}>
                          <span>{cbMonth.toLocaleString()} / {CB_MONTHLY_QUOTA.toLocaleString()} this month ({cbPct}%)</span>
                          <span>{cbDay} today</span>
                        </div>
                      </div>

                      {/* CricAPI row — daily quota (1000/day plan) */}
                      <div style={{marginBottom:cbFail||dbHits||stubHits?10:0}}>
                        <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline"}}>
                          <span style={{fontSize:12,fontWeight:700,color:th.warn}}>CricAPI <span style={{fontSize:9,color:th.t3,fontWeight:500}}>· fallback</span></span>
                          <span style={{fontSize:11,color:th.t1,fontWeight:700}}>${CA_MONTHLY_USD.toFixed(2)}/mo flat</span>
                        </div>
                        <Bar pct={caPct} color={caPct>85?"#F87171":caPct>60?th.warn:th.success}/>
                        <div style={{display:"flex",justifyContent:"space-between",marginTop:3,fontSize:10,color:th.t2}}>
                          <span>{caDay} / {CA_DAILY_QUOTA.toLocaleString()} today ({caPct}%)</span>
                          <span>{caMonth.toLocaleString()} this month</span>
                        </div>
                      </div>

                      {/* Health flags */}
                      {(cbFail>0||dbHits>0||stubHits>0)&&(
                        <div style={{display:"flex",flexWrap:"wrap",gap:6,marginTop:6,paddingTop:8,borderTop:"1px solid "+th.sep}}>
                          {cbFail>0&&<span style={{fontSize:10,padding:"3px 7px",background:"#F8717120",color:"#F87171",borderRadius:4,fontWeight:700}}>⚠ CB failed {cbFail}× today</span>}
                          {dbHits>0&&<span style={{fontSize:10,padding:"3px 7px",background:th.t3+"20",color:th.t2,borderRadius:4}}>DB snapshot {dbHits}× (free)</span>}
                          {stubHits>0&&<span style={{fontSize:10,padding:"3px 7px",background:th.t3+"20",color:th.t2,borderRadius:4}}>Off-hours stub {stubHits}× (free)</span>}
                        </div>
                      )}

                      {/* Per-match breakdown */}
                      {apiMetrics.perMatch&&apiMetrics.perMatch.length>0&&(
                        <div style={{marginTop:10,paddingTop:9,borderTop:"1px solid "+th.sep}}>
                          <div style={{fontSize:10,fontWeight:700,color:th.t2,marginBottom:5,textTransform:"uppercase",letterSpacing:"0.5px"}}>Per-match calls today</div>
                          {apiMetrics.perMatch.slice(0,5).map(m=>(
                            <div key={m.matchId} style={{display:"flex",justifyContent:"space-between",alignItems:"center",fontSize:11,padding:"3px 0"}}>
                              <span style={{color:th.t1,fontWeight:600,maxWidth:"60%",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{m.matchName}</span>
                              <span style={{color:th.t2,fontFamily:"monospace",fontSize:10}}>
                                <span style={{color:th.success}}>CB {m.cb}</span>
                                {m.cricapi>0&&<span style={{color:th.warn,marginLeft:5}}>CA {m.cricapi}</span>}
                                {m.cb_fail>0&&<span style={{color:"#F87171",marginLeft:5}}>FAIL {m.cb_fail}</span>}
                                <span style={{color:th.t1,marginLeft:7,fontWeight:700}}>= {m.total}</span>
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      <div style={{marginTop:9,paddingTop:8,borderTop:"1px solid "+th.sep,display:"flex",justifyContent:"space-between",fontSize:10}}>
                        <span style={{color:th.t3}}>Fixed combined cost</span>
                        <span style={{color:th.t1,fontWeight:800}}>${(CB_MONTHLY_USD+CA_MONTHLY_USD).toFixed(2)}/mo</span>
                      </div>
                      <div style={{marginTop:8,padding:"6px 8px",background:th.bg,borderRadius:6,fontSize:9,color:th.t3,lineHeight:1.4}}>
                        Both providers are flat-fee plans — staying under quota = no overage.
                        Agent (build) costs aren't visible here; check your Replit billing dashboard for those.
                      </div>
                    </div>
                  );
                })()}
                <div style={{marginTop:5,fontSize:9,color:th.t3,textAlign:"right"}}>
                  Tracking since {new Date(apiMetrics.since).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit",hour12:true})} IST
                </div>
              </>
            )}
          </div>
        </div>

        {/* Match label + fetch button */}
        <div style={{margin:"8px 14px 0",padding:"10px 13px",background:th.card2,borderRadius:10,border:"1px solid "+th.brd,display:"flex",alignItems:"center",justifyContent:"space-between",gap:8}}>
          <div>
            <div style={{fontSize:9,color:th.t3,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.5px"}}>Match</div>
            <div style={{fontSize:12,fontWeight:700,color:th.t1}}>{matchLabel}</div>
            {intelMatch&&intelMatch!==matchLabel&&<div style={{fontSize:9,color:th.warn,marginTop:2}}>⚠ Data from: {intelMatch}</div>}
          </div>
          <button onClick={fetchIntel} disabled={intelLoading}
            style={{background:intelLoading?"#374151":th.successBg,border:"1px solid "+(intelLoading?"#374151":th.success+"40"),
              borderRadius:8,padding:"7px 14px",color:intelLoading?th.t3:th.success,
              fontSize:12,cursor:intelLoading?"default":"pointer",fontWeight:700,flexShrink:0}}>
            {intelLoading?"⏳ Fetching...":"⚡ Fetch Intel"}
          </button>
        </div>

        {intelMsg&&<div style={{margin:"6px 14px 0",padding:"7px 12px",background:intelMsg.startsWith("✓")?th.successBg:"rgba(248,113,113,0.07)",
          border:"1px solid "+(intelMsg.startsWith("✓")?th.success+"30":"rgba(248,113,113,0.2)"),
          borderRadius:8,fontSize:11,color:intelMsg.startsWith("✓")?th.success:"#F87171",fontWeight:600,textAlign:"center"}}>{intelMsg}</div>}

        {/* Admin: Refresh stale (mid-match) raw scorecards from CricAPI */}
        <div style={{margin:"8px 14px 0",padding:"10px 13px",background:th.card2,borderRadius:10,border:"1px solid "+th.brd,display:"flex",alignItems:"center",justifyContent:"space-between",gap:8}}>
          <div>
            <div style={{fontSize:11,fontWeight:700,color:th.t1}}>Refresh Stale Scorecards</div>
            <div style={{fontSize:9,color:th.t3,marginTop:2}}>Re-fetches any mid-match snapshots and overwrites with final data</div>
          </div>
          <button onClick={async()=>{
            if(refreshLoading)return;
            setRefreshLoading(true);setRefreshMsg("");
            try{
              const r=await fetch("/api/admin/refresh-stale-scorecards",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"include"});
              const d=await r.json();
              if(!r.ok)throw new Error(d.error||"Failed");
              setRefreshMsg("✓ updated "+d.updated+" · skipped "+d.skipped+(d.errors?.length?" · ⚠ "+d.errors.join(", "):""));
            }catch(e){setRefreshMsg("✗ "+(e.message||"error"));}
            setRefreshLoading(false);
            setTimeout(()=>setRefreshMsg(""),8000);
          }} disabled={refreshLoading} style={{background:refreshLoading?"#374151":"rgba(16,185,129,0.09)",border:"1px solid "+(refreshLoading?"#374151":"rgba(16,185,129,0.35)"),borderRadius:8,padding:"6px 12px",color:refreshLoading?th.t3:"#10B981",fontSize:11,cursor:refreshLoading?"default":"pointer",fontWeight:700,flexShrink:0}}>
            {refreshLoading?"⏳ Fetching...":"🔄 Refresh"}
          </button>
        </div>
        {refreshMsg&&<div style={{margin:"4px 14px 0",padding:"6px 12px",background:refreshMsg.startsWith("✓")?"rgba(16,185,129,0.07)":"rgba(248,113,113,0.07)",border:"1px solid "+(refreshMsg.startsWith("✓")?"rgba(16,185,129,0.3)":"rgba(248,113,113,0.25)"),borderRadius:8,fontSize:10,color:refreshMsg.startsWith("✓")?"#10B981":"#F87171",fontWeight:600}}>{refreshMsg}</div>}

        {/* Admin: Repair a corrupted league score (clears bad cache, resets points) */}
        <div style={{margin:"8px 14px 0",padding:"10px 13px",background:th.card2,borderRadius:10,border:"1px solid #F8717140"}}>
          <div style={{fontSize:11,fontWeight:700,color:"#F87171",marginBottom:4}}>🛠 Repair League Score</div>
          <div style={{fontSize:9,color:th.t3,marginBottom:8}}>One-click fix: clears bad cache, refetches the real scorecard from Cricbuzz, and recomputes every team's points automatically.</div>
          <div style={{display:"flex",gap:6}}>
            <input value={repairCodeInput||""} onChange={e=>setRepairCodeInput(e.target.value.toUpperCase())}
              placeholder="League code e.g. PUB059"
              style={{flex:1,background:th.inp,border:"1px solid "+th.inpBrd,borderRadius:7,padding:"5px 9px",fontSize:10,color:th.t1,outline:"none",fontFamily:"monospace"}}/>
            <button onClick={async()=>{
              const c=(repairCodeInput||"").trim();
              if(repairLoading||!c)return;
              if(!confirm(`Auto-repair league ${c}? Server will clear bad cache, refetch the real scorecard from Cricbuzz, and recompute every team's points.`))return;
              setRepairLoading(true);setRepairMsg("");
              try{
                const r=await fetch("/api/admin/repair-league-score/"+encodeURIComponent(c),{method:"POST",credentials:"include"});
                const d=await r.json();
                if(!r.ok)throw new Error(d.error||"Failed");
                if(d.refetched){
                  setRepairMsg(`✓ ${c}: ${d.matchName} refetched · ${d.players} players · ${d.teamsRecomputed} teams recomputed. Now tap Update Season Data.`);
                } else {
                  setRepairMsg(`⚠ ${c} cleared but: ${d.warning||"refetch failed"}`);
                }
                setRepairCodeInput("");
              }catch(e){setRepairMsg("✗ "+(e.message||"error"));}
              setRepairLoading(false);
              setTimeout(()=>setRepairMsg(""),20000);
            }} disabled={repairLoading||!repairCodeInput?.trim()} style={{background:repairLoading?"#374151":"rgba(248,113,113,0.12)",border:"1px solid "+(repairLoading?"#374151":"#F8717150"),borderRadius:7,padding:"5px 11px",color:repairLoading?th.t3:"#F87171",fontSize:11,cursor:repairLoading||!repairCodeInput?.trim()?"default":"pointer",fontWeight:700,flexShrink:0}}>
              {repairLoading?"⏳":"🛠 Repair"}
            </button>
          </div>
          {repairMsg&&<div style={{marginTop:6,fontSize:10,fontWeight:600,color:repairMsg.startsWith("✓")?"#10B981":"#F87171"}}>{repairMsg}</div>}
        </div>

        {/* Admin: Fetch & cache any match by CricAPI matchId */}
        <div style={{margin:"8px 14px 0",padding:"10px 13px",background:th.card2,borderRadius:10,border:"1px solid "+th.brd}}>
          <div style={{fontSize:11,fontWeight:700,color:th.t1,marginBottom:4}}>Cache Scorecard by Match ID</div>
          <div style={{fontSize:9,color:th.t3,marginBottom:8}}>For matches with no league — paste the CricAPI UUID to fetch & store</div>
          <div style={{display:"flex",gap:6}}>
            <input value={fetchIdInput} onChange={e=>setFetchIdInput(e.target.value)}
              placeholder="e.g. 823d67eb-102e-4b60-93a0-1911a150d626"
              style={{flex:1,background:th.inp,border:"1px solid "+th.inpBrd,borderRadius:7,padding:"5px 9px",fontSize:10,color:th.t1,outline:"none",fontFamily:"monospace"}}/>
            <button onClick={async()=>{
              if(fetchIdLoading||!fetchIdInput.trim())return;
              setFetchIdLoading(true);setFetchIdMsg("");
              try{
                const r=await fetch("/api/admin/store-scorecard",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({matchId:fetchIdInput.trim()}),credentials:"include"});
                const d=await r.json();
                if(!r.ok)throw new Error(d.error||"Failed");
                setFetchIdMsg("✓ "+d.matchName+" · "+d.players+" players · "+(d.isComplete?"Complete":"Live"));
                setFetchIdInput("");
              }catch(e){setFetchIdMsg("✗ "+(e.message||"error"));}
              setFetchIdLoading(false);
              setTimeout(()=>setFetchIdMsg(""),10000);
            }} disabled={fetchIdLoading||!fetchIdInput.trim()} style={{background:fetchIdLoading?"#374151":"rgba(251,191,36,0.1)",border:"1px solid "+(fetchIdLoading?"#374151":"rgba(251,191,36,0.35)"),borderRadius:7,padding:"5px 11px",color:fetchIdLoading?th.t3:"#FBBF24",fontSize:11,cursor:fetchIdLoading||!fetchIdInput.trim()?"default":"pointer",fontWeight:700,flexShrink:0}}>
              {fetchIdLoading?"⏳":"📥 Cache"}
            </button>
          </div>
          {fetchIdMsg&&<div style={{marginTop:6,fontSize:10,fontWeight:600,color:fetchIdMsg.startsWith("✓")?"#10B981":"#F87171"}}>{fetchIdMsg}</div>}
        </div>

        {/* Admin: Backfill player face images for ALL leagues */}
        <div style={{margin:"8px 14px 0",padding:"10px 13px",background:th.card2,borderRadius:10,border:"1px solid "+th.brd,display:"flex",alignItems:"center",justifyContent:"space-between",gap:8}}>
          <div>
            <div style={{fontSize:11,fontWeight:700,color:th.t1}}>Player Face Images</div>
            <div style={{fontSize:9,color:th.t3,marginTop:2}}>One-shot lookup of every selected player across all leagues. Stored in DB forever.</div>
          </div>
          <button onClick={async()=>{
            if(faceLoading)return;
            setFaceLoading(true);setFaceMsg("");
            try{
              const r=await fetch("/api/face-map/backfill",{method:"POST",credentials:"include"});
              const d=await r.json();
              if(!r.ok)throw new Error(d.error||"Failed");
              setFaceMsg("✓ scanned "+d.scanned+" · added "+d.added+" · skipped "+d.skipped+(d.failed?" · ⚠ "+d.failed+" not found":"")+" · total "+d.total);
              refreshFaceMap();
            }catch(e){setFaceMsg("✗ "+(e.message||"error"));}
            setFaceLoading(false);
            setTimeout(()=>setFaceMsg(""),10000);
          }} disabled={faceLoading} style={{background:faceLoading?"#374151":"rgba(236,72,153,0.12)",border:"1px solid "+(faceLoading?"#374151":"rgba(236,72,153,0.4)"),borderRadius:8,padding:"6px 12px",color:faceLoading?th.t3:"#EC4899",fontSize:11,cursor:faceLoading?"default":"pointer",fontWeight:700,flexShrink:0}}>
            {faceLoading?"⏳ Looking up...":"📸 Backfill Faces"}
          </button>
        </div>
        {faceMsg&&<div style={{margin:"4px 14px 0",padding:"6px 12px",background:faceMsg.startsWith("✓")?th.successBg:"rgba(248,113,113,0.07)",border:"1px solid "+(faceMsg.startsWith("✓")?th.success+"30":"rgba(248,113,113,0.25)"),borderRadius:8,fontSize:10,color:faceMsg.startsWith("✓")?th.success:"#F87171",fontWeight:600}}>{faceMsg}</div>}

        {/* Admin: Backfill season player pts from all IPL 2026 scorecards */}
        <div style={{margin:"8px 14px 0",padding:"10px 13px",background:th.card2,borderRadius:10,border:"1px solid "+th.brd,display:"flex",alignItems:"center",justifyContent:"space-between",gap:8}}>
          <div>
            <div style={{fontSize:11,fontWeight:700,color:th.t1}}>Season Player Points</div>
            <div style={{fontSize:9,color:th.t3,marginTop:2}}>{Object.keys(seasonPlayerPts).length>0?Object.keys(seasonPlayerPts).length+" players loaded · tap to refresh":"Not loaded yet — tap to backfill from all matches"}</div>
          </div>
          <button onClick={async()=>{
            if(backfillLoading)return;
            setBackfillLoading(true);setBackfillMsg("");
            try{
              const r=await fetch("/api/admin/backfill-season-pts",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"include"});
              const d=await r.json();
              if(!r.ok)throw new Error(d.error||"Failed");
              // Reload the pts into state
              const spr=await fetch("/api/season-player-pts");
              if(spr.ok){const spd=await spr.json();if(spd?.totals)setSeasonPlayerPts(spd.totals);}
              setBackfillMsg("✓ "+d.players+" players · "+d.matchesProcessed+" matches"+(d.staleRefreshed>0?" · "+d.staleRefreshed+" scorecard"+(d.staleRefreshed>1?"s":"")+" refreshed":""));
            }catch(e){setBackfillMsg("✗ "+(e.message||"error"));}
            setBackfillLoading(false);
            setTimeout(()=>setBackfillMsg(""),6000);
          }} disabled={backfillLoading} style={{background:backfillLoading?"#374151":"rgba(99,102,241,0.12)",border:"1px solid "+(backfillLoading?"#374151":th.accent+"40"),borderRadius:8,padding:"6px 12px",color:backfillLoading?th.t3:th.accent,fontSize:11,cursor:backfillLoading?"default":"pointer",fontWeight:700,flexShrink:0}}>
            {backfillLoading?"⏳ Running...":"⚡ Backfill"}
          </button>
        </div>
        {backfillMsg&&<div style={{margin:"4px 14px 0",padding:"6px 12px",background:backfillMsg.startsWith("✓")?th.successBg:"rgba(248,113,113,0.07)",border:"1px solid "+(backfillMsg.startsWith("✓")?th.success+"30":"rgba(248,113,113,0.25)"),borderRadius:8,fontSize:10,color:backfillMsg.startsWith("✓")?th.success:"#F87171",fontWeight:600}}>{backfillMsg}</div>}

        {!intelData&&!intelLoading&&(
          <div style={{padding:"48px 24px",textAlign:"center"}}>
            <div style={{fontSize:40,marginBottom:12}}>🕵️</div>
            <div style={{fontSize:14,fontWeight:700,color:th.t1,marginBottom:6}}>Match Intelligence</div>
            <div style={{fontSize:12,color:th.t2}}>Tap ⚡ Fetch Intel to get pitch report, toss, playing XI, weather and player matchups.</div>
          </div>
        )}

        {intelData&&<>
          <Section title="Pitch Report" icon="🏟">
            {intelData.pitchReport||"Not available"}
          </Section>

          <Section title="Toss & Decision" icon="🪙">
            {intelData.toss||"Not yet decided"}
          </Section>

          <Section title="Playing XI" icon="🏏">
            {intelData.playingXI&&Object.entries(intelData.playingXI).map(([team,players])=>(
              <div key={team} style={{marginBottom:8}}>
                <div style={{fontSize:10,fontWeight:700,color:th.accent,marginBottom:4}}>{team}</div>
                <div style={{display:"flex",flexWrap:"wrap",gap:4}}>
                  {(Array.isArray(players)?players:[]).map((p,i)=>(
                    <span key={i} style={{background:th.card2,border:"1px solid "+th.brd,borderRadius:5,
                      padding:"2px 7px",fontSize:11,color:th.t1}}>{p}</span>
                  ))}
                </div>
              </div>
            ))}
          </Section>

          <Section title="Pitch Characteristics" icon="🌱">
            {intelData.pitchCharacteristics||"Not available"}
          </Section>

          <Section title="Last Match at Venue" icon="📋">
            {intelData.lastMatchAtVenue||"Not available"}
          </Section>

          <Section title="Key Player Matchups" icon="⚔️">
            {Array.isArray(intelData.playerMatchups)?(
              <div style={{display:"flex",flexDirection:"column",gap:8}}>
                {[...intelData.playerMatchups].sort((a,b)=>(b.criticality||0)-(a.criticality||0)).map((m,i)=>{
                  const edgeBatter=m.edge==="Batter";
                  const edgeEven=m.edge==="Even";
                  const edgeColor=edgeBatter?"#34D399":edgeEven?"#FCD34D":"#F87171";
                  const edgeBg=edgeBatter?"rgba(52,211,153,0.08)":edgeEven?"rgba(252,211,77,0.08)":"rgba(248,113,113,0.08)";
                  const edgeBorder=edgeBatter?"rgba(52,211,153,0.25)":edgeEven?"rgba(252,211,77,0.25)":"rgba(248,113,113,0.25)";
                  return(
                    <div key={i} style={{background:edgeBg,border:"1px solid "+edgeBorder,borderRadius:10,padding:"10px 12px"}}>
                      {/* Criticality badge + rank */}
                      {m.criticality!=null&&(
                        <div style={{display:"flex",alignItems:"center",gap:5,marginBottom:6}}>
                          <div style={{fontSize:8,fontWeight:800,color:th.t3,textTransform:"uppercase",letterSpacing:"0.5px"}}>#{i+1} Matchup</div>
                          <div style={{flex:1,height:1,background:th.sep}}/>
                          <div style={{display:"flex",alignItems:"center",gap:3,background:m.criticality>=8?"rgba(248,113,113,0.12)":m.criticality>=5?"rgba(252,211,77,0.1)":"rgba(99,102,241,0.1)",border:"1px solid "+(m.criticality>=8?"rgba(248,113,113,0.3)":m.criticality>=5?"rgba(252,211,77,0.25)":"rgba(99,102,241,0.2)"),borderRadius:5,padding:"2px 7px"}}>
                            <span style={{fontSize:9}}>🔥</span>
                            <span style={{fontSize:9,fontWeight:800,color:m.criticality>=8?"#F87171":m.criticality>=5?"#FCD34D":"#818CF8"}}>{m.criticality}/10</span>
                          </div>
                        </div>
                      )}
                      {/* Batter vs Bowler header */}
                      <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:7}}>
                        <div style={{flex:1,textAlign:"center"}}>
                          <div style={{fontSize:12,fontWeight:800,color:th.t1}}>{m.batter}</div>
                          <div style={{fontSize:9,color:th.t3,fontWeight:600}}>{m.batterTeam}</div>
                        </div>
                        <div style={{fontSize:11,color:th.t3,fontWeight:700,flexShrink:0}}>⚔️</div>
                        <div style={{flex:1,textAlign:"center"}}>
                          <div style={{fontSize:12,fontWeight:800,color:th.t1}}>{m.bowler}</div>
                          <div style={{fontSize:9,color:th.t3,fontWeight:600}}>{m.bowlerTeam}</div>
                        </div>
                      </div>
                      {/* Stats row */}
                      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:4,marginBottom:7}}>
                        {[["Balls",m.balls],["Runs",m.runs],["Wkts",m.dismissals],["SR",m.sr]].map(([lbl,val])=>(
                          <div key={lbl} style={{background:th.card2,borderRadius:6,padding:"4px 0",textAlign:"center"}}>
                            <div style={{fontSize:12,fontWeight:800,color:th.t1}}>{val??"-"}</div>
                            <div style={{fontSize:8,color:th.t3,fontWeight:600}}>{lbl}</div>
                          </div>
                        ))}
                      </div>
                      {/* Edge badge */}
                      <div style={{display:"flex",alignItems:"center",gap:6}}>
                        <div style={{fontSize:9,fontWeight:800,color:edgeColor,background:edgeBg,border:"1px solid "+edgeBorder,borderRadius:5,padding:"2px 8px",flexShrink:0}}>
                          {edgeEven?"EVEN":edgeBatter?"BATTER LEADS":"BOWLER LEADS"}
                        </div>
                        <div style={{fontSize:10,color:th.t2,lineHeight:1.3}}>{m.edgeNote}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ):(
              <span style={{color:th.t2}}>{intelData.playerMatchups||"Not available"}</span>
            )}
          </Section>

          <Section title="Weather Forecast" icon="🌤">
            {intelData.weather||"Not available"}
          </Section>
        </>}

        {/* ── Name Check section ── */}
        <div style={{margin:"12px 14px 0",borderRadius:12,border:"1px solid "+th.brd,overflow:"hidden"}}>
          <div style={{background:th.card2,padding:"8px 12px",borderBottom:"1px solid "+th.sep,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
            <div style={{display:"flex",alignItems:"center",gap:6}}>
              <span style={{fontSize:13}}>🔍</span>
              <span style={{fontSize:10,fontWeight:700,color:th.t2,textTransform:"uppercase",letterSpacing:"0.5px"}}>Squad Name Check</span>
            </div>
            <button onClick={async()=>{
              setNameCheckLoading(true);
              try{
                const r=await fetch("/api/cricapi/namecheck");
                if(!r.ok)throw new Error("Server error "+r.status);
                const data=await r.json();
                // Compare CricAPI names against SQUADS
                const squadNames=new Set(Object.values(SQUADS).flat().map(p=>p.n));
                const cricNames=Object.keys(data.players||{});
                const inCricNotSquad=cricNames.filter(n=>!squadNames.has(n));
                const matchedCount=cricNames.filter(n=>squadNames.has(n)).length;
                setNameCheckData({
                  scanned:data.matchesScanned,
                  total:data.total,
                  matched:matchedCount,
                  mismatches:inCricNotSquad,
                  playerMap:data.players,
                });
              }catch(e){setNameCheckData({error:e.message});}
              setNameCheckLoading(false);
            }} disabled={nameCheckLoading}
              style={{background:nameCheckLoading?"#374151":"rgba(99,102,241,0.12)",border:"1px solid "+(nameCheckLoading?"#374151":"rgba(99,102,241,0.3)"),
                borderRadius:7,padding:"4px 10px",color:nameCheckLoading?th.t3:"#818CF8",fontSize:11,cursor:nameCheckLoading?"default":"pointer",fontWeight:700}}>
              {nameCheckLoading?"⏳":"⚡ Check"}
            </button>
          </div>
          <div style={{padding:"10px 12px",background:th.card}}>
            {!nameCheckData&&<div style={{fontSize:11,color:th.t3}}>Scans all DB scorecards and compares player names against SQUADS. Run after each match day.</div>}
            {nameCheckData?.error&&<div style={{fontSize:11,color:"#F87171"}}>Error: {nameCheckData.error}</div>}
            {nameCheckData&&!nameCheckData.error&&<>
              <div style={{fontSize:11,color:th.t2,marginBottom:8}}>
                Scanned <span style={{color:th.t1,fontWeight:700}}>{nameCheckData.scanned}</span> scorecards · 
                <span style={{color:th.success,fontWeight:700}}> {nameCheckData.matched}</span> matched · 
                <span style={{color:nameCheckData.mismatches.length>0?"#F87171":th.success,fontWeight:700}}> {nameCheckData.mismatches.length}</span> not in squads
              </div>
              {nameCheckData.mismatches.length===0&&<div style={{fontSize:11,color:th.success,fontWeight:600}}>✓ All CricAPI names match squad entries</div>}
              {nameCheckData.mismatches.length>0&&<>
                <div style={{fontSize:10,color:"#F87171",fontWeight:700,marginBottom:6}}>⚠ In CricAPI but NOT in SQUADS — may need adding:</div>
                {nameCheckData.mismatches.map(name=>(
                  <div key={name} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"4px 8px",marginBottom:3,
                    background:"rgba(248,113,113,0.07)",border:"1px solid rgba(248,113,113,0.15)",borderRadius:6}}>
                    <span style={{fontSize:11,color:th.t1,fontWeight:600}}>{name}</span>
                    <span style={{fontSize:9,color:th.t3}}>Match {(nameCheckData.playerMap[name]||[]).join(", ")}</span>
                  </div>
                ))}
              </>}
            </>}
          </div>
        </div>

        {/* ── Cricbuzz Roster Check (pre-match new signings) ── */}
        <div style={{margin:"12px 14px 0",borderRadius:12,border:"1px solid "+th.brd,overflow:"hidden"}}>
          <div style={{background:th.card2,padding:"8px 12px",borderBottom:"1px solid "+th.sep,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
            <div style={{display:"flex",alignItems:"center",gap:6}}>
              <span style={{fontSize:13}}>📋</span>
              <span style={{fontSize:10,fontWeight:700,color:th.t2,textTransform:"uppercase",letterSpacing:"0.5px"}}>Cricbuzz Roster Check</span>
            </div>
            <button onClick={async()=>{
              setCbRosterLoading(true);
              try{
                const r=await fetch("/api/cricapi/cbroster");
                if(!r.ok)throw new Error("Server error "+r.status);
                const data=await r.json();
                // Diff each team — case+punctuation insensitive. CB players are
                // {name, role} objects so missing[] preserves both fields.
                const norm=s=>(s||"").toLowerCase().replace(/[^a-z0-9]/g,"");
                const perTeam={};
                let totalMissing=0,totalCb=0;
                for(const team of Object.keys(SQUADS)){
                  const ours=new Set((SQUADS[team]||[]).map(p=>norm(p.n)));
                  const cb=(data.teams?.[team]?.players)||[];
                  const missing=cb.filter(p=>!ours.has(norm(p?.name||"")));
                  perTeam[team]={missing,cbCount:cb.length,error:data.teams?.[team]?.error};
                  totalMissing+=missing.length;
                  totalCb+=cb.length;
                }
                setCbRosterData({perTeam,totalMissing,totalCb,fetchedAt:data.fetchedAt});
              }catch(e){setCbRosterData({error:e.message});}
              setCbRosterLoading(false);
            }} disabled={cbRosterLoading}
              style={{background:cbRosterLoading?"#374151":"rgba(34,197,94,0.12)",border:"1px solid "+(cbRosterLoading?"#374151":"rgba(34,197,94,0.3)"),
                borderRadius:7,padding:"4px 10px",color:cbRosterLoading?th.t3:"#4ADE80",fontSize:11,cursor:cbRosterLoading?"default":"pointer",fontWeight:700}}>
              {cbRosterLoading?"⏳ Fetching…":"🔄 Refresh"}
            </button>
          </div>
          <div style={{padding:"10px 12px",background:th.card}}>
            {!cbRosterData&&<div style={{fontSize:11,color:th.t3}}>Pulls each team's full season squad from Cricbuzz and shows players we don't have yet (e.g. mid-season signings like injury replacements). Costs ~10 CB calls per click.</div>}
            {cbRosterData?.error&&<div style={{fontSize:11,color:"#F87171"}}>Error: {cbRosterData.error}</div>}
            {cbRosterData&&!cbRosterData.error&&<>
              <div style={{fontSize:11,color:th.t2,marginBottom:8}}>
                <span style={{color:th.t1,fontWeight:700}}>{cbRosterData.totalCb}</span> players in CB rosters · 
                <span style={{color:cbRosterData.totalMissing>0?"#F87171":th.success,fontWeight:700}}> {cbRosterData.totalMissing}</span> not in our SQUADS
              </div>
              {cbRosterData.totalMissing===0&&<div style={{fontSize:11,color:th.success,fontWeight:600}}>✓ All Cricbuzz roster names present in SQUADS</div>}
              {cbRosterData.totalMissing>0&&Object.entries(cbRosterData.perTeam).filter(([,d])=>d.missing.length>0).map(([team,d])=>(
                <div key={team} style={{marginBottom:8}}>
                  <div style={{fontSize:10,color:"#F87171",fontWeight:700,marginBottom:4}}>{team} — {d.missing.length} missing (CB has {d.cbCount}):</div>
                  {d.missing.map(p=>(
                    <div key={p.name} style={{padding:"4px 8px",marginBottom:3,
                      background:"rgba(248,113,113,0.07)",border:"1px solid rgba(248,113,113,0.15)",borderRadius:6,fontSize:11,color:th.t1,fontWeight:600,display:"flex",alignItems:"center",gap:6}}>
                      <span>{p.name}</span>
                      <span style={{fontSize:9,fontWeight:700,padding:"1px 6px",borderRadius:4,background:RC[p.role]||RC.AR,color:"#fff"}}>{p.role}</span>
                      {p.source==="scorecard"&&<span style={{fontSize:9,color:th.t3,fontWeight:500}}>(from scorecard)</span>}
                    </div>
                  ))}
                </div>
              ))}
              {Object.entries(cbRosterData.perTeam).filter(([,d])=>d.error).map(([team,d])=>(
                <div key={team} style={{fontSize:10,color:th.warn,marginTop:4}}>{team}: {d.error}</div>
              ))}
              {cbRosterData.totalMissing>0&&<div style={{marginTop:10,paddingTop:10,borderTop:"1px solid "+th.sep,display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,flexWrap:"wrap"}}>
                <div style={{fontSize:10,color:th.t3,flex:"1 1 180px"}}>Pulls role from Cricbuzz; saves to database. Default credit 7.0 (edit later if needed).</div>
                <button onClick={async()=>{
                  setCbApplyLoading(true);setCbApplyResult(null);
                  try{
                    const additions={};
                    const existingNames={};
                    for(const[team,d]of Object.entries(cbRosterData.perTeam)){
                      if(d.missing&&d.missing.length>0)additions[team]=d.missing;
                    }
                    for(const team of Object.keys(SQUADS)){
                      existingNames[team]=(SQUADS[team]||[]).map(p=>p.n);
                    }
                    const r=await fetch("/api/cricapi/cbroster/apply",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({additions,existingNames})});
                    if(!r.ok)throw new Error("Server error "+r.status);
                    const data=await r.json();
                    setCbApplyResult(data);
                    // Re-hydrate so the new players appear immediately in the Teams tab
                    await hydrateSquadsOverrides();
                    setErr("Added "+(data.totalAdded||0)+" players to your squads. They're live in the Teams tab now.");
                  }catch(e){setCbApplyResult({error:e.message});setErr("Apply failed: "+e.message);}
                  setCbApplyLoading(false);
                }} disabled={cbApplyLoading||cbRosterData.totalMissing===0}
                  style={{background:cbApplyLoading||cbRosterData.totalMissing===0?"#374151":"rgba(99,102,241,0.15)",border:"1px solid "+(cbApplyLoading||cbRosterData.totalMissing===0?"#374151":"rgba(99,102,241,0.4)"),
                    borderRadius:7,padding:"6px 12px",color:cbApplyLoading||cbRosterData.totalMissing===0?th.t3:th.accent,fontSize:11,cursor:cbApplyLoading||cbRosterData.totalMissing===0?"default":"pointer",fontWeight:700}}>
                  {cbApplyLoading?"⏳ Applying…":"➕ Auto-Add Missing Players to Squads"}
                </button>
              </div>}
              {cbApplyResult&&!cbApplyResult.error&&<div style={{marginTop:8,padding:"6px 10px",background:"rgba(45,212,191,0.10)",border:"1px solid rgba(45,212,191,0.25)",borderRadius:6,fontSize:11,color:th.success,fontWeight:600}}>
                ✓ Added {cbApplyResult.totalAdded} player{cbApplyResult.totalAdded===1?"":"s"} to your squads. They're live in the Teams tab now.
                {cbApplyResult.totalAdded>0&&<div style={{marginTop:4,fontSize:10,fontWeight:500,color:th.t2}}>
                  {Object.values(cbApplyResult.added||{}).flat().map(p=>p.name+" ("+p.role+")").join(", ")}
                </div>}
              </div>}
              {cbApplyResult?.error&&<div style={{marginTop:8,fontSize:11,color:"#F87171"}}>Apply error: {cbApplyResult.error}</div>}
            </>}
          </div>
        </div>

      </div>
    );
  }

  /* ── FINAL RENDER ── */
  return(
    <div style={{...FONT,minHeight:"100vh",background:th.bg,color:th.t1}}>
      <style>{GFONT}{`@keyframes tickerScroll{0%{transform:translateX(0)}100%{transform:translateX(-50%)}}@keyframes tickerDot{0%,100%{opacity:1}50%{opacity:0.3}}`}</style>
      <Toast msg={err} onClose={()=>setErr("")}/>
      {tab===0&&renderTeamTab()}
      {tab===1&&renderLeagueTab()}
      {tab===2&&renderStandingsTab()}
      {tab===3&&(diagMode?renderDiagPanel():renderSeasonTab())}
      {tab===4&&renderHistoryTab()}
      {tab===5&&loggedInUser==="ADIPOLYGON"&&renderIntelTab()}
      {TAB_BAR}
    </div>
  );
}
