// Logic & UI for Harsh Project
const $ = s => document.querySelector(s);
const $all = s => [...document.querySelectorAll(s)];
const chipsWrap = $("#conditionsChips");
const PROGRESS_CIRCUMFERENCE = 2 * Math.PI * 52; // r=52 => 326.72

const CONDITIONS = [
  'Hypertension','Diabetes','Asthma','High Cholesterol','Thyroid Disorder',
  'PCOS/PCOD','Depression/Anxiety','Arthritis/Joint Pain','Heart Disease',
  'Chronic Kidney Disease','Liver Disease','Anemia','Obesity'
];

function initChips(){
  CONDITIONS.forEach(name => {
    const id = 'cond-' + name.replace(/[^a-z]/gi,'').toLowerCase();
    const label = document.createElement('label');
    label.className = 'chip';
    const cb = document.createElement('input');
    cb.type = 'checkbox'; cb.id = id; cb.dataset.label = name; cb.style.marginRight = '6px';
    label.append(cb, name);
    chipsWrap.append(label);
  });
}
initChips();

// Helpers
function clamp(n, a, b){return Math.max(a, Math.min(b, n));}
function computeBMI(kg, cm){ const m = cm/100; if(!kg||!cm||m<=0) return null; return kg/(m*m); }

function scoreBMI(bmi){
  if(!bmi) return 50;
  if(bmi>=18.5 && bmi<=24.9) return 100;
  if(bmi<18.5) return clamp(100 - (18.5 - bmi)*15, 10, 99);
  return clamp(100 - (bmi - 24.9)*10, 5, 99);
}
function scoreBP(sys,dia){
  if(!sys||!dia) return 70;
  if(sys<120 && dia<80) return 100;
  if(sys<130 && dia<80) return 90;
  if(sys<140 || dia<90) return 70;
  if(sys<180 || dia<120) return 40;
  return 20;
}
function scoreRHR(r){ if(!r) return 70;
  if(r>=50 && r<=70) return 100;
  if(r>70 && r<=80) return 85;
  if(r>80 && r<=90) return 60;
  if(r>90) return 35; return 70;
}
function scoreSleep(h){
  if(!h) return 70;
  if(h>=7 && h<=9) return 100;
  if(h>=6 && h<7) return 85;
  if(h>9 && h<=10) return 80;
  if(h>=5 && h<6) return 60;
  return 40;
}
function scoreActivity(level){
  switch(level){
    case 'vigorous': return 100;
    case 'moderate': return 90;
    case 'light': return 70;
    default: return 50;
  }
}
function scoreLifestyle(smoke, alcohol, water){
  let s = 100;
  if(smoke==='yes') s -= 35; else if(smoke==='former') s -= 10;
  const a = Number(alcohol||0);
  if(a>7 && a<=14) s -= 10; else if(a>14) s -= 25;
  const w = Number(water||0); if(w<4) s -= 10; else if(w>=8 && w<=12) s += 5;
  return clamp(s,10,100);
}
function scoreDiet(q){ return {poor:60, ok:75, good:90, great:100}[q||'ok']; }
function penaltyConditions(selected){
  const n = selected.length;
  if(n===0) return 0; if(n===1) return 5; if(n===2) return 10; if(n<=4) return 15; return 20;
}

function getInputs(){
  const selectedConds = $all('#conditionsChips input:checked').map(i=>i.dataset.label);
  const other = $("#conditionsOther").value.trim();
  if(other) other.split(',').forEach(x=>{const t=x.trim(); if(t) selectedConds.push(t)});
  return {
    name: $("#name").value.trim(),
    sex: $("#sex").value,
    age: Number($("#age").value),
    height: Number($("#height").value),
    weight: Number($("#weight").value),
    sys: Number($("#sys").value),
    dia: Number($("#dia").value),
    rhr: Number($("#rhr").value),
    sleep: Number($("#sleep").value),
    activity: $("#activity").value,
    diet: $("#diet").value,
    smoke: $("#smoke").value,
    alcohol: Number($("#alcohol").value),
    water: Number($("#water").value),
    conditions: selectedConds,
    allergies: $("#allergy").value.split(',').map(s=>s.trim()).filter(Boolean)
  };
}

function computeScore(inputs){
  const bmi = computeBMI(inputs.weight, inputs.height);
  const parts = {
    bmi: scoreBMI(bmi),
    bp: scoreBP(inputs.sys, inputs.dia),
    rhr: scoreRHR(inputs.rhr),
    sleep: scoreSleep(inputs.sleep),
    activity: scoreActivity(inputs.activity),
    diet: scoreDiet(inputs.diet),
    lifestyle: scoreLifestyle(inputs.smoke, inputs.alcohol, inputs.water)
  };
  const weights = {bmi:0.20, bp:0.15, rhr:0.10, sleep:0.10, activity:0.15, diet:0.15, lifestyle:0.15};
  let score = 0; Object.entries(parts).forEach(([k,v])=> score += v*weights[k]);
  score -= penaltyConditions(inputs.conditions);
  score = clamp(Math.round(score), 0, 100);
  return {score, bmi, parts};
}

function remark(score){
  if(score>=85) return {text:'Excellent', cls:'ok'};
  if(score>=70) return {text:'Good', cls:'ok'};
  if(score>=55) return {text:'Fair', cls:'warn'};
  return {text:'Needs attention', cls:'bad'};
}

// ---- New weekly routine as cards with today's highlight ----
const DAY_NAMES = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
function jsDayToIndex(d){ // JS: 0=Sun..6=Sat => convert to 0=Mon..6=Sun
  return (d + 6) % 7;
}
function weeklyRoutineCards(inputs){
  const cards = [];
  for(let i=0;i<7;i++){
    let cardio = '🚶‍♂️ Brisk walk — 20–40 min';
    if(inputs.activity==='moderate'||inputs.activity==='vigorous') cardio = '🚴 Cardio (walk/cycle/swim) — 30–60 min';
    const strength = (i%2===0)? '🏋️ Full‑body strength — 30–40 min' : '🧘 Mobility / Core — 15–20 min';
    const add = (i===5)? '⚽ Optional hike/sports' : (i===6? '🧘 Restorative yoga + long walk' : '');
    const lines = [cardio, strength].concat(add? [add] : []);
    const todayIndex = jsDayToIndex(new Date().getDay());
    const cls = (i===todayIndex) ? 'routine-card today' : 'routine-card';
    cards.push(`<div class="${cls}"><h4>${DAY_NAMES[i]}</h4><ul>${lines.map(l=>`<li>${l}</li>`).join('')}</ul></div>`);
  }
  return cards.join('');
}

// Gauge + badges
const PROGRESS = document.querySelector('.progress');
PROGRESS.style.strokeDasharray = String(PROGRESS_CIRCUMFERENCE);
PROGRESS.style.strokeDashoffset = String(PROGRESS_CIRCUMFERENCE);

function setGauge(percent){
  const p = clamp(percent, 0, 100);
  const offset = PROGRESS_CIRCUMFERENCE * (1 - p/100);
  PROGRESS.style.strokeDashoffset = String(offset);
  $("#scoreNum").textContent = p + "%";
  const rk = remark(p);
  const rm = $("#scoreRemark");
  rm.textContent = rk.text; rm.className = "remark " + rk.cls;
}
function badges(inputs){
  const b = [];
  if(inputs.activity==='sedentary') b.push('Low activity');
  if(inputs.sleep && (inputs.sleep<6 || inputs.sleep>10)) b.push('Sleep off-range');
  if(inputs.alcohol>14) b.push('High alcohol');
  if(inputs.water<6) b.push('Low water');
  if(inputs.smoke==='yes') b.push('Smoker');
  return b;
}

function updateUI(){
  const inputs = getInputs();
  if(!inputs.age || !inputs.height || !inputs.weight){
    alert('Please enter age, height, and weight.');
    return;
  }
  const {score, bmi, parts} = computeScore(inputs);
  setGauge(score);
  if(bmi){
    let bmiTxt = `BMI: ${bmi.toFixed(1)} `;
    if(bmi<18.5) bmiTxt += '(underweight)';
    else if(bmi<=24.9) bmiTxt += '(healthy)';
    else if(bmi<=29.9) bmiTxt += '(overweight)';
    else bmiTxt += '(obese)';
    $("#bmiLine").textContent = bmiTxt;
  }
  if(inputs.sys && inputs.dia){
    $("#vitalLine").textContent = `BP: ${inputs.sys}/${inputs.dia} mmHg` + (inputs.rhr?`, RHR: ${inputs.rhr} bpm`:''); 
  }

  // Lists
  const imp = improvements(inputs, parts, bmi);
  const ex = exercisePlan(inputs, bmi);
  const food = foodGuide(inputs, bmi);
  $("#improveList").innerHTML = imp.map(i=>`<li>${i}</li>`).join('');
  $("#exerciseList").innerHTML = ex.map(i=>`<li>${i}</li>`).join('');
  $("#foodList").innerHTML = food.map(i=>`<li>${i}</li>`).join('');
  $("#routine").innerHTML = weeklyRoutineCards(inputs);
  // badges
  const qs = badges(inputs).map(t=>`<span class="chip">${t}</span>`).join(' ');
  $("#quickBadges").innerHTML = qs || '';
}

// Improvements + plans (same as before)
function improvements(inputs, parts, bmi){
  const items = [];
  if(bmi){
    if(bmi>=25) items.push('Reduce BMI towards 18.5–24.9 with a modest daily calorie deficit (≈300–500 kcal).');
    if(bmi<18.5) items.push('Increase nutrient‑dense calories to reach BMI ≥ 18.5 (nuts, yogurt, eggs).');
  }
  if(parts.bp<=70 && inputs.sys && inputs.dia) items.push('Bring BP closer to <120/<80 with sodium control, 150+ min activity/week, weight management.');
  if(parts.rhr<=60 && inputs.rhr) items.push('Improve resting HR via regular cardio (walk, cycle) 3–5×/week.');
  if(parts.sleep<90) items.push('Target 7–9 hours sleep with fixed schedule; avoid screens 1 hour before bed.');
  if(inputs.activity==='sedentary' || inputs.activity==='light') items.push('Build consistency: start with 20–30 min/day of low‑impact movement.');
  if(scoreDiet(inputs.diet)<90) items.push('Upgrade diet: more veg, whole grains, legumes, lean protein each meal.');
  if(inputs.smoke==='yes') items.push('Seek help to quit smoking (NRT, counseling).');
  if(inputs.alcohol>14) items.push('Reduce alcohol to ≤14 drinks/week (ideally ≤7).');
  if(inputs.water<6) items.push('Increase water to 6–10 glasses/day unless told otherwise.');
  if(inputs.conditions.includes('Diabetes')) items.push('Prefer low‑GI carbs and add post‑meal walks.');
  if(inputs.conditions.includes('Hypertension')) items.push('DASH‑style eating; check labels for sodium.');
  return items.slice(0,6);
}

function exercisePlan(inputs, bmi){
  const plan = [];
  const lowImpact = ['Brisk walking', 'Cycling (easy)', 'Elliptical', 'Swimming', 'Yoga / Mobility'];
  const strength = ['Bodyweight: squats, push‑ups (incline), rows', 'Resistance bands', 'Dumbbells (light–moderate)'];
  const hiit = ['Intervals: 1 min brisk / 1 min easy × 10'];

  const notes = [];
  if(inputs.conditions.includes('Heart Disease')) notes.push('Get medical clearance before vigorous exercise.');
  if(inputs.conditions.includes('Asthma')) notes.push('Warm‑up ≥10 min; keep inhaler available.');
  if(inputs.conditions.find(c=>/arthritis|joint/i.test(c))) notes.push('Prefer low‑impact; avoid high‑impact jumping if painful.');
  if(inputs.conditions.includes('Hypertension')) notes.push('Avoid heavy isometric holds; exhale during exertion.');
  if(inputs.conditions.includes('Diabetes')) notes.push('Carry quick carbs; monitor glucose; don’t skip meals.');

  const target = (inputs.activity==='vigorous')? 300 : 150;
  const phase = bmi && bmi>=30 ? 'Beginner / Fat‑loss focus' : inputs.activity==='sedentary' ? 'Beginner' : 'Intermediate';
  plan.push(`<b>${phase}</b>: aim for <b>${target}+ min/week</b> aerobic + <b>2–3 strength sessions</b>.`);
  plan.push('Cardio options: ' + lowImpact.join(', ') + '.');
  plan.push('Strength (2–3×/week): ' + strength.join('; ') + '. 8–12 reps × 2–3 sets.');
  if(inputs.activity!=='vigorous') plan.push('Optional HIIT 1×/week once comfortable: ' + hiit[0] + '.');
  if(notes.length) plan.push('<i>Cautions:</i> ' + notes.join(' '));
  return plan;
}

function foodGuide(inputs, bmi){
  const foods = [];
  const allergens = new Set(inputs.allergies.map(a=>a.toLowerCase()));
  const avoidAllergen = allergens.size ? ` (avoid your allergens: ${[...allergens].join(', ')})` : '';
  foods.push('Plate method: 1/2 vegetables, 1/4 protein (eggs, dal, fish, paneer, tofu), 1/4 whole‑grain carbs (roti, brown rice, millets).');
  foods.push('Protein: ~1.0–1.2 g/kg/day from diverse sources' + avoidAllergen + '.');
  foods.push('Fiber: 25–35 g/day from veg, fruits, legumes, whole grains; include salad/fruit with meals.');
  foods.push('Healthy fats: nuts, seeds, olive/mustard/groundnut oils; limit deep‑fried & ultra‑processed snacks.');
  if(bmi && bmi>=25) foods.push('Fat loss: modest calorie deficit; emphasize protein & veg; cut sugary drinks/sweets.');
  if(bmi && bmi<18.5) foods.push('Healthy weight gain: +300–500 kcal/day via nuts, PB, dairy/soy, eggs, smoothies.');
  if(inputs.conditions.includes('Diabetes')) foods.push('Diabetes: low‑GI carbs (millets, oats, legumes); pair carbs with protein/fat; consistent meal timing.');
  if(inputs.conditions.includes('Hypertension')) foods.push('BP: DASH pattern; more potassium foods (banana, spinach, dal), less sodium; read labels.');
  if(inputs.conditions.includes('Anemia')) foods.push('Iron: spinach, chana/rajma, ragi, red meat/eggs; add vitamin C (lemon) with meals.');
  return foods;
}

// Events
document.getElementById('calcBtn').addEventListener('click', updateUI);
document.getElementById('copyBtn').addEventListener('click', e => { e.preventDefault(); const text = document.getElementById('results').innerText + "\n\nGenerated locally."; navigator.clipboard.writeText(text)});
document.getElementById('printBtn').addEventListener('click', () => window.print());
document.getElementById('resetBtn').addEventListener('click', () => {
  document.getElementById('improveList').innerHTML='';
  document.getElementById('exerciseList').innerHTML='';
  document.getElementById('foodList').innerHTML='';
  document.getElementById('routine').innerHTML='';
  setGauge(0);
  document.getElementById('scoreRemark').textContent='Let’s begin';
  document.getElementById('scoreRemark').className='remark ok';
  document.getElementById('bmiLine').textContent='BMI: —';
  document.getElementById('vitalLine').textContent='Vitals: —';
  document.getElementById('quickBadges').innerHTML='';
});
document.getElementById('demoBtn').addEventListener('click', () => {
  document.getElementById('name').value = 'Harsh';
  document.getElementById('sex').value = 'Male';
  document.getElementById('age').value = 26;
  document.getElementById('height').value = 173;
  document.getElementById('weight').value = 76;
  document.getElementById('sys').value = 122;
  document.getElementById('dia').value = 80;
  document.getElementById('rhr').value = 70;
  document.getElementById('sleep').value = 7.5;
  document.getElementById('activity').value = 'light';
  document.getElementById('diet').value = 'ok';
  document.getElementById('smoke').value = 'no';
  document.getElementById('alcohol').value = 2;
  document.getElementById('water').value = 7;
  document.getElementById('allergy').value = 'lactose';
  document.querySelectorAll('#conditionsChips input').forEach(i=>i.checked=false);
  document.querySelector('#cond-diabetes')?.click();
});

// Initial render of routine cards with defaults so users see layout
document.getElementById('routine').innerHTML = weeklyRoutineCards({activity:'light'});
