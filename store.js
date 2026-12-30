const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {fitRisk}=require('./model');
const {readBackup}=require('./ledger-backup');
const id = () => crypto.randomUUID();
const date = d => d.toISOString().slice(0,10);
function offset(days) { const d = new Date(); d.setUTCDate(d.getUTCDate()+days); return date(d); }
function risk(invoice, history) {
  const previous = history.filter(p => p.studentId === invoice.studentId && p.invoiceId !== invoice.id);
  const late = previous.filter(p => p.late).length;
  const days = Math.max(0, Math.floor((Date.parse(date(new Date()))-Date.parse(invoice.dueDate))/86400000));
  const score = Math.min(95, Math.round(12 + (previous.length ? late/previous.length*48 : 12) + Math.min(30,days*1.5)));
  return {score, tier: score >= 65 ? 'High' : score >= 35 ? 'Medium' : 'Low', daysOverdue:days};
}
function seed() {
  const names = ['Aarav Sharma','Diya Patel','Kabir Mehta','Ananya Rao','Vihaan Kapoor','Ishita Singh','Rohan Verma','Meera Nair','Arjun Das','Sara Khan','Aditya Joshi','Nisha Menon'];
  const students = names.map((name,i)=>({id:id(),name,admission:'STU-'+String(1001+i),grade:['Grade 8','Grade 10','Grade 9','Grade 7'][i%4]}));
  const invoices = [], payments = [];
  for(let m=5;m>=0;m--) {
    const dt = new Date(); dt.setUTCDate(1); dt.setUTCMonth(dt.getUTCMonth()-m);
    const month = date(dt).slice(0,7);
    students.forEach((s,i)=>{
      const dueDate = month+'-15';
      const amount = [12500,9800,11200,8500][i%4];
      const inv = {id:id(),studentId:s.id,number:'INV-'+month.replace('-','')+'-'+(1001+i),amount,dueDate,category:'Tuition',month,discount:0};
      invoices.push(inv);
      const paid = m > 0 ? (i%5!==0 || m>2) : i<6;
      if(paid) payments.push({id:id(),invoiceId:inv.id,studentId:s.id,amount,method:['UPI','Bank transfer','Card'][i%3],paidAt:m===0?offset(-2-i):(i%5===0||i%4===3?month+'-20':month+'-12'),late:i%5===0||i%4===3});
    });
  }
  return {students,invoices,payments,reminders:[],settings:{school:'Westbridge Academy'}};
}
function createLedger(state, save = () => {}) {
  function snapshot() {
    const model=fitRisk(state.invoices,state.payments,date(new Date()));
    return {...state,model:model.info,invoices:state.invoices.map(i=>{
      const ps=state.payments.filter(p=>p.invoiceId===i.id);
      const paid=ps.reduce((a,p)=>a+p.amount,0), balance=i.amount-i.discount-paid;
      const status=balance<=0?'Paid':i.dueDate<date(new Date())?'Overdue':paid>0?'Partial':'Pending';
      return {...i,paid,balance,status,risk:model.score(i)};
    })};
  }
  function mutate(kind,b) {
    const requireText=(v,label)=>{if(typeof v!=='string'||!v.trim()||v.length>120) throw Error('Enter a valid '+label);return v.trim();};
    const money=(v,allowZero=false)=>{const n=Number(v);if(!Number.isSafeInteger(n)||n<(allowZero?0:1)||n>100000000) throw Error('Enter a valid whole-rupee amount');return n;};
    if(kind==='restore') {
      Object.assign(state,readBackup(b));
    } else if(kind==='students') {
      const name=requireText(b.name,'student name'), admission=requireText(b.admission,'admission number'), grade=requireText(b.grade,'grade');
      if(state.students.some(s=>s.admission.toLowerCase()===admission.toLowerCase())) throw Error('Admission number already exists');
      state.students.push({id:id(),name,admission,grade});
    } else if(kind==='student-update') {
      const student=state.students.find(s=>s.id===b.id);
      if(!student) throw Error('Student not found');
      const name=requireText(b.name,'student name'), admission=requireText(b.admission,'admission number'), grade=requireText(b.grade,'grade');
      if(state.students.some(s=>s.id!==student.id&&s.admission.toLowerCase()===admission.toLowerCase())) throw Error('Admission number already exists');
      Object.assign(student,{name,admission,grade});
    } else if(kind==='invoices') {
      if(!state.students.some(s=>s.id===b.studentId)) throw Error('Select a student');
      const amount=money(b.amount),discount=money(b.discount||0,true);
      if(discount>=amount) throw Error('Concession must be less than the fee');
      if(!/^\d{4}-\d{2}-\d{2}$/.test(b.dueDate)||!Number.isFinite(Date.parse(b.dueDate))) throw Error('Enter a valid due date');
      state.invoices.push({id:id(),number:'INV-'+String(state.invoices.length+1001),studentId:b.studentId,amount,discount,dueDate:b.dueDate,month:b.dueDate.slice(0,7),category:requireText(b.category,'category')});
    } else if(kind==='generate') {
      const grade=requireText(b.grade,'grade'), category=requireText(b.category,'category');
      const amount=money(b.amount), discount=money(b.discount||0,true);
      if(discount>=amount) throw Error('Concession must be less than the fee');
      if(!/^\d{4}-\d{2}-\d{2}$/.test(b.dueDate)||!Number.isFinite(Date.parse(b.dueDate))) throw Error('Enter a valid due date');
      const month=b.dueDate.slice(0,7), cohort=state.students.filter(s=>s.grade===grade);
      if(!cohort.length) throw Error('No students in this grade');
      const additions=cohort.filter(s=>!state.invoices.some(i=>i.studentId===s.id&&i.month===month&&i.category===category));
      if(!additions.length) throw Error('Invoices already exist for this grade, month and category');
      additions.forEach(s=>state.invoices.push({id:id(),number:'INV-'+String(state.invoices.length+1001),studentId:s.id,amount,discount,dueDate:b.dueDate,month,category}));
    } else if(kind==='payments') {
      const inv=snapshot().invoices.find(i=>i.id===b.invoiceId);
      if(!inv) throw Error('Invoice not found');
      const amount=money(b.amount);
      if(amount>inv.balance) throw Error('Payment exceeds outstanding balance');
      const method=requireText(b.method,'payment method');
      state.payments.push({id:id(),invoiceId:inv.id,studentId:inv.studentId,amount,method,paidAt:date(new Date()),late:date(new Date())>inv.dueDate});
    } else if(kind==='reminders') {
      const inv=snapshot().invoices.find(i=>i.id===b.invoiceId&&i.balance>0);
      if(!inv) throw Error('Select an outstanding invoice');
      state.reminders.push({id:id(),invoiceId:inv.id,createdAt:new Date().toISOString(),message:requireText(b.message,'message'),status:'Draft'});
    } else if(kind==='reminder-review') {
      const reminder=state.reminders.find(r=>r.id===b.id);
      if(!reminder) throw Error('Reminder not found');
      reminder.status='Reviewed';
      reminder.reviewedAt=new Date().toISOString();
    } else if(kind==='settings') {
      state.settings.school=requireText(b.school,'school name');
    } else throw Error('Unknown operation');
    save(); return snapshot();
  }
  return {snapshot,mutate};
}
function createStore(dir) {
  fs.mkdirSync(dir,{recursive:true});
  const file=path.join(dir,'ledger.json');
  const state=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):seed();
  function save() { const temp=file+'.tmp';fs.writeFileSync(temp,JSON.stringify(state,null,2));fs.renameSync(temp,file); }
  if(!fs.existsSync(file)) save();
  return createLedger(state,save);
}
module.exports={createStore,createLedger,risk,seed};

