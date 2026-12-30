const icons={
 overview:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 students:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5v1"/>',
 invoices:'<path d="M6 3h9l4 4v14l-3-2-4 2-4-2-3 2V3Zm8 0v5h5M9 12h6m-6 4h6"/>',
 payments:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18m-14 5h4"/>',
 analytics:'<path d="M3 20h18M6 16v-5m6 5V5m6 11V8"/>',
 reminders:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM9 20a3 3 0 0 0 6 0"/>',
 portal:'<path d="M3 10 12 3l9 7v11H3V10Zm6 11v-8h6v8"/>',
 settings:'<path d="m10 3-1 3-3 1-2 3 2 3v3l3 2 2 3 3-2 3-1 2-3 2-3-2-3-1-3-3-1-2-2Z"/><circle cx="12" cy="12" r="3"/>',
 wallet:'<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M5 6V4h13m3 8h-6v4h6"/>',
 check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>',
 risk:'<path d="m12 3 10 17H2L12 3Zm0 6v5m0 3h.01"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 arrow:'<path d="m9 18 6-6-6-6"/>'
};
const icon=(name)=>'<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[name]||'')+'</svg>';
const pages={overview:'Overview',students:'Students',invoices:'Fee invoices',payments:'Payments',analytics:'AI analytics',reminders:'Reminders',portal:'Parent preview',settings:'Settings'};
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ru=n=>'₹'+Number(n).toLocaleString('en-IN');
const compact=n=>n>=100000?'₹'+(n/100000).toFixed(1)+'L':n>=1000?'₹'+(n/1000).toFixed(1)+'k':ru(n);
const today=()=>new Date().toISOString().slice(0,10);
const fmt=d=>new Date(d+'T12:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
const monthLabel=m=>new Date(m+'-01T12:00:00').toLocaleDateString('en-IN',{month:'short'});
let state, page='overview', selectedMonth=today().slice(0,7), search='', portalStudent='', statusFilter='', gradeFilter='';
let studentSearch='',studentGrade='',paymentFrom='',paymentTo='';
const student=id=>state.students.find(s=>s.id===id)||{name:'Unknown',grade:'',admission:''};
const current=()=>state.invoices.filter(i=>i.month===selectedMonth);
const outstanding=()=>state.invoices.filter(i=>i.balance>0);
const sum=(a,k)=>a.reduce((s,x)=>s+x[k],0);
function nav(){
 $('#nav').innerHTML=Object.entries(pages).map(([k,v])=>'<button class="nav '+(page===k?'active':'')+'" data-page="'+k+'">'+icon(k)+'<span>'+v+'</span></button>').join('');
 $('#crumb').textContent=pages[page]; $('#schoolName').textContent=state.settings.school;
}
function heading(title,desc,action=''){
 return '<div class="heading"><div><div class="eyebrow">SCHOOL FINANCE</div><h1>'+title+'</h1><p>'+desc+'</p></div>'+action+'</div>';
}
function button(label,action){return '<button class="primary" data-action="'+action+'">'+icon('plus')+label+'</button>';}
function monthControl(){return '<label class="month-control"><span>Billing month</span><input type="month" id="month" value="'+selectedMonth+'"></label>';}
function kpis(){
 const a=current(), billed=sum(a,'amount')-sum(a,'discount'), paid=sum(a,'paid'), due=sum(a,'balance'), high=a.filter(i=>i.balance>0&&i.risk.tier==='High').length;
 const metrics=[['Fees billed',compact(billed),'wallet','indigo',a.length+' invoices issued'],['Collections',compact(paid),'check','green',(billed?Math.round(paid/billed*100):0)+'% collection rate'],['Outstanding',compact(due),'clock','amber',a.filter(i=>i.balance>0).length+' open invoices'],['High risk',String(high),'risk','rose','Invoices to review']];
 return '<div class="kpis">'+metrics.map(([label,val,ic,color,sub])=>'<article class="kpi"><div class="kpi-top"><span>'+label+'</span><div class="metric-icon '+color+'">'+icon(ic)+'</div></div><strong>'+val+'</strong><small>'+sub+'</small></article>').join('')+'</div>';
}
function chart(){
 const months=[]; const d=new Date(selectedMonth+'-01T12:00:00Z');
 for(let j=5;j>=0;j--){const x=new Date(d);x.setUTCMonth(x.getUTCMonth()-j);months.push(x.toISOString().slice(0,7));}
 const series=months.map(m=>{let a=state.invoices.filter(i=>i.month===m);return {m,billed:sum(a,'amount')-sum(a,'discount'),paid:sum(state.payments.filter(p=>p.paidAt.startsWith(m)),'amount')};});
 const max=Math.max(1,...series.flatMap(s=>[s.billed,s.paid])), ceiling=Math.ceil(max/4/10000)*40000||40000;
 const x=i=>65+i*91, y=v=>185-v/ceiling*150;
 const line=key=>series.map((s,i)=>i===0?'M'+x(i)+' '+y(s[key]):'C'+(x(i-1)+45.5)+' '+y(series[i-1][key])+' '+(x(i)-45.5)+' '+y(s[key])+' '+x(i)+' '+y(s[key])).join(' ');
 const grid=Array.from({length:5},(_,i)=>{const val=ceiling*i/4, yy=y(val);return '<line x1="65" y1="'+yy+'" x2="520" y2="'+yy+'" stroke="#e9edf4" stroke-dasharray="4 4"/><text x="54" y="'+(yy+4)+'" text-anchor="end">'+compact(val)+'</text>';}).join('');
 const labels=series.map((s,i)=>'<text x="'+x(i)+'" y="211" text-anchor="middle">'+monthLabel(s.m)+'</text>').join('');
 return '<article class="panel chart-panel"><div class="panel-head"><div><h2>Collection trends</h2><p>Monthly billed fees and collections</p></div><span class="tag">6 months</span></div><div class="legend"><span><i class="line-key"></i>Collected</span><span><i class="line-key billed"></i>Billed</span></div><svg class="chart" viewBox="0 0 540 224" role="img" aria-label="Six month billing and collection trend"><defs><linearGradient id="fill" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#7771ee" stop-opacity=".24"/><stop offset="1" stop-color="#7771ee" stop-opacity=".015"/></linearGradient></defs>'+grid+'<path d="'+line('paid')+' L520 185 L65 185 Z" fill="url(#fill)"/><path d="'+line('billed')+'" fill="none" stroke="#9da9ca" stroke-width="2.5" stroke-dasharray="6 5"/><path d="'+line('paid')+'" fill="none" stroke="#6156dc" stroke-width="3.3" stroke-linecap="round"/>'+series.map((s,i)=>'<circle cx="'+x(i)+'" cy="'+y(s.paid)+'" r="4" fill="#6156dc" stroke="white" stroke-width="2"><title>'+s.m+': '+ru(s.paid)+'</title></circle>').join('')+labels+'</svg></article>';
}
function riskPanel(){
 const a=current().filter(i=>i.balance>0), counts=['Low','Medium','High'].map(t=>a.filter(i=>i.risk.tier===t).length);
 let at=0; const colors=['#28af91','#f2b54b','#ed7183'];
 const stops=counts.map((n,i)=>{const start=at;at+=a.length?n/a.length*100:0;return colors[i]+' '+start+'% '+at+'%';});
 const bg=a.length?'conic-gradient('+stops.join(',')+')':'#e9edf4';
 return '<article class="panel risk-panel"><div class="panel-head"><div><h2>Payment risk</h2><p>Open invoices by risk tier</p></div><span class="risk-spark">✦</span></div><div class="donut-wrap"><div class="donut" style="background:'+bg+'"><div><strong>'+a.length+'</strong><small>Open invoices</small></div></div></div><div class="risk-list">'+['Low','Medium','High'].map((t,i)=>'<div><span><i style="background:'+colors[i]+'"></i>'+t+' risk</span><strong>'+counts[i]+'</strong></div>').join('')+'</div></article>';
}
function badge(s){return '<span class="badge '+s.toLowerCase()+'"><i></i>'+s+'</span>';}
function filteredInvoices(){
 return current().filter(i=>(student(i.studentId).name+' '+student(i.studentId).admission+' '+i.number+' '+i.category).toLowerCase().includes(search.toLowerCase())&&(!statusFilter||i.status===statusFilter)&&(!gradeFilter||student(i.studentId).grade===gradeFilter)).reverse();
}
function filterSelect(id,label,values,selected){
 return '<label class="filter-select"><span>'+label+'</span><select id="'+id+'"><option value="">All</option>'+values.map(v=>'<option value="'+esc(v)+'" '+(v===selected?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label>';
}
function filteredStudents(){
 return state.students.filter(s=>(s.name+' '+s.admission).toLowerCase().includes(studentSearch.toLowerCase())&&(!studentGrade||s.grade===studentGrade));
}
function studentRows(){
 const rows=filteredStudents().map(s=>'<tr><td><strong>'+esc(s.name)+'</strong></td><td>'+esc(s.admission)+'</td><td>'+esc(s.grade)+'</td><td>'+ru(sum(outstanding().filter(i=>i.studentId===s.id),'balance'))+'</td><td><button class="text-btn" data-edit-student="'+s.id+'">Edit</button></td></tr>').join('');
 return rows||'<tr><td colspan="5" class="empty">No students found.</td></tr>';
}
function filteredPayments(){
 return state.payments.filter(p=>(!paymentFrom||p.paidAt>=paymentFrom)&&(!paymentTo||p.paidAt<=paymentTo)).slice().reverse();
}
function paymentRows(){
 return filteredPayments().map(p=>'<tr><td>'+esc(student(p.studentId).name)+'</td><td>'+fmt(p.paidAt)+'</td><td>'+esc(p.method)+'</td><td class="amount">'+ru(p.amount)+'</td><td><button class="text-btn" data-receipt="'+p.id+'">Print receipt</button></td></tr>').join('')||'<tr><td colspan="5" class="empty">No payments in this date range.</td></tr>';
}
function exportCsv(name,rows){
 const cell=v=>'"'+String(v??'').replace(/^[=+@\-\t\r]/,"'$&").replace(/"/g,'""')+'"';
 const csv='\uFEFF'+rows.map(r=>r.map(cell).join(',')).join('\r\n');
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
if(localStorage.getItem('feepilot-theme')==='dark')document.documentElement.classList.add('dark');
async function downloadBackup(){
 try{
  const res=await fetch('/api/backup');if(!res.ok)throw Error('Unable to download backup');
  const url=URL.createObjectURL(await res.blob());
  const a=document.createElement('a');a.href=url;a.download='feepilot-ledger-'+today()+'.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Backup downloaded');
 }catch(error){toast(error.message);}
}
async function restoreBackup(input){
 const file=input.files[0];input.value='';if(!file)return;
 if(file.size>5*1024*1024)return toast('Backup exceeds 5 MB');
 if(!window.confirm('Restore this backup? The current fee ledger will be replaced. Download a backup first if you need the current data.'))return;
 try{
  const data=JSON.parse(await file.text());
  const res=await fetch('/api/restore',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const result=await res.json();if(!res.ok)throw Error(result.error||'Restore failed');
  state=result;render();toast('Fee ledger restored');
 }catch(error){toast(error.message||'Restore failed');}
}
function exportInvoices(){
 exportCsv('invoices-'+selectedMonth,[['Invoice','Student','Admission','Grade','Category','Due date','Fee','Concession','Paid','Balance','Status'],...filteredInvoices().map(i=>{const s=student(i.studentId);return [i.number,s.name,s.admission,s.grade,i.category,i.dueDate,i.amount,i.discount,i.paid,i.balance,i.status];})]);
}
function invoiceTable(a,limit){
 const rows=a.slice(0,limit||a.length).map(i=>{const s=student(i.studentId);return '<tr><td><div class="person"><span class="initials">'+esc(s.name.split(' ').map(x=>x[0]).slice(0,2).join(''))+'</span><div><strong>'+esc(s.name)+'</strong><small>'+esc(s.admission)+'</small></div></div></td><td>'+esc(s.grade)+'</td><td><button class="text-btn" data-detail="'+i.id+'">'+esc(i.number)+'</button></td><td>'+fmt(i.dueDate)+'</td><td class="amount">'+ru(i.amount-i.discount)+'</td><td>'+badge(i.status)+'</td><td>'+(i.balance>0?'<button class="text-btn" data-pay="'+i.id+'">Record</button>':'—')+'</td></tr>';}).join('');
 return '<div class="table-scroll"><table><thead><tr><th>Student</th><th>Grade</th><th>Invoice</th><th>Due date</th><th>Amount</th><th>Status</th><th></th></tr></thead><tbody>'+(rows||'<tr><td colspan="7" class="empty">No invoices found.</td></tr>')+'</tbody></table></div>';
}
function forecastPanel(){
 const base=today(), end=n=>{const d=new Date(base+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
 const horizons=[30,60,90].map(n=>{
  const invoices=outstanding().filter(i=>i.dueDate<=end(n));
  const expected=invoices.reduce((a,i)=>a+i.balance*(1-i.risk.probability),0);
  return '<div class="forecast-item"><small>Next '+n+' days</small><strong>'+ru(Math.round(expected))+'</strong><span>Against '+ru(sum(invoices,'balance'))+' open</span></div>';
 }).join('');
 return '<article class="panel forecast"><div class="panel-head"><div><h2>Cash-flow outlook</h2><p>Estimated collections on open invoices due within each horizon, including overdue balances.</p></div></div><div class="forecast-grid">'+horizons+'</div><p class="model-note">'+esc(state.model.type)+' · '+state.model.trainingRows+' settled training invoices. Estimates are uncalibrated and should be reviewed by staff.</p></article>';
}
function agingPanel(){
 const base=today(), buckets=[['Not yet due',0],['1–30 days',30],['31–60 days',60],['61–90 days',90],['91+ days',Infinity]];
 let previous=-1;
 const rows=buckets.map(([label,limit])=>{
  const invoices=outstanding().filter(i=>{
   const days=Math.ceil((Date.parse(i.dueDate)-Date.parse(base))/86400000);
   const age=days>=0?0:-days;
   return age>previous&&age<=limit;
  });
  previous=limit;
  return '<div class="forecast-item"><small>'+label+'</small><strong>'+ru(sum(invoices,'balance'))+'</strong><span>'+invoices.length+' invoices</span></div>';
 }).join('');
 return '<article class="panel forecast"><div class="panel-head"><div><h2>Receivables aging</h2><p>Outstanding balances across all billing months</p></div></div><div class="forecast-grid aging-grid">'+rows+'</div></article>';
}
function overview(){
 return heading('Finance overview','Monitor fee collections and student payment activity.','<div class="actions overview-actions">'+monthControl()+button('New invoice','invoices')+'</div>')+kpis()+'<div class="analytics-grid">'+chart()+riskPanel()+'</div><article class="panel table-panel"><div class="panel-head"><div><h2>Recent invoices</h2><p>Latest invoices for the selected billing month</p></div><button class="link-btn" data-page="invoices">View all '+icon('arrow')+'</button></div>'+invoiceTable(current().slice().reverse(),5)+'</article>';
}
function render(){
 nav(); let html='';
 if(page==='overview') html=overview();
 if(page==='invoices') html=heading('Fee invoices','Create and track student fee obligations.','<div class="actions"><button class="secondary" data-action="generate">Generate by grade</button>'+button('New invoice','invoices')+'</div>')+'<div class="toolbar">'+monthControl()+filterSelect('statusFilter','Status',['Paid','Partial','Pending','Overdue'],statusFilter)+filterSelect('gradeFilter','Grade',[...new Set(state.students.map(s=>s.grade))].sort(),gradeFilter)+'<input id="search" placeholder="Search invoices" value="'+esc(search)+'"><button class="secondary" id="exportInvoices">Export CSV</button></div><div class="result-count" id="resultCount">'+filteredInvoices().length+' invoices</div><article class="panel table-panel" id="invoiceResults">'+invoiceTable(filteredInvoices())+'</article>';
 if(page==='students') html=heading('Students','Manage student enrollment records.','<div class="actions"><button class="secondary" id="exportStudents">Export balances CSV</button>'+button('Add student','students')+'</div>')+'<div class="toolbar"><input id="studentSearch" aria-label="Search students" placeholder="Search name or admission" value="'+esc(studentSearch)+'">'+filterSelect('studentGrade','Grade',[...new Set(state.students.map(s=>s.grade))].sort(),studentGrade)+'</div><div class="result-count" id="studentCount">'+filteredStudents().length+' students</div><article class="panel table-panel"><div class="table-scroll"><table><thead><tr><th>Student</th><th>Admission no.</th><th>Grade</th><th>Outstanding</th><th></th></tr></thead><tbody id="studentRows">'+studentRows()+'</tbody></table></div></article>';
 if(page==='payments') html=heading('Payments','Review recorded settlements and partial payments.','<div class="actions"><button class="secondary" id="exportPayments">Export CSV</button>'+button('Record payment','payments')+'</div>')+'<div class="toolbar"><label class="filter-select">From <input id="paymentFrom" type="date" value="'+esc(paymentFrom)+'"></label><label class="filter-select">To <input id="paymentTo" type="date" value="'+esc(paymentTo)+'"></label><button class="secondary" id="clearPaymentDates">Clear dates</button></div><div class="result-count" id="paymentCount">'+filteredPayments().length+' payments</div><article class="panel table-panel"><div class="table-scroll"><table><thead><tr><th>Student</th><th>Date</th><th>Method</th><th>Amount</th><th>Receipt</th></tr></thead><tbody id="paymentRows">'+paymentRows()+'</tbody></table></div></article>';
 if(page==='analytics') html=heading('AI analytics','Decision-support estimates based on historical payment patterns.',monthControl())+'<div class="analytics-grid">'+chart()+riskPanel()+'</div>'+forecastPanel()+agingPanel()+'<article class="panel table-panel"><div class="panel-head"><div><h2>Risk review</h2><p>Estimated late-payment probability. Review individual circumstances before following up.</p></div></div><table><thead><tr><th>Student</th><th>Balance</th><th>Risk score</th><th>Tier</th><th>Overdue days</th></tr></thead><tbody>'+current().filter(i=>i.balance>0).sort((a,b)=>b.risk.score-a.risk.score).map(i=>'<tr><td>'+esc(student(i.studentId).name)+'</td><td>'+ru(i.balance)+'</td><td>'+i.risk.score+'/100</td><td>'+badge(i.risk.tier)+'</td><td>'+i.risk.daysOverdue+'</td></tr>').join('')+'</tbody></table></article>';
 if(page==='reminders') html=heading('Reminders','Prepare follow-up drafts for outstanding balances.',button('Create draft','reminders'))+'<article class="panel table-panel"><table><thead><tr><th>Student</th><th>Created</th><th>Message</th><th>Status</th><th></th></tr></thead><tbody>'+state.reminders.slice().reverse().map(r=>{let i=state.invoices.find(x=>x.id===r.invoiceId);return '<tr><td>'+esc(student(i.studentId).name)+'</td><td>'+fmt(r.createdAt.slice(0,10))+'</td><td>'+esc(r.message)+'</td><td>'+badge(r.status)+'</td><td><button class="text-btn" data-copy="'+r.id+'">Copy</button>'+(r.status==='Draft'?'<button class="text-btn" data-review="'+r.id+'">Mark reviewed</button>':'')+'</td></tr>';}).join('')+'</tbody></table>'+(state.reminders.length?'':'<p class="empty">No reminder drafts yet.</p>')+'</article>';
 if(page==='settings') html=heading('Workspace settings','Manage your school workspace and storage details.')+'<article class="panel settings-panel"><h2>School profile</h2><p>'+esc(state.settings.school)+'</p><button class="secondary" data-action="settings">Edit school name</button> <a class="secondary" href="/profile">School contact profile</a></article><article class="panel settings-panel" style="margin-top:18px"><h2>Data storage</h2><p>'+esc(state.storageMode||'Unknown')+'</p><small class="model-note">Storage mode is shown after the ledger loads successfully.</small></article><article class="panel settings-panel" style="margin-top:18px"><h2>Sign-in screen</h2><p>Preview the account screen layout.</p><a class="secondary" href="/welcome">Open sign-in preview</a></article>';
 if(page==='portal'){
  const sid=portalStudent||state.students[0]?.id;
  const invoices=state.invoices.filter(i=>i.studentId===sid);
  html=heading('Parent preview','Preview a student’s fee schedule and payment history.')+'<div class="toolbar"><label>Student <select id="portalStudent">'+state.students.map(s=>'<option value="'+s.id+'" '+(s.id===sid?'selected':'')+'>'+esc(s.name)+'</option>').join('')+'</select></label></div><article class="panel settings-panel"><h2>Outstanding balance</h2><p>'+ru(sum(invoices,'balance'))+'</p></article><article class="panel table-panel" style="margin-top:18px"><div class="panel-head"><h2>Fee schedule</h2></div>'+invoiceTable(invoices.slice().reverse()).replace(/<button class="text-btn" data-pay="[^"]+">Record<\/button>/g,'—')+'</article><article class="panel table-panel" style="margin-top:18px"><div class="panel-head"><h2>Receipts</h2></div><table><tbody>'+state.payments.filter(p=>p.studentId===sid).slice().reverse().map(p=>'<tr><td>'+fmt(p.paidAt)+'</td><td>'+ru(p.amount)+'</td><td><button class="text-btn" data-receipt="'+p.id+'">Print receipt</button></td></tr>').join('')+'</tbody></table></article>';
 }
 if(page==='settings') html+='<article class="panel settings-panel" style="margin-top:18px"><h2>Appearance</h2><p>Choose the dashboard theme.</p><label class="filter-select"><input type="checkbox" id="darkMode"> Dark mode</label></article><article class="panel settings-panel" style="margin-top:18px"><h2>Fee ledger backup</h2><p>Download or restore students, invoices, payments and reminders. Restoring replaces the current fee ledger. The separate school contact profile is excluded.</p><div class="actions"><button class="secondary" id="downloadBackup">Download backup</button><button class="secondary" id="restoreBackup">Restore backup</button><input type="file" id="backupFile" accept=".json,application/json" hidden></div></article>';
 $('#workspace').innerHTML=html;
 const refreshStudents=()=>{$('#studentRows').innerHTML=studentRows();$('#studentCount').textContent=filteredStudents().length+' students';};
 const studentInput=$('#studentSearch');if(studentInput)studentInput.oninput=()=>{studentSearch=studentInput.value;refreshStudents();};
 const studentFilter=$('#studentGrade');if(studentFilter)studentFilter.onchange=()=>{studentGrade=studentFilter.value;refreshStudents();};
 const refreshPayments=()=>{$('#paymentRows').innerHTML=paymentRows();$('#paymentCount').textContent=filteredPayments().length+' payments';};
 const from=$('#paymentFrom'),to=$('#paymentTo');
 if(from)from.onchange=()=>{paymentFrom=from.value;refreshPayments();};
 if(to)to.onchange=()=>{paymentTo=to.value;refreshPayments();};
 const clearDates=$('#clearPaymentDates');if(clearDates)clearDates.onclick=()=>{paymentFrom=paymentTo='';render();};
 const theme=$('#darkMode');if(theme){theme.checked=document.documentElement.classList.contains('dark');theme.onchange=()=>{document.documentElement.classList.toggle('dark',theme.checked);localStorage.setItem('feepilot-theme',theme.checked?'dark':'light');};}
 const download=$('#downloadBackup');if(download)download.onclick=downloadBackup;
 const restore=$('#restoreBackup'),file=$('#backupFile');if(restore&&file){restore.onclick=()=>file.click();file.onchange=()=>restoreBackup(file);}
 const month=$('#month');if(month)month.onchange=()=>{if(month.value){selectedMonth=month.value;render();}};
 const refreshInvoices=()=>{const rows=filteredInvoices();$('#invoiceResults').innerHTML=invoiceTable(rows);$('#resultCount').textContent=rows.length+' invoices';};
 const input=$('#search');if(input)input.oninput=()=>{search=input.value;refreshInvoices();};
 const status=$('#statusFilter');if(status)status.onchange=()=>{statusFilter=status.value;refreshInvoices();};
 const grade=$('#gradeFilter');if(grade)grade.onchange=()=>{gradeFilter=grade.value;refreshInvoices();};
 const studentExport=$('#exportStudents');if(studentExport)studentExport.onclick=()=>exportCsv('student-balances-'+today(),[['Student','Admission','Grade','Net fees','Paid','Outstanding'],...state.students.map(s=>{const invoices=state.invoices.filter(i=>i.studentId===s.id);return [s.name,s.admission,s.grade,sum(invoices,'amount')-sum(invoices,'discount'),sum(invoices,'paid'),sum(invoices,'balance')];})]);
 const exportButton=$('#exportInvoices');if(exportButton)exportButton.onclick=exportInvoices;
 const paymentExport=$('#exportPayments');if(paymentExport)paymentExport.onclick=()=>exportCsv('payments',[['Student','Invoice','Date','Method','Amount'],...filteredPayments().map(p=>[student(p.studentId).name,state.invoices.find(i=>i.id===p.invoiceId)?.number,p.paidAt,p.method,p.amount])]);
 const portal=$('#portalStudent');if(portal)portal.onchange=()=>{portalStudent=portal.value;render();};
}

let operation='';
const field=(label,name,type='text',value='',extra='')=>'<label class="field">'+label+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" required '+extra+'></label>';
const select=(label,name,options)=>'<label class="field">'+label+'<select name="'+name+'" required>'+options.map(([v,t])=>'<option value="'+esc(v)+'">'+esc(t)+'</option>').join('')+'</select></label>';
function openModal(op,invoiceId){
 operation=op;let fields='', title='';
 const choices=outstanding().map(i=>[i.id,student(i.studentId).name+' · '+i.number+' · '+ru(i.balance)]);
 if(invoiceId) choices.sort((a,b)=>Number(b[0]===invoiceId)-Number(a[0]===invoiceId));
 if(op==='students'){title='Add student';fields=field('Full name','name')+field('Admission number','admission')+field('Grade','grade','text','Grade 8');}
 if(op==='student-update'){
  const s=student(invoiceId);title='Edit student';
  fields='<input type="hidden" name="id" value="'+esc(s.id)+'">'+field('Full name','name','text',s.name)+field('Admission number','admission','text',s.admission)+field('Grade','grade','text',s.grade);
 }
 if(op==='invoices'){title='Create invoice';fields=select('Student','studentId',state.students.map(s=>[s.id,s.name+' · '+s.grade]))+select('Fee category','category',['Tuition','Transport','Hostel','Exam','Library','Laboratory'].map(x=>[x,x]))+field('Fee amount (₹)','amount','number','','min="1" step="1"')+field('Concession (₹)','discount','number','0','min="0" step="1"')+field('Due date','dueDate','date',today());}
 if(op==='generate'){title='Generate grade invoices';fields=select('Grade','grade',[...new Set(state.students.map(s=>s.grade))].map(x=>[x,x]))+select('Fee category','category',['Tuition','Transport','Hostel','Exam','Library','Laboratory'].map(x=>[x,x]))+field('Fee per student (₹)','amount','number','','min="1" step="1"')+field('Concession per student (₹)','discount','number','0','min="0" step="1"')+field('Due date','dueDate','date',today());}
 if(op==='payments'){title='Record payment';if(!choices.length)return toast('No outstanding invoices');fields=select('Invoice','invoiceId',choices)+field('Amount received (₹)','amount','number',state.invoices.find(i=>i.id===choices[0][0]).balance,'min="1" step="1"')+select('Payment method','method',['UPI','Cash','Bank transfer','Cheque','Card'].map(x=>[x,x]));}
 if(op==='reminders'){title='Create reminder draft';if(!choices.length)return toast('No outstanding invoices');fields=select('Invoice','invoiceId',choices)+'<label class="field">Message<textarea name="message" maxlength="120" required>Kindly review your outstanding school fee balance.</textarea></label>';}
 if(op==='settings'){title='Edit school profile';fields=field('School name','school','text',state.settings.school);}
 $('#modalTitle').textContent=title;$('#fields').innerHTML=fields;$('#error').textContent='';
 const inv=$('#form [name=invoiceId]');if(op==='payments'&&inv)inv.onchange=()=>{$('#form [name=amount]').value=state.invoices.find(i=>i.id===inv.value).balance;};
 $('#dialog').showModal();
}
let toastTimer;
function toast(msg){$('#toast').textContent=msg;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2800);}
document.addEventListener('click',e=>{
 const p=e.target.closest('[data-page]');if(p){page=p.dataset.page;search='';statusFilter='';gradeFilter='';render();return;}
 const edit=e.target.closest('[data-edit-student]');if(edit){openModal('student-update',edit.dataset.editStudent);return;}
 const copy=e.target.closest('[data-copy]');if(copy){navigator.clipboard.writeText(state.reminders.find(r=>r.id===copy.dataset.copy).message).then(()=>toast('Draft copied')).catch(()=>toast('Could not copy draft'));return;}
 const review=e.target.closest('[data-review]');if(review){markReviewed(review.dataset.review);return;}
 const a=e.target.closest('[data-action]');if(a){openModal(a.dataset.action);return;}
 const detail=e.target.closest('[data-detail]');if(detail){showDetail(detail.dataset.detail);return;}
 const pay=e.target.closest('[data-pay]');if(pay){if($('#detailDialog').open)$('#detailDialog').close();openModal('payments',pay.dataset.pay);return;}
 const remind=e.target.closest('[data-remind]');if(remind){$('#detailDialog').close();openModal('reminders',remind.dataset.remind);return;}
 const receipt=e.target.closest('[data-receipt]');if(receipt)printReceipt(receipt.dataset.receipt);
});
async function markReviewed(id){
 try {
  const res=await fetch('/api/reminder-review',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id})});
  const result=await res.json();if(!res.ok)throw Error(result.error||'Unable to update reminder');
  state=result;render();toast('Reminder marked reviewed');
 } catch(error){toast(error.message);}
}
function showDetail(id){
 const i=state.invoices.find(x=>x.id===id);if(!i)return;
 const s=student(i.studentId), payments=state.payments.filter(p=>p.invoiceId===id), h=i.risk.history;
 const rows=[['Student',s.name],['Grade',s.grade],['Invoice',i.number],['Category',i.category],['Due date',fmt(i.dueDate)],['Fee',ru(i.amount)],['Concession',ru(i.discount)],['Paid',ru(i.paid)],['Balance',ru(i.balance)]];
 $('#detailContent').innerHTML='<div class="detail-status">'+badge(i.status)+'</div><dl class="detail-grid">'+rows.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl><div class="detail-note"><strong>Risk estimate · '+i.risk.score+'/100</strong><p>'+(h?.count? h.late+' of '+h.count+' recent settled invoices were late. Average delay across those invoices was '+h.averageDelay.toFixed(1)+' days.':'No prior settled invoices are available for this estimate.')+'</p></div>'+(payments.length?'<h3>Payment history</h3>'+payments.map(p=>'<div class="detail-payment"><span>'+fmt(p.paidAt)+' · '+esc(p.method)+'</span><strong>'+ru(p.amount)+'</strong></div>').join(''):'');
 $('#detailActions').innerHTML=i.balance>0?'<button class="secondary" data-remind="'+id+'">Draft reminder</button><button class="primary" data-pay="'+id+'">Record payment</button>':'<button class="secondary" id="detailDone">Close</button>';
 if($('#detailDone'))$('#detailDone').onclick=()=>$('#detailDialog').close();
 $('#detailDialog').showModal();
}
$('#detailClose').onclick=()=>$('#detailDialog').close();
$('#todayLabel').textContent=new Date().toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'});
function printReceipt(id){
 const p=state.payments.find(x=>x.id===id), inv=state.invoices.find(x=>x.id===p.invoiceId), s=student(p.studentId);
 let el=$('#print-receipt');if(!el){el=document.createElement('section');el.id='print-receipt';document.body.append(el);}
 el.innerHTML='<h1>'+esc(state.settings.school)+'</h1><h2>Payment receipt</h2><p>Receipt: '+esc(p.id)+'</p><p>Student: '+esc(s.name)+' · '+esc(s.admission)+'</p><p>Invoice: '+esc(inv.number)+'</p><p>Date: '+fmt(p.paidAt)+'</p><p>Method: '+esc(p.method)+'</p><p>Amount received: '+ru(p.amount)+'</p>';
 window.print();
}
$('#close').onclick=$('#cancel').onclick=()=>$('#dialog').close();
$('#form').onsubmit=async e=>{
 e.preventDefault();const submit=$('#form button[type=submit]');submit.disabled=true;
 try{
  const data=Object.fromEntries(new FormData(e.target));
  const res=await fetch('/api/'+operation,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const result=await res.json();if(!res.ok)throw Error(result.error||'Unable to save');
  if((operation==='invoices'||operation==='generate')&&data.dueDate)selectedMonth=data.dueDate.slice(0,7);
  state=result;$('#dialog').close();render();
  const messages={students:'Student added','student-update':'Student updated',invoices:'Invoice created',generate:'Grade invoices generated',payments:'Payment recorded',reminders:'Reminder draft saved',settings:'School settings saved'};
  toast(messages[operation]||'Changes saved');
 }catch(err){$('#error').textContent=err.message;}finally{submit.disabled=false;}
};
fetch('/api/state').then(r=>{if(!r.ok)throw Error('Unable to load workspace');return r.json();}).then(s=>{state=s;render();if(sessionStorage.getItem('feepilot-profile-saved')){sessionStorage.removeItem('feepilot-profile-saved');toast('School profile saved');}}).catch(e=>{$('#workspace').textContent=e.message;});

